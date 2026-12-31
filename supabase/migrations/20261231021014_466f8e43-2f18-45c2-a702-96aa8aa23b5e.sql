-- 1) Eventos de renovação do Pós-Venda (função nova; ev_bu_* não ganham métrica nova)
create or replace function ceo_private.ev_pv_renovacao(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev language sql stable set search_path to 'public' as $f$
  select 'fila_renovacao'::text, t.created_at, true, coalesce(d.owner_profile_id::text, t.metadata->>'gerente'),
         coalesce(pg.full_name, 'Sem gerente'),
         case when t.evento = 'renovacao' and coalesce(t.metadata->>'movido','false') <> 'true' then 'Cliente já em atendimento'
              when c.em is not null then 'Contatado'
              else 'Aguardando contato' end,
         'negocio'::text, t.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         'Renovou em ' || to_char(t.created_at at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI')
           || case when c.em is not null then ' · primeiro contato em ' || to_char(c.em at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') else ' · sem contato registrado depois da renovação' end,
         ceo_private.horas_uteis(t.created_at, coalesce(c.em, now())), t.deal_id::text,
         jsonb_build_object('contato_em', c.em)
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
  where (p_m is null or 'fila_renovacao' = any(p_m))
    and t.origin_para = 'b05a0000-0000-4000-8000-000000000002'
    and (t.evento = 'entrada_renovacao'
      or (t.evento = 'renovacao' and coalesce(t.metadata->>'combo','false') <> 'true' and not (t.metadata ? 'erro')))
    and t.created_at >= p_lo and t.created_at < p_hi
$f$;
revoke all on function ceo_private.ev_pv_renovacao(date,date,timestamptz,timestamptz,text[]) from public, anon;
grant execute on function ceo_private.ev_pv_renovacao(date,date,timestamptz,timestamptz,text[]) to authenticated, service_role;

-- 2) Fila atual da etapa "Renovação" (admin), contada a partir da renovação mais recente do cliente
create or replace function ceo_private.pos_venda_fila_renovacao()
returns table(deal_id uuid, cliente text, gerente text, entrada_em timestamptz, contato_em timestamptz, horas_uteis numeric, situacao text)
language plpgsql stable security definer set search_path to 'public' as $f$
begin
  perform ceo_private.assert_admin();
  return query
    select d.id, coalesce(nullif(btrim(d.name), ''), 'Sem nome'), coalesce(pg.full_name, 'Sem gerente'),
           e.em, c.em, ceo_private.horas_uteis(e.em, coalesce(c.em, now())),
           case when c.em is not null then 'contatado' else 'aguardando' end
    from public.crm_deals d
    left join public.profiles pg on pg.id = d.owner_profile_id
    cross join lateral (select coalesce(
        (select max(t.created_at) from public.crm_cliente_timeline t where t.deal_id = d.id and t.evento in ('entrada_renovacao','renovacao')),
        d.stage_moved_at, d.created_at) em) e
    left join lateral (
      select min(z.em) em from (
        select min(a.created_at) em from public.deal_activities a
        where a.deal_id = d.id::text and a.activity_type = 'pos_venda_nota_contato' and a.created_at >= e.em
        union all
        select min(r.created_at) from public.pos_venda_reunioes r where r.deal_id = d.id and r.created_at >= e.em
      ) z
    ) c on true
    where d.origin_id = 'b05a0000-0000-4000-8000-000000000002'
      and d.stage_id = 'b05a0001-0000-4000-8000-000000000006'
      and coalesce(d.is_archived, false) = false and d.merged_into_deal_id is null
    order by e.em;
end $f$;
revoke all on function ceo_private.pos_venda_fila_renovacao() from public, anon;
grant execute on function ceo_private.pos_venda_fila_renovacao() to authenticated, service_role;

create or replace function public.ceo_pos_venda_fila_renovacao()
returns table(deal_id uuid, cliente text, gerente text, entrada_em timestamptz, contato_em timestamptz, horas_uteis numeric, situacao text)
language sql stable set search_path to 'public' as $f$
  select * from ceo_private.pos_venda_fila_renovacao()
$f$;
revoke all on function public.ceo_pos_venda_fila_renovacao() from public, anon;
grant execute on function public.ceo_pos_venda_fila_renovacao() to authenticated, service_role;

-- 3) Liga os eventos de renovação à aba Pós-Venda e cria o grupo "Renovação" no comparativo de vendas.
--    Troca apenas o trecho indicado de cada função; se o trecho não estiver como esperado, nada é alterado.
do $m$
declare v_def text; v_old text; v_new text;
begin
  v_def := pg_get_functiondef('ceo_private.eventos(text,date,date,text[])'::regprocedure);
  v_old := $o$if p_bu = 'pos_venda' then mais := mais || ' union all select * from ceo_private.ev_pv_consorcio($1,$2,$3,$4,$5)'; end if;$o$;
  v_new := $n$if p_bu = 'pos_venda' then mais := mais || ' union all select * from ceo_private.ev_pv_consorcio($1,$2,$3,$4,$5) union all select * from ceo_private.ev_pv_renovacao($1,$2,$3,$4,$5)'; end if;$n$;
  if position(v_old in v_def) = 0 then raise exception 'ceo_private.eventos: trecho esperado não encontrado'; end if;
  execute replace(v_def, v_old, v_new);

  v_def := pg_get_functiondef('ceo_private.ev_bu_pos_venda(date,date,timestamptz,timestamptz,text[])'::regprocedure);
  v_old := $o$when exists (select 1 from public.crm_cliente_timeline t where t.evento = 'entrada_venda' and t.metadata->>'transacao' = v.hubla_id) then 'Entrou em Novos licenciados'$o$;
  v_new := $n$when exists (select 1 from public.crm_cliente_timeline t where t.evento in ('entrada_renovacao','renovacao') and t.metadata->>'transacao' = v.hubla_id) then 'Renovação'
              $n$ || v_old;
  if position(v_old in v_def) = 0 then raise exception 'ceo_private.ev_bu_pos_venda: trecho esperado não encontrado'; end if;
  execute replace(v_def, v_old, v_new);
end $m$;

-- 4) Mesma regra de leitura da cópia de segurança, avaliada uma vez por consulta
drop policy "Somente admin le backup renovacao" on public.backup_renovacao_pos_venda_20261231;
create policy "Somente admin le backup renovacao" on public.backup_renovacao_pos_venda_20261231
  for select to authenticated using (has_role((select auth.uid()), 'admin'::app_role));