-- Ensaio da atribuição/rollback sobre o backup real: toda alteração é revertida.
DO $test$
DECLARE r jsonb; diff int;
BEGIN
  BEGIN
    r := pv_private.karen_corrigir('karen_sem_gerente_20261231_1554');
    IF (r->>'atribuidos_karen')::int<>33 THEN RAISE EXCEPTION 'Esperadas 33 atribuições'; END IF;
    PERFORM pv_private.karen_rollback('karen_sem_gerente_20261231_1554');
    SELECT count(*) INTO diff FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote='karen_sem_gerente_20261231_1554' AND b.tabela='crm_deals' WHERE (to_jsonb(d)-'updated_at') IS DISTINCT FROM (b.dados-'updated_at');
    IF diff<>0 THEN RAISE EXCEPTION 'Rollback: % divergências nos cartões',diff; END IF;
    SELECT count(*) INTO diff FROM pos_venda_distribuicao x JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=x.profile_id::text AND b.lote='karen_sem_gerente_20261231_1554' AND b.tabela='pos_venda_distribuicao' WHERE to_jsonb(x) IS DISTINCT FROM b.dados;
    IF diff<>0 THEN RAISE EXCEPTION 'Rodízio foi alterado'; END IF;
    RAISE EXCEPTION 'OK:33 atribuições e rollback sem divergências; rodízio preservado' USING ERRCODE='ZX001';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'OK:33 atribuições e rollback sem divergências; ensaio revertido';
  END;
END $test$;
-- Patch estrito: somente os dois caminhos de gerente da renovação.
DO $patch$
DECLARE d text;
BEGIN
 d:=pg_get_functiondef('public.pos_venda_registrar_cliente(text,text,text,text,text,numeric,timestamptz,text,text)'::regprocedure);
 IF position('then pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, v_deal) else v_own end' in d)=0 OR position('v_owner := pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, null);' in d)=0 THEN RAISE EXCEPTION 'Regra original não encontrada'; END IF;
 d:=replace(d,'then pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, v_deal) else v_own end','then coalesce(pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, v_deal), ''62c08305-137a-4373-8881-9a10ffc7d4f6''::uuid) else v_own end');
 d:=replace(d,'v_owner := pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, null);','v_owner := coalesce(pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, null), ''62c08305-137a-4373-8881-9a10ffc7d4f6''::uuid);');
 EXECUTE d;
END $patch$;
-- Teste da nova regra: sem cartão e sem gerente → Karen; repetição exata não duplica.
DO $test$
DECLARE r jsonb; idd uuid; v int; antes jsonb; depois jsonb;
BEGIN
 SELECT jsonb_agg(to_jsonb(x) ORDER BY profile_id) INTO antes FROM pos_venda_distribuicao x;
 BEGIN
  r:=pos_venda_registrar_cliente('teste-karen-1554@example.invalid',null,'Teste Karen 1554','A006','A006 - Renovação Parceiro MCF',100,now(),'teste','teste-karen-1554');
  idd:=(r->>'deal_id')::uuid;
  IF idd IS NULL OR NOT EXISTS(SELECT 1 FROM crm_deals WHERE id=idd AND owner_profile_id='62c08305-137a-4373-8881-9a10ffc7d4f6' AND stage_id='b05a0001-0000-4000-8000-000000000006') THEN RAISE EXCEPTION 'Renovação sem gerente não foi para Karen: %',r; END IF;
  r:=pos_venda_registrar_cliente('teste-karen-1554@example.invalid',null,'Teste Karen 1554','A006','A006 - Renovação Parceiro MCF',100,now(),'teste','teste-karen-1554');
  IF r->>'acao'<>'ja_registrado' THEN RAISE EXCEPTION 'Repetição exata não foi idempotente'; END IF;
  SELECT jsonb_array_length(custom_fields->'pos_venda_compras') INTO v FROM crm_deals WHERE id=idd;
  IF v<>1 THEN RAISE EXCEPTION 'Compra repetida'; END IF;
  SELECT jsonb_agg(to_jsonb(x) ORDER BY profile_id) INTO depois FROM pos_venda_distribuicao x;
  IF antes IS DISTINCT FROM depois THEN RAISE EXCEPTION 'Renovação alterou rodízio'; END IF;
  RAISE EXCEPTION 'OK:regra Karen' USING ERRCODE='ZX002';
 EXCEPTION WHEN SQLSTATE 'ZX002' THEN RAISE NOTICE 'OK:regra Karen, repetição exata, rodízio preservado; ensaio revertido'; END;
END $test$;
