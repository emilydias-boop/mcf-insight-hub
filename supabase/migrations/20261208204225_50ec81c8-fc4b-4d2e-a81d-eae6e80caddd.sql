create table public.ceo_ranking_pesos (
  chave text primary key,
  pontos numeric not null default 0,
  descricao text not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid
);
grant select, update on public.ceo_ranking_pesos to authenticated;
grant all on public.ceo_ranking_pesos to service_role;
alter table public.ceo_ranking_pesos enable row level security;
create policy "Admins leem os pesos do ranking" on public.ceo_ranking_pesos
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins alteram os pesos do ranking" on public.ceo_ranking_pesos
  for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin') and pontos >= 0);

insert into public.ceo_ranking_pesos (chave, pontos, descricao) values
  ('contrato', 1, 'Contrato pago (A000)'),
  ('produto_final', 3, 'Produto final (A001 a A009, R001, R003, R005, R009)');

create or replace function ceo_private.rk_pesos_carimbo() returns trigger
language plpgsql set search_path = public as $$
begin
  new.chave := old.chave;
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end $$;
create trigger ceo_ranking_pesos_carimbo before update on public.ceo_ranking_pesos
  for each row execute function ceo_private.rk_pesos_carimbo();

-- uma linha por venda que pontua
create or replace function ceo_private.rk_vendas(p_ini date, p_fim date)
returns table(tipo text, ts timestamptz, cliente text, produto text, valor numeric, registro_tipo text, registro_id text,
              sdr_id uuid, closer_key text, closer_nome text, closer_bu text, regra text)
language plpgsql stable set search_path = public as $$
declare
  lo timestamptz := (p_ini::timestamp at time zone 'America/Sao_Paulo');
  hi timestamptz := ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo');
  ids uuid[]; atr jsonb;
begin
  select array_agg(v.id) into ids from public.vw_vendas_base v
  where v.sale_date >= lo and v.sale_date < hi and v.sale_status = 'completed'
    and coalesce(v.installment_number, 1) = 1 and ceo_private.produto_codigo(v.product_name) is not null;
  atr := case when ids is null then '[]'::jsonb else public.atribuicao_closer_vendas(ids, null) end;
  return query
    select 'contrato'::text, ce.contract_paid_at, coalesce(nullif(btrim(ce.lead_name), ''), 'Sem nome'), 'A000 - Contrato'::text, null::numeric,
           'negocio'::text, ce.deal_id::text, ce.sdr_id,
           coalesce(lower(nullif(btrim(c.email), '')), ce.closer_id::text), ce.closer_name, ce.closer_bu, 'contrato'::text
    from public.caucoes_efetivas(p_ini, p_fim, null) ce
    left join public.closers c on c.id = ce.closer_id
    where ce.refunded_at is null
    union all
    select 'produto_final'::text, v.sale_date, coalesce(nullif(btrim(v.customer_name), ''), 'Sem nome'), v.product_name, v.net_value,
           'transacao'::text, v.id::text,
           case when k.ok then nullif(a.j->>'sdr_profile_id', '')::uuid end,
           case when k.ok then coalesce(lower(nullif(btrim(c.email), '')), a.j->>'closer_id') end,
           case when k.ok then a.j->>'closer_nome' end,
           case when k.ok then a.j->>'closer_bu' end,
           coalesce(a.j->>'regra', 'sem_reuniao')
    from public.vw_vendas_base v
    left join (select (j->>'transaction_id')::uuid tx, j from jsonb_array_elements(atr) j) a on a.tx = v.id
    left join public.closers c on c.id = nullif(a.j->>'closer_id', '')::uuid
    cross join lateral (select (a.j is not null and coalesce((a.j->>'is_outside')::boolean, false) = false) as ok) k
    where v.id = any(ids);
end $$;

-- cada venda vista pelo SDR e pelo closer, com a unidade de cada um
create or replace function ceo_private.rk_linhas(p_ini date, p_fim date)
returns table(papel text, pid text, pessoa text, bu text, tipo text, ts timestamptz, cliente text, produto text, valor numeric,
              registro_tipo text, registro_id text, regra text)
