DO $$
DECLARE v text;
BEGIN
  SELECT pg_get_functiondef('harvey_private.lote(uuid,uuid,integer)'::regprocedure) INTO v;
  IF position('SELECT c.id, c.status, e.payload_hash, e.ultimo_envio_em, e.encerrado_em' IN v) = 0 OR
     position('IF ex.filtro_card_ids IS NOT NULL OR r.payload_hash IS DISTINCT FROM it->>''hash'' THEN' IN v) = 0 THEN
    RAISE EXCEPTION 'Trecho esperado do lote HARVEY não encontrado';
  END IF;
  v := replace(v, 'SELECT c.id, c.status, e.payload_hash, e.ultimo_envio_em, e.encerrado_em',
    'SELECT c.id, c.status, e.payload_hash, e.ultimo_envio_em, e.encerrado_em, e.ultimo_erro');
  v := replace(v, 'IF ex.filtro_card_ids IS NOT NULL OR r.payload_hash IS DISTINCT FROM it->>''hash'' THEN',
    'IF ex.filtro_card_ids IS NOT NULL OR r.ultimo_erro IS NOT NULL OR r.payload_hash IS DISTINCT FROM it->>''hash'' THEN');
  EXECUTE v;
END $$;