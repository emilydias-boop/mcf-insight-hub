-- Execute each BEGIN/ROLLBACK block independently as an authorized database operator.
-- Real pending rows are used; the supplied requester is the existing admin Thobson.
-- Every assertion raises on failure. No test changes survive ROLLBACK.
BEGIN;
SET LOCAL request.jwt.claim.sub = 'a15cb111-8831-4146-892a-d61ca674628a';
DO $$
DECLARE p public.harvey_sync_pendencias; m jsonb; r jsonb; escolhido uuid; antes int; depois int; modo text;
BEGIN
  SELECT count(*) INTO antes FROM public.harvey_sync_pendencias WHERE status='aberta';
  FOR p IN SELECT * FROM public.harvey_sync_pendencias WHERE status='aberta' ORDER BY criada_em,id LOOP
    m := hc_private.casar_contato(p.cpf,p.harvey_cliente_id,p.email);
    IF m ? 'contact_id' THEN escolhido:=p.id; EXIT; END IF;
  END LOOP;
  IF escolhido IS NULL THEN RAISE EXCEPTION 'Teste sem pendência vinculável'; END IF;
  r := public.harvey_credito_reprocessar(escolhido);
  IF r <> jsonb_build_object('analisadas',1,'resolvidas',1) THEN RAISE EXCEPTION 'Resultado inesperado: %',r; END IF;
  SELECT vinculo_modo INTO modo FROM public.harvey_sync_pendencias WHERE id=escolhido AND status='resolvida' AND contato_vinculado=(m->>'contact_id')::uuid;
  IF NOT FOUND OR modo IS DISTINCT FROM m->>'via' THEN RAISE EXCEPTION 'Vínculo ou modo divergente'; END IF;
  SELECT count(*) INTO depois FROM public.harvey_sync_pendencias WHERE status='aberta';
  IF depois >= antes THEN RAISE EXCEPTION 'Contagem de abertas não reduziu'; END IF;
  PERFORM set_config('harvey.test_report',jsonb_build_object('teste','uma_vincula','resultado',r,'modo',modo,'abertas_antes',antes,'abertas_depois',depois)::text,true);
END $$;
SELECT current_setting('harvey.test_report')::jsonb AS resultado;
ROLLBACK;

BEGIN;
SET LOCAL request.jwt.claim.sub = 'a15cb111-8831-4146-892a-d61ca674628a';
DO $$
DECLARE p public.harvey_sync_pendencias; m jsonb; r jsonb; escolhido uuid; tentativa int; antes int; depois int;
BEGIN
  SELECT count(*) INTO antes FROM public.harvey_sync_pendencias WHERE status='aberta';
  FOR p IN SELECT * FROM public.harvey_sync_pendencias WHERE status='aberta' ORDER BY criada_em,id LOOP
    m := hc_private.casar_contato(p.cpf,p.harvey_cliente_id,p.email);
    IF NOT (m ? 'contact_id') THEN escolhido:=p.id; tentativa:=p.tentativas; EXIT; END IF;
  END LOOP;
  IF escolhido IS NULL THEN RAISE EXCEPTION 'Teste sem pendência não vinculável'; END IF;
  r := public.harvey_credito_reprocessar(escolhido);
  IF r <> jsonb_build_object('analisadas',1,'resolvidas',0) THEN RAISE EXCEPTION 'Resultado inesperado: %',r; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.harvey_sync_pendencias WHERE id=escolhido AND status='aberta' AND contato_vinculado IS NULL AND tentativas=tentativa+1 AND motivo IS NOT DISTINCT FROM m->>'motivo') THEN RAISE EXCEPTION 'Estado pendente divergente'; END IF;
  SELECT count(*) INTO depois FROM public.harvey_sync_pendencias WHERE status='aberta';
  IF depois <> antes THEN RAISE EXCEPTION 'Contagem mudou indevidamente'; END IF;
  PERFORM set_config('harvey.test_report',jsonb_build_object('teste','uma_continua_pendente','resultado',r,'motivo',m->>'motivo','abertas_antes',antes,'abertas_depois',depois)::text,true);
END $$;
SELECT current_setting('harvey.test_report')::jsonb AS resultado;
ROLLBACK;

BEGIN;
SET LOCAL request.jwt.claim.sub = 'a15cb111-8831-4146-892a-d61ca674628a';
DO $$
DECLARE r jsonb; antes int; depois int; resolvidas_antes int; resolvidas_depois int; faltantes int;
BEGIN
  SELECT count(*) FILTER(WHERE status='aberta'),count(*) FILTER(WHERE status='resolvida') INTO antes,resolvidas_antes FROM public.harvey_sync_pendencias;
  r := public.harvey_credito_reprocessar(NULL);
  SELECT count(*) FILTER(WHERE status='aberta'),count(*) FILTER(WHERE status='resolvida') INTO depois,resolvidas_depois FROM public.harvey_sync_pendencias;
  IF (r->>'analisadas')::int <> antes OR (r->>'resolvidas')::int <= 0 OR depois >= antes OR antes-depois <> resolvidas_depois-resolvidas_antes THEN RAISE EXCEPTION 'Contagens divergentes: %, %, %',r,antes,depois; END IF;
  IF EXISTS(SELECT 1 FROM public.harvey_sync_pendencias WHERE status='resolvida' AND resolvida_em>=transaction_timestamp() AND contato_vinculado IS NULL) THEN RAISE EXCEPTION 'Pendência resolvida sem contato'; END IF;
  SELECT count(*) INTO faltantes FROM public.harvey_sync_pendencias p WHERE p.status='aberta' AND hc_private.casar_contato(p.cpf,p.harvey_cliente_id,p.email) ? 'contact_id';
  IF faltantes <> 0 THEN RAISE EXCEPTION 'Restaram pendências vinculáveis: %',faltantes; END IF;
  PERFORM set_config('harvey.test_report',jsonb_build_object('teste','todas','resultado',r,'abertas_antes',antes,'abertas_depois',depois,'resolvidas_antes',resolvidas_antes,'resolvidas_depois',resolvidas_depois,'reducao_abertas',antes-depois,'restantes_vinculaveis',faltantes)::text,true);
END $$;
SELECT current_setting('harvey.test_report')::jsonb AS resultado;
ROLLBACK;