language sql stable set search_path = public as $$
  with v as materialized (select * from ceo_private.rk_vendas(p_ini, p_fim))
  select 'sdr'::text, coalesce(v.sdr_id::text, '-'),
         coalesce(pr.full_name, case when v.sdr_id is null then 'Sem atribuição' else 'Usuário removido' end),
         case when v.sdr_id is null then 'sem_atribuicao' else lower(coalesce(h.squad, sd.squad, pr.squad[1], 'sem_bu')) end,
         v.tipo, v.ts, v.cliente, v.produto, v.valor, v.registro_tipo, v.registro_id, v.regra
  from v
  left join public.profiles pr on pr.id = v.sdr_id
  left join lateral (select s.id, s.squad from public.sdr s where lower(btrim(s.email)) = lower(btrim(pr.email)) order by s.active desc nulls last limit 1) sd on true
  left join lateral (select hh.squad from public.sdr_squad_history hh
                     where hh.sdr_id = sd.id and hh.valid_from <= v.ts and coalesce(hh.valid_to, 'infinity'::timestamptz) > v.ts
                     order by hh.valid_from desc limit 1) h on true
  union all
  select 'closer'::text, coalesce(v.closer_key, '-'), coalesce(v.closer_nome, 'Sem atribuição'),
         case when v.closer_key is null then 'sem_atribuicao' else lower(coalesce(v.closer_bu, 'sem_bu')) end,
         v.tipo, v.ts, v.cliente, v.produto, v.valor, v.registro_tipo, v.registro_id, v.regra
  from v
$$;

create or replace function ceo_private.ranking(p_ini date, p_fim date)
returns table(papel text, bu text, pessoa_id text, pessoa text, contratos bigint, produtos bigint, pontos numeric,
              meses integer, meses_periodo integer, media numeric, tempo_menor boolean, inicio date, fim date)
language plpgsql stable security definer set search_path = public as $$
declare
  w_c numeric; w_p numeric;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  fim_ef date := least(p_fim, hoje);
  m_per integer;
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  select coalesce(max(x.pontos) filter (where x.chave = 'contrato'), 1), coalesce(max(x.pontos) filter (where x.chave = 'produto_final'), 3)
    into w_c, w_p from public.ceo_ranking_pesos x;
  m_per := greatest(1, ((extract(year from fim_ef) * 12 + extract(month from fim_ef)) - (extract(year from p_ini) * 12 + extract(month from p_ini)) + 1)::int);
  return query
  with l as materialized (select * from ceo_private.rk_linhas(p_ini, p_fim)),
  g as (
    select l.papel, l.bu, l.pid, max(l.pessoa) pessoa,
           count(*) filter (where l.tipo = 'contrato') contratos, count(*) filter (where l.tipo = 'produto_final') produtos
    from l group by 1, 2, 3
  ),
  sdr_t as (
    select p.pid,
           coalesce(e.data_admissao, a.mn) ini,
           coalesce(e.data_demissao, case when s.active is false then a.mx end) fim
    from (select distinct g.pid from g where g.papel = 'sdr' and g.pid <> '-') p
    left join public.profiles pr on pr.id::text = p.pid
    left join lateral (select em.data_admissao, em.data_demissao from public.employees em
                       where em.profile_id::text = p.pid or em.user_id::text = p.pid order by em.data_admissao nulls last limit 1) e on true
    left join lateral (select s0.active from public.sdr s0 where lower(btrim(s0.email)) = lower(btrim(pr.email)) order by s0.active desc nulls last limit 1) s on true
    left join lateral (select (min(coalesce(at.booked_at, at.created_at)) at time zone 'America/Sao_Paulo')::date mn,
                              (max(coalesce(at.booked_at, at.created_at)) at time zone 'America/Sao_Paulo')::date mx
                       from public.meeting_slot_attendees at where at.booked_by::text = p.pid) a on true
  ),
  clo_t as (
    select p.pid,
           coalesce(min(e.data_admissao), min(a.mn)) ini,
           coalesce(max(e.data_demissao), case when not coalesce(bool_or(c.is_active), false) then max(a.mx) end) fim
    from (select distinct g.pid from g where g.papel = 'closer' and g.pid <> '-') p
    left join public.closers c on lower(btrim(c.email)) = p.pid or c.id::text = p.pid
    left join public.employees e on e.id = c.employee_id
    left join lateral (select (min(ms.scheduled_at) at time zone 'America/Sao_Paulo')::date mn,
                              (max(ms.scheduled_at) at time zone 'America/Sao_Paulo')::date mx
                       from public.meeting_slots ms where ms.closer_id = c.id and ms.scheduled_at <= now()) a on true
    group by p.pid
  ),
  t as (select 'sdr'::text papel, sdr_t.pid, sdr_t.ini, sdr_t.fim from sdr_t union all select 'closer', clo_t.pid, clo_t.ini, clo_t.fim from clo_t),
  r as (
    select g.*, greatest(p_ini, coalesce(t.ini, p_ini)) a, least(fim_ef, coalesce(t.fim, fim_ef)) b
    from g left join t on t.papel = g.papel and t.pid = g.pid
  ),
  f as (
    select r.*, (r.contratos * w_c + r.produtos * w_p) pts,
           case when r.pid = '-' then null
                else greatest(1, ((extract(year from greatest(r.b, r.a)) * 12 + extract(month from greatest(r.b, r.a))) - (extract(year from r.a) * 12 + extract(month from r.a)) + 1)::int) end mm
    from r
  )
  select f.papel, f.bu, f.pid, f.pessoa, f.contratos, f.produtos, f.pts, f.mm, m_per,
         case when f.mm is null then null else round(f.pts / f.mm, 2) end,
         (f.mm is not null and f.mm < m_per),
         case when f.pid = '-' then null else f.a end, case when f.pid = '-' then null else greatest(f.b, f.a) end
  from f
  order by f.papel, f.bu, (case when f.mm is null then null else f.pts / f.mm end) desc nulls last, f.pts desc, f.pessoa;
