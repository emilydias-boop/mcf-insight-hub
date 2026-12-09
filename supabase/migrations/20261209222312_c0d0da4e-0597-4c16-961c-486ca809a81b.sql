-- Sala de crise: alerta persistente para o responsável do caso (estágios guardados no caso, trilha em sala_crise_eventos).

ALTER TABLE public.sala_crise_casos
  ADD COLUMN IF NOT EXISTS responsavel_desde timestamptz,
  ADD COLUMN IF NOT EXISTS visualizado_pelo_responsavel_em timestamptz,
  ADD COLUMN IF NOT EXISTS primeira_tratativa_em timestamptz;
CREATE INDEX IF NOT EXISTS sala_crise_casos_alerta_idx ON public.sala_crise_casos (responsavel_id)
  WHERE responsavel_id IS NOT NULL AND status NOT IN ('resolvido','encerrado','mesclado');

-- Casos já delegados: desde quando estão com o responsável atual e a primeira tratativa que ele já registrou.
UPDATE public.sala_crise_casos c SET
  responsavel_desde = coalesce((SELECT max(e.created_at) FROM public.sala_crise_eventos e WHERE e.caso_id = c.id AND e.evento = 'delegacao'), c.delegado_em, c.created_at)
 WHERE c.responsavel_id IS NOT NULL AND c.responsavel_desde IS NULL;
UPDATE public.sala_crise_casos c SET primeira_tratativa_em = t.em, visualizado_pelo_responsavel_em = t.em
  FROM (SELECT i.caso_id, min(i.created_at) em FROM public.sala_crise_interacoes i JOIN public.sala_crise_casos x ON x.id = i.caso_id
         WHERE i.autor_id = x.responsavel_id AND i.created_at >= x.responsavel_desde AND i.texto NOT LIKE 'Redelegação: %' GROUP BY i.caso_id) t
 WHERE t.caso_id = c.id AND c.primeira_tratativa_em IS NULL;

-- Sinal de atualização do alerta: uma linha por mudança, lida só pelo próprio usuário (é o que o tempo real entrega; não carrega dados do cliente).
CREATE TABLE IF NOT EXISTS public.sala_crise_alerta_sinais (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  caso_id uuid NOT NULL REFERENCES public.sala_crise_casos(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sala_crise_alerta_sinais_user_idx ON public.sala_crise_alerta_sinais (user_id, created_at);
CREATE INDEX IF NOT EXISTS sala_crise_alerta_sinais_caso_idx ON public.sala_crise_alerta_sinais (caso_id);
GRANT SELECT ON public.sala_crise_alerta_sinais TO authenticated;
GRANT ALL ON public.sala_crise_alerta_sinais TO service_role;
ALTER TABLE public.sala_crise_alerta_sinais ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sinal do alerta: só o próprio usuário" ON public.sala_crise_alerta_sinais FOR SELECT TO authenticated USING (user_id = auth.uid());
ALTER PUBLICATION supabase_realtime ADD TABLE public.sala_crise_alerta_sinais;

-- Troca de responsável reinicia o alerta no estágio 1 para o novo responsável.
CREATE OR REPLACE FUNCTION sc_private.tg_alerta_estagio() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.responsavel_id IS NOT NULL THEN NEW.responsavel_desde := coalesce(NEW.responsavel_desde, now()); END IF;
    RETURN NEW;
  END IF;
  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id THEN
    NEW.responsavel_desde := CASE WHEN NEW.responsavel_id IS NULL THEN NULL ELSE now() END;
    NEW.visualizado_pelo_responsavel_em := NULL;
    NEW.primeira_tratativa_em := NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sala_crise_casos_alerta_estagio ON public.sala_crise_casos;
CREATE TRIGGER sala_crise_casos_alerta_estagio BEFORE INSERT OR UPDATE ON public.sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_alerta_estagio();

-- Avisa (em tempo real) o responsável atual e o anterior sempre que o estágio do alerta pode ter mudado.
CREATE OR REPLACE FUNCTION sc_private.tg_alerta_sinal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.responsavel_id IS NOT NULL THEN INSERT INTO sala_crise_alerta_sinais(user_id, caso_id) VALUES (NEW.responsavel_id, NEW.id); END IF;
    RETURN NULL;
  END IF;
  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.visualizado_pelo_responsavel_em IS DISTINCT FROM OLD.visualizado_pelo_responsavel_em
     OR NEW.primeira_tratativa_em IS DISTINCT FROM OLD.primeira_tratativa_em THEN
    DELETE FROM sala_crise_alerta_sinais WHERE user_id IN (NEW.responsavel_id, OLD.responsavel_id) AND created_at < now() - interval '2 days';
    INSERT INTO sala_crise_alerta_sinais(user_id, caso_id)
    SELECT DISTINCT x, NEW.id FROM unnest(ARRAY[NEW.responsavel_id, OLD.responsavel_id]) x WHERE x IS NOT NULL;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS sala_crise_casos_alerta_sinal ON public.sala_crise_casos;
CREATE TRIGGER sala_crise_casos_alerta_sinal AFTER INSERT OR UPDATE ON public.sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_alerta_sinal();
REVOKE ALL ON FUNCTION sc_private.tg_alerta_estagio(), sc_private.tg_alerta_sinal() FROM public, anon, authenticated;

-- Primeira abertura do caso pelo responsável: grava a data no caso e um evento na trilha. Quem não é o responsável não altera nada.
CREATE OR REPLACE FUNCTION sc_private.marcar_visualizado(_caso uuid) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); c sala_crise_casos; v timestamptz := now();
BEGIN
  IF u IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso FOR UPDATE;
  IF NOT FOUND OR c.responsavel_id IS DISTINCT FROM u THEN RETURN NULL; END IF;
  IF c.visualizado_pelo_responsavel_em IS NOT NULL THEN RETURN c.visualizado_pelo_responsavel_em; END IF;
  IF c.status IN ('resolvido','encerrado','mesclado') THEN RETURN NULL; END IF;
  UPDATE sala_crise_casos SET visualizado_pelo_responsavel_em = v WHERE id = _caso;
  INSERT INTO sala_crise_eventos(caso_id, evento, para, autor_id) VALUES (_caso, 'visualizado', (SELECT full_name FROM profiles WHERE id = u), u);
  RETURN v;
END $$;

-- Interação: a primeira registrada pelo responsável atual marca o início da tratativa (e a visualização, se ainda não havia).
CREATE OR REPLACE FUNCTION sc_private.interagir(_caso uuid, _tipo text, _texto text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v uuid; u uuid := auth.uid(); c sala_crise_casos;
BEGIN
  IF NOT sc_private.pode_tratar(_caso, u) THEN RAISE EXCEPTION 'Só o responsável ou a moderação registram interações'; END IF;
  IF coalesce(trim(_texto),'')='' THEN RAISE EXCEPTION 'Escreva a interação'; END IF;
  INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,_tipo,left(trim(_texto),4000),u) RETURNING id INTO v;
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso FOR UPDATE;
  IF c.responsavel_id = u AND c.primeira_tratativa_em IS NULL AND c.status NOT IN ('resolvido','encerrado','mesclado') THEN
    UPDATE sala_crise_casos SET primeira_tratativa_em = now(), visualizado_pelo_responsavel_em = coalesce(visualizado_pelo_responsavel_em, now()) WHERE id = _caso;
    IF c.visualizado_pelo_responsavel_em IS NULL THEN
      INSERT INTO sala_crise_eventos(caso_id, evento, para, autor_id) VALUES (_caso, 'visualizado', (SELECT full_name FROM profiles WHERE id = u), u);
    END IF;
    INSERT INTO sala_crise_eventos(caso_id, evento, para, autor_id) VALUES (_caso, 'tratativa_iniciada', (SELECT full_name FROM profiles WHERE id = u), u);
  END IF;
  RETURN v;
END $function$;

-- Pendências de alerta do usuário logado: só casos delegados a ele e ainda sem solução.
CREATE OR REPLACE FUNCTION sc_private.meus_alertas() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'protocolo',c.protocolo,
      'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',coalesce(c.bu, c.responsavel_bu),
      'gravidade',c.gravidade,'status',c.status,'created_at',c.created_at,'delegado_em',c.delegado_em,'resolvido_em',c.resolvido_em,
      'responsavel_id',c.responsavel_id,'responsavel_desde',c.responsavel_desde,
      'visualizado_pelo_responsavel_em',c.visualizado_pelo_responsavel_em,'primeira_tratativa_em',c.primeira_tratativa_em)
    ORDER BY c.responsavel_desde DESC NULLS LAST), '[]'::jsonb)
  FROM sala_crise_casos c
  WHERE auth.uid() IS NOT NULL AND c.responsavel_id = auth.uid() AND c.status NOT IN ('resolvido','encerrado','mesclado')
