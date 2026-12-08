DO $mig$
DECLARE d text;
  a1 text := '_ids uuid[]; _pv uuid[]; _via text;';
  a2 text := '  IF coalesce(cardinality(_ids),0) = 1 THEN';
  blk text := $b$  IF coalesce(cardinality(_ids),0) > 1 AND _e IS NOT NULL THEN
    SELECT array_agg(c.id ORDER BY c.created_at, c.id) INTO _de FROM crm_contacts c
     WHERE c.id = ANY(_ids) AND c.merged_into_contact_id IS NULL AND lower(trim(c.email)) = _e;
    IF coalesce(cardinality(_de),0) >= 1 AND _de <@ (SELECT i.contact_ids FROM _c360_ident(_de[1]) i) THEN
      RETURN jsonb_build_object('contact_id', _de[1], 'via', 'desempate_email');
    END IF;
  END IF;
$b$;
BEGIN
  d := pg_get_functiondef('hc_private.casar_contato(text,text,text)'::regprocedure);
  IF position('desempate_email' in d) > 0 THEN RETURN; END IF;
  IF (length(d)-length(replace(d,a1,''))) <> length(a1) OR (length(d)-length(replace(d,a2,''))) <> length(a2) THEN
    RAISE EXCEPTION 'casar_contato: trecho esperado não encontrado; nada alterado';
  END IF;
  d := replace(d, a1, a1 || ' _de uuid[];');
  d := replace(d, a2, blk || a2);
  EXECUTE d;
END $mig$;