-- Sala de crise: aviso a quem abriu a reclamação quando ela é delegada ou redelegada (ciência guardada no caso, trilha em sala_crise_eventos).

ALTER TABLE public.sala_crise_casos ADD COLUMN IF NOT EXISTS autor_ciente_delegacao_em timestamptz;
CREATE INDEX IF NOT EXISTS sala_crise_casos_aviso_autor_idx ON public.sala_crise_casos (autor_id)
  WHERE autor_id IS NOT NULL AND responsavel_id IS NOT NULL AND autor_ciente_delegacao_em IS NULL;

-- Troca de responsável também reabre a ciência de quem abriu a reclamação.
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
    NEW.autor_ciente_delegacao_em := NULL;
  END IF;
  RETURN NEW;
END $$;

-- O sinal de tempo real passa a avisar também quem abriu a reclamação (delegação, redelegação e ciência).
CREATE OR REPLACE FUNCTION sc_private.tg_alerta_sinal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_autor uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.responsavel_id IS NOT NULL THEN INSERT INTO sala_crise_alerta_sinais(user_id, caso_id) VALUES (NEW.responsavel_id, NEW.id); END IF;
    RETURN NULL;
  END IF;
  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id OR NEW.autor_ciente_delegacao_em IS DISTINCT FROM OLD.autor_ciente_delegacao_em THEN v_autor := NEW.autor_id; END IF;
  IF v_autor IS NOT NULL OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.visualizado_pelo_responsavel_em IS DISTINCT FROM OLD.visualizado_pelo_responsavel_em
     OR NEW.primeira_tratativa_em IS DISTINCT FROM OLD.primeira_tratativa_em THEN
    DELETE FROM sala_crise_alerta_sinais WHERE user_id IN (NEW.responsavel_id, OLD.responsavel_id, v_autor) AND created_at < now() - interval '2 days';
    INSERT INTO sala_crise_alerta_sinais(user_id, caso_id)
    SELECT DISTINCT x, NEW.id FROM unnest(ARRAY[NEW.responsavel_id, OLD.responsavel_id, v_autor]) x WHERE x IS NOT NULL;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION sc_private.tg_alerta_estagio(), sc_private.tg_alerta_sinal() FROM public, anon, authenticated;

-- Avisos pendentes de quem abriu: reclamações dele já delegadas a outra pessoa, por outra pessoa, e ainda sem ciência.
-- Reclamações do formulário público não têm autor e nunca entram aqui.
CREATE OR REPLACE FUNCTION sc_private.meus_avisos_abertura() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'protocolo',c.protocolo,
      'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',c.bu,'created_at',c.created_at,
      'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
      'responsavel_desde',c.responsavel_desde,'redelegado',coalesce(c.responsavel_desde > c.delegado_em, false))
    ORDER BY c.responsavel_desde DESC NULLS LAST), '[]'::jsonb)
  FROM sala_crise_casos c
  WHERE auth.uid() IS NOT NULL AND c.autor_id = auth.uid() AND c.responsavel_id IS NOT NULL AND c.responsavel_id <> c.autor_id
    AND c.moderador_id IS DISTINCT FROM c.autor_id AND c.autor_ciente_delegacao_em IS NULL AND c.status <> 'mesclado'
$$;

-- Ciência de quem abriu: grava a data no caso e um evento na trilha, uma única vez por delegação. Quem não abriu a reclamação não altera nada.
CREATE OR REPLACE FUNCTION sc_private.confirmar_ciencia_delegacao(_caso uuid) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); c sala_crise_casos; v timestamptz := now();
BEGIN
  IF u IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso FOR UPDATE;
  IF NOT FOUND OR c.autor_id IS DISTINCT FROM u OR c.responsavel_id IS NULL THEN RETURN NULL; END IF;
  IF c.autor_ciente_delegacao_em IS NOT NULL THEN RETURN c.autor_ciente_delegacao_em; END IF;
  UPDATE sala_crise_casos SET autor_ciente_delegacao_em = v WHERE id = _caso;
  INSERT INTO sala_crise_eventos(caso_id, evento, de, para, autor_id)
  VALUES (_caso, 'ciencia_autor', (SELECT full_name FROM profiles WHERE id = u), (SELECT full_name FROM profiles WHERE id = c.responsavel_id), u);
  RETURN v;
END $$;

CREATE OR REPLACE FUNCTION public.sala_crise_meus_avisos_abertura() RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT sc_private.meus_avisos_abertura() $$;
CREATE OR REPLACE FUNCTION public.sala_crise_confirmar_ciencia(_caso uuid) RETURNS timestamptz LANGUAGE sql SET search_path = public AS $$ SELECT sc_private.confirmar_ciencia_delegacao(_caso) $$;
REVOKE ALL ON FUNCTION sc_private.meus_avisos_abertura(), sc_private.confirmar_ciencia_delegacao(uuid), public.sala_crise_meus_avisos_abertura(), public.sala_crise_confirmar_ciencia(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION sc_private.meus_avisos_abertura(), sc_private.confirmar_ciencia_delegacao(uuid), public.sala_crise_meus_avisos_abertura(), public.sala_crise_confirmar_ciencia(uuid) TO authenticated;