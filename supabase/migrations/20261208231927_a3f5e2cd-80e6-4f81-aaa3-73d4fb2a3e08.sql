do $mig$
declare corpo text;
begin
 select prosrc into corpo from pg_proc where oid='ceo_private.rk_vendas(date,date)'::regprocedure;
 corpo:=replace(corpo, 'ce.closer_bu, ''contrato''::text', 'ce.closer_bu, ''contrato''::text, coalesce(ca.booked_at,ca.created_at)');
 corpo:=replace(corpo, 'left join public.closers c on c.id = ce.closer_id', 'left join public.closers c on c.id = ce.closer_id
    left join public.meeting_slot_attendees ca on ca.id=ce.attendee_id');
 corpo:=replace(corpo, 'coalesce(a.j->>''regra'', ''sem_reuniao'')', 'coalesce(a.j->>''regra'', ''sem_reuniao''), coalesce(ag.booked_at,ag.created_at)');
 corpo:=replace(corpo, 'null::text,''sem_r1''::text', 'null::text,''sem_r1''::text,null::timestamptz');
 execute format('create or replace function ceo_private.rk_vendas_contexto(p_ini date,p_fim date)
  returns table(tipo text,ts timestamptz,cliente text,produto text,valor numeric,registro_tipo text,registro_id text,
   sdr_id uuid,closer_key text,closer_nome text,closer_bu text,regra text,agendamento_em timestamptz)
  language plpgsql stable set search_path=public as %L',corpo);
 select prosrc into corpo from pg_proc where oid='ceo_private.rk_linhas(date,date)'::regprocedure;
 corpo:=replace(corpo,'ceo_private.rk_vendas(p_ini, p_fim)','ceo_private.rk_vendas_contexto(p_ini, p_fim)');
 corpo:=replace(corpo,'coalesce(ceo_private.rk_agendamento(v.sdr_id,v.ts,v.registro_tipo,v.registro_id),v.ts)', 'coalesce(v.agendamento_em,v.ts)');
 execute format('create or replace function ceo_private.rk_linhas(p_ini date,p_fim date)
  returns table(papel text,pid text,pessoa text,bu text,tipo text,ts timestamptz,cliente text,produto text,valor numeric,
    registro_tipo text,registro_id text,regra text) language sql stable set search_path=public as %L',corpo);
end $mig$;
revoke all on function ceo_private.rk_vendas_contexto(date,date) from public,anon,authenticated;