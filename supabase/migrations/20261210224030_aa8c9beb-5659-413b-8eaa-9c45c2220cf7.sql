-- 1) Configuração do Painel do CEO (admin only)
create table public.ceo_config (
  chave text primary key,
  valor text not null,
  descricao text not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid,
  constraint ceo_config_semana_inicio check (chave <> 'semana_inicio' or valor in ('dom','seg','ter','qua','qui','sex','sab'))
);
grant select, update on public.ceo_config to authenticated;
grant all on public.ceo_config to service_role;
alter table public.ceo_config enable row level security;
create policy "Admins leem a configuração do painel do CEO" on public.ceo_config
  for select to authenticated using (public.has_role((select auth.uid()), 'admin'));
create policy "Admins alteram a configuração do painel do CEO" on public.ceo_config
  for update to authenticated using (public.has_role((select auth.uid()), 'admin')) with check (public.has_role((select auth.uid()), 'admin'));
insert into public.ceo_config (chave, valor, descricao) values
  ('semana_inicio', 'qui', 'Dia em que começa a semana do Painel do CEO (sempre 7 dias corridos)');
create trigger ceo_config_carimbo before update on public.ceo_config
  for each row execute function ceo_private.rk_pesos_carimbo();

-- 2) Eventos novos da aba Pós-Venda: encaminhamentos ao Consórcio e cartas fechadas a partir deles
create or replace function ceo_private.ev_pv_consorcio(p_ini date, p_fim date, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev
language sql stable set search_path to 'public'
as $function$
  with enc as materialized (
    select da.created_at, da.user_id, da.deal_id as deal_origem, da.metadata->>'deal_destino_id' as deal_destino
    from public.deal_activities da
    where da.activity_type = 'encaminhamento_bu' and da.metadata->>'bu' = 'consorcio'
      and da.metadata->>'deal_destino_id' is not null
  ),
  pr as materialized (
    select p.id, p.deal_id::text as deal, p.status, p.tipo_produto, p.valor_credito, greatest(coalesce(p.qtd_cartas, 1), 1) as qtd,
           coalesce(p.aceite_at, ((coalesce(p.aceite_date, p.proposal_date)::timestamp + interval '12 hours') at time zone 'America/Sao_Paulo')) as ts,
           p.aceite_at is not null as tem_hora,
           coalesce(p.aceite_date, (p.aceite_at at time zone 'America/Sao_Paulo')::date, p.proposal_date) as dia,
           coalesce(kk.n, greatest(coalesce(p.qtd_cartas, 1), 1)) as cartas, coalesce(kk.credito, p.valor_credito) as credito, kk.n as itens,
           coalesce(p.aceite_by, p.created_by) as fechou
    from public.consorcio_proposals p
    left join lateral (select count(*) n, sum(k.valor_credito) credito from public.consorcio_proposal_cartas k where k.proposal_id = p.id having count(*) > 0) kk on true
    where p.deleted_at is null and coalesce(p.carta_excluida, false) = false
      and p.deal_id::text in (select e.deal_destino from enc e)
  )
  -- encaminhamentos Pós-Venda → Consórcio, com a situação do cliente no negócio de destino
  select 'enc_consorcio'::text, e.created_at, true, e.user_id::text, coalesce(pg.full_name, 'Sem atribuição'),
         case when a.n > 0 then 'Carta fechada' when o.pend > 0 then 'Proposta em aberto'
              when o.ac > 0 then 'Carta anterior ao encaminhamento' when o.rec > 0 then 'Proposta recusada' else 'Sem proposta' end,
         'negocio'::text, e.deal_destino, coalesce(nullif(btrim(dd.name), ''), nullif(btrim(dor.name), ''), 'Sem nome'),
         case when a.n > 0 then 'Carta fechada em ' || to_char(a.primeira at time zone 'America/Sao_Paulo', 'DD/MM/YY') || ' · ' || a.cartas || ' carta(s) · R$ '
                                 || replace(to_char(coalesce(a.credito, 0), 'FM999G999G999G990'), ',', '.')
              when o.pend > 0 then 'Proposta em aberto desde ' || to_char(o.ultima, 'DD/MM/YY')
              when o.ac > 0 then 'Já tinha proposta aceita antes deste encaminhamento'
              when o.rec > 0 then 'Proposta recusada'
              else 'Sem proposta até agora' end,
         null::numeric, coalesce(dd.contact_id::text, dor.contact_id::text, e.deal_destino),
         jsonb_build_object('deal_origem', e.deal_origem, 'contact_id', coalesce(dd.contact_id, dor.contact_id),
                            'status', case when a.n > 0 then 'carta' when o.pend > 0 then 'proposta' else 'sem_proposta' end,
                            'cartas', a.cartas, 'valor_cartas', a.credito, 'carta_em', a.primeira)
  from enc e
  left join public.crm_deals dd on dd.id::text = e.deal_destino
  left join public.crm_deals dor on dor.id::text = e.deal_origem
  left join public.profiles pg on pg.id = e.user_id
  left join lateral (
    select count(*) n, sum(x.cartas) cartas, sum(x.credito) credito, min(x.ts) primeira from pr x
    where x.deal = e.deal_destino and x.status = 'aceita'
      and case when x.tem_hora then x.ts >= e.created_at else x.dia >= (e.created_at at time zone 'America/Sao_Paulo')::date end
  ) a on true
  left join lateral (
    select count(*) filter (where x.status = 'pendente') pend, count(*) filter (where x.status = 'recusada') rec,
           count(*) filter (where x.status = 'aceita') ac, max(x.dia) filter (where x.status = 'pendente') ultima
    from pr x where x.deal = e.deal_destino
  ) o on true
  where (p_m is null or 'enc_consorcio' = any(p_m))
    and e.created_at >= p_lo and e.created_at < p_hi
  union all
  -- cartas fechadas (itens das propostas aceitas) no negócio de destino; o crédito vai para o encaminhamento
  -- mais recente anterior ao aceite. Aceite anterior a todo encaminhamento fica "sem vínculo".
  select case when g.created_at is null then 'carta_sem_vinculo' else 'carta_encaminhada' end,
         x.ts, x.tem_hora, g.user_id::text,
         case when g.created_at is null then 'Sem vínculo com encaminhamento' else coalesce(pg.full_name, 'Sem atribuição') end,
         coalesce(nullif(btrim(it.tipo), ''), 'Sem tipo'),
         'negocio'::text, x.deal, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         case when g.created_at is null then 'Proposta aceita antes do encaminhamento'
              else 'Encaminhado em ' || to_char(g.created_at at time zone 'America/Sao_Paulo', 'DD/MM/YY') || ' por ' || coalesce(pg.full_name, '—') end
           || ' · fechado por ' || coalesce(pf.full_name, '—') || ' · proposta com ' || x.cartas || ' carta(s)',
         it.valor, x.id::text,
         jsonb_build_object('proposta_id', x.id, 'contact_id', d.contact_id, 'deal_origem', g.deal_origem, 'enc_em', g.created_at,
                            'dias', case when g.created_at is null then null else round(greatest(extract(epoch from (x.ts - g.created_at)), 0) / 86400.0, 2) end)
  from pr x
  left join lateral (
    select e.user_id, e.created_at, e.deal_origem from enc e
    where e.deal_destino = x.deal
      and case when x.tem_hora then x.ts >= e.created_at else x.dia >= (e.created_at at time zone 'America/Sao_Paulo')::date end
    order by e.created_at desc limit 1
  ) g on true
  cross join lateral (
    select k.valor_credito as valor, coalesce(k.tipo_produto, x.tipo_produto) as tipo
    from public.consorcio_proposal_cartas k where k.proposal_id = x.id
    union all
    select x.valor_credito / x.qtd, x.tipo_produto from generate_series(1, x.qtd) s where x.itens is null
  ) it
  left join public.crm_deals d on d.id::text = x.deal
  left join public.profiles pg on pg.id = g.user_id
  left join public.profiles pf on pf.id = x.fechou
  where (p_m is null or p_m && array['carta_encaminhada', 'carta_sem_vinculo'])
    and x.status = 'aceita' and x.dia between p_ini and p_fim
$function$;
revoke all on function ceo_private.ev_pv_consorcio(date, date, timestamptz, timestamptz, text[]) from public, anon, authenticated;

-- 3) A lista de eventos do Pós-Venda passa a incluir os novos (demais unidades sem mudança)
create or replace function ceo_private.eventos(p_bu text, p_ini date, p_fim date, p_m text[] default null::text[])
returns setof ceo_private.ev
language plpgsql stable set search_path to 'public'
as $function$
declare lo timestamptz:=(p_ini::timestamp at time zone 'America/Sao_Paulo'); hi timestamptz:=((p_fim+1)::timestamp at time zone 'America/Sao_Paulo');
  mais text := '';
