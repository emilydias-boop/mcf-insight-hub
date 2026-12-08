do $mig$
declare corpo text; antes text;
begin
  select prosrc into corpo from pg_proc where oid='ceo_private.contratos_sem_r1(date,date)'::regprocedure;
  corpo:=replace(corpo,'order by coalesce(o.email,o.phone9,o.id::text),o.sale_date;', 'order by coalesce(o.email,o.phone9,o.id::text),o.sale_date,o.id;');
  execute format('create or replace function ceo_private.contratos_sem_r1(p_from date,p_to date)
    returns table(transaction_id uuid,tx_date date,sale_date timestamptz,customer_name text,customer_email text,product_name text,net_value numeric,linked_deal_id uuid,source text)
    language sql stable set search_path=public as %L',corpo);

  select prosrc into antes from pg_proc where oid='ceo_private.rk_vendas(date,date)'::regprocedure;
  corpo:=replace(antes, 'case when k.ok then nullif(a.j->>''sdr_profile_id'', '''')::uuid end', 'case when k.ok then ag.booked_by end');
  corpo:=replace(corpo, 'left join public.closers c on c.id = nullif(a.j->>''closer_id'', '''')::uuid', 'left join public.closers c on c.id = nullif(a.j->>''closer_id'', '''')::uuid
    left join public.meeting_slot_attendees ag on ag.id = nullif(a.j->>''attendee_id'', '''')::uuid');
  corpo:=replace(corpo, '(a.j is not null and coalesce((a.j->>''is_outside'')::boolean, false) = false)', '(a.j is not null and nullif(a.j->>''r1_at'', '''')::timestamptz <= v.sale_date and coalesce((a.j->>''is_outside'')::boolean, false) = false)');
  corpo:=replace(corpo, 'where v.id = any(ids);', 'where v.id = any(ids)
    union all
    select ''contrato''::text,o.sale_date,coalesce(nullif(btrim(o.customer_name),''''),''Sem nome''),''A000 - Contrato sem R1''::text,o.net_value,
      ''transacao''::text,o.transaction_id::text,null::uuid,null::text,null::text,null::text,''sem_r1''::text
    from ceo_private.contratos_sem_r1(p_ini,p_fim) o;');
  if corpo=antes then raise exception 'Função de ranking não reconhecida'; end if;
  execute format('create or replace function ceo_private.rk_vendas(p_ini date,p_fim date)
    returns table(tipo text,ts timestamptz,cliente text,produto text,valor numeric,registro_tipo text,registro_id text,
      sdr_id uuid,closer_key text,closer_nome text,closer_bu text,regra text)
    language plpgsql stable set search_path=public as %L',corpo);
end $mig$;

-- Data da intermediação que define o squad histórico do SDR (agendamento antes da venda).
create or replace function ceo_private.rk_agendamento(p_sdr uuid,p_venda timestamptz,p_tipo text,p_id text)
returns timestamptz language sql stable set search_path=public as $$
  select coalesce(a.booked_at,a.created_at)
  from public.meeting_slot_attendees a join public.meeting_slots ms on ms.id=a.meeting_slot_id
  where a.booked_by=p_sdr and ms.scheduled_at<=p_venda
    and a.status<>'cancelled'
    and (a.deal_id::text=p_id or exists (
      select 1 from public.hubla_transactions h left join public.crm_deals d on d.id=a.deal_id
      left join public.crm_contacts cc on cc.id=coalesce(a.contact_id,d.contact_id)
      where p_tipo='transacao' and h.id::text=p_id
        and (h.linked_attendee_id=a.id or h.linked_deal_id=a.deal_id
             or (nullif(lower(btrim(h.customer_email)),'')=nullif(lower(btrim(cc.email)),'')))
    ))
  order by ms.scheduled_at desc,a.id limit 1
$$;

do $mig$
declare corpo text;
begin
  select prosrc into corpo from pg_proc where oid='ceo_private.rk_linhas(date,date)'::regprocedure;
  corpo:=replace(corpo,'hh.valid_from <= v.ts and coalesce(hh.valid_to, ''infinity''::timestamptz) > v.ts',
    'hh.valid_from <= coalesce(ceo_private.rk_agendamento(v.sdr_id,v.ts,v.registro_tipo,v.registro_id),v.ts)
     and coalesce(hh.valid_to, ''infinity''::timestamptz) > coalesce(ceo_private.rk_agendamento(v.sdr_id,v.ts,v.registro_tipo,v.registro_id),v.ts)');
  execute format('create or replace function ceo_private.rk_linhas(p_ini date,p_fim date)
    returns table(papel text,pid text,pessoa text,bu text,tipo text,ts timestamptz,cliente text,produto text,valor numeric,
      registro_tipo text,registro_id text,regra text)
    language sql stable set search_path=public as %L',corpo);
end $mig$;
revoke all on function ceo_private.rk_agendamento(uuid,timestamptz,text,text) from public,anon,authenticated;