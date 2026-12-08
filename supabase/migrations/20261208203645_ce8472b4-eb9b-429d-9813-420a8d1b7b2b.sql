alter function ceo_private.valida_periodo(date, date) set search_path = public;
alter function ceo_private.turno(timestamptz) set search_path = public;
alter function ceo_private.horas_uteis(timestamptz, timestamptz) set search_path = public;
alter function ceo_private.prazo_util(timestamptz, numeric) set search_path = public;
alter function ceo_private.produto_codigo(text) set search_path = public;
alter function ceo_private.origens_bu(text) set search_path = public;
alter function ceo_private.ev_agenda(text, timestamptz, timestamptz, text[]) set search_path = public;
alter function ceo_private.extras_incorporador(date, date) set search_path = public;

-- Incorporador: mesma leitura, com "contratos sem R1" só em períodos de até 93 dias (régua oficial é lenta no ano)
create or replace function ceo_private.ev_bu_incorporador(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable set search_path = public as $$
  select * from ceo_private.ev_agenda('incorporador', p_lo, p_hi, p_m)
  union all
  select case when ce.refunded_at is null then 'contrato' else 'contrato_reembolsado' end,
         ce.contract_paid_at, true, ce.closer_id::text, coalesce(ce.closer_name, 'Sem closer'),
         coalesce(ce.segment, 'Sem ICP'),
         'negocio'::text, ce.deal_id::text, coalesce(nullif(btrim(ce.lead_name), ''), 'Sem nome'),
         'SDR ' || coalesce(ce.sdr_name, '—') || ' · venda em ' || to_char(ce.eff_date, 'DD/MM/YY')
           || case when ce.refunded_at is not null then ' · reembolsado em ' || to_char(ce.refunded_at at time zone 'America/Sao_Paulo', 'DD/MM/YY') else '' end,
         null::numeric, coalesce(ce.deal_id::text, ce.attendee_id::text),
         jsonb_build_object('sdr', ce.sdr_name, 'sdr_id', ce.sdr_id, 'fonte', ce.fonte, 'data_venda', ce.eff_date)
  from public.caucoes_efetivas(p_ini, p_fim, 'incorporador') ce
  where (p_m is null or p_m && array['contrato', 'contrato_reembolsado'])
  union all
  select 'contrato_sem_r1'::text, o.sale_date, true, null::text, 'Sem R1 (outside)'::text, null::text,
         'transacao'::text, o.transaction_id::text, coalesce(nullif(btrim(o.customer_name), ''), 'Sem nome'),
         coalesce(o.product_name, '') || ' · ' || coalesce(o.source, ''),
         o.net_value, coalesce(lower(btrim(o.customer_email)), o.transaction_id::text),
         jsonb_build_object('deal_id', o.linked_deal_id)
  from public.caucoes_orfas(p_ini, p_fim) o
  where (p_fim - p_ini) <= 92 and (p_m is null or 'contrato_sem_r1' = any(p_m))
  union all
  select case when coalesce(v.installment_number, 1) > 1 then 'produto_parcela'
              when v.sale_status = 'refunded' then 'produto_reembolsado' else 'produto' end,
         v.sale_date, true, c.id::text, coalesce(c.name, 'Sem vínculo com reunião'),
         ceo_private.produto_codigo(v.product_name),
         'transacao'::text, v.id::text, coalesce(nullif(btrim(v.customer_name), ''), 'Sem nome'),
         v.product_name || case when coalesce(v.installment_number, 1) > 1 then ' · parcela ' || v.installment_number else '' end || ' · ' || coalesce(v.source, ''),
         v.net_value, coalesce(v.email_norm, v.id::text),
         jsonb_build_object('parcela', v.installment_number, 'status', v.sale_status)
  from public.vw_vendas_base v
  left join public.meeting_slot_attendees la on la.id = v.linked_attendee_id
  left join public.meeting_slots ls on ls.id = la.meeting_slot_id
  left join public.closers c on c.id = ls.closer_id
  where (p_m is null or p_m && array['produto', 'produto_reembolsado', 'produto_parcela'])
    and v.sale_date >= p_lo and v.sale_date < p_hi
    and ceo_private.produto_codigo(v.product_name) is not null
  union all
  select case when d.replicated_from_deal_id is not null then 'lead_replicado'
              when exists (select 1 from public.crm_deals o
                           where o.contact_id = d.contact_id and o.id <> d.id and o.created_at < d.created_at
                             and o.merged_into_deal_id is null
                             and o.origin_id in (select ceo_private.origens_bu('incorporador'))) then 'lead_recompra'
              else 'lead' end,
         d.created_at, true, d.owner_profile_id::text, coalesce(po.full_name, 'Sem responsável'),
         coalesce(og.display_name, og.name),
         'negocio'::text, d.id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         coalesce(og.display_name, og.name, '') || case when d.utm_source is not null then ' · ' || d.utm_source else '' end,
         null::numeric, coalesce(d.contact_id::text, d.id::text),
         jsonb_build_object('fonte', d.data_source, 'utm_source', d.utm_source, 'utm_campaign', d.utm_campaign)
  from public.crm_deals d
  left join public.profiles po on po.id = d.owner_profile_id
  left join public.crm_origins og on og.id = d.origin_id
  where (p_m is null or p_m && array['lead', 'lead_recompra', 'lead_replicado'])
    and d.origin_id in (select ceo_private.origens_bu('incorporador'))
    and d.merged_into_deal_id is null and coalesce(d.is_archived, false) = false
    and d.created_at >= p_lo and d.created_at < p_hi
$$;

-- ---------- Consórcio ----------
create or replace function ceo_private.ev_bu_consorcio(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable set search_path = public as $$
  with enc as materialized (
    select da.created_at, da.user_id, da.deal_id as deal_origem, da.metadata->>'deal_destino_id' as deal_destino
    from public.deal_activities da
    where da.activity_type = 'encaminhamento_bu' and da.metadata->>'bu' = 'consorcio'
  )
  select * from ceo_private.ev_agenda('consorcio', p_lo, p_hi, p_m)
  union all
  -- R1 agendadas de clientes encaminhados pelo Pós-Venda, creditadas ao GR que encaminhou
  select 'agendada_pos_venda'::text, coalesce(a.booked_at, a.created_at), true, e.user_id::text,
         coalesce(pg.full_name, 'GR não identificado'), null::text,
         'negocio'::text, a.deal_id::text, coalesce(nullif(btrim(a.attendee_name), ''), 'Sem nome'),
         'R1 em ' || to_char(ms.scheduled_at at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') || ' · agendado por ' || coalesce(pb.full_name, '—') || ' · closer ' || coalesce(c.name, '—'),
         null::numeric, coalesce(a.deal_id::text, a.id::text), jsonb_build_object('status', a.status)
  from public.meeting_slot_attendees a
  join public.meeting_slots ms on ms.id = a.meeting_slot_id
  join public.closers c on c.id = ms.closer_id
  join lateral (select e0.user_id from enc e0 where e0.deal_destino = a.deal_id::text order by e0.created_at desc limit 1) e on true
  left join public.profiles pg on pg.id = e.user_id
  left join public.profiles pb on pb.id = a.booked_by
  where (p_m is null or 'agendada_pos_venda' = any(p_m))
    and ms.meeting_type = 'r1' and c.bu = 'consorcio'
    and coalesce(a.is_partner, false) = false and coalesce(a.status, '') <> 'cancelled'
    and coalesce(a.is_reschedule, false) = false
    and coalesce(a.booked_at, a.created_at) >= p_lo and coalesce(a.booked_at, a.created_at) < p_hi
  union all
  -- cartas contratadas (sem canceladas e sem revertidas); a hora vem do aceite da proposta, quando existe
  select 'carta'::text,
         coalesce(pa.aceite_at, ((cc.data_contratacao::timestamp + interval '12 hours') at time zone 'America/Sao_Paulo')),
         pa.aceite_at is not null,
         lower(nullif(btrim(cc.vendedor_name), '')), coalesce(nullif(btrim(cc.vendedor_name), ''), 'Sem vendedor'),
         coalesce(nullif(btrim(cc.tipo_produto), ''), 'Sem tipo'),
         'carta'::text, cc.id::text,
         coalesce(nullif(btrim(cc.nome_completo), ''), nullif(btrim(cc.razao_social), ''), 'Sem nome'),
         'Grupo ' || coalesce(cc.grupo, '—') || ' · cota ' || coalesce(cc.cota, '—') || ' · contratada em ' || to_char(cc.data_contratacao, 'DD/MM/YY') || ' · ' || coalesce(cc.status, ''),
         cc.valor_credito,
         coalesce(nullif(regexp_replace(coalesce(cc.cpf, ''), '\D', '', 'g'), ''), nullif(regexp_replace(coalesce(cc.cnpj, ''), '\D', '', 'g'), ''), cc.id::text),
         jsonb_build_object('status', cc.status, 'origem', cc.origem)
  from public.consortium_cards cc
  left join lateral (
    select p.aceite_at from public.consorcio_proposals p
    where p.aceite_at is not null
      and (p.consortium_card_id = cc.id
           or exists (select 1 from public.consorcio_proposal_cartas k where k.proposal_id = p.id and k.consortium_card_id = cc.id))
    order by p.aceite_at desc limit 1
  ) pa on true
  where (p_m is null or 'carta' = any(p_m))
    and cc.data_contratacao between p_ini and p_fim
    and coalesce(cc.status, '') <> 'cancelado' and cc.revertida_em is null
    and coalesce(cc.tipo_registro, 'contratacao') = 'contratacao'
  union all
  -- propostas aceitas ("consórcio vendido"), mesma âncora da Visão Diária
  select case when q.via_gr then x.m else 'venda' end,
         coalesce(p.aceite_at, ((coalesce(p.aceite_date, p.proposal_date)::timestamp + interval '12 hours') at time zone 'America/Sao_Paulo')),
         p.aceite_at is not null,
         case when x.m = 'venda_encaminhada' then e.user_id::text else coalesce(p.aceite_by, p.created_by)::text end,
         case when x.m = 'venda_encaminhada' then coalesce(pg.full_name, 'GR não identificado') else coalesce(pp.full_name, 'Sem responsável') end,
         case when e.user_id is not null then 'Encaminhado pelo Pós-Venda' else 'Comercial' end,
         'negocio'::text, p.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         coalesce(kk.n, p.qtd_cartas, 1) || ' carta(s) · ' || coalesce(p.tipo_produto, '—')
           || case when e.user_id is not null then ' · encaminhado por ' || coalesce(pg.full_name, '—') else '' end
           || ' · fechado por ' || coalesce(pp.full_name, '—'),
         coalesce(kk.credito, p.valor_credito),
         coalesce(p.deal_id::text, p.id::text),
         jsonb_build_object('cartas', coalesce(kk.n, p.qtd_cartas, 1), 'proposta_id', p.id)
  from public.consorcio_proposals p
  left join public.crm_deals d on d.id = p.deal_id
  left join public.profiles pp on pp.id = coalesce(p.aceite_by, p.created_by)
  left join lateral (select count(*) n, sum(k.valor_credito) credito from public.consorcio_proposal_cartas k where k.proposal_id = p.id having count(*) > 0) kk on true
  left join lateral (select e0.user_id from enc e0 where e0.deal_destino = p.deal_id::text order by e0.created_at desc limit 1) e on true
  left join public.profiles pg on pg.id = e.user_id
  cross join (values ('venda'), ('venda_encaminhada')) x(m)
  cross join lateral (select (x.m = 'venda_encaminhada') as via_gr) q
  where (p_m is null or p_m && array['venda', 'venda_encaminhada'])
    and (x.m = 'venda' or e.user_id is not null)
    and p.status = 'aceita' and p.deleted_at is null and coalesce(p.carta_excluida, false) = false
    and coalesce(p.aceite_date, (p.aceite_at at time zone 'America/Sao_Paulo')::date, p.proposal_date) between p_ini and p_fim
  union all
  -- encaminhamentos Pós-Venda → Consórcio
  select 'encaminhamento'::text, e.created_at, true, e.user_id::text, coalesce(pg.full_name, 'GR não identificado'), null::text,
         'negocio'::text, e.deal_destino, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Encaminhado pelo Pós-Venda', null::numeric, coalesce(d.contact_id::text, e.deal_destino),
         jsonb_build_object('deal_origem', e.deal_origem)
  from enc e
  left join public.crm_deals d on d.id::text = e.deal_destino
  left join public.profiles pg on pg.id = e.user_id
  where (p_m is null or 'encaminhamento' = any(p_m))
    and e.created_at >= p_lo and e.created_at < p_hi
$$;

-- Adimplência agora (mesma regra da fila de cobrança: parcela do cliente vencida e não paga, cota não cancelada)
create or replace function ceo_private.adimplencia_agora() returns jsonb
language sql stable set search_path = public as $$
  with z as (
    select c.id,
           coalesce(nullif(regexp_replace(coalesce(c.cpf, ''), '\D', '', 'g'), ''), nullif(regexp_replace(coalesce(c.cnpj, ''), '\D', '', 'g'), ''), c.id::text) doc,
           coalesce(v.n, 0) n, coalesce(v.valor, 0) valor
    from public.consortium_cards c
    left join lateral (
      select count(*) n, sum(i.valor_parcela) valor from public.consortium_installments i
      where i.card_id = c.id and i.tipo = 'cliente' and i.status is distinct from 'pago' and i.data_pagamento is null
        and i.data_vencimento < (now() at time zone 'America/Sao_Paulo')::date
    ) v on true
    where coalesce(c.status, '') <> 'cancelado' and coalesce(c.tipo_registro, 'contratacao') = 'contratacao'
  )
  select jsonb_build_object(
    'dia', (now() at time zone 'America/Sao_Paulo')::date,
    'cotas', count(*), 'cotas_inadimplentes', count(*) filter (where n > 0),
    'clientes', count(distinct doc), 'clientes_inadimplentes', count(distinct doc) filter (where n > 0),
    'valor_em_atraso', round(coalesce(sum(valor), 0), 2))
  from z
$$;

create table public.ceo_consorcio_adimplencia_diaria (
  dia date primary key,
  cotas integer not null,
  cotas_inadimplentes integer not null,
  clientes integer not null,
  clientes_inadimplentes integer not null,
  valor_em_atraso numeric not null default 0,
  gerado_em timestamptz not null default now()
);
grant select on public.ceo_consorcio_adimplencia_diaria to authenticated;
grant all on public.ceo_consorcio_adimplencia_diaria to service_role;
alter table public.ceo_consorcio_adimplencia_diaria enable row level security;
create policy "Admins leem a foto diária de adimplência" on public.ceo_consorcio_adimplencia_diaria
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function ceo_private.adimplencia_foto() returns void
language plpgsql security definer set search_path = public as $$
declare a jsonb := ceo_private.adimplencia_agora();
begin
  insert into public.ceo_consorcio_adimplencia_diaria (dia, cotas, cotas_inadimplentes, clientes, clientes_inadimplentes, valor_em_atraso, gerado_em)
  values ((a->>'dia')::date, (a->>'cotas')::int, (a->>'cotas_inadimplentes')::int, (a->>'clientes')::int, (a->>'clientes_inadimplentes')::int, (a->>'valor_em_atraso')::numeric, now())
  on conflict (dia) do update set cotas = excluded.cotas, cotas_inadimplentes = excluded.cotas_inadimplentes, clientes = excluded.clientes,
    clientes_inadimplentes = excluded.clientes_inadimplentes, valor_em_atraso = excluded.valor_em_atraso, gerado_em = excluded.gerado_em;
end $$;

create or replace function ceo_private.extras_consorcio(p_ini date, p_fim date) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'adimplencia', ceo_private.adimplencia_agora(),
    'adimplencia_fim_periodo', (select to_jsonb(f) from public.ceo_consorcio_adimplencia_diaria f where f.dia <= p_fim order by f.dia desc limit 1),
    'adimplencia_serie', coalesce((select jsonb_agg(to_jsonb(f) order by f.dia) from
        (select * from public.ceo_consorcio_adimplencia_diaria s where s.dia between p_ini and p_fim order by s.dia desc limit 370) f), '[]'::jsonb),
    'adimplencia_desde', (select min(dia) from public.ceo_consorcio_adimplencia_diaria))
$$;

select ceo_private.adimplencia_foto();
select cron.schedule('ceo-adimplencia-diaria', '20 9 * * *', $$select ceo_private.adimplencia_foto()$$);

revoke all on all functions in schema ceo_private from public, anon, authenticated;
grant execute on function ceo_private.bu_resumo(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_ranking(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_registros(text, date, date, text, text, text, text, int, int) to authenticated, service_role;