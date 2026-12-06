DO $$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('hc_private.credito_painel(date,date,text,uuid,text)'::regprocedure);
  d := replace(d, 'GROUP BY coalesce(o.responsavel_nome,''sem analista'')) q', 'GROUP BY o.responsavel_nome) q');
  IF position('GROUP BY o.responsavel_nome) q' in d)=0 THEN RAISE EXCEPTION 'nao substituido'; END IF;
  EXECUTE d;
END $$;