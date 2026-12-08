create schema if not exists ceo_private;
revoke all on schema ceo_private from public;
grant usage on schema ceo_private to authenticated, service_role;

create type ceo_private.ev as (
  metrica text, ts timestamptz, tem_hora boolean, pessoa_id text, pessoa text, grupo text,
  registro_tipo text, registro_id text, titulo text, detalhe text, valor numeric, chave text, extra jsonb
);

-- ---------- regras comuns ----------
create or replace function ceo_private.assert_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Painel do CEO: acesso só para admin' using errcode = '42501';
  end if;
end $$;

create or replace function ceo_private.valida_periodo(p_ini date, p_fim date) returns void
language plpgsql immutable as $$
begin
  if p_ini is null or p_fim is null or p_fim < p_ini then raise exception 'Período inválido' using errcode = '22023'; end if;
  if p_fim - p_ini > 400 then raise exception 'Período máximo de 400 dias' using errcode = '22023'; end if;
end $$;

-- Turnos (decisão 2), horário de São Paulo
create or replace function ceo_private.turno(p_ts timestamptz) returns text
language sql stable as $$
  select case
    when p_ts is null then 'sem_horario'
    when extract(hour from p_ts at time zone 'America/Sao_Paulo') < 6 then 'madrugada'
    when extract(hour from p_ts at time zone 'America/Sao_Paulo') < 12 then 'manha'
    when extract(hour from p_ts at time zone 'America/Sao_Paulo') < 18 then 'tarde'
    else 'noite' end
$$;

-- Horas úteis (segunda a sexta, 24h por dia útil) entre dois instantes, horário de São Paulo
create or replace function ceo_private.horas_uteis(p_ini timestamptz, p_fim timestamptz) returns numeric
language sql stable as $$
  select case when p_ini is null or p_fim is null or p_fim <= p_ini then 0::numeric else coalesce((
    select round(sum(extract(epoch from (least(x.f, d + interval '1 day') - greatest(x.i, d))) / 3600.0)::numeric, 2)
    from (select p_ini at time zone 'America/Sao_Paulo' as i, p_fim at time zone 'America/Sao_Paulo' as f) x,
         generate_series(date_trunc('day', x.i), date_trunc('day', x.f), interval '1 day') d
    where extract(isodow from d) < 6 and least(x.f, d + interval '1 day') > greatest(x.i, d)
  ), 0::numeric) end
$$;

-- Instante em que vencem p_horas úteis contadas a partir de p_ini
create or replace function ceo_private.prazo_util(p_ini timestamptz, p_horas numeric) returns timestamptz
language plpgsql stable as $$
declare t timestamp; r numeric := p_horas; fimdia timestamp; disp numeric;
begin
  if p_ini is null or p_horas is null then return null; end if;
  t := p_ini at time zone 'America/Sao_Paulo';
  loop
    if extract(isodow from t) >= 6 then t := date_trunc('day', t) + interval '1 day'; continue; end if;
    fimdia := date_trunc('day', t) + interval '1 day';
    disp := extract(epoch from (fimdia - t)) / 3600.0;
    if disp >= r then return (t + make_interval(secs => (r * 3600)::double precision)) at time zone 'America/Sao_Paulo'; end if;
    r := r - disp; t := fimdia;
  end loop;
end $$;

-- Código do produto final (decisão 5). R013 fica fora.
create or replace function ceo_private.produto_codigo(p_nome text) returns text
language sql immutable as $$
  select case
    when btrim(p_nome) ~* '^A00[1-9]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^R00[1359]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^renova..o parceiro' then 'A006'
    else null end
$$;

create or replace function ceo_private.origens_bu(p_bu text) returns setof uuid
language sql stable as $$
  select m.entity_id from public.bu_origin_mapping m where m.bu = p_bu and m.entity_type = 'origin'
  union
  select o.id from public.crm_origins o join public.bu_origin_mapping m on m.entity_type = 'group' and m.entity_id = o.group_id where m.bu = p_bu
$$;

