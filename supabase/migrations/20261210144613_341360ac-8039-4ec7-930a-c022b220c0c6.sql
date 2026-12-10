-- Sala de crise: aviso no menu para quem modera enquanto houver reclamação sem delegação.
-- Só um número sai do banco; o tempo real reaproveita os sinais por usuário (sala_crise_casos continua fora do Realtime).

-- Um sinal para cada moderador/admin (os mesmos de sc_private.eh_mod). Sem dados do cliente.
CREATE OR REPLACE FUNCTION sc_private.sinalizar_moderadores(_caso uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM sala_crise_alerta_sinais s WHERE s.created_at < now() - interval '2 days'
     AND s.user_id IN (SELECT r.user_id FROM user_roles r WHERE r.role::text IN ('admin','moderador_sala_crise'));
  INSERT INTO sala_crise_alerta_sinais(user_id, caso_id)
  SELECT DISTINCT r.user_id, _caso FROM user_roles r WHERE r.user_id IS NOT NULL AND r.role::text IN ('admin','moderador_sala_crise');
END $$;

CREATE OR REPLACE FUNCTION sc_private.tg_alerta_sinal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_autor uuid; v_antes boolean; v_agora boolean;
BEGIN
  v_agora := NEW.responsavel_id IS NULL AND NEW.status NOT IN ('resolvido','encerrado','mesclado');
  IF TG_OP = 'INSERT' THEN
    IF NEW.responsavel_id IS NOT NULL THEN INSERT INTO sala_crise_alerta_sinais(user_id, caso_id) VALUES (NEW.responsavel_id, NEW.id); END IF;
    IF v_agora THEN PERFORM sc_private.sinalizar_moderadores(NEW.id); END IF;
    RETURN NULL;
  END IF;
  v_antes := OLD.responsavel_id IS NULL AND OLD.status NOT IN ('resolvido','encerrado','mesclado');
  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id OR NEW.autor_ciente_delegacao_em IS DISTINCT FROM OLD.autor_ciente_delegacao_em THEN v_autor := NEW.autor_id; END IF;
  IF v_autor IS NOT NULL OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.visualizado_pelo_responsavel_em IS DISTINCT FROM OLD.visualizado_pelo_responsavel_em
     OR NEW.primeira_tratativa_em IS DISTINCT FROM OLD.primeira_tratativa_em THEN
    DELETE FROM sala_crise_alerta_sinais WHERE user_id IN (NEW.responsavel_id, OLD.responsavel_id, v_autor) AND created_at < now() - interval '2 days';
    INSERT INTO sala_crise_alerta_sinais(user_id, caso_id)
    SELECT DISTINCT x, NEW.id FROM unnest(ARRAY[NEW.responsavel_id, OLD.responsavel_id, v_autor]) x WHERE x IS NOT NULL;
  END IF;
  -- Entrou ou saiu da fila "sem delegação": avisa quem modera para o contador do menu atualizar.
  IF v_antes IS DISTINCT FROM v_agora THEN PERFORM sc_private.sinalizar_moderadores(NEW.id); END IF;
  RETURN NULL;
END $$;

-- Quantidade de reclamações em aberto sem responsável. NULL para quem não modera (a tela não mostra nada).
CREATE OR REPLACE FUNCTION sc_private.sem_delegacao_qtd() RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT sc_private.eh_mod(auth.uid()) THEN RETURN NULL; END IF;
  RETURN (SELECT count(*)::int FROM sala_crise_casos c WHERE c.responsavel_id IS NULL AND c.status NOT IN ('resolvido','encerrado','mesclado'));
END $$;

CREATE OR REPLACE FUNCTION public.sala_crise_sem_delegacao_qtd() RETURNS integer LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT sc_private.sem_delegacao_qtd() $$;

REVOKE ALL ON FUNCTION sc_private.sinalizar_moderadores(uuid), sc_private.tg_alerta_sinal() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION sc_private.sem_delegacao_qtd(), public.sala_crise_sem_delegacao_qtd() FROM public, anon;
GRANT EXECUTE ON FUNCTION sc_private.sem_delegacao_qtd(), public.sala_crise_sem_delegacao_qtd() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sala_crise_sem_delegacao_qtd() TO service_role;