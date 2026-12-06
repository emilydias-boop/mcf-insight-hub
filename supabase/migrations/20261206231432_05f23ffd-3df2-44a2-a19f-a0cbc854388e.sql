DO $$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('hc_private.credito_painel(date,date,text,uuid,text)'::regprocedure);
  d := replace(d, 'WHERE x.deal_id::text=f.deal_id::text AND x.user_id::text=f.g::text', 'WHERE x.deal_id=f.deal_id::text AND x.user_id=f.g');
  d := replace(d, 'WHERE lower(h.customer_email)=b.em AND', 'WHERE lower(btrim(h.customer_email))=b.em AND');
  d := replace(d, 'EXISTS (SELECT 1 FROM consortium_cards cc WHERE f.em<>'''' AND lower(trim(cc.email))=f.em AND coalesce(cc.status,'''')<>''cancelado'') carta',
                  '(f.em <> '''' AND f.em = ANY (SELECT lower(btrim(cc.email)) FROM consortium_cards cc WHERE coalesce(cc.status,'''')<>''cancelado'' AND cc.email IS NOT NULL)) carta');
  IF position('x.deal_id=f.deal_id::text' in d)=0 OR position('lower(btrim(h.customer_email))' in d)=0 OR position('= ANY (SELECT lower(btrim(cc.email))' in d)=0 THEN RAISE EXCEPTION 'trecho nao substituido'; END IF;
  EXECUTE d;
END $$;