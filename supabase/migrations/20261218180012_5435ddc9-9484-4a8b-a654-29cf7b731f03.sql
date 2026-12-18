-- Bloqueio individual de acesso: telas e dados para colaboradores restritos.
-- Aditivo: quem não tem linha em user_access_restrictions mantém exatamente o acesso de hoje.

create table if not exists public.user_access_restrictions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  blocked_resources text[] not null default '{}',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_access_restrictions is 'Ambientes bloqueados para um colaborador específico. Lista vazia ou sem linha = sem bloqueio.';

grant select on public.user_access_restrictions to authenticated;
grant all on public.user_access_restrictions to service_role;

alter table public.user_access_restrictions enable row level security;

create policy "Usuario le a propria restricao"
on public.user_access_restrictions for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "Admin insere restricao"
on public.user_access_restrictions for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admin atualiza restricao"
on public.user_access_restrictions for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admin remove restricao"
on public.user_access_restrictions for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.user_resource_blocked(_resource text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_access_restrictions r
    where r.user_id = (select auth.uid())
      and _resource = any (r.blocked_resources)
  );
$$;

comment on function public.user_resource_blocked(text) is 'True quando o colaborador logado tem o ambiente bloqueado individualmente.';

revoke execute on function public.user_resource_blocked(text) from public, anon;
grant execute on function public.user_resource_blocked(text) to authenticated, service_role;

-- Dados de cliente: CRM

drop policy "Authenticated can view crm_deals" on public.crm_deals;
create policy "Authenticated can view crm_deals"
on public.crm_deals for select to authenticated
using (not public.user_resource_blocked('crm'));

drop policy "Authenticated users can view contacts" on public.crm_contacts;
create policy "Authenticated users can view contacts"
on public.crm_contacts for select to authenticated
using (not public.user_resource_blocked('crm'));

-- Dados de cliente: consórcio

drop policy "Authenticated users can manage proposals" on public.consorcio_proposals;
create policy "Authenticated users can manage proposals"
on public.consorcio_proposals for all to authenticated
using (not public.user_resource_blocked('crm'))
with check (not public.user_resource_blocked('crm'));

drop policy "Usuários autenticados podem ler créditos" on public.consorcio_creditos;
create policy "Usuários autenticados podem ler créditos"
on public.consorcio_creditos for select to authenticated
using (not public.user_resource_blocked('crm'));

drop policy "Users can view all attendee notes" on public.attendee_notes;
create policy "Users can view all attendee notes"
on public.attendee_notes for select to authenticated
using (not public.user_resource_blocked('crm'));

-- Financeiro

drop policy "Viewers can view transactions" on public.transactions;
create policy "Viewers can view transactions"
on public.transactions for select to authenticated
using (not public.user_resource_blocked('financeiro'));