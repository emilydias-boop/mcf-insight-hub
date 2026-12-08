create or replace function ceo_private.ev_bu_pos_venda(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable set search_path = public as $$
  -- reuniões: agendada pelo ato de agendar; realizada/no-show pela hora da reunião
  select 'agendada'::text, r.created_at, true, r.created_by::text, coalesce(pc.full_name, 'Sem autor identificado'),
         initcap(replace(coalesce(r.tipo, 'reunião'), '_', ' ')),
         'negocio'::text, r.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Reunião em ' || to_char(r.inicio at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') || ' · gerente ' || coalesce(pg.full_name, '—') || ' · ' || coalesce(r.status, ''),
         null::numeric, r.deal_id::text, jsonb_build_object('status', r.status, 'reuniao_id', r.id)
  from public.pos_venda_reunioes r
  left join public.crm_deals d on d.id = r.deal_id
  left join public.profiles pc on pc.id = r.created_by
  left join public.profiles pg on pg.id = r.gerente_id
  where (p_m is null or 'agendada' = any(p_m))
    and r.created_at >= p_lo and r.created_at < p_hi
  union all
  select case r.status when 'realizada' then 'realizada' else 'no_show' end, r.inicio, true, r.gerente_id::text,
         coalesce(pg.full_name, 'Sem gerente'), initcap(replace(coalesce(r.tipo, 'reunião'), '_', ' ')),
         'negocio'::text, r.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Agendada por ' || coalesce(pc.full_name, '—'),
         null::numeric, r.deal_id::text, jsonb_build_object('status', r.status, 'reuniao_id', r.id)
  from public.pos_venda_reunioes r
  left join public.crm_deals d on d.id = r.deal_id
  left join public.profiles pc on pc.id = r.created_by
  left join public.profiles pg on pg.id = r.gerente_id
  where (p_m is null or p_m && array['realizada', 'no_show'])
    and r.status in ('realizada', 'no_show')
    and r.inicio >= p_lo and r.inicio < p_hi
  union all
  select 'reagendamento'::text, da.created_at, true, da.user_id::text,
         coalesce(pu.full_name, nullif(da.metadata->>'moved_by_name', ''), 'Sem autor identificado'),
         initcap(replace(coalesce(da.metadata->>'tipo', 'reunião'), '_', ' ')),
         'negocio'::text, da.deal_id, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'De ' || coalesce(to_char((da.metadata->>'inicio_anterior')::timestamptz at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), '—')
           || ' para ' || coalesce(to_char((da.metadata->>'inicio')::timestamptz at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), '—'),
         null::numeric, da.deal_id, '{}'::jsonb
  from public.deal_activities da
  left join public.crm_deals d on d.id::text = da.deal_id
  left join public.profiles pu on pu.id = da.user_id
  where (p_m is null or 'reagendamento' = any(p_m))
    and da.activity_type = 'pos_venda_reuniao_reagendada'
    and da.created_at >= p_lo and da.created_at < p_hi
  union all
  -- Viabilidade Concluída (decisão 7: conta toda mudança para a etapa; à parte, quem usou Encaminhar)
  select 'viabilidade_concluida'::text, t.created_at, true, t.actor_id::text, coalesce(pa.full_name, 'Sem autor identificado'),
         case when exists (select 1 from public.crm_cliente_timeline e
                           where e.deal_id = t.deal_id and (e.evento = 'encaminhado_bu' or (e.evento = 'encaminhamento_bu' and e.metadata->>'bu' = 'credito')))
              then 'Com encaminhamento a Crédito' else 'Sem encaminhamento registrado' end,
         'negocio'::text, t.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Movido para Viabilidade Concluída', null::numeric, t.deal_id::text, '{}'::jsonb
  from public.crm_cliente_timeline t
  left join public.crm_deals d on d.id = t.deal_id
  left join public.profiles pa on pa.id = t.actor_id
  where (p_m is null or 'viabilidade_concluida' = any(p_m))
    and t.evento = 'mudanca_etapa' and t.stage_para = 'b05a0001-0000-4000-8000-000000000003'
    and t.created_at >= p_lo and t.created_at < p_hi
  union all
  select 'encaminhado_credito'::text, t.created_at, true, t.actor_id::text, coalesce(pa.full_name, 'Sem autor identificado'), null::text,
         'negocio'::text, coalesce(t.deal_destino_id, t.deal_id)::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Encaminhado a Crédito pelo botão Encaminhar', null::numeric, t.deal_id::text, jsonb_build_object('deal_origem', t.deal_id)
  from public.crm_cliente_timeline t
  left join public.crm_deals d on d.id = t.deal_id
  left join public.profiles pa on pa.id = t.actor_id
  where (p_m is null or 'encaminhado_credito' = any(p_m))
    and ((t.evento = 'encaminhamento_bu' and t.metadata->>'bu' = 'credito')
         or (t.evento = 'encaminhado_bu' and t.origin_para in (select ceo_private.origens_bu('credito'))))
    and t.created_at >= p_lo and t.created_at < p_hi
  union all
  -- comparativo: vendas do Incorporador x entrada em Novos licenciados
  select 'venda_inc'::text, v.sale_date, true, null::text, 'Sem responsável'::text,
         case when v.sale_date < '2026-10-08 22:00:00+00'::timestamptz then 'Antes da entrada automática (08/10)'
              when exists (select 1 from public.crm_cliente_timeline t where t.evento = 'entrada_venda' and t.metadata->>'transacao' = v.hubla_id) then 'Entrou em Novos licenciados'
              when exists (select 1 from public.crm_cliente_timeline t where t.evento = 'nova_compra' and t.metadata->>'transacao' = v.hubla_id) then 'Já era cliente (nova compra)'
              else 'Não entrou' end,
         'transacao'::text, v.id::text, coalesce(nullif(btrim(v.customer_name), ''), 'Sem nome'),
         v.product_name || ' · ' || coalesce(v.source, ''), v.net_value, coalesce(v.email_norm, v.id::text),
         jsonb_build_object('codigo', ceo_private.produto_codigo(v.product_name))
  from public.vw_vendas_base v
  where (p_m is null or 'venda_inc' = any(p_m))
    and v.sale_date >= p_lo and v.sale_date < p_hi
    and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
    and ceo_private.produto_codigo(v.product_name) is not null
  union all
  -- entradas em Novos licenciados no período, com o prazo de 120 horas úteis (decisão 8)
  select 'fila_entrada'::text, t.created_at, true, coalesce(d.owner_profile_id::text, t.metadata->>'gerente'),
         coalesce(pg.full_name, 'Sem gerente'),
         case when c.em is not null and ceo_private.horas_uteis(t.created_at, c.em) <= 120 then 'Atendido no prazo'
              when c.em is not null then 'Atendido fora do prazo'
              when ceo_private.horas_uteis(t.created_at, now()) <= 120 then 'Aguardando, no prazo'
              else 'Aguardando, vencido' end,
         'negocio'::text, t.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Entrou em ' || to_char(t.created_at at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI')
           || case when c.em is not null then ' · primeiro contato em ' || to_char(c.em at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') else ' · sem contato registrado' end,
         ceo_private.horas_uteis(t.created_at, coalesce(c.em, now())), t.deal_id::text,
         jsonb_build_object('contato_em', c.em, 'vence_em', ceo_private.prazo_util(t.created_at, 120))
  from public.crm_cliente_timeline t
  left join public.crm_deals d on d.id = t.deal_id
  left join public.profiles pg on pg.id = coalesce(d.owner_profile_id, nullif(t.metadata->>'gerente', '')::uuid)
  left join lateral (
    select min(z.em) em from (
      select min(a.created_at) em from public.deal_activities a
      where a.deal_id = t.deal_id::text and a.activity_type = 'pos_venda_nota_contato' and a.created_at >= t.created_at
      union all
      select min(r.created_at) from public.pos_venda_reunioes r where r.deal_id = t.deal_id and r.created_at >= t.created_at
    ) z
  ) c on true
  where (p_m is null or 'fila_entrada' = any(p_m))
    and t.evento = 'entrada_venda'
    and t.created_at >= p_lo and t.created_at < p_hi
$$;

-- Fila de Novos licenciados agora, com o prazo de 120 horas úteis
create or replace function ceo_private.pos_venda_fila()
returns table(deal_id uuid, cliente text, gerente text, entrada_em timestamptz, contato_em timestamptz, horas_uteis numeric, vence_em timestamptz, situacao text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform ceo_private.assert_admin();
  return query
    select d.id, coalesce(nullif(btrim(d.name), ''), 'Sem nome'), coalesce(pg.full_name, 'Sem gerente'),
           e.em, c.em,
           ceo_private.horas_uteis(e.em, coalesce(c.em, now())),
           ceo_private.prazo_util(e.em, 120),
           case when c.em is not null then 'contatado'
                when ceo_private.horas_uteis(e.em, now()) >= 120 then 'vencido'
                when ceo_private.horas_uteis(e.em, now()) >= 96 then 'atencao'
                else 'no_prazo' end
    from public.crm_deals d
    left join public.profiles pg on pg.id = d.owner_profile_id
    cross join lateral (select coalesce(d.stage_moved_at, d.created_at) em) e
    left join lateral (
      select min(z.em) em from (
        select min(a.created_at) em from public.deal_activities a
        where a.deal_id = d.id::text and a.activity_type = 'pos_venda_nota_contato' and a.created_at >= e.em
        union all
        select min(r.created_at) from public.pos_venda_reunioes r where r.deal_id = d.id and r.created_at >= e.em
      ) z
    ) c on true
    where d.origin_id = 'b05a0000-0000-4000-8000-000000000002'
      and d.stage_id = 'b05a0001-0000-4000-8000-000000000000'
      and coalesce(d.is_archived, false) = false and d.merged_into_deal_id is null
    order by e.em;
end $$;

create or replace function ceo_private.extras_pos_venda(p_ini date, p_fim date) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'backlog', (select count(*) from public.crm_deals d where d.origin_id = 'b05a0000-0000-4000-8000-000000000002'
                  and d.stage_id = 'b05a0001-0000-4000-8000-000000000004' and coalesce(d.is_archived, false) = false),
    'falhas_entrada', (select count(*) from public.pos_venda_entrada_falhas f
                        where f.created_at >= (p_ini::timestamp at time zone 'America/Sao_Paulo')
                          and f.created_at < ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo')),
    'entrada_automatica_desde', '2026-10-08')
$$;

create or replace function public.ceo_pos_venda_fila()
returns table(deal_id uuid, cliente text, gerente text, entrada_em timestamptz, contato_em timestamptz, horas_uteis numeric, vence_em timestamptz, situacao text)
language sql stable set search_path = public as $$
  select * from ceo_private.pos_venda_fila()
$$;

revoke all on all functions in schema ceo_private from public, anon, authenticated;
grant execute on function ceo_private.bu_resumo(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_ranking(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_registros(text, date, date, text, text, text, text, int, int) to authenticated, service_role;
grant execute on function ceo_private.pos_venda_fila() to authenticated, service_role;
revoke all on function public.ceo_pos_venda_fila() from public, anon;
grant execute on function public.ceo_pos_venda_fila() to authenticated, service_role;