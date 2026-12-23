CREATE OR REPLACE FUNCTION rl_private.pode_acessar()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.profiles p
       WHERE p.id = auth.uid()
         AND 'radar_leiloes' = ANY (coalesce(p.squad, '{}'::text[]))
         AND coalesce(p.access_status, 'ativo') NOT IN ('inativo', 'bloqueado', 'desativado')
    )
  );
$$;
REVOKE ALL ON FUNCTION rl_private.pode_acessar() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rl_private.pode_acessar() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.radar_leiloes_pode_acessar()
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT rl_private.pode_acessar();
$$;

CREATE OR REPLACE FUNCTION rl_private.marcar_visto(p_deal_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT rl_private.pode_acessar() THEN
    RAISE EXCEPTION 'Sem acesso à BU Radar de Leilões' USING ERRCODE = '42501';
  END IF;
  UPDATE public.crm_deals
     SET custom_fields = custom_fields #- '{radar,novo_pedido_em}'
   WHERE id = p_deal_id AND origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid
     AND custom_fields #> '{radar,novo_pedido_em}' IS NOT NULL;
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION rl_private.marcar_visto(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION rl_private.marcar_visto(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.radar_leiloes_marcar_visto(p_deal_id uuid)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  SELECT rl_private.marcar_visto(p_deal_id);
$$;