end $$;

create or replace function ceo_private.ranking_vendas(p_ini date, p_fim date, p_papel text, p_pessoa text, p_bu text, p_limit int, p_offset int)
returns table(tipo text, ts timestamptz, cliente text, produto text, valor numeric, registro_tipo text, registro_id text, regra text, pontos numeric, total bigint)
language plpgsql stable security definer set search_path = public as $$
declare w_c numeric; w_p numeric;
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  select coalesce(max(x.pontos) filter (where x.chave = 'contrato'), 1), coalesce(max(x.pontos) filter (where x.chave = 'produto_final'), 3)
    into w_c, w_p from public.ceo_ranking_pesos x;
  return query
    select l.tipo, l.ts, l.cliente, l.produto, l.valor, l.registro_tipo, l.registro_id, l.regra,
           case l.tipo when 'contrato' then w_c else w_p end, count(*) over ()
    from ceo_private.rk_linhas(p_ini, p_fim) l
    where l.papel = p_papel and l.pid = p_pessoa and (p_bu is null or l.bu = p_bu)
    order by l.ts desc nulls last, l.registro_id
    limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end $$;

create or replace function public.ceo_ranking(p_ini date, p_fim date)
returns table(papel text, bu text, pessoa_id text, pessoa text, contratos bigint, produtos bigint, pontos numeric,
              meses integer, meses_periodo integer, media numeric, tempo_menor boolean, inicio date, fim date)
language sql stable set search_path = public as $$
  select * from ceo_private.ranking(p_ini, p_fim)
$$;

create or replace function public.ceo_ranking_vendas(p_ini date, p_fim date, p_papel text, p_pessoa text, p_bu text default null, p_limit int default 50, p_offset int default 0)
returns table(tipo text, ts timestamptz, cliente text, produto text, valor numeric, registro_tipo text, registro_id text, regra text, pontos numeric, total bigint)
language sql stable set search_path = public as $$
  select * from ceo_private.ranking_vendas(p_ini, p_fim, p_papel, p_pessoa, p_bu, p_limit, p_offset)
$$;

revoke all on all functions in schema ceo_private from public, anon, authenticated;
grant execute on function ceo_private.bu_resumo(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_ranking(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_registros(text, date, date, text, text, text, text, int, int) to authenticated, service_role;
grant execute on function ceo_private.pos_venda_fila() to authenticated, service_role;
grant execute on function ceo_private.credito_os_sla() to authenticated, service_role;
grant execute on function ceo_private.ranking(date, date) to authenticated, service_role;
grant execute on function ceo_private.ranking_vendas(date, date, text, text, text, int, int) to authenticated, service_role;
grant execute on function ceo_private.rk_pesos_carimbo() to authenticated, service_role;
revoke all on function public.ceo_ranking(date, date) from public, anon;
revoke all on function public.ceo_ranking_vendas(date, date, text, text, text, int, int) from public, anon;
grant execute on function public.ceo_ranking(date, date) to authenticated, service_role;
grant execute on function public.ceo_ranking_vendas(date, date, text, text, text, int, int) to authenticated, service_role;