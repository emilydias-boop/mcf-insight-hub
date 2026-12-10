DO $migration$
DECLARE
  v_original text;
  v_corrigida text;
BEGIN
  SELECT pg_get_functiondef('public.apply_retroactive_cargo_change(uuid,uuid,date,text,boolean)'::regprocedure) INTO v_original;
  IF position('role IN (''admin'',''gerente_rh'',''gestor_rh'')' IN v_original) = 0 THEN
    RAISE EXCEPTION 'Validação original não encontrada; correção não aplicada';
  END IF;
  v_corrigida := replace(v_original, 'role IN (''admin'',''gerente_rh'',''gestor_rh'')', 'role IN (''admin'',''rh'')');
  v_corrigida := replace(v_corrigida, 'Apenas Admin ou Gerente de RH podem alterar cargo retroativamente', 'Apenas Admin ou RH podem alterar cargo retroativamente');
  EXECUTE v_corrigida;
END;
$migration$;