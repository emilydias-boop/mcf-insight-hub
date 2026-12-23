-- Sala de crise: avisos de andamento e de conclusão para quem abriu a reclamação (usuário logado).
-- Só acrescenta colunas, gatilhos e rotinas novas; delegação e encerramento por reembolso pago seguem como estão.
ALTER TABLE public.sala_crise_casos
  ADD COLUMN IF NOT EXISTS aviso_andamento_desde timestamptz,
  ADD COLUMN IF NOT EXISTS autor_ciente_andamento_em timestamptz,
  ADD COLUMN IF NOT EXISTS aviso_conclusao_desde timestamptz,
  ADD COLUMN IF NOT EXISTS autor_ciente_conclusao_em timestamptz;
-- Marca, na gravação, a tratativa registrada pelo responsável (as notas da moderação ficam de fora do aviso).
ALTER TABLE public.sala_crise_interacoes ADD COLUMN IF NOT EXISTS aviso_autor boolean NOT NULL DEFAULT false;

-- Tratativa do responsável: marca a interação, abre o aviso de andamento (se ainda não havia) e sinaliza quem abriu.
CREATE OR REPLACE FUNCTION sc_private.tg_interacao_aviso_autor()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c record;
BEGIN
  NEW.aviso_autor := false;
  BEGIN
    SELECT autor_id, responsavel_id, status INTO c FROM sala_crise_casos WHERE id = NEW.caso_id;
    IF FOUND AND c.autor_id IS NOT NULL AND NEW.autor_id IS NOT NULL AND NEW.autor_id = c.responsavel_id
       AND NEW.autor_id <> c.autor_id AND c.status <> 'mesclado' THEN
      NEW.aviso_autor := true;
      UPDATE sala_crise_casos SET aviso_andamento_desde = coalesce(NEW.created_at, now()) WHERE id = NEW.caso_id AND aviso_andamento_desde IS NULL;
      INSERT INTO sala_crise_alerta_sinais(user_id, caso_id) VALUES (c.autor_id, NEW.caso_id);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NEW.aviso_autor := false;
    RAISE WARNING 'sala_crise aviso de andamento: % (caso %)', SQLERRM, NEW.caso_id;
  END;
  RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS sala_crise_interacoes_aviso_autor ON public.sala_crise_interacoes;
CREATE TRIGGER sala_crise_interacoes_aviso_autor BEFORE INSERT ON public.sala_crise_interacoes
  FOR EACH ROW EXECUTE FUNCTION sc_private.tg_interacao_aviso_autor();

-- Mudança de status: andamento (em tratativa, aguardando cliente, reaberto) e conclusão (resolvido, encerrado).
-- Quem abriu não é avisado do que ele mesmo fez; formulário público (sem autor) e caso mesclado não geram aviso.
-- Encerramento por reembolso pago continua com o aviso próprio que já existia.
CREATE OR REPLACE FUNCTION sc_private.tg_aviso_autor()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE u uuid := auth.uid();
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  IF NEW.status = 'mesclado' OR NEW.autor_id IS NULL THEN
    NEW.aviso_andamento_desde := NULL; NEW.aviso_conclusao_desde := NULL;
    RETURN NEW;
  END IF;
  IF NEW.status IN ('resolvido','encerrado') THEN
    IF NEW.encerrado_por_reembolso_id IS NULL AND u IS DISTINCT FROM NEW.autor_id THEN NEW.aviso_conclusao_desde := now(); END IF;
    RETURN NEW;
  END IF;
  IF OLD.status IN ('resolvido','encerrado') THEN NEW.aviso_conclusao_desde := NULL; END IF;
  IF u IS DISTINCT FROM NEW.autor_id AND (NEW.status IN ('em_tratativa','aguardando_cliente','reaberto') OR OLD.status IN ('resolvido','encerrado')) THEN
    NEW.aviso_andamento_desde := coalesce(NEW.aviso_andamento_desde, now());
  END IF;
  RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS sala_crise_casos_aviso_autor ON public.sala_crise_casos;
