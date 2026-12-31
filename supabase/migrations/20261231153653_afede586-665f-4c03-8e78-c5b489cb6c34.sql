-- Painel do CEO — auditoria de 31/12/2026: só leitura/cálculo. Nenhum dado é alterado.

-- 1) Renovações: um registro por cliente por dia, pela compra do produto de renovação (A006),
--    independente da regra de entrada vigente (vale igual para qualquer período desde 08/10/2026).
create or replace function ceo_private.ev_pv_renovacao(p_ini date, p_fim date, p_lo timestamp with time zone, p_hi timestamp with time zone, p_m text[])
 returns setof ceo_private.ev
 language sql
 stable
 set search_path to 'public'
as $function$
  with base as (
    select coalesce(d0.merged_into_deal_id, t.deal_id) as deal_id, t.created_at,
           (t.created_at at time zone 'America/Sao_Paulo')::date as dia,
           coalesce(t.metadata->>'transacao', '') like 'newsale-%' as gemeo
    from public.crm_cliente_timeline t
    left join public.crm_deals d0 on d0.id = t.deal_id
    where (p_m is null or 'fila_renovacao' = any(p_m))
      and t.origin_para = 'b05a0000-0000-4000-8000-000000000002'
      and t.evento in ('entrada_renovacao', 'nova_compra')
      and t.metadata->>'produto_codigo' = 'A006'
      and t.created_at >= p_lo and t.created_at < p_hi
  ), r as (
    select b.deal_id, b.dia, min(b.created_at) as em, count(*) as registros, count(*) filter (where not b.gemeo) as compras
    from base b where b.deal_id is not null group by 1, 2
  )
  select 'fila_renovacao'::text, r.em, true, d.owner_profile_id::text, coalesce(pg.full_name, 'Sem gerente'),
         case when d.stage_id is distinct from 'b05a0001-0000-4000-8000-000000000006'::uuid then 'Cliente em outra etapa (já em atendimento)'
              when c.em is not null then 'Contatado'
              else 'Aguardando contato' end,
         'negocio'::text, r.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Renovou em ' || to_char(r.em at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI')
           || ' · ' || r.registros || ' registro(s) de compra no dia'
           || case when c.em is not null then ' · primeiro contato em ' || to_char(c.em at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') else ' · sem contato registrado depois da renovação' end,
         ceo_private.horas_uteis(r.em, coalesce(c.em, now())), r.deal_id::text,
         jsonb_build_object('contato_em', c.em, 'registros', r.registros, 'compras', r.compras)
  from r
  left join public.crm_deals d on d.id = r.deal_id
  left join public.profiles pg on pg.id = d.owner_profile_id
  left join lateral (
    select min(z.em) em from (
      select min(a.created_at) em from public.deal_activities a
      where a.deal_id = r.deal_id::text and a.activity_type = 'pos_venda_nota_contato' and a.created_at >= r.em
      union all
      select min(x.created_at) from public.pos_venda_reunioes x where x.deal_id = r.deal_id and x.created_at >= r.em
    ) z
  ) c on true
$function$;

-- 2) Vendas do Incorporador x entrada no Pós-Venda: renovação pelo produto; venda nova ligada ao cartão
--    também pelo registro repetido da Hubla (newsale), que é quem costuma criar o cartão.
create or replace function ceo_private.ev_pv_vendas_inc(p_ini date, p_fim date, p_lo timestamp with time zone, p_hi timestamp with time zone, p_m text[])
 returns setof ceo_private.ev
 language sql
 stable
 set search_path to 'public'
