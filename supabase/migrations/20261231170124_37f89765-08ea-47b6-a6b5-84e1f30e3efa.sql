-- 1) Regra única: o que é produto de renovação e o que é produto final
create or replace function ceo_private.produto_renovacao(p_nome text)
returns boolean language sql immutable set search_path to 'public' as $function$
  select coalesce(btrim(p_nome) ~* '^A006' or p_nome ~* 'renova', false)
$function$;

-- desfaz a inclusão do Radar de Leilões + Renovação 2026 (volta à definição anterior a 31/12)
create or replace function ceo_private.produto_codigo(p_nome text)
returns text language sql immutable set search_path to 'public' as $function$
  select case
    when btrim(p_nome) ~* '^A00[1-9]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^R00[1359]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^renova..o parceiro' then 'A006'
    else null end
$function$;

create or replace function ceo_private.produto_final_codigo(p_nome text)
returns text language sql immutable set search_path to 'public' as $function$
  select case when ceo_private.produto_renovacao(p_nome) then null else ceo_private.produto_codigo(p_nome) end
$function$;

revoke all on function ceo_private.produto_renovacao(text) from public, anon, authenticated;
revoke all on function ceo_private.produto_final_codigo(text) from public, anon, authenticated;

-- 2) Pós-Venda: vendas só de produto final; compras de renovação em indicador próprio
create or replace function ceo_private.ev_pv_vendas_inc(p_ini date, p_fim date, p_lo timestamp with time zone, p_hi timestamp with time zone, p_m text[])
returns setof ceo_private.ev language sql stable set search_path to 'public' as $function$
  with reg as materialized (
    select t.metadata->>'transacao' as tx, t.evento
    from public.crm_cliente_timeline t
    where (p_m is null or 'venda_inc' = any(p_m))
      and t.origin_para = 'b05a0000-0000-4000-8000-000000000002'
      and t.evento in ('entrada_venda', 'entrada_renovacao', 'nova_compra')
      and t.metadata ? 'transacao'
  )
  select case when k.ren then 'compra_renovacao' else 'venda_inc' end, v.sale_date, true, null::text, 'Sem responsável'::text,
         case when k.ren then
                case when btrim(v.product_name) ~* '^A006' or btrim(v.product_name) ~* '^renova..o parceiro' then 'A006 - Renovação Parceiro MCF'
                     else btrim(v.product_name) end
              when v.sale_date < '2026-10-08 22:00:00+00'::timestamptz then 'Antes da entrada automática (08/10)'
              when coalesce(r.entrou, false) then 'Criou cartão em Novos licenciados'
              when coalesce(r.nova, false) or coalesce(r.renov, false) then 'Já era cliente (nova compra)'
              else 'Não entrou' end,
         'transacao'::text, v.id::text, coalesce(nullif(btrim(v.customer_name), ''), 'Sem nome'),
         v.product_name || ' · ' || coalesce(v.source, ''), v.net_value, coalesce(v.email_norm, v.id::text),
         jsonb_build_object('codigo', coalesce(k.cod, 'RENOVACAO'))
  from public.vw_vendas_base v
  cross join lateral (select ceo_private.produto_renovacao(v.product_name) as ren, ceo_private.produto_final_codigo(v.product_name) as cod) k
  left join lateral (
    select bool_or(g.evento = 'entrada_venda') as entrou, bool_or(g.evento = 'entrada_renovacao') as renov, bool_or(g.evento = 'nova_compra') as nova
    from reg g
    where not k.ren
      and (g.tx = v.hubla_id
       or g.tx in (select n.hubla_id from public.hubla_transactions n
                   where n.dedupe_reason = 'newsale_notificacao' and n.product_name = v.product_name
                     and n.sale_date >= v.sale_date - interval '5 seconds' and n.sale_date <= v.sale_date + interval '5 seconds'))
  ) r on true
  where (p_m is null or p_m && array['venda_inc', 'compra_renovacao'])
    and v.sale_date >= p_lo and v.sale_date < p_hi
    and v.sale_status = 'completed' and coalesce(v.installment_number, 1) = 1
    and (k.ren or k.cod is not null)
    and (p_m is null or (case when k.ren then 'compra_renovacao' else 'venda_inc' end) = any(p_m))
