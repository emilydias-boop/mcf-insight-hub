-- APLICADO em 31/12/2026 com ok do Thobson: rotinas instaladas (migração 20261231163710) e lote hubla_limpeza_20261231_1640 executado.
-- Desfazer: select pv_private.hubla_limpeza_rollback('hubla_limpeza_20261231_1640', false);  -- true também volta a regra de entrada anterior
-- Preserva entradas, datas, dono, etapa, todas as compras reais e casos ambíguos.
CREATE OR REPLACE FUNCTION pv_private.hubla_limpeza_plano()
RETURNS TABLE(deal_id uuid,aviso text,canon text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $f$
WITH items AS (
 SELECT d.id,c.x,c.ord FROM crm_deals d CROSS JOIN LATERAL jsonb_array_elements(coalesce(d.custom_fields->'pos_venda_compras','[]'::jsonb)) WITH ORDINALITY c(x,ord)
 WHERE d.origin_id='b05a0000-0000-4000-8000-000000000002'
), pairs AS (
 SELECT i.id,i.ord,i.x->>'transacao' aviso,h.hubla_id canon FROM items i
 JOIN hubla_transactions n ON n.hubla_id=i.x->>'transacao' AND n.dedupe_reason='newsale_notificacao' AND n.source='hubla'
 JOIN vw_vendas_base h ON h.product_name=n.product_name AND h.sale_date BETWEEN n.sale_date-interval '5 seconds' AND n.sale_date+interval '5 seconds'
   AND h.source=n.source AND h.email_norm=lower(btrim(n.customer_email)) AND coalesce(h.installment_number,1)=coalesce(n.installment_number,1)
), uniq AS (SELECT id,ord,aviso,min(canon) canon,count(*) n FROM pairs GROUP BY 1,2,3)
SELECT DISTINCT u.id,u.aviso,u.canon FROM uniq u WHERE n=1 AND EXISTS(SELECT 1 FROM items j WHERE j.id=u.id AND j.x->>'transacao'=u.canon)
$f$;
CREATE OR REPLACE FUNCTION pv_private.hubla_limpeza_backup(p_lote text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $f$
DECLARE n int;
BEGIN
 IF p_lote IS NULL OR length(p_lote)<8 OR EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote) THEN RAISE EXCEPTION 'Lote inválido ou já existente'; END IF;
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'hubla_plano',p.deal_id::text||':'||p.aviso,to_jsonb(p) FROM pv_private.hubla_limpeza_plano() p;
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'crm_deals',d.id::text,to_jsonb(d) FROM crm_deals d WHERE EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='hubla_plano' AND b.dados->>'deal_id'=d.id::text);
 GET DIAGNOSTICS n=ROW_COUNT;
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'crm_contacts',c.id::text,to_jsonb(c) FROM crm_contacts c WHERE c.id IN(SELECT (dados->>'contact_id')::uuid FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='crm_deals');
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'crm_cliente_timeline',t.id::text,to_jsonb(t) FROM crm_cliente_timeline t WHERE EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND b.registro_id=t.deal_id::text);
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'deal_activities',a.id::text,to_jsonb(a) FROM deal_activities a WHERE EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND b.registro_id=a.deal_id);
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) VALUES(p_lote,'hubla_regra_anterior','entrada',jsonb_build_object('sql',pg_get_functiondef('public.pos_venda_registrar_cliente(text,text,text,text,text,numeric,timestamptz,text,text)'::regprocedure)));
 RETURN jsonb_build_object('lote',p_lote,'cartoes',n);
