-- Sala de crise: indicadores gravados por caso na resolução (aditivo; não altera casos, eventos nem funções existentes).
CREATE TABLE public.sala_crise_metricas (
  caso_id uuid PRIMARY KEY REFERENCES public.sala_crise_casos(id),
  min_delegacao integer,
  min_primeira_tratativa integer,
  min_solucao integer,
  min_pausado integer NOT NULL DEFAULT 0,
  dentro_sla_delegacao boolean,
  dentro_sla_solucao boolean,
  sla_delegacao_horas integer,
  sla_solucao_horas integer,
  reaberturas integer NOT NULL DEFAULT 0,
  interacoes integer NOT NULL DEFAULT 0,
  resolvido_em timestamptz,
  origem text NOT NULL DEFAULT 'resolucao',
  calculado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.sala_crise_metricas TO service_role;
ALTER TABLE public.sala_crise_metricas ENABLE ROW LEVEL SECURITY;
-- Sem policy de propósito: a leitura é só pelas funções da Sala de crise, que conferem quem pode ver o caso.

-- Cálculo único (prévia antes de resolver, gravação na resolução e carga dos casos antigos).
-- Solução = do registro até a solução, descontando o tempo em "aguardando cliente"; mesma regra do selo de prazo.
CREATE OR REPLACE FUNCTION sc_private.metricas_calcular(c public.sala_crise_casos)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH b AS (
    SELECT coalesce(c.resolvido_em, now()) AS fim,
      c.sla_pausado_segundos + CASE WHEN c.resolvido_em IS NULL AND c.pausado_desde IS NOT NULL
        THEN greatest(0, extract(epoch FROM now() - c.pausado_desde))::int ELSE 0 END AS pausa)
  SELECT jsonb_build_object(
    'min_delegacao', CASE WHEN c.delegado_em IS NOT NULL THEN greatest(0, floor(extract(epoch FROM c.delegado_em - c.created_at) / 60))::int END,
    'dentro_sla_delegacao', CASE WHEN c.delegado_em IS NOT NULL THEN c.delegado_em <= c.prazo_delegacao END,
    'min_primeira_tratativa', CASE WHEN c.primeira_tratativa_em IS NOT NULL
      THEN greatest(0, floor(extract(epoch FROM c.primeira_tratativa_em - coalesce(c.responsavel_desde, c.delegado_em, c.created_at)) / 60))::int END,
    'min_solucao', greatest(0, floor((extract(epoch FROM b.fim - c.created_at) - b.pausa) / 60))::int,
    'min_pausado', floor(b.pausa / 60.0)::int,
    'dentro_sla_solucao', b.fim <= c.created_at + make_interval(hours => c.sla_solucao_horas) + make_interval(secs => b.pausa),
    'sla_delegacao_horas', c.sla_delegacao_horas, 'sla_solucao_horas', c.sla_solucao_horas,
    'reaberturas', (SELECT count(*) FROM sala_crise_eventos e WHERE e.caso_id = c.id AND e.evento = 'status'
        AND e.de IN ('resolvido','encerrado') AND e.para NOT IN ('resolvido','encerrado','mesclado'))::int,
    'interacoes', (SELECT count(*) FROM sala_crise_interacoes i WHERE i.caso_id = c.id)::int,
    'resolvido_em', c.resolvido_em, 'previa', c.resolvido_em IS NULL)
  FROM b
$function$;

CREATE OR REPLACE FUNCTION sc_private.metricas_gravar(c public.sala_crise_casos, _origem text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE m jsonb := sc_private.metricas_calcular(c);
BEGIN
  INSERT INTO sala_crise_metricas(caso_id, min_delegacao, min_primeira_tratativa, min_solucao, min_pausado, dentro_sla_delegacao, dentro_sla_solucao,
      sla_delegacao_horas, sla_solucao_horas, reaberturas, interacoes, resolvido_em, origem, calculado_em)
  VALUES (c.id, (m->>'min_delegacao')::int, (m->>'min_primeira_tratativa')::int, (m->>'min_solucao')::int, (m->>'min_pausado')::int,
      (m->>'dentro_sla_delegacao')::boolean, (m->>'dentro_sla_solucao')::boolean, c.sla_delegacao_horas, c.sla_solucao_horas,
      (m->>'reaberturas')::int, (m->>'interacoes')::int, c.resolvido_em, _origem, now())
  ON CONFLICT (caso_id) DO UPDATE SET min_delegacao = EXCLUDED.min_delegacao, min_primeira_tratativa = EXCLUDED.min_primeira_tratativa,
      min_solucao = EXCLUDED.min_solucao, min_pausado = EXCLUDED.min_pausado, dentro_sla_delegacao = EXCLUDED.dentro_sla_delegacao,
      dentro_sla_solucao = EXCLUDED.dentro_sla_solucao, sla_delegacao_horas = EXCLUDED.sla_delegacao_horas, sla_solucao_horas = EXCLUDED.sla_solucao_horas,
      reaberturas = EXCLUDED.reaberturas, interacoes = EXCLUDED.interacoes, resolvido_em = EXCLUDED.resolvido_em, origem = EXCLUDED.origem, calculado_em = now();
END $function$;

-- Grava quando o caso ganha data de solução (pelo responsável/moderação ou pelo reembolso pago). Falha aqui nunca impede a resolução.
CREATE OR REPLACE FUNCTION sc_private.tg_metricas()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM sc_private.metricas_gravar(NEW, 'resolucao');
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'sala_crise_metricas: % (caso %)', SQLERRM, NEW.id;
  END;
  RETURN NULL;
END $function$;
CREATE TRIGGER sala_crise_casos_metricas AFTER UPDATE ON public.sala_crise_casos FOR EACH ROW
  WHEN (NEW.resolvido_em IS NOT NULL AND NEW.resolvido_em IS DISTINCT FROM OLD.resolvido_em)
  EXECUTE FUNCTION sc_private.tg_metricas();

-- Indicadores do caso resolvido: o gravado na resolução atual; se não houver, o mesmo cálculo na hora.
CREATE OR REPLACE FUNCTION sc_private.metricas_do_caso(c public.sala_crise_casos)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN c.resolvido_em IS NULL THEN NULL ELSE coalesce(
    (SELECT to_jsonb(m) - 'caso_id' || jsonb_build_object('previa', false) FROM sala_crise_metricas m WHERE m.caso_id = c.id AND m.resolvido_em = c.resolvido_em),
    sc_private.metricas_calcular(c)) END
$function$;

-- Para a tela do caso: gravado se resolvido; prévia calculada agora se ainda em aberto. Mesmo acesso do detalhe do caso.
CREATE OR REPLACE FUNCTION sc_private.caso_metricas(_caso uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c sala_crise_casos;
BEGIN
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF NOT sc_private.pode_ver(_caso, auth.uid()) THEN RAISE EXCEPTION 'sem_permissao: Você não tem acesso ao detalhe deste caso.'; END IF;
  RETURN coalesce(sc_private.metricas_do_caso(c), sc_private.metricas_calcular(c));
END $function$;
CREATE OR REPLACE FUNCTION public.sala_crise_caso_metricas(_caso uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT sc_private.caso_metricas(_caso) $$;

-- Para a aba Indicadores: casos abertos no período (com os indicadores gravados) e o que está em aberto hoje. Só moderação e gestão.
CREATE OR REPLACE FUNCTION sc_private.indicador_json(c public.sala_crise_casos)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object('id', c.id, 'protocolo', c.protocolo, 'status', c.status, 'gravidade', c.gravidade, 'bu', c.bu,
    'tipo', (SELECT nome FROM sala_crise_tipos WHERE id = c.tipo_id),
    'cliente', coalesce((SELECT name FROM crm_contacts WHERE id = c.contact_id), c.nome),
    'responsavel_id', c.responsavel_id, 'responsavel', (SELECT full_name FROM profiles WHERE id = c.responsavel_id), 'responsavel_bu', c.responsavel_bu,
    'causa_raiz', c.causa_raiz, 'satisfeito', c.satisfeito, 'desfecho', c.desfecho,
    'created_at', c.created_at, 'delegado_em', c.delegado_em, 'resolvido_em', c.resolvido_em, 'encerrado_em', c.encerrado_em,
    'reaberturas', (SELECT count(*) FROM sala_crise_eventos e WHERE e.caso_id = c.id AND e.evento = 'status'
        AND e.de IN ('resolvido','encerrado') AND e.para NOT IN ('resolvido','encerrado','mesclado'))::int,
    'metricas', sc_private.metricas_do_caso(c))
$function$;
CREATE OR REPLACE FUNCTION sc_private.indicadores_casos(_de date, _ate date)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid := auth.uid();
BEGIN
  IF NOT (sc_private.eh_mod(u) OR sc_private.eh_gestor(u)) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN jsonb_build_object(
    'casos', coalesce((SELECT jsonb_agg(sc_private.indicador_json(c) ORDER BY c.created_at DESC) FROM sala_crise_casos c
        WHERE c.status <> 'mesclado' AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate), '[]'),
    'backlog', coalesce((SELECT jsonb_agg(sc_private.indicador_json(c) ORDER BY c.created_at) FROM sala_crise_casos c
        WHERE c.status NOT IN ('resolvido','encerrado','mesclado')), '[]'));
END $function$;
CREATE OR REPLACE FUNCTION public.sala_crise_indicadores_casos(_de date, _ate date) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT sc_private.indicadores_casos(_de, _ate) $$;

REVOKE ALL ON FUNCTION sc_private.metricas_calcular(public.sala_crise_casos), sc_private.metricas_gravar(public.sala_crise_casos, text), sc_private.tg_metricas(),
  sc_private.metricas_do_caso(public.sala_crise_casos), sc_private.indicador_json(public.sala_crise_casos) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION sc_private.caso_metricas(uuid), sc_private.indicadores_casos(date, date), public.sala_crise_caso_metricas(uuid), public.sala_crise_indicadores_casos(date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION sc_private.caso_metricas(uuid), sc_private.indicadores_casos(date, date), public.sala_crise_caso_metricas(uuid), public.sala_crise_indicadores_casos(date, date) TO authenticated;

-- Carga dos casos já resolvidos ou encerrados: só preenche a tabela nova, a partir do caso e do histórico.
INSERT INTO public.sala_crise_metricas(caso_id, min_delegacao, min_primeira_tratativa, min_solucao, min_pausado, dentro_sla_delegacao, dentro_sla_solucao,
    sla_delegacao_horas, sla_solucao_horas, reaberturas, interacoes, resolvido_em, origem)
SELECT c.id, (m->>'min_delegacao')::int, (m->>'min_primeira_tratativa')::int, (m->>'min_solucao')::int, (m->>'min_pausado')::int,
    (m->>'dentro_sla_delegacao')::boolean, (m->>'dentro_sla_solucao')::boolean, c.sla_delegacao_horas, c.sla_solucao_horas,
    (m->>'reaberturas')::int, (m->>'interacoes')::int, c.resolvido_em, 'backfill'
FROM public.sala_crise_casos c CROSS JOIN LATERAL (SELECT sc_private.metricas_calcular(c) m) x
WHERE c.resolvido_em IS NOT NULL AND c.status IN ('resolvido','encerrado')
ON CONFLICT (caso_id) DO NOTHING;