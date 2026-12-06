CREATE SCHEMA IF NOT EXISTS crm_private;
REVOKE ALL ON SCHEMA crm_private FROM public, anon;
GRANT USAGE ON SCHEMA crm_private TO authenticated, service_role;
ALTER FUNCTION public.crm_owner_opcoes(uuid) SET SCHEMA crm_private;
REVOKE EXECUTE ON FUNCTION crm_private.crm_owner_opcoes(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION crm_private.crm_owner_opcoes(uuid) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.crm_owner_opcoes(_origin_id uuid)
RETURNS TABLE(id uuid, email text, full_name text, role text, tipo text, fora_da_bu boolean, bus text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT * FROM crm_private.crm_owner_opcoes(_origin_id)
$$;
REVOKE EXECUTE ON FUNCTION public.crm_owner_opcoes(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_owner_opcoes(uuid) TO authenticated, service_role;