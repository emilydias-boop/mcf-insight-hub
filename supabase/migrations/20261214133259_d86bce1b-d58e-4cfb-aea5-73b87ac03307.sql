-- Painel do CEO: reuniões pela data da reunião (inclusive futuras), em todas as unidades com agenda.
-- Aditivo: nova métrica reuniao_periodo; ev_bu_* e as demais métricas ficam como estão.
create or replace function ceo_private.ev_reunioes_periodo(p_bu text, p_lo timestamptz, p_hi timestamptz, p_m text[])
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
$f$;

create or replace function ceo_private.eventos(p_bu text, p_ini date, p_fim date, p_m text[] default null::text[])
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
end $f$;

revoke all on function ceo_private.ev_reunioes_periodo(text, timestamptz, timestamptz, text[]) from public, anon, authenticated;