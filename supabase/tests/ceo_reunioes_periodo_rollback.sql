-- Painel do CEO: indicador "Reuniões no período (pela data da reunião)".
-- Ensaio sem gravação: aplica as funções dentro do bloco, confere e termina com um erro proposital
-- (ENSAIO_OK_DESFEITO + números), que desfaz tudo. Qualquer outra mensagem é falha do ensaio.
DO $ensaio$
DECLARE admin_id uuid; inc jsonb; con jsonb; rebeca text; antes jsonb; antes_inc jsonb; r jsonb; rr jsonb; ri jsonb; n int; nr int; saida text;
BEGIN
  SELECT user_id INTO admin_id FROM public.user_roles WHERE role='admin' ORDER BY user_id LIMIT 1;
  SELECT id::text INTO rebeca FROM public.profiles WHERE full_name ILIKE 'Rebeca Carlos%' LIMIT 1;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
  antes := public.ceo_bu_resumo('pos_venda','2026-11-01','2026-11-30');
  antes_inc := public.ceo_bu_resumo('incorporador','2026-11-01','2026-11-30');

  EXECUTE $d1$create or replace function ceo_private.ev_reunioes_periodo(p_bu text, p_lo timestamptz, p_hi timestamptz, p_m text[])
returns setof ceo_private.ev
language sql stable
set search_path to 'public'
as $f$
  -- Reuniões pela DATA DA REUNIÃO (inclusive futuras), em todas as situações. Uma linha por reunião.
  with reag as materialized (
    select distinct da.metadata->>'reuniao_id' as rid
    from public.deal_activities da
    where p_bu = 'pos_venda' and da.activity_type = 'pos_venda_reuniao_reagendada'
  )
  select 'reuniao_periodo'::text, r.inicio, true, r.gerente_id::text, coalesce(pg.full_name, 'Sem gerente'),
         case r.status when 'realizada' then 'Realizada' when 'no_show' then 'No-show' when 'cancelada' then 'Cancelada'
              else case when r.inicio < now() then 'Sem desfecho registrado'
                        when rg.rid is not null then 'A realizar · reagendada'
                        else 'A realizar' end end,
         'negocio'::text, r.deal_id::text, coalesce(nullif(btrim(d.name), ''), 'Sem nome'),
         initcap(replace(coalesce(r.tipo, 'reunião'), '_', ' ')) || ' · marcada em '
           || to_char(r.created_at at time zone 'America/Sao_Paulo', 'DD/MM/YY') || ' por ' || coalesce(pc.full_name, '—'),
         null::numeric, r.id::text,
         jsonb_build_object('status', r.status, 'reuniao_id', r.id, 'tipo', r.tipo, 'reagendada', rg.rid is not null)
  from public.pos_venda_reunioes r
  left join public.crm_deals d on d.id = r.deal_id
  left join public.profiles pc on pc.id = r.created_by
  left join public.profiles pg on pg.id = r.gerente_id
  left join reag rg on rg.rid = r.id::text
  where p_bu = 'pos_venda' and (p_m is null or 'reuniao_periodo' = any(p_m))
    and r.inicio >= p_lo and r.inicio < p_hi
  union all
  select 'reuniao_periodo'::text, ms.scheduled_at, true, c.id::text, coalesce(c.name, 'Sem closer'),
         case when a.status in ('completed', 'contract_paid', 'refunded') then 'Realizada'
              when a.status = 'no_show' then 'No-show'
              when a.status = 'cancelled' then 'Cancelada'
              when a.status = 'rescheduled' then 'Reagendada'
              when ms.scheduled_at < now() then 'Sem desfecho registrado'
              when coalesce(a.is_reschedule, false) then 'A realizar · reagendada'
              else 'A realizar' end,
         'negocio'::text, a.deal_id::text, coalesce(nullif(btrim(a.attendee_name), ''), 'Sem nome'),
         'Agendado por ' || coalesce(pb.full_name, '—')
           || ' em ' || to_char(coalesce(a.booked_at, a.created_at) at time zone 'America/Sao_Paulo', 'DD/MM/YY'),
         null::numeric, a.id::text,
         jsonb_build_object('status', a.status, 'sdr', pb.full_name, 'sdr_id', a.booked_by, 'reagendada', coalesce(a.is_reschedule, false))
  from public.meeting_slot_attendees a
  join public.meeting_slots ms on ms.id = a.meeting_slot_id
  join public.closers c on c.id = ms.closer_id
  left join public.profiles pb on pb.id = a.booked_by
  where p_bu <> 'pos_venda' and (p_m is null or 'reuniao_periodo' = any(p_m))
    and ms.meeting_type = 'r1' and c.bu = p_bu
    and coalesce(a.is_partner, false) = false
    and ms.scheduled_at >= p_lo and ms.scheduled_at < p_hi