as $function$
  with reg as materialized (
    select t.metadata->>'transacao' as tx, t.evento
    from public.crm_cliente_timeline t
    where (p_m is null or 'venda_inc' = any(p_m))
      and t.origin_para = 'b05a0000-0000-4000-8000-000000000002'
      and t.evento in ('entrada_venda', 'entrada_renovacao', 'nova_compra')
      and t.metadata ? 'transacao'
  )
  select 'venda_inc'::text, v.sale_date, true, null::text, 'Sem responsável'::text,
         case when v.sale_date < '2026-10-08 22:00:00+00'::timestamptz then 'Antes da entrada automática (08/10)'
              when k.cod = 'A006' or coalesce(r.renov, false) then 'Compra de renovação'
              when coalesce(r.entrou, false) then 'Criou cartão em Novos licenciados'
              when coalesce(r.nova, false) then 'Já era cliente (nova compra)'
              else 'Não entrou' end,
         'transacao'::text, v.id::text, coalesce(nullif(btrim(v.customer_name), ''), 'Sem nome'),
         v.product_name || ' · ' || coalesce(v.source, ''), v.net_value, coalesce(v.email_norm, v.id::text),
         jsonb_build_object('codigo', k.cod)
  from public.vw_vendas_base v
  cross join lateral (select ceo_private.produto_codigo(v.product_name) as cod) k
  left join lateral (
    select bool_or(g.evento = 'entrada_venda') as entrou, bool_or(g.evento = 'entrada_renovacao') as renov, bool_or(g.evento = 'nova_compra') as nova
    from reg g
    where g.tx = v.hubla_id
       or g.tx in (select n.hubla_id from public.hubla_transactions n
                   where n.dedupe_reason = 'newsale_notificacao' and n.product_name = v.product_name
                     and n.sale_date >= v.sale_date - interval '5 seconds' and n.sale_date <= v.sale_date + interval '5 seconds')
  ) r on true
  where (p_m is null or 'venda_inc' = any(p_m))
    and v.sale_date >= p_lo and v.sale_date < p_hi
    and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
    and k.cod is not null
$function$;

-- 3) eventos: no Pós-Venda, venda_inc passa a vir de ev_pv_vendas_inc. ev_bu_pos_venda segue intocada;
--    só deixa de ser chamada para essa métrica.
create or replace function ceo_private.eventos(p_bu text, p_ini date, p_fim date, p_m text[] default null::text[])
 returns setof ceo_private.ev
 language plpgsql
 stable
 set search_path to 'public'
as $function$
declare lo timestamptz:=(p_ini::timestamp at time zone 'America/Sao_Paulo'); hi timestamptz:=((p_fim+1)::timestamp at time zone 'America/Sao_Paulo');
  mais text := '';
  v_m_bu text[] := p_m;
begin
 if p_bu is null or p_bu not in ('incorporador','consorcio','pos_venda','credito')
    or to_regprocedure(format('ceo_private.ev_bu_%s(date,date,timestamptz,timestamptz,text[])',p_bu)) is null then
  raise exception 'Unidade ainda não disponível: %',p_bu using errcode='22023';end if;
 mais := format(' union all select * from ceo_private.ev_reunioes_periodo(%L,$3,$4,$5)', p_bu);
 if p_bu = 'pos_venda' then
  mais := mais || ' union all select * from ceo_private.ev_pv_consorcio($1,$2,$3,$4,$5) union all select * from ceo_private.ev_pv_renovacao($1,$2,$3,$4,$5) union all select * from ceo_private.ev_pv_vendas_inc($1,$2,$3,$4,$5)';
  v_m_bu := array_remove(coalesce(p_m, array['agendada','realizada','no_show','reagendamento','viabilidade_concluida','encaminhado_credito','fila_entrada']::text[]), 'venda_inc');
 end if;
 return query execute format($sql$
  select e.metrica,e.ts,e.tem_hora,coalesce(cp.id::text,e.pessoa_id),e.pessoa,e.grupo,
   e.registro_tipo,e.registro_id,e.titulo,e.detalhe,e.valor,e.chave,
   coalesce(e.extra,'{}'::jsonb)||jsonb_build_object('pessoas',to_jsonb(array_remove(array[
    coalesce(cp.id::text,e.pessoa_id),e.pessoa_id,e.extra->>'sdr_id',e.extra->>'gr_id',c2p.id::text,e.extra->>'closer_id'
   ],null)))
  from (select * from ceo_private.ev_bu_%s($1,$2,$3,$4,$6)%s) e
  left join public.closers c on c.id::text=e.pessoa_id
  left join lateral(select p.id from public.profiles p where c.email is not null and lower(btrim(p.email))=lower(btrim(c.email)) order by p.id limit 1)cp on true
  left join public.closers c2 on c2.id::text=e.extra->>'closer_id'
  left join lateral(select p.id from public.profiles p where c2.email is not null and lower(btrim(p.email))=lower(btrim(c2.email)) order by p.id limit 1)c2p on true
 $sql$,p_bu,mais) using p_ini,p_fim,lo,hi,p_m,v_m_bu;