END $f$;
CREATE OR REPLACE FUNCTION pv_private.hubla_limpeza_aplicar(p_lote text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $f$
DECLARE n int; nt int; na int;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('pv_hubla_'||p_lote));
 IF NOT EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='hubla_plano') OR EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='hubla_controle') THEN RAISE EXCEPTION 'Backup ausente ou lote já aplicado'; END IF;
 PERFORM d.id FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='crm_deals' FOR UPDATE OF d;
 IF EXISTS(SELECT 1 FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='crm_deals' WHERE d.custom_fields IS DISTINCT FROM b.dados->'custom_fields') THEN RAISE EXCEPTION 'Histórico mudou após backup; revisar'; END IF;
 UPDATE crm_deals d SET custom_fields=coalesce(d.custom_fields,'{}'::jsonb)||jsonb_build_object('pos_venda_compras',coalesce((SELECT jsonb_agg(c.x ORDER BY c.ord) FROM jsonb_array_elements(coalesce(d.custom_fields->'pos_venda_compras','[]'::jsonb)) WITH ORDINALITY c(x,ord) WHERE NOT EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 p WHERE p.lote=p_lote AND p.tabela='hubla_plano' AND p.dados->>'deal_id'=d.id::text AND p.dados->>'aviso'=c.x->>'transacao')),'[]'::jsonb))
 WHERE EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND b.registro_id=d.id::text);
 GET DIAGNOSTICS n=ROW_COUNT;
 -- Só eventos de compra/renovação com o correspondente real já presente. Nunca apaga a entrada.
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados)
 SELECT p_lote,'hubla_timeline_remover',t.id::text,to_jsonb(t) FROM crm_cliente_timeline t
 WHERE t.evento IN('nova_compra','renovacao') AND EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 p WHERE p.lote=p_lote AND p.tabela='hubla_plano' AND p.dados->>'deal_id'=t.deal_id::text AND p.dados->>'aviso'=t.metadata->>'transacao' AND EXISTS(SELECT 1 FROM crm_cliente_timeline o WHERE o.deal_id=t.deal_id AND o.metadata->>'transacao'=p.dados->>'canon' AND o.evento IN('entrada_venda','entrada_renovacao','nova_compra','renovacao')));
 DELETE FROM crm_cliente_timeline t USING backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='hubla_timeline_remover' AND t.id=b.registro_id::uuid; GET DIAGNOSTICS nt=ROW_COUNT;
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados)
 SELECT p_lote,'hubla_atividade_remover',a.id::text,to_jsonb(a) FROM deal_activities a
 WHERE a.activity_type='pos_venda_renovacao' AND EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 p WHERE p.lote=p_lote AND p.tabela='hubla_plano' AND p.dados->>'deal_id'=a.deal_id AND p.dados->>'aviso'=a.metadata->>'transacao' AND EXISTS(SELECT 1 FROM deal_activities o WHERE o.deal_id=a.deal_id AND o.metadata->>'transacao'=p.dados->>'canon' AND o.activity_type=a.activity_type));
 DELETE FROM deal_activities a USING backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='hubla_atividade_remover' AND a.id=b.registro_id::uuid; GET DIAGNOSTICS na=ROW_COUNT;
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) SELECT p_lote,'hubla_depois',d.id::text,to_jsonb(d) FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='crm_deals';
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) VALUES(p_lote,'hubla_controle','execucao',jsonb_build_object('em',now()));
 RETURN jsonb_build_object('cartoes',n,'timeline_removidos',nt,'atividades_removidas',na);
END $f$;
CREATE OR REPLACE FUNCTION pv_private.hubla_limpeza_rollback(p_lote text,p_regra boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $f$
DECLARE dsql text; n int;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('pv_hubla_'||p_lote));
 IF NOT EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='hubla_controle') OR EXISTS(SELECT 1 FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='hubla_rollback') THEN RAISE EXCEPTION 'Lote não executado ou já restaurado'; END IF;
 PERFORM d.id FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='hubla_depois' FOR UPDATE OF d;
 IF EXISTS(SELECT 1 FROM crm_deals d JOIN backup_renovacao_pos_venda_20261231 b ON b.registro_id=d.id::text AND b.lote=p_lote AND b.tabela='hubla_depois' WHERE d.custom_fields IS DISTINCT FROM b.dados->'custom_fields') THEN RAISE EXCEPTION 'Histórico posterior mudou; revisar rollback'; END IF;
 UPDATE crm_deals d SET custom_fields=b.dados->'custom_fields' FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND d.id=b.registro_id::uuid; GET DIAGNOSTICS n=ROW_COUNT;
 INSERT INTO crm_cliente_timeline SELECT (jsonb_populate_record(NULL::crm_cliente_timeline,b.dados)).* FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='hubla_timeline_remover';
 INSERT INTO deal_activities SELECT (jsonb_populate_record(NULL::deal_activities,b.dados)).* FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='hubla_atividade_remover';
 -- Reinsertar a atividade pode atualizar último trabalho; restaura o valor anterior só neste lote.
 UPDATE crm_deals d SET last_worked_at=(b.dados->>'last_worked_at')::timestamptz FROM backup_renovacao_pos_venda_20261231 b WHERE b.lote=p_lote AND b.tabela='crm_deals' AND d.id=b.registro_id::uuid AND d.last_worked_at IS DISTINCT FROM (b.dados->>'last_worked_at')::timestamptz;
 IF p_regra THEN SELECT dados->>'sql' INTO dsql FROM backup_renovacao_pos_venda_20261231 WHERE lote=p_lote AND tabela='hubla_regra_anterior'; EXECUTE dsql; END IF;
 INSERT INTO backup_renovacao_pos_venda_20261231(lote,tabela,registro_id,dados) VALUES(p_lote,'hubla_rollback','execucao',jsonb_build_object('em',now()));
 RETURN jsonb_build_object('cartoes_restaurados',n);
END $f$;
REVOKE ALL ON FUNCTION pv_private.hubla_limpeza_plano(),pv_private.hubla_limpeza_backup(text),pv_private.hubla_limpeza_aplicar(text),pv_private.hubla_limpeza_rollback(text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION pv_private.hubla_limpeza_plano(),pv_private.hubla_limpeza_backup(text),pv_private.hubla_limpeza_aplicar(text),pv_private.hubla_limpeza_rollback(text,boolean) TO service_role;