-- ---------- agenda R1 (Incorporador, Consórcio, Crédito) ----------
create or replace function ceo_private.ev_agenda(p_bu text, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable as $$
  with enc as materialized (
    select da.metadata->>'deal_destino_id' as deal_id, (array_agg(da.user_id order by da.created_at desc))[1] as gr_id
    from public.deal_activities da
    where da.activity_type = 'encaminhamento_bu' and da.metadata->>'bu' = p_bu
    group by 1
  )
  select 'agendada'::text, coalesce(a.booked_at, a.created_at), true, a.booked_by::text,
         coalesce(pb.full_name, 'Sem agendador identificado'),
         case when en.deal_id is not null then 'Encaminhado pelo Pós-Venda' else 'Agendamento direto' end,
         'negocio'::text, a.deal_id::text, coalesce(nullif(btrim(a.attendee_name), ''), 'Sem nome'),
         'R1 em ' || to_char(ms.scheduled_at at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') || ' · closer ' || coalesce(c.name, '—')
           || case when pg.full_name is not null then ' · encaminhado por ' || pg.full_name else '' end,
         null::numeric, coalesce(a.deal_id::text, a.id::text),
         jsonb_build_object('status', a.status, 'closer', c.name, 'gr', pg.full_name, 'gr_id', en.gr_id)
  from public.meeting_slot_attendees a
  join public.meeting_slots ms on ms.id = a.meeting_slot_id
  join public.closers c on c.id = ms.closer_id
  left join public.profiles pb on pb.id = a.booked_by
  left join enc en on en.deal_id = a.deal_id::text
  left join public.profiles pg on pg.id = en.gr_id
  where (p_m is null or 'agendada' = any(p_m))
    and ms.meeting_type = 'r1' and c.bu = p_bu
    and coalesce(a.is_partner, false) = false and coalesce(a.status, '') <> 'cancelled'
    and coalesce(a.is_reschedule, false) = false
    and coalesce(a.booked_at, a.created_at) >= p_lo and coalesce(a.booked_at, a.created_at) < p_hi
  union all
  select 'realizada'::text, ms.scheduled_at, true, c.id::text, coalesce(c.name, 'Sem closer'), null::text,
         'negocio'::text, a.deal_id::text, coalesce(nullif(btrim(a.attendee_name), ''), 'Sem nome'),
         'Agendado por ' || coalesce(pb.full_name, '—') || case when a.status = 'contract_paid' then ' · contrato pago' when a.status = 'refunded' then ' · reembolsado' else '' end,
         null::numeric, coalesce(a.deal_id::text, a.id::text),
         jsonb_build_object('status', a.status, 'sdr', pb.full_name)
  from public.meeting_slot_attendees a
  join public.meeting_slots ms on ms.id = a.meeting_slot_id
  join public.closers c on c.id = ms.closer_id
  left join public.profiles pb on pb.id = a.booked_by
  where (p_m is null or 'realizada' = any(p_m))
    and ms.meeting_type = 'r1' and c.bu = p_bu
    and coalesce(a.is_partner, false) = false
    and a.status in ('completed', 'contract_paid', 'refunded')
    and ms.scheduled_at >= p_lo and ms.scheduled_at < p_hi
  union all
  select 'no_show'::text, ms.scheduled_at, true, a.booked_by::text, coalesce(pb.full_name, 'Sem agendador identificado'), null::text,
         'negocio'::text, a.deal_id::text, coalesce(nullif(btrim(a.attendee_name), ''), 'Sem nome'),
         'Closer ' || coalesce(c.name, '—'),
         null::numeric, coalesce(a.deal_id::text, a.id::text),
         jsonb_build_object('status', a.status, 'closer', c.name)
  from public.meeting_slot_attendees a
  join public.meeting_slots ms on ms.id = a.meeting_slot_id
  join public.closers c on c.id = ms.closer_id
  left join public.profiles pb on pb.id = a.booked_by
  where (p_m is null or 'no_show' = any(p_m))
    and ms.meeting_type = 'r1' and c.bu = p_bu
    and coalesce(a.is_partner, false) = false
    and a.status = 'no_show'
    and ms.scheduled_at >= p_lo and ms.scheduled_at < p_hi
  union all
  select 'reagendamento'::text, l.created_at, true, l.moved_by::text,
         coalesce(nullif(btrim(l.moved_by_name), ''), pm.full_name, 'Sem autor identificado'),
         case l.movement_type when 'no_show_reschedule' then 'Após no-show' else 'Remarcação' end,
         'negocio'::text, a.deal_id::text, coalesce(nullif(btrim(a.attendee_name), ''), 'Sem nome'),
         'De ' || coalesce(to_char(l.from_scheduled_at at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), '—')
           || ' para ' || coalesce(to_char(l.to_scheduled_at at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), '—')
           || ' · closer ' || coalesce(nullif(btrim(l.to_closer_name), ''), c.name, '—'),
         null::numeric, coalesce(a.deal_id::text, a.id::text),
         jsonb_build_object('tipo', l.movement_type, 'motivo', l.reason)
  from public.attendee_movement_logs l
  join public.meeting_slot_attendees a on a.id = l.attendee_id
  join public.meeting_slots ms on ms.id = coalesce(l.to_slot_id, a.meeting_slot_id)
  join public.closers c on c.id = coalesce(l.to_closer_id, ms.closer_id)
  left join public.profiles pm on pm.id = l.moved_by
  where (p_m is null or 'reagendamento' = any(p_m))
    and l.movement_type in ('same_day_reschedule', 'no_show_reschedule')
    and ms.meeting_type = 'r1' and c.bu = p_bu
    and coalesce(a.is_partner, false) = false
    and l.created_at >= p_lo and l.created_at < p_hi
$$;

-- ---------- Incorporador 50K ----------
create or replace function ceo_private.ev_bu_incorporador(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable as $$
  select * from ceo_private.ev_agenda('incorporador', p_lo, p_hi, p_m)
  union all
  -- contratos (régua oficial caucoes_efetivas): reembolso abatido pela data da venda original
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
  where (p_m is null or 'contrato_sem_r1' = any(p_m))
  union all
  -- produtos finais (mesma base do faturamento: vw_vendas_base)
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
  -- leads que entraram na pipeline (decisão 3: só novos; recompra e replicados à parte)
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

create or replace function ceo_private.extras_incorporador(p_ini date, p_fim date) returns jsonb
language sql stable as $$
  with g as (
    select i.account_id, i.campaign_id, i.campaign_name, i.date, sum(i.spend) spend
    from public.ads_insights_daily i where i.date between p_ini and p_fim group by 1, 2, 3, 4
  ), b as (
    select coalesce(x.tipo, 'sem tipo') tipo, sum(g.spend) spend
    from g cross join lateral public.ads_bu_do_gasto(g.account_id, g.campaign_id, g.campaign_name, g.date) x
    where x.bu = 'incorporador' group by 1
  )
  select jsonb_build_object('ads', jsonb_build_object(
    'bruto', coalesce((select round(sum(spend), 2) from b), 0),
    'fator', public.mkt_fator_investimento(),
    'por_tipo', coalesce((select jsonb_object_agg(tipo, round(spend, 2)) from b), '{}'::jsonb),
    'ultimo_dia', (select max(date) from public.ads_insights_daily),
    'plataforma', 'Meta'))
$$;

-- ---------- leituras genéricas (reaproveitáveis por qualquer BU) ----------
create or replace function ceo_private.eventos(p_bu text, p_ini date, p_fim date, p_m text[] default null)
returns setof ceo_private.ev language plpgsql stable set search_path = public as $$
declare
  lo timestamptz := (p_ini::timestamp at time zone 'America/Sao_Paulo');
  hi timestamptz := ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo');
begin
  if p_bu is null or p_bu not in ('incorporador', 'consorcio', 'pos_venda', 'credito')
     or to_regprocedure(format('ceo_private.ev_bu_%s(date,date,timestamptz,timestamptz,text[])', p_bu)) is null then
    raise exception 'Unidade ainda não disponível: %', p_bu using errcode = '22023';
  end if;
  return query execute format('select * from ceo_private.ev_bu_%s($1,$2,$3,$4,$5)', p_bu) using p_ini, p_fim, lo, hi, p_m;
end $$;

create or replace function ceo_private.bu_resumo(p_bu text, p_ini date, p_fim date, p_turno text, p_pessoa text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb; x jsonb := '{}'::jsonb;
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  with e as materialized (
    select ev.metrica, ev.grupo, ev.valor, ev.chave, coalesce(ev.pessoa_id, '-') pid,
           case when ev.tem_hora then ceo_private.turno(ev.ts) else 'sem_horario' end turno
    from ceo_private.eventos(p_bu, p_ini, p_fim, null) ev
  ),
  f as (select * from e where p_pessoa is null or e.pid = p_pessoa),
  c as (select metrica, count(*) n, coalesce(sum(valor), 0) valor, count(distinct chave) distintos
        from f where p_turno is null or turno = p_turno group by 1),
  t as (select metrica, jsonb_object_agg(turno, n) j from (select metrica, turno, count(*) n from f group by 1, 2) z group by 1),
  g as (select metrica, jsonb_agg(jsonb_build_object('grupo', grupo, 'n', n, 'valor', valor) order by n desc, grupo) j
        from (select metrica, grupo, count(*) n, coalesce(sum(valor), 0) valor from f
              where grupo is not null and (p_turno is null or turno = p_turno) group by 1, 2) z group by 1)
  select jsonb_build_object(
    'cards', coalesce((select jsonb_object_agg(metrica, jsonb_build_object('n', n, 'valor', valor, 'distintos', distintos)) from c), '{}'::jsonb),
    'turnos', coalesce((select jsonb_object_agg(metrica, j) from t), '{}'::jsonb),
    'grupos', coalesce((select jsonb_object_agg(metrica, j) from g), '{}'::jsonb)
  ) into r;
  if to_regprocedure(format('ceo_private.extras_%s(date,date)', p_bu)) is not null then
    execute format('select ceo_private.extras_%s($1,$2)', p_bu) into x using p_ini, p_fim;
  end if;
  return r || jsonb_build_object(
    'extras', coalesce(x, '{}'::jsonb),
    'periodo', jsonb_build_object('ini', p_ini, 'fim', p_fim, 'dias', p_fim - p_ini + 1,
                                  'dias_uteis', public.app_dias_uteis(p_ini, least(p_fim, (now() at time zone 'America/Sao_Paulo')::date))),
    'gerado_em', now());
end $$;

create or replace function ceo_private.bu_ranking(p_bu text, p_ini date, p_fim date, p_metrica text, p_turno text)
returns table(pessoa_id text, pessoa text, n bigint, valor numeric, distintos bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  return query
    select coalesce(ev.pessoa_id, '-'), max(ev.pessoa), count(*), coalesce(sum(ev.valor), 0), count(distinct ev.chave)
    from ceo_private.eventos(p_bu, p_ini, p_fim, array[p_metrica]) ev
    where ev.metrica = p_metrica
      and (p_turno is null or (case when ev.tem_hora then ceo_private.turno(ev.ts) else 'sem_horario' end) = p_turno)
    group by 1 order by 3 desc, 2 limit 200;
end $$;

create or replace function ceo_private.bu_registros(p_bu text, p_ini date, p_fim date, p_metrica text, p_turno text, p_pessoa text, p_grupo text, p_limit int, p_offset int)
returns table(metrica text, ts timestamptz, turno text, pessoa_id text, pessoa text, grupo text, registro_tipo text, registro_id text,
              titulo text, detalhe text, valor numeric, extra jsonb, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  return query
    select q.metrica, q.ts, q.turno, q.pid, q.pessoa, q.grupo, q.registro_tipo, q.registro_id, q.titulo, q.detalhe, q.valor, q.extra,
           count(*) over ()
    from (select ev.*, coalesce(ev.pessoa_id, '-') pid,
                 case when ev.tem_hora then ceo_private.turno(ev.ts) else 'sem_horario' end turno
          from ceo_private.eventos(p_bu, p_ini, p_fim, array[p_metrica]) ev where ev.metrica = p_metrica) q
    where (p_turno is null or q.turno = p_turno)
      and (p_pessoa is null or q.pid = p_pessoa)
      and (p_grupo is null or q.grupo = p_grupo)
    order by q.ts desc nulls last, q.registro_id
    limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end $$;

-- ---------- API pública (SECURITY INVOKER) ----------
create or replace function public.ceo_bu_resumo(p_bu text, p_ini date, p_fim date, p_turno text default null, p_pessoa text default null)
returns jsonb language sql stable set search_path = public as $$
  select ceo_private.bu_resumo(p_bu, p_ini, p_fim, p_turno, p_pessoa)
$$;

create or replace function public.ceo_bu_ranking(p_bu text, p_ini date, p_fim date, p_metrica text, p_turno text default null)
returns table(pessoa_id text, pessoa text, n bigint, valor numeric, distintos bigint)
language sql stable set search_path = public as $$
  select * from ceo_private.bu_ranking(p_bu, p_ini, p_fim, p_metrica, p_turno)
$$;

create or replace function public.ceo_bu_registros(p_bu text, p_ini date, p_fim date, p_metrica text, p_turno text default null,
  p_pessoa text default null, p_grupo text default null, p_limit int default 50, p_offset int default 0)
returns table(metrica text, ts timestamptz, turno text, pessoa_id text, pessoa text, grupo text, registro_tipo text, registro_id text,
              titulo text, detalhe text, valor numeric, extra jsonb, total bigint)
language sql stable set search_path = public as $$
  select * from ceo_private.bu_registros(p_bu, p_ini, p_fim, p_metrica, p_turno, p_pessoa, p_grupo, p_limit, p_offset)
$$;

-- ---------- permissões ----------
revoke all on all functions in schema ceo_private from public, anon, authenticated;
grant execute on function ceo_private.bu_resumo(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_ranking(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_registros(text, date, date, text, text, text, text, int, int) to authenticated, service_role;

revoke all on function public.ceo_bu_resumo(text, date, date, text, text) from public, anon;
revoke all on function public.ceo_bu_ranking(text, date, date, text, text) from public, anon;
revoke all on function public.ceo_bu_registros(text, date, date, text, text, text, text, int, int) from public, anon;
grant execute on function public.ceo_bu_resumo(text, date, date, text, text) to authenticated, service_role;
grant execute on function public.ceo_bu_ranking(text, date, date, text, text) to authenticated, service_role;
grant execute on function public.ceo_bu_registros(text, date, date, text, text, text, text, int, int) to authenticated, service_role;