CREATE TRIGGER sala_crise_casos_aviso_autor BEFORE UPDATE ON public.sala_crise_casos
  FOR EACH ROW EXECUTE FUNCTION sc_private.tg_aviso_autor();

-- Sinal em tempo real para quem abriu (sem dado do cliente), na mesma tabela de sinais.
CREATE OR REPLACE FUNCTION sc_private.tg_aviso_autor_sinal()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO sala_crise_alerta_sinais(user_id, caso_id) VALUES (NEW.autor_id, NEW.id);
  RETURN NULL;
END $function$;
DROP TRIGGER IF EXISTS sala_crise_casos_aviso_autor_sinal ON public.sala_crise_casos;
CREATE TRIGGER sala_crise_casos_aviso_autor_sinal AFTER UPDATE ON public.sala_crise_casos
  FOR EACH ROW WHEN (NEW.autor_id IS NOT NULL AND (NEW.aviso_andamento_desde IS DISTINCT FROM OLD.aviso_andamento_desde
    OR NEW.aviso_conclusao_desde IS DISTINCT FROM OLD.aviso_conclusao_desde
    OR NEW.autor_ciente_andamento_em IS DISTINCT FROM OLD.autor_ciente_andamento_em
    OR NEW.autor_ciente_conclusao_em IS DISTINCT FROM OLD.autor_ciente_conclusao_em))
  EXECUTE FUNCTION sc_private.tg_aviso_autor_sinal();

-- Andamentos ainda sem ciência de quem abriu, do mais recente para o mais antigo: tratativas do responsável e mudanças de status.
CREATE OR REPLACE FUNCTION sc_private.aviso_andamento_itens(c public.sala_crise_casos)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN c.aviso_andamento_desde IS NULL OR c.autor_id IS NULL THEN '[]'::jsonb ELSE coalesce((
    SELECT jsonb_agg(x.j ORDER BY x.quando DESC, x.ord DESC) FROM (
      SELECT i.created_at AS quando, 1 AS ord, jsonb_build_object('quando', i.created_at,
          'por', (SELECT full_name FROM profiles WHERE id = i.autor_id), 'tipo', i.tipo, 'texto', i.texto) AS j
      FROM sala_crise_interacoes i
      WHERE i.caso_id = c.id AND i.aviso_autor AND i.created_at >= c.aviso_andamento_desde
      UNION ALL
      SELECT e.created_at, 0, jsonb_build_object('quando', e.created_at,
          'por', (SELECT full_name FROM profiles WHERE id = e.autor_id), 'tipo', 'status', 'de', e.de, 'para', e.para)
      FROM sala_crise_eventos e
      WHERE e.caso_id = c.id AND e.evento = 'status' AND e.created_at >= c.aviso_andamento_desde AND e.autor_id IS DISTINCT FROM c.autor_id
        AND (e.para IN ('em_tratativa','aguardando_cliente','reaberto') OR (e.de IN ('resolvido','encerrado') AND e.para NOT IN ('resolvido','encerrado','mesclado')))
    ) x), '[]'::jsonb) END
$function$;

-- Conclusão ainda sem ciência de quem abriu (um aviso só, mesmo que o caso tenha sido resolvido e depois encerrado).
CREATE OR REPLACE FUNCTION sc_private.aviso_conclusao_pendente(c public.sala_crise_casos)
 RETURNS boolean LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
  SELECT c.autor_id IS NOT NULL AND c.status IN ('resolvido','encerrado') AND c.encerrado_por_reembolso_id IS NULL
    AND c.aviso_conclusao_desde IS NOT NULL
    AND (c.autor_ciente_conclusao_em IS NULL OR c.autor_ciente_conclusao_em < c.aviso_conclusao_desde)
$function$;

