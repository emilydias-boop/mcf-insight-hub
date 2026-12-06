ALTER FUNCTION public.cliente_360_extra(uuid) SET SCHEMA hc_private;
CREATE FUNCTION public.cliente_360_extra(_contact_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public' AS $$ SELECT hc_private.cliente_360_extra(_contact_id) $$;
REVOKE ALL ON FUNCTION public.cliente_360_extra(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cliente_360_extra(uuid) TO authenticated;