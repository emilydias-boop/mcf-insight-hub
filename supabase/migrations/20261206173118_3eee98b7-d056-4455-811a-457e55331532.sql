
GRANT USAGE ON SCHEMA hc_private TO authenticated;

CREATE OR REPLACE FUNCTION hc_private.pode_ler_credito()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR public.has_role(auth.uid(),'coordenador')
      OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND 'credito' = ANY(p.squad));
$$;
REVOKE ALL ON FUNCTION hc_private.pode_ler_credito() FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.pode_ler_credito() TO authenticated, service_role;

DROP POLICY "Gestão e BU Crédito leem OS HARVEY" ON public.harvey_credito_os;
DROP POLICY "Gestão e BU Crédito leem eventos HARVEY" ON public.harvey_credito_eventos;
CREATE POLICY "Gestão e BU Crédito leem OS HARVEY" ON public.harvey_credito_os FOR SELECT TO authenticated
  USING ((SELECT hc_private.pode_ler_credito()));
CREATE POLICY "Gestão e BU Crédito leem eventos HARVEY" ON public.harvey_credito_eventos FOR SELECT TO authenticated
  USING ((SELECT hc_private.pode_ler_credito()));
DROP FUNCTION public.harvey_pode_ler_credito();

CREATE OR REPLACE FUNCTION hc_private.reprocessar(_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _p record; _m jsonb; _res int := 0; _tot int := 0;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Apenas admin pode reprocessar'; END IF;
  FOR _p IN SELECT * FROM harvey_sync_pendencias WHERE status='aberta' AND (_id IS NULL OR id=_id) LOOP
    _tot := _tot + 1;
    _m := hc_private.casar_contato(_p.cpf, _p.harvey_cliente_id, _p.email);
    IF _m ? 'contact_id' THEN
      UPDATE harvey_credito_os SET contact_id = (_m->>'contact_id')::uuid, updated_at = now() WHERE harvey_os_id = _p.harvey_os_id AND contact_id IS NULL;
      UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now(), tentativas=tentativas+1 WHERE id=_p.id;
      _res := _res + 1;
    ELSE
      UPDATE harvey_sync_pendencias SET motivo=_m->>'motivo', candidatos=_m->'candidatos', tentativas=tentativas+1 WHERE id=_p.id;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('analisadas',_tot,'resolvidas',_res);
END $$;
REVOKE ALL ON FUNCTION hc_private.reprocessar(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.reprocessar(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.harvey_credito_reprocessar(_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$ SELECT hc_private.reprocessar(_id) $$;
REVOKE ALL ON FUNCTION public.harvey_credito_reprocessar(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.harvey_credito_reprocessar(uuid) TO authenticated, service_role;