-- Avisos de quem abriu: delegação e encerramento por reembolso (como antes) + andamento e conclusão.
CREATE OR REPLACE FUNCTION sc_private.meus_avisos_abertura()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT coalesce(jsonb_agg(x.j ORDER BY x.ord DESC NULLS LAST), '[]'::jsonb) FROM (
    SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,
        'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',c.bu,'created_at',c.created_at,
        'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
        'responsavel_desde',c.responsavel_desde,'redelegado',coalesce(c.responsavel_desde > c.delegado_em, false),'tipo','delegacao') j, c.responsavel_desde ord
    FROM sala_crise_casos c
    WHERE auth.uid() IS NOT NULL AND c.autor_id = auth.uid() AND c.responsavel_id IS NOT NULL AND c.responsavel_id <> c.autor_id
      AND c.moderador_id IS DISTINCT FROM c.autor_id AND c.autor_ciente_delegacao_em IS NULL AND c.status <> 'mesclado'
    UNION ALL
    SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,
        'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',c.bu,'created_at',c.created_at,
        'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
        'responsavel_desde',c.responsavel_desde,'redelegado',false,'tipo','encerrado_reembolso','encerrado_em',c.encerrado_em), c.encerrado_em
    FROM sala_crise_casos c
    WHERE auth.uid() IS NOT NULL AND c.autor_id = auth.uid() AND c.encerrado_por_reembolso_id IS NOT NULL
      AND c.autor_ciente_encerramento_em IS NULL AND c.status IN ('resolvido','encerrado')
    UNION ALL
    -- Conclusão: leva junto os andamentos ainda não lidos do mesmo caso.
    SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,
        'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',c.bu,'created_at',c.created_at,
        'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
        'responsavel_desde',c.responsavel_desde,'redelegado',false,'tipo','conclusao','status',c.status,
        'concluido_em',CASE WHEN c.status='encerrado' THEN coalesce(c.encerrado_em, c.resolvido_em) ELSE c.resolvido_em END)
      || jsonb_build_object('resolvido_em',c.resolvido_em,'causa_raiz',c.causa_raiz,'causa_raiz_detalhe',c.causa_raiz_detalhe,'solucao',c.solucao,
        'satisfeito',c.satisfeito,'desfecho',c.desfecho,'min_solucao',(sc_private.metricas_do_caso(c)->>'min_solucao')::int,
        'pode_ver',sc_private.pode_ver(c.id, auth.uid()),'itens',sc_private.aviso_andamento_itens(c)), c.aviso_conclusao_desde
    FROM sala_crise_casos c
    WHERE auth.uid() IS NOT NULL AND c.autor_id = auth.uid() AND sc_private.aviso_conclusao_pendente(c)
    UNION ALL
    -- Andamento: um aviso por caso, com a lista do que ainda não foi lido.
    SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,
        'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',c.bu,'created_at',c.created_at,
        'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
        'responsavel_desde',c.responsavel_desde,'redelegado',false,'tipo','andamento','status',c.status,
        'pode_ver',sc_private.pode_ver(c.id, auth.uid()),'itens',it.itens), (it.itens->0->>'quando')::timestamptz
    FROM sala_crise_casos c CROSS JOIN LATERAL (SELECT sc_private.aviso_andamento_itens(c) AS itens) it
    WHERE auth.uid() IS NOT NULL AND c.autor_id = auth.uid() AND c.aviso_andamento_desde IS NOT NULL AND c.status <> 'mesclado'
      AND NOT sc_private.aviso_conclusao_pendente(c) AND jsonb_array_length(it.itens) > 0
  ) x
$function$;

-- Ciência do andamento: só quem abriu; cobre o que foi mostrado (até _ate). O que chegou depois continua pendente.
CREATE OR REPLACE FUNCTION sc_private.confirmar_ciencia_andamento(_caso uuid, _ate timestamptz)
 RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid := auth.uid(); c sala_crise_casos; v timestamptz := now(); v_n int; v_prox timestamptz;
