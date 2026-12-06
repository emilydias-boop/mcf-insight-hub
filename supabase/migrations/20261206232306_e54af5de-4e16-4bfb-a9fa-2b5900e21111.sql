DO $$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('hc_private.credito_alertas()'::regprocedure);
  d := replace(d, 'WHERE cc.status=''cancelado'';', 'WHERE cc.status=''cancelado'' AND ct.id IS NOT NULL;');
  IF position('AND ct.id IS NOT NULL;' in d)=0 THEN RAISE EXCEPTION 'nao substituido'; END IF;
  EXECUTE d;
END $$;