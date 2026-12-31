-- Funções de manutenção: somente service_role. Nenhum cartão é alterado por esta instalação.
CREATE OR REPLACE FUNCTION pv_private.karen_backup(p_lote text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $f$
DECLARE ids uuid[]; n int;
BEGIN
  IF p_lote IS NULL OR length(p_lote)<8 THEN RAISE EXCEPTION 'Lote inválido'; END IF;
  IF EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote) THEN RAISE EXCEPTION 'Lote já existe'; END IF;
  SELECT array_agg(id) INTO ids FROM crm_deals WHERE origin_id='b05a0000-0000-4000-8000-000000000002' AND stage_id='b05a0001-0000-4000-8000-000000000006' AND owner_profile_id IS NULL AND merged_into_deal_id IS NULL AND NOT coalesce(is_archived,false);
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados)
  VALUES(p_lote,'regra_anterior','pos_venda_registrar_cliente',jsonb_build_object('sql',pg_get_functiondef('public.pos_venda_registrar_cliente(text,text,text,text,text,numeric,timestamptz,text,text)'::regprocedure)));
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'crm_deals',id::text,to_jsonb(d) FROM crm_deals d WHERE id=ANY(ids);
  GET DIAGNOSTICS n=ROW_COUNT;
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'crm_contacts',c.id::text,to_jsonb(c) FROM crm_contacts c WHERE id IN(SELECT contact_id FROM crm_deals WHERE id=ANY(ids));
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'crm_cliente_timeline',id::text,to_jsonb(t) FROM crm_cliente_timeline t WHERE deal_id=ANY(ids);
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'deal_activities',id::text,to_jsonb(a) FROM deal_activities a WHERE deal_id IN(SELECT unnest(ids)::text);
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'gerente_historico',id::text,to_jsonb(h) FROM gerente_historico h WHERE deal_id=ANY(ids);
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'pos_venda_distribuicao',profile_id::text,to_jsonb(x) FROM pos_venda_distribuicao x;
  RETURN jsonb_build_object('lote',p_lote,'cartoes',n);
END $f$;
CREATE OR REPLACE FUNCTION pv_private.karen_corrigir(p_lote text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $f$
DECLARE n int; esperados int; k constant uuid:='62c08305-137a-4373-8881-9a10ffc7d4f6';
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('pv_karen_'||p_lote));
  IF EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='karen_controle') THEN RAISE EXCEPTION 'Lote já executado'; END IF;
  SELECT count(*) INTO esperados FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='crm_deals';
  IF esperados=0 THEN RAISE EXCEPTION 'Backup vazio ou ausente'; END IF;
  IF NOT EXISTS(SELECT 1 FROM profiles WHERE id=k AND email='karen.nazario@minhacasafinanciada.com') THEN RAISE EXCEPTION 'Karen não encontrada'; END IF;
  PERFORM d.id FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='crm_deals' FOR UPDATE OF d;
  IF EXISTS(SELECT 1 FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='crm_deals' WHERE (to_jsonb(d)-'updated_at') IS DISTINCT FROM (b.dados-'updated_at')) THEN RAISE EXCEPTION 'Cartão mudou após backup; revisar lote'; END IF;
  UPDATE crm_deals d SET owner_profile_id=k,owner_id=(SELECT email FROM profiles WHERE id=k)
  FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND d.id=b.registro_id::uuid AND d.owner_profile_id IS NULL AND d.stage_id='b05a0001-0000-4000-8000-000000000006';
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>esperados THEN RAISE EXCEPTION 'Contagem de correção divergente'; END IF;
  -- A atribuição não é contato comercial. Preserva a data de último trabalho.
  UPDATE crm_deals d SET last_worked_at=(b.dados->>'last_worked_at')::timestamptz FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND d.id=b.registro_id::uuid AND d.last_worked_at IS DISTINCT FROM (b.dados->>'last_worked_at')::timestamptz;
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'karen_depois',d.id::text,to_jsonb(d) FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='crm_deals';
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) VALUES(p_lote,'karen_controle','execucao',jsonb_build_object('em',now(),'cartoes',n));
  RETURN jsonb_build_object('lote',p_lote,'atribuidos_karen',n);
END $f$;
CREATE OR REPLACE FUNCTION pv_private.karen_rollback(p_lote text,p_restaurar_regra boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $f$
DECLARE n int; dsql text;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('pv_karen_'||p_lote));
  IF NOT EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='karen_controle') THEN RAISE EXCEPTION 'Lote não executado'; END IF;
  IF EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='karen_rollback') THEN RAISE EXCEPTION 'Lote já restaurado'; END IF;
  PERFORM d.id FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='karen_depois' FOR UPDATE OF d;
  IF EXISTS(SELECT 1 FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='karen_depois' WHERE (to_jsonb(d)-'updated_at') IS DISTINCT FROM (b.dados-'updated_at')) THEN RAISE EXCEPTION 'Cartão recebeu mudanças posteriores; rollback exige revisão'; END IF;
  UPDATE crm_deals d SET owner_profile_id=(b.dados->>'owner_profile_id')::uuid,owner_id=b.dados->>'owner_id'
  FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND d.id=b.registro_id::uuid;
  GET DIAGNOSTICS n=ROW_COUNT;
  UPDATE crm_deals d SET last_worked_at=(b.dados->>'last_worked_at')::timestamptz FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND d.id=b.registro_id::uuid AND d.last_worked_at IS DISTINCT FROM (b.dados->>'last_worked_at')::timestamptz;
  IF p_restaurar_regra THEN SELECT dados->>'sql' INTO dsql FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='regra_anterior'; EXECUTE dsql; END IF;
  INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) VALUES(p_lote,'karen_rollback','execucao',jsonb_build_object('em',now(),'cartoes',n,'regra',p_restaurar_regra));
  -- Mantém os registros de auditoria de atribuição e reversão; nunca apaga atendimento posterior.
  RETURN jsonb_build_object('cartoes_restaurados',n,'regra_restaurada',p_restaurar_regra);
END $f$;
REVOKE ALL ON FUNCTION pv_private.karen_backup(text),pv_private.karen_corrigir(text),pv_private.karen_rollback(text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION pv_private.karen_backup(text),pv_private.karen_corrigir(text),pv_private.karen_rollback(text,boolean) TO service_role;
