DO $migration$
DECLARE old_def text; new_def text;
BEGIN
  SELECT pg_get_functiondef('hc_private.cliente_selo(uuid[],text[],text[])'::regprocedure) INTO old_def;
  new_def := replace(old_def, 'v_compra record;', 'v_compras text[]; v_resumo text;');
  new_def := replace(new_def, $old$  SELECT product_code, product_name, sale_date INTO v_compra FROM ar_titulos WHERE id=ANY(v_tit)
    ORDER BY (upper(coalesce(product_code,'')) ~ '^A00[1-9]$') DESC, sale_date DESC NULLS LAST LIMIT 1;$old$, $new$  SELECT array_agg(texto ORDER BY ordem) INTO v_compras FROM (
    SELECT row_number() OVER (ORDER BY sale_date ASC NULLS LAST, id) ordem,
      coalesce(nullif(product_code,''), nullif(product_name,''), 'sem código') || ' em ' ||
      coalesce(to_char(sale_date AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY'), 'sem dado') ||
      CASE WHEN row_number() OVER (ORDER BY sale_date ASC NULLS LAST, id)=1 THEN ' (entrada)' ELSE '' END texto
    FROM ar_titulos WHERE id=ANY(v_tit)
  ) compras;$new$);
  new_def := replace(new_def, $old$  v_partes := v_partes || CASE WHEN v_compra.sale_date IS NOT NULL OR v_compra.product_code IS NOT NULL
    THEN 'Comprou '||coalesce(v_compra.product_code, v_compra.product_name, 'produto')||CASE WHEN v_compra.product_code IS NOT NULL AND v_compra.product_name IS NOT NULL THEN ' ('||regexp_replace(v_compra.product_name, '^\s*'||v_compra.product_code||'\s*-\s*', '', 'i')||')' ELSE '' END
         ||coalesce(' em '||to_char(v_compra.sale_date,'DD/MM/YYYY'),'') ELSE 'Sem compra registrada' END;$old$, $new$  v_partes := v_partes || CASE WHEN cardinality(v_compras)>0 THEN 'Compras: '||array_to_string(v_compras,' · ') ELSE 'Sem compra registrada' END;
  v_resumo := CASE WHEN cardinality(v_compras)>5 THEN 'Compras: '||array_to_string(v_compras[cardinality(v_compras)-4:cardinality(v_compras)],' · ')||' · +'||(cardinality(v_compras)-5)||' anteriores' ELSE v_partes[1] END;$new$);
  new_def := replace(new_def, $old$'dica',array_to_string(v_partes,' · '),$old$, $new$'dica',array_to_string(v_partes,' · '),'dica_resumida',v_resumo||' · '||array_to_string(v_partes[2:cardinality(v_partes)],' · '),$new$);
  IF new_def=old_def OR new_def LIKE '%v_compra.%' OR new_def NOT LIKE '%''dica_resumida''%' THEN
    RAISE EXCEPTION 'A definição atual não corresponde ao ajuste esperado; nenhuma alteração aplicada';
  END IF;
  EXECUTE new_def;
END $migration$;