create or replace function public.user_resource_blocked(_resource text)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.user_access_restrictions r
    where r.user_id = (select auth.uid())
      and _resource = any (r.blocked_resources)
  );
$$;

comment on function public.user_resource_blocked(text) is 'True quando o colaborador logado tem o ambiente bloqueado individualmente. SECURITY INVOKER: lê apenas a própria linha da tabela de bloqueios.';

revoke execute on function public.user_resource_blocked(text) from public, anon;
grant execute on function public.user_resource_blocked(text) to authenticated, service_role;