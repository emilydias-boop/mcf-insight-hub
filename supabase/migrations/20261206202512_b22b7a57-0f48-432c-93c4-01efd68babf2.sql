GRANT EXECUTE ON FUNCTION hc_private.processar_cadastro(uuid, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.cadastro_status(uuid[]) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.cliente_selo(uuid[], text[], text[]) TO service_role;