ALTER FUNCTION public.consorcio_cobranca_acesso() SECURITY INVOKER;
CREATE SCHEMA IF NOT EXISTS consorcio_cobranca_private;
REVOKE ALL ON SCHEMA consorcio_cobranca_private FROM PUBLIC,anon;
GRANT USAGE ON SCHEMA consorcio_cobranca_private TO authenticated,service_role;
CREATE FUNCTION consorcio_cobranca_private.cobradores() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT p.id,p.full_name FROM public.profiles p WHERE public.consorcio_cobranca_acesso() AND public.has_role(p.id,'cobranca_consorcio') ORDER BY p.full_name; $$;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.cobradores() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION consorcio_cobranca_private.cobradores() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.consorcio_cobradores() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$ SELECT * FROM consorcio_cobranca_private.cobradores(); $$;
CREATE INDEX consorcio_cobranca_responsavel_pessoa ON public.consorcio_cobranca_responsavel(responsavel_id);