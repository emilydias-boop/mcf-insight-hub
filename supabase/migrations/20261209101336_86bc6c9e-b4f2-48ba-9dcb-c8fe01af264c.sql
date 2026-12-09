-- Painel do CEO: primeiro dia com dado de cada indicador por unidade (somente leitura, só admin).
-- Usado pela faixa "período atual x anterior" para mostrar "sem base de comparação" em vez de 0.
-- Aditiva: não altera nenhuma função, tabela ou rotina existente.
create or replace function ceo_private.bu_bases(p_bu text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  tz constant text := 'America/Sao_Paulo';
  v_venda date;
  v_agenda date;
  v_reag date;
begin
  perform ceo_private.assert_admin();
  if p_bu not in ('incorporador', 'consorcio', 'pos_venda', 'credito') then
    raise exception 'Painel do CEO: unidade inválida' using errcode = '22023';
  end if;

  select (min(h.sale_date) at time zone tz)::date into v_venda from public.hubla_transactions h;
  select (min(s.scheduled_at) at time zone tz)::date into v_agenda from public.meeting_slots s;
  select (min(l.created_at) at time zone tz)::date into v_reag from public.attendee_movement_logs l;

  if p_bu = 'incorporador' then
    return jsonb_build_object(
      'lead', (select (min(d.created_at) at time zone tz)::date from public.crm_deals d
               where d.origin_id in (select ceo_private.origens_bu('incorporador'))),
      'venda', v_venda,
      'ads', (select min(i.date) from public.ads_insights_daily i),
      'agenda', v_agenda, 'reagendamento', v_reag);
  elsif p_bu = 'consorcio' then
    return jsonb_build_object(
      'carta', (select min(c.data_contratacao) from public.consortium_cards c),
      'venda', (select (min(p.aceite_at) at time zone tz)::date from public.consorcio_proposals p),
      'encaminhamento', (select (min(t.created_at) at time zone tz)::date from public.crm_cliente_timeline t
                         where t.evento in ('encaminhado_bu', 'encaminhamento_bu')),
      'adimplencia', (select min(f.dia) from public.ceo_consorcio_adimplencia_diaria f),
      'agenda', v_agenda, 'reagendamento', v_reag);
  elsif p_bu = 'pos_venda' then
    return jsonb_build_object(
      'venda', v_venda,
      'fila_entrada', (select (min(d.created_at) at time zone tz)::date from public.crm_deals d
                       where d.origin_id = 'b05a0000-0000-4000-8000-000000000002'),
      'viabilidade', (select (min(t.created_at) at time zone tz)::date from public.crm_cliente_timeline t
                      where t.evento = 'mudanca_etapa' and t.stage_para = 'b05a0001-0000-4000-8000-000000000003'),
      'encaminhamento', (select (min(t.created_at) at time zone tz)::date from public.crm_cliente_timeline t
                         where t.evento in ('encaminhado_bu', 'encaminhamento_bu')),
      'agenda', (select (min(r.created_at) at time zone tz)::date from public.pos_venda_reunioes r));
  else
    return jsonb_build_object(
      'os', (select (min(o.criado_em_harvey) at time zone tz)::date from public.harvey_credito_os o),
      'agenda', v_agenda, 'reagendamento', v_reag);
  end if;
end $$;

create or replace function public.ceo_bu_bases(p_bu text) returns jsonb
language sql stable set search_path = public as $$
  select ceo_private.bu_bases(p_bu)
$$;

revoke all on function ceo_private.bu_bases(text) from public, anon, authenticated;
grant execute on function ceo_private.bu_bases(text) to authenticated, service_role;
revoke all on function public.ceo_bu_bases(text) from public, anon;
grant execute on function public.ceo_bu_bases(text) to authenticated, service_role;