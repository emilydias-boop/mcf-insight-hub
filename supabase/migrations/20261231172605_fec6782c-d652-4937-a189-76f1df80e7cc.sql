-- Painel do CEO: código do produto decide antes do nome.
-- A006 = renovação; qualquer outro código não vira renovação só por ter "renova" no nome.
create or replace function ceo_private.produto_codigo(p_nome text)
returns text language sql immutable set search_path to 'public' as $function$
  select case
    when btrim(p_nome) ~* '^A00[1-9]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^R00[1359]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^renova..o parceiro' then 'A006'
    else null end
$function$;

create or replace function ceo_private.produto_renovacao(p_nome text)
returns boolean language sql immutable set search_path to 'public' as $function$
  select coalesce(case
    when btrim(p_nome) ~* '^A006' then true
    when btrim(p_nome) ~* '^[A-Z][0-9]{3}' then false
    else p_nome ~* 'renova'
  end, false)
$function$;

create or replace function ceo_private.produto_final_codigo(p_nome text)
returns text language sql immutable set search_path to 'public' as $function$
  select case when ceo_private.produto_renovacao(p_nome) then null else ceo_private.produto_codigo(p_nome) end
$function$;

revoke all on function ceo_private.produto_renovacao(text) from public, anon, authenticated;
revoke all on function ceo_private.produto_final_codigo(text) from public, anon, authenticated;

-- 2) Resumo e conferência usam a mesma precedência, sem alterar dados.
do $patch$
declare d text; a text; b text;
begin
  d := pg_get_functiondef('public.ceo_painel_bloco(date,date)'::regprocedure);
  a := 'when v.product_category = ''renovacao'' or btrim(v.product_name) ~* ''^A006'' or v.product_name ~* ''renova'' then ''renovacao''';
  b := 'when ceo_private.produto_renovacao(v.product_name) or (v.product_category = ''renovacao'' and btrim(v.product_name) !~* ''^[A-Z][0-9]{3}'') then ''renovacao''';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'ceo_painel_bloco: regra de renovação não encontrada'; end if;
  execute replace(d, a, b);

  d := pg_get_functiondef('ceo_private.auditoria(text,date,date)'::regprocedure);
  a := '(btrim(v.product_name) ~* ''^(A00[1-9]|R00[1359])'' and btrim(v.product_name) !~* ''^A006'' and v.product_name !~* ''renova'')';
  b := '(btrim(v.product_name) ~* ''^(A00[1-9]|R00[1359])'' and btrim(v.product_name) !~* ''^A006'')';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 3 then raise exception 'auditoria: produtos finais não encontrados (3)'; end if;
  d := replace(d, a, b);
  a := '(btrim(v.product_name) ~* ''^A006'' or v.product_name ~* ''renova'')';
  b := '(btrim(v.product_name) ~* ''^A006'' or (btrim(v.product_name) !~* ''^[A-Z][0-9]{3}'' and v.product_name ~* ''renova''))';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'auditoria: renovação não encontrada'; end if;
  execute replace(d, a, b);
end
$patch$;