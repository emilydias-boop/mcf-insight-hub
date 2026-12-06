DO $do$ BEGIN
  EXECUTE replace(pg_get_functiondef('hc_private.cliente_selo(uuid[],text[],text[])'::regprocedure),
    $a$' ('||v_compra.product_name||')'$a$,
    $b$' ('||regexp_replace(v_compra.product_name, '^\s*'||v_compra.product_code||'\s*-\s*', '', 'i')||')'$b$);
END $do$;