$function$;

-- 3) Demais leituras: troca pontual, com conferência do trecho trocado
do $patch$
declare d text; n int;
  function_ids text[] := array[
    'ceo_private.ev_bu_incorporador(date,date,timestamptz,timestamptz,text[])',
    'ceo_private.rk_vendas(date,date)',
    'ceo_private.rk_vendas_contexto(date,date)'];
  esperado int[] := array[2, 1, 1];
  i int;
  a text; b text;
begin
  for i in 1..3 loop
    d := pg_get_functiondef(function_ids[i]::regprocedure);
    n := (length(d) - length(replace(d, 'ceo_private.produto_codigo(v.product_name)', ''))) / length('ceo_private.produto_codigo(v.product_name)');
    if n <> esperado[i] then raise exception 'trecho inesperado em %: % ocorrências', function_ids[i], n; end if;
    execute replace(d, 'ceo_private.produto_codigo(v.product_name)', 'ceo_private.produto_final_codigo(v.product_name)');
  end loop;

  -- Resumo: renovação fora da linha de parceria, em grupo próprio
  d := pg_get_functiondef('public.ceo_painel_bloco(date,date)'::regprocedure);
  a := 'when v.product_category in (''incorporador'',''parceria'',''recorrencia'',''renovacao'',''imersao_socios'',''socios'') then ''incorporador_50k''';
  b := 'when v.product_category = ''renovacao'' or btrim(v.product_name) ~* ''^A006'' or v.product_name ~* ''renova'' then ''renovacao''
      when v.product_category in (''incorporador'',''parceria'',''recorrencia'',''imersao_socios'',''socios'') then ''incorporador_50k''';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'ceo_painel_bloco: grupo não encontrado'; end if;
  d := replace(d, a, b);
  a := 'as mix_outros,';
  b := 'as mix_outros,
    coalesce(sum(net_value) filter (where target_bu = ''incorporador'' and grupo = ''renovacao''),0) as mix_renov,';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'ceo_painel_bloco: mix_outros não encontrado'; end if;
  d := replace(d, a, b);
  a := '''outros'', round(rec.mix_outros,2))';
  b := '''outros'', round(rec.mix_outros,2), ''renovacao'', round(rec.mix_renov,2))';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'ceo_painel_bloco: saída não encontrada'; end if;
  execute replace(d, a, b);

  -- Conferência painel × banco na nova regra
  d := pg_get_functiondef('ceo_private.auditoria(text,date,date)'::regprocedure);
  a := '(btrim(v.product_name) ~* ''^A00[1-9]'' or btrim(v.product_name) ~* ''^R00[1359]'' or btrim(v.product_name) ~* ''^renova..o parceiro'' or lower(btrim(v.product_name)) = ''radar de leilões + renovação 2026'')';
  b := '(btrim(v.product_name) ~* ''^(A00[1-9]|R00[1359])'' and btrim(v.product_name) !~* ''^A006'' and v.product_name !~* ''renova'')';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 3 then raise exception 'auditoria: produtos finais não encontrados (3)'; end if;
  d := replace(d, a, b);
  a := '(btrim(v.product_name) ~* ''^A006'' or btrim(v.product_name) ~* ''^renova..o parceiro'' or lower(btrim(v.product_name)) = ''radar de leilões + renovação 2026'')';
  b := '(btrim(v.product_name) ~* ''^A006'' or v.product_name ~* ''renova'')';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'auditoria: renovação não encontrada'; end if;
  d := replace(d, a, b);
  a := '''Compras de renovação (A006)'', ''compras pagas (1ª parcela)'', (select count(*) from e where metrica = ''venda_inc'' and extra->>''codigo'' = ''A006'')::numeric';
  b := '''Compras de renovação'', ''compras pagas (1ª parcela)'', (select count(*) from e where metrica = ''compra_renovacao'')::numeric';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'auditoria: indicador de renovação não encontrado'; end if;
  execute replace(d, a, b);
end
$patch$;