$$;

-- Lista e detalhe passam a trazer os marcos do estágio (para o indicador da moderação).
CREATE OR REPLACE FUNCTION sc_private.caso_json(c sala_crise_casos, u uuid)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,'status',c.status,'gravidade',c.gravidade,'bu',c.bu,'produto',c.produto,
    'tipo',(SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id),'tipo_id',c.tipo_id,'canal',c.canal,'nome',c.nome,'contact_id',c.contact_id,
    'cliente',(SELECT name FROM crm_contacts WHERE id=c.contact_id),'sem_vinculo',c.contact_id IS NULL,
    'responsavel_id',c.responsavel_id,'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
    'autor',(SELECT full_name FROM profiles WHERE id=c.autor_id),'created_at',c.created_at,'delegado_em',c.delegado_em,
    'prazo_delegacao',c.prazo_delegacao,'prazo_solucao',c.prazo_solucao,'pausado_desde',c.pausado_desde,'sla_pausado_segundos',c.sla_pausado_segundos,
    'sla_delegacao_horas',c.sla_delegacao_horas,'sla_solucao_horas',c.sla_solucao_horas,
    'resolvido_em',c.resolvido_em,'encerrado_em',c.encerrado_em,'mesclado_em',(SELECT protocolo FROM sala_crise_casos WHERE id=c.mesclado_em_id),
    'pode_ver',sc_private.pode_ver(c.id,u),'pode_tratar',sc_private.pode_tratar(c.id,u))
  || jsonb_build_object('responsavel_desde',c.responsavel_desde,'visualizado_pelo_responsavel_em',c.visualizado_pelo_responsavel_em,'primeira_tratativa_em',c.primeira_tratativa_em)
$function$;

CREATE OR REPLACE FUNCTION public.sala_crise_meus_alertas() RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT sc_private.meus_alertas() $$;
CREATE OR REPLACE FUNCTION public.sala_crise_marcar_visualizado(_caso uuid) RETURNS timestamptz LANGUAGE sql SET search_path = public AS $$ SELECT sc_private.marcar_visualizado(_caso) $$;
REVOKE ALL ON FUNCTION sc_private.meus_alertas(), sc_private.marcar_visualizado(uuid), public.sala_crise_meus_alertas(), public.sala_crise_marcar_visualizado(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION sc_private.meus_alertas(), sc_private.marcar_visualizado(uuid), public.sala_crise_meus_alertas(), public.sala_crise_marcar_visualizado(uuid) TO authenticated;