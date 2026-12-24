create table ceo_private.lucro_operacional_cache (
  mes text primary key check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  data_inicio date not null,
  data_fim date not null,
  lucro_operacional numeric,
  custo_ads numeric,
  faturado_a010 numeric,
  faturamento_clint numeric,
  faturamento_total_50k numeric,
  custo_total_50k numeric,
  roi numeric,
  cir numeric,
  lido_em timestamptz not null default now()
);
revoke all on table ceo_private.lucro_operacional_cache from public, anon, authenticated;
alter table ceo_private.lucro_operacional_cache enable row level security;

-- Leitura do cache: só a rotina do servidor (que já validou admin) chama.
create or replace function public.ceo_lucro_operacional_cache_ler()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Lucro Operacional: leitura só pela rotina do servidor' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'lido_em', (select max(lido_em) from ceo_private.lucro_operacional_cache),
    'linhas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'mes', mes, 'data_inicio', data_inicio, 'data_fim', data_fim,
        'lucro_operacional', lucro_operacional, 'custo_ads', custo_ads,
        'faturado_a010', faturado_a010, 'faturamento_clint', faturamento_clint,
        'faturamento_total_50k', faturamento_total_50k, 'custo_total_50k', custo_total_50k,
        'roi', roi, 'cir', cir) order by mes)
      from ceo_private.lucro_operacional_cache), '[]'::jsonb));
end $$;

-- Gravação do cache: troca a base inteira pela leitura nova, numa única transação.
create or replace function public.ceo_lucro_operacional_cache_gravar(p_linhas jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer; v_agora timestamptz := now();
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Lucro Operacional: gravação só pela rotina do servidor' using errcode = '42501';
  end if;
  if p_linhas is null or jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) = 0 then
    raise exception 'Lucro Operacional: leitura vazia não substitui o cache' using errcode = '22023';
  end if;
  delete from ceo_private.lucro_operacional_cache c
   where not exists (select 1 from jsonb_array_elements(p_linhas) e where e->>'mes' = c.mes);
  insert into ceo_private.lucro_operacional_cache as c
    (mes, data_inicio, data_fim, lucro_operacional, custo_ads, faturado_a010, faturamento_clint,
     faturamento_total_50k, custo_total_50k, roi, cir, lido_em)
  select e->>'mes', (e->>'data_inicio')::date, (e->>'data_fim')::date,
         (e->>'lucro_operacional')::numeric, (e->>'custo_ads')::numeric, (e->>'faturado_a010')::numeric,
         (e->>'faturamento_clint')::numeric, (e->>'faturamento_total_50k')::numeric,
         (e->>'custo_total_50k')::numeric, (e->>'roi')::numeric, (e->>'cir')::numeric, v_agora
    from jsonb_array_elements(p_linhas) e
  on conflict (mes) do update set
    data_inicio = excluded.data_inicio, data_fim = excluded.data_fim,
    lucro_operacional = excluded.lucro_operacional, custo_ads = excluded.custo_ads,
    faturado_a010 = excluded.faturado_a010, faturamento_clint = excluded.faturamento_clint,
    faturamento_total_50k = excluded.faturamento_total_50k, custo_total_50k = excluded.custo_total_50k,
    roi = excluded.roi, cir = excluded.cir, lido_em = excluded.lido_em;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke all on function public.ceo_lucro_operacional_cache_ler() from public, anon, authenticated;
revoke all on function public.ceo_lucro_operacional_cache_gravar(jsonb) from public, anon, authenticated;
grant execute on function public.ceo_lucro_operacional_cache_ler() to service_role;
grant execute on function public.ceo_lucro_operacional_cache_gravar(jsonb) to service_role;