begin
 if p_bu is null or p_bu not in ('incorporador','consorcio','pos_venda','credito')
    or to_regprocedure(format('ceo_private.ev_bu_%s(date,date,timestamptz,timestamptz,text[])',p_bu)) is null then
  raise exception 'Unidade ainda não disponível: %',p_bu using errcode='22023';end if;
 if p_bu = 'pos_venda' then mais := ' union all select * from ceo_private.ev_pv_consorcio($1,$2,$3,$4,$5)'; end if;
 return query execute format($sql$
  select e.metrica,e.ts,e.tem_hora,coalesce(cp.id::text,e.pessoa_id),e.pessoa,e.grupo,
   e.registro_tipo,e.registro_id,e.titulo,e.detalhe,e.valor,e.chave,
   coalesce(e.extra,'{}'::jsonb)||jsonb_build_object('pessoas',to_jsonb(array_remove(array[
    coalesce(cp.id::text,e.pessoa_id),e.pessoa_id,e.extra->>'sdr_id',e.extra->>'gr_id',c2p.id::text,e.extra->>'closer_id'
   ],null)))
  from (select * from ceo_private.ev_bu_%s($1,$2,$3,$4,$5)%s) e
  left join public.closers c on c.id::text=e.pessoa_id
  left join lateral(select p.id from public.profiles p where c.email is not null and lower(btrim(p.email))=lower(btrim(c.email)) order by p.id limit 1)cp on true
  left join public.closers c2 on c2.id::text=e.extra->>'closer_id'
  left join lateral(select p.id from public.profiles p where c2.email is not null and lower(btrim(p.email))=lower(btrim(c2.email)) order by p.id limit 1)c2p on true
 $sql$,p_bu,mais) using p_ini,p_fim,lo,hi,p_m;
