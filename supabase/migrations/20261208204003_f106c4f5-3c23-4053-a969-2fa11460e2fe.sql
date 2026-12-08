create or replace function ceo_private.os_status_rotulo(p_status text) returns text
language sql immutable set search_path = public as $$
  select case p_status
    when 'ficha_pendente' then 'Ficha pendente'
    when 'documentos_pendentes' then 'Documentos pendentes'
    when 'revisao_solicitada' then 'Ajuste necessário nos documentos'
    when 'em_analise' then 'Em análise pela MCF'
    when 'docs_aprovados' then 'Enviado ao banco para análise'
    when 'aprovado' then 'Crédito aprovado'
    when 'contrato_assinado' then 'Contrato assinado'
    when 'rejeitado' then 'Operação não aprovada'
    when 'desistencia' then 'Cliente desistiu'
    else coalesce(p_status, 'Sem status') end
$$;

create or replace function ceo_private.ev_bu_credito(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable set search_path = public as $$
  select * from ceo_private.ev_agenda('credito', p_lo, p_hi, p_m)
  union all
  -- entrada na pipeline = OS aberta no HARVEY (decisão 9)
  select 'os_aberta'::text, o.criado_em_harvey, true,
         lower(nullif(btrim(o.responsavel_nome), '')), coalesce(nullif(btrim(o.responsavel_nome), ''), 'Sem analista'),
         ceo_private.os_status_rotulo(o.status),
         'os'::text, o.id::text, coalesce(nullif(btrim(o.nome_cliente), ''), 'Sem nome'),
         'OS ' || coalesce(o.numero_os, '—') || ' · ' || coalesce(o.tipo_credito, '—') || ' · ' || ceo_private.os_status_rotulo(o.status),
         o.valor_solicitado,
         coalesce(o.contact_id::text, nullif(regexp_replace(coalesce(o.cpf, ''), '\D', '', 'g'), ''), o.harvey_cliente_id, o.id::text),
         jsonb_build_object('status', o.status, 'contact_id', o.contact_id, 'numero_os', o.numero_os)
  from public.harvey_credito_os o
  where (p_m is null or 'os_aberta' = any(p_m))
    and o.criado_em_harvey >= p_lo and o.criado_em_harvey < p_hi
$$;

-- OS nos três status prioritários, com prazo de 72 horas corridas (decisão 10: hora estimada quando falta o evento)
create or replace function ceo_private.credito_os_sla()
returns table(os_id uuid, numero_os text, cliente text, contact_id uuid, status text, status_rotulo text, responsavel text, valor numeric,
              entrada_em timestamptz, estimada boolean, horas numeric, vence_em timestamptz, situacao text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform ceo_private.assert_admin();
  return query
    with ev as (
      select e.harvey_os_id,
             max(e.ocorrido_em) filter (where e.acao ~* '^(Status alterado para: (Ajustes necessários nos documentos|Revisão Solicitada)|Revisão solicitada)$') t_revisao,
             max(e.ocorrido_em) filter (where e.acao ~* '^Status alterado para: (Em análise pela MCF|Aguardando Análise da OS)$') t_analise,
             max(e.ocorrido_em) filter (where e.acao ~* '^(Status alterado para: (Enviado aos bancos para análise|Documentação Aprovada)|Documentação aprovada)$') t_banco,
             max(e.ocorrido_em) filter (where e.acao = 'Enviado para análise') t_enviado
      from public.harvey_credito_eventos e
      where e.tipo = 'historico' and e.harvey_os_id is not null
      group by 1
    ), b as (
      select o.*,
             case o.status when 'revisao_solicitada' then ev.t_revisao when 'em_analise' then ev.t_analise else ev.t_banco end t_evento,
             case when o.status = 'em_analise' then ev.t_enviado end t_estim
      from public.harvey_credito_os o
      left join ev on ev.harvey_os_id = o.harvey_os_id
      where o.status in ('revisao_solicitada', 'em_analise', 'docs_aprovados')
    ), c as (
      select b.*, coalesce(b.t_evento, b.t_estim, b.atualizado_em_harvey, b.recebido_em) t_ent, (b.t_evento is null) est from b
    )
    select c.id, c.numero_os, coalesce(nullif(btrim(c.nome_cliente), ''), 'Sem nome'), c.contact_id, c.status,
           ceo_private.os_status_rotulo(c.status), coalesce(nullif(btrim(c.responsavel_nome), ''), 'Sem analista'), c.valor_solicitado,
           c.t_ent, c.est,
           round((extract(epoch from (now() - c.t_ent)) / 3600.0)::numeric, 1),
           c.t_ent + interval '72 hours',
           case when c.t_ent is null then 'sem_data'
                when now() >= c.t_ent + interval '72 hours' then 'vencido'
                when now() >= c.t_ent + interval '48 hours' then 'atencao'
                else 'no_prazo' end
    from c
    order by case c.status when 'revisao_solicitada' then 1 when 'em_analise' then 2 else 3 end, c.t_ent nulls last;
end $$;

create or replace function ceo_private.extras_credito(p_ini date, p_fim date) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'os_por_status', coalesce((select jsonb_agg(jsonb_build_object('status', s.status, 'rotulo', ceo_private.os_status_rotulo(s.status), 'n', s.n, 'valor', s.valor) order by s.n desc)
                               from (select o.status, count(*) n, coalesce(sum(o.valor_solicitado), 0) valor from public.harvey_credito_os o group by 1) s), '[]'::jsonb),
    'os_total', (select count(*) from public.harvey_credito_os),
    'ultimo_recebimento', (select max(recebido_em) from public.harvey_credito_os),
    'selos', (select jsonb_build_object('calculado_em', s.calculado_em, 'total', s.total, 'por_selo', s.por_selo)
              from public.credito_selo_snapshot s order by s.calculado_em desc limit 1))
$$;

create or replace function public.ceo_credito_os_sla()
returns table(os_id uuid, numero_os text, cliente text, contact_id uuid, status text, status_rotulo text, responsavel text, valor numeric,
              entrada_em timestamptz, estimada boolean, horas numeric, vence_em timestamptz, situacao text)
language sql stable set search_path = public as $$
  select * from ceo_private.credito_os_sla()
$$;

revoke all on all functions in schema ceo_private from public, anon, authenticated;
grant execute on function ceo_private.bu_resumo(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_ranking(text, date, date, text, text) to authenticated, service_role;
grant execute on function ceo_private.bu_registros(text, date, date, text, text, text, text, int, int) to authenticated, service_role;
grant execute on function ceo_private.pos_venda_fila() to authenticated, service_role;
grant execute on function ceo_private.credito_os_sla() to authenticated, service_role;
revoke all on function public.ceo_credito_os_sla() from public, anon;
grant execute on function public.ceo_credito_os_sla() to authenticated, service_role;