end $function$;

-- 4) Falhas na entrada: separa a venda que ficou sem cartão do registro repetido de uma venda que entrou.
create or replace function ceo_private.extras_pos_venda(p_ini date, p_fim date)
 returns jsonb
 language sql
 stable
 set search_path to 'public'
as $function$
  with f as (
    select not exists (
             select 1 from public.crm_contacts c
             join public.crm_deals d on d.contact_id = c.id and d.origin_id = 'b05a0000-0000-4000-8000-000000000002'
                  and coalesce(d.is_archived, false) = false and d.merged_into_deal_id is null
             where lower(btrim(c.email)) = lower(btrim(h.customer_email))
                or (length(regexp_replace(coalesce(h.customer_phone, ''), '\D', '', 'g')) >= 9
                    and right(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g'), 9) = right(regexp_replace(h.customer_phone, '\D', '', 'g'), 9))
           ) as sem_cartao
    from public.pos_venda_entrada_falhas x
    left join public.hubla_transactions h on h.id = x.transacao_id
    where x.created_at >= (p_ini::timestamp at time zone 'America/Sao_Paulo')
      and x.created_at < ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo')
  )
  select jsonb_build_object(
    'backlog', (select count(*) from public.crm_deals d where d.origin_id = 'b05a0000-0000-4000-8000-000000000002'
                  and d.stage_id = 'b05a0001-0000-4000-8000-000000000004' and coalesce(d.is_archived, false) = false),
    'falhas_entrada', (select count(*) from f),
    'falhas_sem_cartao', (select count(*) from f where sem_cartao),
    'falhas_registro_repetido', (select count(*) from f where not sem_cartao),
    'entrada_automatica_desde', '2026-10-08')
$function$;

-- 5) Conferência: indicador do painel x contagem direta nas tabelas (datas pelo dia em São Paulo).
create or replace function ceo_private.auditoria(p_bu text, p_ini date, p_fim date)
 returns table(bu text, indicador text, unidade text, painel numeric, direto numeric, confere boolean)
 language sql
 stable
 set search_path to 'public'
as $function$
  with e as materialized (
    select ev.metrica, ev.valor, ev.chave, ev.extra from ceo_private.eventos(p_bu, p_ini, p_fim, null) ev
  ),
  p as (select metrica, count(*)::numeric n, count(distinct chave)::numeric d, coalesce(sum(valor), 0)::numeric v from e group by 1),
  linhas(bu, indicador, unidade, painel, direto) as (
    -- Pós-Venda
    select 'pos_venda', 'Vendas do Incorporador 50K', 'compras pagas (1ª parcela)', (select n from p where metrica = 'venda_inc'),
      (select count(*) from public.vw_vendas_base v where (v.sale_date at time zone 'America/Sao_Paulo')::date between p_ini and p_fim
         and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
         and (btrim(v.product_name) ~* '^A00[1-9]' or btrim(v.product_name) ~* '^R00[1359]' or btrim(v.product_name) ~* '^renova..o parceiro'))::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Compras de renovação (A006)', 'compras pagas (1ª parcela)', (select count(*) from e where metrica = 'venda_inc' and extra->>'codigo' = 'A006')::numeric,
      (select count(*) from public.vw_vendas_base v where (v.sale_date at time zone 'America/Sao_Paulo')::date between p_ini and p_fim
         and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
         and (btrim(v.product_name) ~* '^A006' or btrim(v.product_name) ~* '^renova..o parceiro'))::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Cartões criados em Novos licenciados', 'cartões', (select n from p where metrica = 'fila_entrada'),
      (select count(*) from public.crm_cliente_timeline t where t.evento = 'entrada_venda'
         and (t.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Clientes que renovaram', 'clientes distintos', (select d from p where metrica = 'fila_renovacao'),
      (select count(distinct coalesce(d.merged_into_deal_id, t.deal_id)) from public.crm_cliente_timeline t left join public.crm_deals d on d.id = t.deal_id
        where t.origin_para = 'b05a0000-0000-4000-8000-000000000002' and t.evento in ('entrada_renovacao', 'nova_compra')
          and t.metadata->>'produto_codigo' = 'A006' and (t.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Renovações (cliente por dia)', 'cliente-dia', (select n from p where metrica = 'fila_renovacao'),
      (select count(*) from (select distinct coalesce(d.merged_into_deal_id, t.deal_id), (t.created_at at time zone 'America/Sao_Paulo')::date
        from public.crm_cliente_timeline t left join public.crm_deals d on d.id = t.deal_id
        where t.origin_para = 'b05a0000-0000-4000-8000-000000000002' and t.evento in ('entrada_renovacao', 'nova_compra')
          and t.metadata->>'produto_codigo' = 'A006' and (t.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim) z)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Viabilidade Concluída', 'mudanças de etapa', (select n from p where metrica = 'viabilidade_concluida'),
      (select count(*) from public.crm_cliente_timeline t where t.evento = 'mudanca_etapa' and t.stage_para = 'b05a0001-0000-4000-8000-000000000003'
         and (t.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Encaminhamentos ao Consórcio', 'encaminhamentos', (select n from p where metrica = 'enc_consorcio'),
      (select count(*) from public.deal_activities a where a.activity_type = 'encaminhamento_bu' and a.metadata->>'bu' = 'consorcio'
         and a.metadata->>'deal_destino_id' is not null and (a.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Reuniões no período (data da reunião)', 'reuniões', (select n from p where metrica = 'reuniao_periodo'),
      (select count(*) from public.pos_venda_reunioes r where (r.inicio at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Agendamentos feitos (data em que foi marcada)', 'reuniões', (select n from p where metrica = 'agendada'),
      (select count(*) from public.pos_venda_reunioes r where (r.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'Reunião realizada', 'reuniões', (select n from p where metrica = 'realizada'),
      (select count(*) from public.pos_venda_reunioes r where r.status = 'realizada' and (r.inicio at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    union all
    select 'pos_venda', 'No-show', 'reuniões', (select n from p where metrica = 'no_show'),
      (select count(*) from public.pos_venda_reunioes r where r.status = 'no_show' and (r.inicio at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'pos_venda'
    -- Incorporador
    union all
    select 'incorporador', 'Negócios criados (novos + já na base + replicados)', 'negócios',
      (select coalesce(sum(n), 0) from p where metrica in ('lead', 'lead_recompra', 'lead_replicado')),
      (select count(*) from public.crm_deals d where d.origin_id in (select ceo_private.origens_bu('incorporador'))
         and d.merged_into_deal_id is null and coalesce(d.is_archived, false) = false
         and (d.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'incorporador'
    union all
    select 'incorporador', 'Produtos finais vendidos', 'compras pagas (1ª parcela)', (select n from p where metrica = 'produto'),
      (select count(*) from public.vw_vendas_base v where (v.sale_date at time zone 'America/Sao_Paulo')::date between p_ini and p_fim
         and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
         and (btrim(v.product_name) ~* '^A00[1-9]' or btrim(v.product_name) ~* '^R00[1359]' or btrim(v.product_name) ~* '^renova..o parceiro'))::numeric
    where p_bu = 'incorporador'
    union all
    select 'incorporador', 'Produtos finais vendidos (valor líquido)', 'R$', (select round(v, 2) from p where metrica = 'produto'),
      (select round(coalesce(sum(v.net_value), 0), 2) from public.vw_vendas_base v where (v.sale_date at time zone 'America/Sao_Paulo')::date between p_ini and p_fim
         and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
         and (btrim(v.product_name) ~* '^A00[1-9]' or btrim(v.product_name) ~* '^R00[1359]' or btrim(v.product_name) ~* '^renova..o parceiro'))::numeric
    where p_bu = 'incorporador'
    -- Consórcio
    union all
    select 'consorcio', 'Cartas contratadas', 'cartas', (select n from p where metrica = 'carta'),
      (select count(*) from public.consortium_cards c where c.data_contratacao between p_ini and p_fim and coalesce(c.status, '') <> 'cancelado'
         and c.revertida_em is null and coalesce(c.tipo_registro, 'contratacao') = 'contratacao')::numeric
    where p_bu = 'consorcio'
    union all
    select 'consorcio', 'Total vendido em cartas', 'R$', (select round(v, 2) from p where metrica = 'carta'),
      (select round(coalesce(sum(c.valor_credito), 0), 2) from public.consortium_cards c where c.data_contratacao between p_ini and p_fim and coalesce(c.status, '') <> 'cancelado'
         and c.revertida_em is null and coalesce(c.tipo_registro, 'contratacao') = 'contratacao')::numeric
    where p_bu = 'consorcio'
    union all
    select 'consorcio', 'Propostas aceitas', 'propostas', (select n from p where metrica = 'venda'),
      (select count(*) from public.consorcio_proposals q where q.status = 'aceita' and q.deleted_at is null and coalesce(q.carta_excluida, false) = false
         and coalesce(q.aceite_date, (q.aceite_at at time zone 'America/Sao_Paulo')::date, q.proposal_date) between p_ini and p_fim)::numeric
    where p_bu = 'consorcio'
    union all
    select 'consorcio', 'Encaminhamentos do Pós-Venda', 'encaminhamentos', (select n from p where metrica = 'encaminhamento'),
      (select count(*) from public.deal_activities a where a.activity_type = 'encaminhamento_bu' and a.metadata->>'bu' = 'consorcio'
         and (a.created_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'consorcio'
    -- Crédito
    union all
    select 'credito', 'OS abertas', 'ordens de serviço', (select n from p where metrica = 'os_aberta'),
      (select count(*) from public.harvey_credito_os o where (o.criado_em_harvey at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'credito'
    union all
    select 'credito', 'Crédito solicitado', 'R$', (select round(v, 2) from p where metrica = 'os_aberta'),
      (select round(coalesce(sum(o.valor_solicitado), 0), 2) from public.harvey_credito_os o where (o.criado_em_harvey at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu = 'credito'
    -- R1 pela data da reunião (unidades que usam a agenda de closers)
    union all
    select p_bu, 'Reuniões no período (data da reunião)', 'reuniões', (select n from p where metrica = 'reuniao_periodo'),
      (select count(*) from public.meeting_slot_attendees a join public.meeting_slots ms on ms.id = a.meeting_slot_id join public.closers c on c.id = ms.closer_id
        where ms.meeting_type = 'r1' and c.bu = p_bu and coalesce(a.is_partner, false) = false
          and (ms.scheduled_at at time zone 'America/Sao_Paulo')::date between p_ini and p_fim)::numeric
    where p_bu in ('incorporador', 'consorcio', 'credito')
  )
  select l.bu, l.indicador, l.unidade, coalesce(l.painel, 0), coalesce(l.direto, 0), coalesce(l.painel, 0) = coalesce(l.direto, 0)
  from linhas l
$function$;

create or replace function ceo_private.bu_auditoria(p_bu text, p_ini date, p_fim date)
 returns table(bu text, indicador text, unidade text, painel numeric, direto numeric, confere boolean)
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  return query select * from ceo_private.auditoria(p_bu, p_ini, p_fim);
end $function$;

create or replace function public.ceo_bu_auditoria(p_bu text, p_ini date, p_fim date)
 returns table(bu text, indicador text, unidade text, painel numeric, direto numeric, confere boolean)
 language sql
 stable
 set search_path to 'public'
as $function$
  select * from ceo_private.bu_auditoria(p_bu, p_ini, p_fim)
$function$;

revoke all on function ceo_private.ev_pv_vendas_inc(date, date, timestamptz, timestamptz, text[]) from public, anon, authenticated;
revoke all on function ceo_private.auditoria(text, date, date) from public, anon, authenticated;
revoke all on function ceo_private.bu_auditoria(text, date, date) from public, anon;
revoke all on function public.ceo_bu_auditoria(text, date, date) from public, anon;
grant execute on function ceo_private.bu_auditoria(text, date, date) to authenticated, service_role;
grant execute on function public.ceo_bu_auditoria(text, date, date) to authenticated, service_role;