BEGIN
  IF u IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso FOR UPDATE;
  IF NOT FOUND OR c.autor_id IS DISTINCT FROM u OR c.status = 'mesclado' THEN RETURN NULL; END IF;
  IF c.aviso_andamento_desde IS NULL THEN RETURN c.autor_ciente_andamento_em; END IF;
  SELECT count(*) FILTER (WHERE _ate IS NULL OR s.q <= _ate), min(s.q) FILTER (WHERE _ate IS NOT NULL AND s.q > _ate)
    INTO v_n, v_prox
  FROM (SELECT (x->>'quando')::timestamptz AS q FROM jsonb_array_elements(sc_private.aviso_andamento_itens(c)) x) s;
  UPDATE sala_crise_casos SET autor_ciente_andamento_em = v, aviso_andamento_desde = v_prox WHERE id = _caso;
  INSERT INTO sala_crise_eventos(caso_id, evento, de, para, detalhe, autor_id)
  VALUES (_caso, 'ciencia_andamento', (SELECT full_name FROM profiles WHERE id = u),
    v_n || CASE WHEN v_n = 1 THEN ' andamento' ELSE ' andamentos' END, jsonb_build_object('itens', v_n, 'ate', _ate), u);
  RETURN v;
END $function$;

-- Ciência da conclusão: só quem abriu; vale também para os andamentos mostrados no mesmo aviso.
CREATE OR REPLACE FUNCTION sc_private.confirmar_ciencia_conclusao(_caso uuid)
 RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid := auth.uid(); c sala_crise_casos; v timestamptz := now(); v_n int;
BEGIN
  IF u IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso FOR UPDATE;
  IF NOT FOUND OR c.autor_id IS DISTINCT FROM u OR c.aviso_conclusao_desde IS NULL OR c.status NOT IN ('resolvido','encerrado') THEN RETURN NULL; END IF;
  IF c.autor_ciente_conclusao_em >= c.aviso_conclusao_desde THEN RETURN c.autor_ciente_conclusao_em; END IF;
  v_n := jsonb_array_length(sc_private.aviso_andamento_itens(c));
  UPDATE sala_crise_casos SET autor_ciente_conclusao_em = v,
    autor_ciente_andamento_em = CASE WHEN aviso_andamento_desde IS NOT NULL THEN v ELSE autor_ciente_andamento_em END,
    aviso_andamento_desde = NULL
  WHERE id = _caso;
  INSERT INTO sala_crise_eventos(caso_id, evento, de, para, detalhe, autor_id)
  VALUES (_caso, 'ciencia_conclusao', (SELECT full_name FROM profiles WHERE id = u),
    CASE c.status WHEN 'encerrado' THEN 'Encerrado' ELSE 'Resolvido' END, jsonb_build_object('status', c.status, 'andamentos', v_n), u);
  RETURN v;
END $function$;

CREATE OR REPLACE FUNCTION public.sala_crise_confirmar_ciencia_andamento(_caso uuid, _ate timestamptz)
 RETURNS timestamptz LANGUAGE sql SET search_path TO 'public'
AS $function$ SELECT sc_private.confirmar_ciencia_andamento(_caso, _ate) $function$;
CREATE OR REPLACE FUNCTION public.sala_crise_confirmar_ciencia_conclusao(_caso uuid)
 RETURNS timestamptz LANGUAGE sql SET search_path TO 'public'
AS $function$ SELECT sc_private.confirmar_ciencia_conclusao(_caso) $function$;

REVOKE ALL ON FUNCTION sc_private.tg_interacao_aviso_autor(), sc_private.tg_aviso_autor(), sc_private.tg_aviso_autor_sinal(),
  sc_private.aviso_andamento_itens(public.sala_crise_casos), sc_private.aviso_conclusao_pendente(public.sala_crise_casos) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION sc_private.confirmar_ciencia_andamento(uuid, timestamptz), sc_private.confirmar_ciencia_conclusao(uuid),
  public.sala_crise_confirmar_ciencia_andamento(uuid, timestamptz), public.sala_crise_confirmar_ciencia_conclusao(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION sc_private.confirmar_ciencia_andamento(uuid, timestamptz), sc_private.confirmar_ciencia_conclusao(uuid),
  public.sala_crise_confirmar_ciencia_andamento(uuid, timestamptz), public.sala_crise_confirmar_ciencia_conclusao(uuid) TO authenticated;