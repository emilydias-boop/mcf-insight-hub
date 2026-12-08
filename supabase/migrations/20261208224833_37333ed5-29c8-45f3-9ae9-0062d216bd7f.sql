create or replace function ceo_private.rk_meses_sdr(p_pid text,p_bu text,p_ini date,p_fim date) returns integer
language sql stable set search_path=public as $$
  with s as (
    select sd.id from public.sdr sd join public.profiles pr on lower(btrim(sd.email))=lower(btrim(pr.email))
    where pr.id::text=p_pid order by sd.active desc nulls last limit 1
  ), h as (
    select hh.valid_from,coalesce(hh.valid_to,'infinity'::timestamptz) valid_to,lower(hh.squad) bu
    from public.sdr_squad_history hh join s on s.id=hh.sdr_id
  )
  select case when not exists(select 1 from h) then null
    else (select count(*)::int from generate_series(date_trunc('month',p_ini::timestamp),date_trunc('month',p_fim::timestamp),interval '1 month') m
      where exists(select 1 from h where h.bu=p_bu
        and h.valid_from<((least((m+interval '1 month')::date,p_fim+1))::timestamp at time zone 'America/Sao_Paulo')
        and h.valid_to>(greatest(m::date,p_ini)::timestamp at time zone 'America/Sao_Paulo'))) end
$$;

do $mig$
declare corpo text;
begin
  select prosrc into corpo from pg_proc where oid='ceo_private.ranking(date,date)'::regprocedure;
  corpo:=replace(corpo, 'else greatest(1, ((extract(year from greatest(r.b, r.a))',
    'else coalesce(case when r.papel=''sdr'' then nullif(ceo_private.rk_meses_sdr(r.pid,r.bu,r.a,greatest(r.b,r.a)),0) end,
    greatest(1, ((extract(year from greatest(r.b, r.a))');
  corpo:=replace(corpo, '+ 1)::int) end mm', '+ 1)::int)) end mm');
  execute format('create or replace function ceo_private.ranking(p_ini date,p_fim date)
    returns table(papel text,bu text,pessoa_id text,pessoa text,contratos bigint,produtos bigint,pontos numeric,
      meses integer,meses_periodo integer,media numeric,tempo_menor boolean,inicio date,fim date)
    language plpgsql stable security definer set search_path=public as %L',corpo);
end $mig$;
revoke all on function ceo_private.rk_meses_sdr(text,text,date,date) from public,anon,authenticated;