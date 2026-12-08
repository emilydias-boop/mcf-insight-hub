CREATE OR REPLACE FUNCTION hc_private.reprocessar(_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _p public.harvey_sync_pendencias; _m jsonb; _res int := 0; _tot int := 0;
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão para reprocessar'; END IF;
  FOR _p IN SELECT * FROM harvey_sync_pendencias WHERE status='aberta' AND (_id IS NULL OR id=_id) LOOP
    _tot := _tot + 1;
    _m := hc_private.casar_contato(_p.cpf, _p.harvey_cliente_id, _p.email);
    IF _m ? 'contact_id' THEN
      PERFORM hc_private.aplicar_contato(_p, (_m->>'contact_id')::uuid, _m->>'via', NULL);
      _res := _res + 1;
    ELSE
      UPDATE harvey_sync_pendencias SET motivo=_m->>'motivo', candidatos=_m->'candidatos', tentativas=tentativas+1 WHERE id=_p.id;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('analisadas',_tot,'resolvidas',_res);
END $function$;