$f$;$d1$;
  EXECUTE $d2$create or replace function ceo_private.eventos(p_bu text, p_ini date, p_fim date, p_m text[] default null::text[])
returns setof ceo_private.ev
language plpgsql stable
set search_path to 'public'
as $f$
declare lo timestamptz:=(p_ini::timestamp at time zone 'America/Sao_Paulo'); hi timestamptz:=((p_fim+1)::timestamp at time zone 'America/Sao_Paulo');
  mais text := '';
begin
 if p_bu is null or p_bu not in ('incorporador','consorcio','pos_venda','credito')
    or to_regprocedure(format('ceo_private.ev_bu_%s(date,date,timestamptz,timestamptz,text[])',p_bu)) is null then
  raise exception 'Unidade ainda não disponível: %',p_bu using errcode='22023';end if;
 mais := format(' union all select * from ceo_private.ev_reunioes_periodo(%L,$3,$4,$5)', p_bu);
 if p_bu = 'pos_venda' then mais := mais || ' union all select * from ceo_private.ev_pv_consorcio($1,$2,$3,$4,$5)'; end if;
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
end $f$;$d2$;
  EXECUTE $d3$revoke all on function ceo_private.ev_reunioes_periodo(text, timestamptz, timestamptz, text[]) from public, anon, authenticated;$d3$;

  -- nada do que já existia muda: só entra a métrica nova
  r := public.ceo_bu_resumo('pos_venda','2026-11-01','2026-11-30');
  IF (r->'cards') - 'reuniao_periodo' <> antes->'cards' OR (r->'turnos') - 'reuniao_periodo' <> antes->'turnos' OR (r->'grupos') - 'reuniao_periodo' <> antes->'grupos'
     OR r->'extras' <> antes->'extras' THEN RAISE EXCEPTION 'Pós-Venda: métrica antiga mudou'; END IF;
  ri := public.ceo_bu_resumo('incorporador','2026-11-01','2026-11-30');
  IF (ri->'cards') - 'reuniao_periodo' <> antes_inc->'cards' OR (ri->'turnos') - 'reuniao_periodo' <> antes_inc->'turnos' THEN RAISE EXCEPTION 'Incorporador: métrica antiga mudou'; END IF;
  -- realizada e no-show do novo indicador = os que já existiam (mesma data, mesma régua)
  IF coalesce((SELECT (g->>'n')::int FROM jsonb_array_elements(r->'grupos'->'reuniao_periodo') g WHERE g->>'grupo'='Realizada'),0) <> coalesce((r->'cards'->'realizada'->>'n')::int,0)
     OR coalesce((SELECT (g->>'n')::int FROM jsonb_array_elements(r->'grupos'->'reuniao_periodo') g WHERE g->>'grupo'='No-show'),0) <> coalesce((r->'cards'->'no_show'->>'n')::int,0) THEN RAISE EXCEPTION 'Pós-Venda: realizada/no-show divergem'; END IF;
  IF coalesce((SELECT (g->>'n')::int FROM jsonb_array_elements(ri->'grupos'->'reuniao_periodo') g WHERE g->>'grupo'='Realizada'),0) <> coalesce((ri->'cards'->'realizada'->>'n')::int,0)
     OR coalesce((SELECT (g->>'n')::int FROM jsonb_array_elements(ri->'grupos'->'reuniao_periodo') g WHERE g->>'grupo'='No-show'),0) <> coalesce((ri->'cards'->'no_show'->>'n')::int,0) THEN RAISE EXCEPTION 'Incorporador: realizada/no-show divergem'; END IF;

  -- semana 14 a 20/12/2026 (futura): total = agenda, por status e por turno fecham no total
  r := public.ceo_bu_resumo('pos_venda','2026-12-14','2026-12-20');
  SELECT count(*) INTO n FROM public.pos_venda_reunioes x WHERE (x.inicio AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN '2026-12-14' AND '2026-12-20';
  IF n = 0 OR (r->'cards'->'reuniao_periodo'->>'n')::int <> n THEN RAISE EXCEPTION 'Total x agenda: % <> %', r->'cards'->'reuniao_periodo'->>'n', n; END IF;
  IF (SELECT sum((g->>'n')::int) FROM jsonb_array_elements(r->'grupos'->'reuniao_periodo') g) <> n THEN RAISE EXCEPTION 'Status não fecha no total'; END IF;
  IF (SELECT sum(v::int) FROM jsonb_each_text(r->'turnos'->'reuniao_periodo') t(k,v)) <> n THEN RAISE EXCEPTION 'Turnos não fecham no total'; END IF;
  IF r->'turnos'->'reuniao_periodo' ? 'sem_horario' THEN RAISE EXCEPTION 'Reunião sem horário'; END IF;
  -- "Agendamentos feitos" continua pela data em que foi marcada
  IF coalesce((r->'cards'->'agendada'->>'n')::int,0) <> (SELECT count(*) FROM public.pos_venda_reunioes x WHERE (x.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN '2026-12-14' AND '2026-12-20') THEN RAISE EXCEPTION 'Agendamentos feitos mudou'; END IF;
  -- drill down: ranking soma o total; registros trazem o total; filtro de pessoa = reuniões do gerente
  IF (SELECT sum(k.n) FROM public.ceo_bu_ranking('pos_venda','2026-12-14','2026-12-20','reuniao_periodo',NULL) k) <> n THEN RAISE EXCEPTION 'Ranking não soma o total'; END IF;
  IF (SELECT max(k.total) FROM public.ceo_bu_registros('pos_venda','2026-12-14','2026-12-20','reuniao_periodo',NULL,NULL,NULL,50,0) k) <> n THEN RAISE EXCEPTION 'Registros'; END IF;
  rr := public.ceo_bu_resumo('pos_venda','2026-12-14','2026-12-20',NULL,rebeca);
  SELECT count(*) INTO nr FROM public.pos_venda_reunioes x WHERE x.gerente_id::text = rebeca AND (x.inicio AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN '2026-12-14' AND '2026-12-20';
  IF coalesce((rr->'cards'->'reuniao_periodo'->>'n')::int,0) <> nr THEN RAISE EXCEPTION 'Filtro de pessoa: % <> %', rr->'cards'->'reuniao_periodo'->>'n', nr; END IF;
  IF (SELECT max(k.total) FROM public.ceo_bu_registros('pos_venda','2026-12-14','2026-12-20','reuniao_periodo','manha',rebeca,NULL,50,0) k)
     IS DISTINCT FROM nullif(coalesce((rr->'turnos'->'reuniao_periodo'->>'manha')::int,0),0)::bigint THEN RAISE EXCEPTION 'Turno + pessoa'; END IF;
  -- virada do ano e período sem reunião não quebram
  inc := public.ceo_bu_resumo('incorporador','2026-12-14','2026-12-20'); con := public.ceo_bu_resumo('consorcio','2026-12-14','2026-12-20');
  IF public.ceo_bu_resumo('credito','2026-12-28','2027-01-03') IS NULL OR inc IS NULL OR con IS NULL THEN RAISE EXCEPTION 'Outras unidades'; END IF;
  -- não-admin não lê; visitante não executa a função nova
  PERFORM set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}',true);
  BEGIN PERFORM public.ceo_bu_resumo('pos_venda','2026-12-14','2026-12-20'); RAISE EXCEPTION 'Não-admin leu'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF has_function_privilege('anon','ceo_private.ev_reunioes_periodo(text,timestamptz,timestamptz,text[])','execute')
     OR has_function_privilege('authenticated','ceo_private.ev_reunioes_periodo(text,timestamptz,timestamptz,text[])','execute') THEN RAISE EXCEPTION 'Função nova exposta'; END IF;
  saida := jsonb_build_object(
    'sem_filtro', jsonb_build_object('total', r->'cards'->'reuniao_periodo'->'n', 'status', r->'grupos'->'reuniao_periodo', 'turnos', r->'turnos'->'reuniao_periodo',
       'agendamentos_feitos', r->'cards'->'agendada'->'n', 'realizada', r->'cards'->'realizada'->'n', 'no_show', r->'cards'->'no_show'->'n'),
    'rebeca', jsonb_build_object('total', rr->'cards'->'reuniao_periodo'->'n', 'status', rr->'grupos'->'reuniao_periodo', 'turnos', rr->'turnos'->'reuniao_periodo',
       'agendamentos_feitos', rr->'cards'->'agendada'->'n', 'realizada', rr->'cards'->'realizada'->'n', 'no_show', rr->'cards'->'no_show'->'n'),
    'incorporador_semana', inc->'grupos'->'reuniao_periodo', 'consorcio_semana', con->'grupos'->'reuniao_periodo')::text;
  RAISE EXCEPTION 'ENSAIO_OK_DESFEITO %', saida;
END $ensaio$;
