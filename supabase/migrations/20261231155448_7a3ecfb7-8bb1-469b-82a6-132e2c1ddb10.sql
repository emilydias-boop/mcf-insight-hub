CREATE OR REPLACE FUNCTION ceo_private.produto_codigo(p_nome text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO public
AS $function$
  select case
    when btrim(p_nome) ~* '^A00[1-9]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^R00[1359]' then upper(left(btrim(p_nome), 4))
    when btrim(p_nome) ~* '^renova..o parceiro' then 'A006'
    when lower(btrim(p_nome)) = 'radar de leilões + renovação 2026' then 'A006'
    else null end
$function$;
DO $patch$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('ceo_private.auditoria(text,date,date)'::regprocedure);
  IF position('or btrim(v.product_name) ~* ''^renova..o parceiro''' in d) = 0 THEN
    RAISE EXCEPTION 'Auditoria: regra anterior não encontrada';
  END IF;
  d := replace(d, 'or btrim(v.product_name) ~* ''^renova..o parceiro''', 'or btrim(v.product_name) ~* ''^renova..o parceiro'' or lower(btrim(v.product_name)) = ''radar de leilões + renovação 2026''');
  EXECUTE d;
END $patch$;