end $function$;

-- 4) Primeira data com dado dos encaminhamentos ao Consórcio (para a comparação dizer "sem base")
do $do$
declare def text; novo text;
  alvo constant text := $a$'agenda', (select (min(r.created_at) at time zone tz)::date from public.pos_venda_reunioes r));$a$;
begin
  def := pg_get_functiondef('ceo_private.bu_bases(text)'::regprocedure);
  if position(alvo in def) = 0 then raise exception 'ceo_private.bu_bases mudou: trecho do Pós-Venda não encontrado'; end if;
  novo := replace(def, alvo, $n$'agenda', (select (min(r.created_at) at time zone tz)::date from public.pos_venda_reunioes r),
      'enc_consorcio', (select (min(a.created_at) at time zone tz)::date from public.deal_activities a
                        where a.activity_type = 'encaminhamento_bu' and a.metadata->>'bu' = 'consorcio'));$n$);
  execute novo;
end $do$;

-- 5) Resumo e ranking de GRs dos encaminhamentos ao Consórcio
create or replace function ceo_private.pv_consorcio(p_ini date, p_fim date, p_turno text, p_pessoa text)
returns jsonb
language plpgsql stable security definer set search_path to 'public'
as $function$
declare r jsonb;
begin
  perform ceo_private.assert_admin();
  perform ceo_private.valida_periodo(p_ini, p_fim);
  with e as materialized (
    select ev.metrica, ev.valor, ev.chave, ev.extra, coalesce(ev.pessoa_id, '-') pid, ev.pessoa,
           case when ev.tem_hora then ceo_private.turno(ev.ts) else 'sem_horario' end turno
    from ceo_private.eventos('pos_venda', p_ini, p_fim, array['enc_consorcio', 'carta_encaminhada', 'carta_sem_vinculo']) ev
    where ev.metrica in ('enc_consorcio', 'carta_encaminhada', 'carta_sem_vinculo')
  ),
  f as (select * from e where p_turno is null or e.turno = p_turno),
  v as (select * from f where f.metrica <> 'carta_sem_vinculo' and ceo_private.pessoa_evento(p_pessoa, f.pid, f.extra)),
  pp as (select distinct v.pid, v.chave, (v.extra->>'dias')::numeric dias from v where v.metrica = 'carta_encaminhada'),
  ag as (
    select grouping(v.pid) = 1 as total, v.pid, max(v.pessoa) pessoa,
           count(*) filter (where v.metrica = 'enc_consorcio') encaminhamentos,
           count(distinct v.chave) filter (where v.metrica = 'enc_consorcio') clientes,
           count(distinct v.chave) filter (where v.metrica = 'enc_consorcio' and v.extra->>'status' = 'carta') clientes_com_carta,
           count(*) filter (where v.metrica = 'carta_encaminhada') cartas,
           count(distinct v.chave) filter (where v.metrica = 'carta_encaminhada') propostas,
           coalesce(sum(v.valor) filter (where v.metrica = 'carta_encaminhada'), 0) valor
    from v group by grouping sets ((v.pid), ())
  ),
  l as (
    select ag.total, ag.cartas, ag.valor, ag.encaminhamentos, ag.pessoa,
           jsonb_build_object(
             'pessoa_id', ag.pid, 'pessoa', case when ag.pid = '-' then 'Sem atribuição' else ag.pessoa end,
             'encaminhamentos', ag.encaminhamentos, 'clientes', ag.clientes, 'clientes_com_carta', ag.clientes_com_carta,
             'cartas', ag.cartas, 'propostas', ag.propostas, 'valor', ag.valor,
             'conversao', case when ag.clientes > 0 then round(100.0 * ag.clientes_com_carta / ag.clientes, 1) end,
             'dias_medio', (select round(avg(pp.dias), 1) from pp where ag.total or pp.pid = ag.pid)) j
    from ag
  )
  select jsonb_build_object(
    'total', (select l.j - 'pessoa_id' - 'pessoa' from l where l.total),
    'grs', coalesce((select jsonb_agg(l.j order by l.cartas desc, l.valor desc, l.encaminhamentos desc, l.pessoa) from l where not l.total), '[]'::jsonb),
    'sem_vinculo', (select jsonb_build_object('propostas', count(distinct f.chave), 'cartas', count(*), 'valor', coalesce(sum(f.valor), 0))
                    from f where f.metrica = 'carta_sem_vinculo'),
    'periodo', jsonb_build_object('ini', p_ini, 'fim', p_fim),
    'gerado_em', now()
  ) into r;
  return r;
end $function$;
revoke all on function ceo_private.pv_consorcio(date, date, text, text) from public, anon;
grant execute on function ceo_private.pv_consorcio(date, date, text, text) to authenticated, service_role;

create or replace function public.ceo_bu_pv_consorcio(p_ini date, p_fim date, p_turno text default null, p_pessoa text default null)
returns jsonb
language sql stable set search_path to 'public'
as $function$
  select ceo_private.pv_consorcio(p_ini, p_fim, p_turno, p_pessoa)
$function$;
revoke all on function public.ceo_bu_pv_consorcio(date, date, text, text) from public, anon;
grant execute on function public.ceo_bu_pv_consorcio(date, date, text, text) to authenticated, service_role;