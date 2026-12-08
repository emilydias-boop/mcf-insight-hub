do $mig$
declare corpo text;
begin
 select prosrc into corpo from pg_proc where oid='ceo_private.ev_agenda(text,timestamptz,timestamptz,text[])'::regprocedure;
 corpo:=replace(corpo, '''closer'', c.name', '''closer'', c.name, ''closer_id'', c.id, ''sdr_id'', a.booked_by');
 corpo:=replace(corpo, '''status'', a.status, ''sdr'', pb.full_name', '''status'', a.status, ''sdr'', pb.full_name, ''sdr_id'', a.booked_by');
 execute format('create or replace function ceo_private.ev_agenda(p_bu text,p_lo timestamptz,p_hi timestamptz,p_m text[]) returns setof ceo_private.ev language sql stable set search_path=public as %L',corpo);
end $mig$;

create or replace function ceo_private.eventos(p_bu text,p_ini date,p_fim date,p_m text[] default null)
returns setof ceo_private.ev language plpgsql stable set search_path=public as $$
declare lo timestamptz:=(p_ini::timestamp at time zone 'America/Sao_Paulo'); hi timestamptz:=((p_fim+1)::timestamp at time zone 'America/Sao_Paulo');
begin
 if p_bu is null or p_bu not in ('incorporador','consorcio','pos_venda','credito')
    or to_regprocedure(format('ceo_private.ev_bu_%s(date,date,timestamptz,timestamptz,text[])',p_bu)) is null then
  raise exception 'Unidade ainda não disponível: %',p_bu using errcode='22023';end if;
 return query execute format($sql$
  select e.metrica,e.ts,e.tem_hora,coalesce(cp.id::text,e.pessoa_id),e.pessoa,e.grupo,
   e.registro_tipo,e.registro_id,e.titulo,e.detalhe,e.valor,e.chave,
   coalesce(e.extra,'{}'::jsonb)||jsonb_build_object('pessoas',to_jsonb(array_remove(array[
    coalesce(cp.id::text,e.pessoa_id),e.pessoa_id,e.extra->>'sdr_id',e.extra->>'gr_id',c2p.id::text,e.extra->>'closer_id'
   ],null)))
  from ceo_private.ev_bu_%s($1,$2,$3,$4,$5) e
  left join public.closers c on c.id::text=e.pessoa_id
  left join lateral(select p.id from public.profiles p where c.email is not null and lower(btrim(p.email))=lower(btrim(c.email)) order by p.id limit 1)cp on true
  left join public.closers c2 on c2.id::text=e.extra->>'closer_id'
  left join lateral(select p.id from public.profiles p where c2.email is not null and lower(btrim(p.email))=lower(btrim(c2.email)) order by p.id limit 1)c2p on true
 $sql$,p_bu) using p_ini,p_fim,lo,hi,p_m;
end $$;

create or replace function ceo_private.pessoa_evento(p_pessoa text,p_id text,p_extra jsonb) returns boolean
language sql immutable set search_path=public as $$select p_pessoa is null or p_pessoa=coalesce(p_id,'-') or coalesce(p_extra->'pessoas','[]'::jsonb)?p_pessoa$$;

do $mig$
declare corpo text;
begin
 select prosrc into corpo from pg_proc where oid='ceo_private.bu_resumo(text,date,date,text,text)'::regprocedure;
 corpo:=replace(corpo,'ev.chave, coalesce(ev.pessoa_id, ''-'') pid','ev.chave, ev.extra, coalesce(ev.pessoa_id, ''-'') pid');
 corpo:=replace(corpo,'p_pessoa is null or e.pid = p_pessoa','ceo_private.pessoa_evento(p_pessoa,e.pid,e.extra)');
 execute format('create or replace function ceo_private.bu_resumo(p_bu text,p_ini date,p_fim date,p_turno text,p_pessoa text) returns jsonb language plpgsql stable security definer set search_path=public as %L',corpo);
 select prosrc into corpo from pg_proc where oid='ceo_private.bu_registros(text,date,date,text,text,text,text,int,int)'::regprocedure;
 corpo:=replace(corpo,'p_pessoa is null or q.pid = p_pessoa','ceo_private.pessoa_evento(p_pessoa,q.pid,q.extra)');
 execute format('create or replace function ceo_private.bu_registros(p_bu text,p_ini date,p_fim date,p_metrica text,p_turno text,p_pessoa text,p_grupo text,p_limit int,p_offset int)
  returns table(metrica text,ts timestamptz,turno text,pessoa_id text,pessoa text,grupo text,registro_tipo text,registro_id text,titulo text,detalhe text,valor numeric,extra jsonb,total bigint)
  language plpgsql stable security definer set search_path=public as %L',corpo);
end $mig$;
revoke all on function ceo_private.pessoa_evento(text,text,jsonb) from public,anon,authenticated;