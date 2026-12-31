DO $patch$
DECLARE d text; a1 text; a2 text; r jsonb; v_aviso text; v_n int; v_deal uuid;
BEGIN
 d := pg_get_functiondef('public.pos_venda_registrar_cliente(text,text,text,text,text,numeric,timestamptz,text,text)'::regprocedure);
 IF d LIKE '%notificacao_ignorada%' THEN RAISE EXCEPTION 'Regra já aplicada'; END IF;
 a1 := $a$  if v_email is null and length(v_suf) < 9 then return jsonb_build_object('ok',false,'motivo','sem_identificacao'); end if;$a$;
 a2 := $a$    if coalesce(v_cf->'pos_venda_compras','[]'::jsonb) @> jsonb_build_array(jsonb_build_object('transacao',p_transaction_id)) then$a$;
 IF (length(d)-length(replace(d,a1,'')))/length(a1) <> 1 OR (length(d)-length(replace(d,a2,'')))/length(a2) <> 1 THEN RAISE EXCEPTION 'Pontos de alteração não encontrados exatamente uma vez'; END IF;
 d := replace(d, a1, $b$  -- O aviso "newsale" da Hubla acompanha uma compra real e nunca é uma nova compra.
  if p_fonte = 'hubla' and exists (
    select 1 from hubla_transactions h
    where h.hubla_id = p_transaction_id and h.source = 'hubla'
      and h.dedupe_reason = 'newsale_notificacao'
  ) then
    return jsonb_build_object('ok',true,'acao','notificacao_ignorada');
  end if;
  -- Serializa os eventos do mesmo cliente antes de localizar/criar o cartão.
  perform pg_advisory_xact_lock(hashtext('pv_entrada_' || coalesce(v_email, nullif(v_suf,''), p_transaction_id, 'sem_identificacao')));
$b$ || a1);
 d := replace(d, a2, $b$    select custom_fields into v_cf from crm_deals where id = v_deal for update;
$b$ || a2);
 EXECUTE d;

 -- Teste desfeito no final
 BEGIN
  SELECT dados->>'aviso' INTO v_aviso FROM backup_renovacao_pos_venda_20261231 WHERE lote='hubla_limpeza_20261231_1640' AND tabela='hubla_plano' LIMIT 1;
  SELECT count(*) INTO v_n FROM crm_deals WHERE origin_id='b05a0000-0000-4000-8000-000000000002';
  r := public.pos_venda_registrar_cliente('teste-idem-hubla@exemplo.invalid','+5511900000001','Teste Idempotencia','A009','A009 - Teste',100,now(),'hubla',v_aviso);
  IF r->>'acao' <> 'notificacao_ignorada' THEN RAISE EXCEPTION 'T1 falhou: %', r; END IF;
  IF (SELECT count(*) FROM crm_deals WHERE origin_id='b05a0000-0000-4000-8000-000000000002') <> v_n THEN RAISE EXCEPTION 'T1 criou cartão'; END IF;
  r := public.pos_venda_registrar_cliente('teste-idem-hubla@exemplo.invalid','+5511900000001','Teste Idempotencia','A009','A009 - Teste',100,now(),'hubla','teste-real-idem-1');
  IF r->>'acao' <> 'criado' THEN RAISE EXCEPTION 'T2 falhou: %', r; END IF;
  v_deal := (r->>'deal_id')::uuid;
  r := public.pos_venda_registrar_cliente('teste-idem-hubla@exemplo.invalid','+5511900000001','Teste Idempotencia','A009','A009 - Teste',100,now(),'hubla','teste-real-idem-1');
  IF r->>'acao' <> 'ja_registrado' THEN RAISE EXCEPTION 'T3 falhou: %', r; END IF;
  r := public.pos_venda_registrar_cliente('teste-idem-hubla@exemplo.invalid','+5511900000001','Teste Idempotencia','A006','A006 - Renovação Parceiro MCF',100,now(),'hubla','teste-real-idem-2');
  IF r->>'acao' <> 'renovacao_registrada' THEN RAISE EXCEPTION 'T4 falhou: %', r; END IF;
  r := public.pos_venda_registrar_cliente('teste-idem-hubla@exemplo.invalid','+5511900000001','Teste Idempotencia','A006','A006 - Renovação Parceiro MCF',100,now(),'hubla','teste-real-idem-2');
  IF r->>'acao' <> 'ja_registrado' THEN RAISE EXCEPTION 'T5 falhou: %', r; END IF;
  IF (SELECT jsonb_array_length(custom_fields->'pos_venda_compras') FROM crm_deals WHERE id=v_deal) <> 2
     OR (SELECT count(*) FROM crm_cliente_timeline WHERE deal_id=v_deal AND metadata->>'transacao'='teste-real-idem-1') <> 1
     OR (SELECT count(*) FROM crm_cliente_timeline WHERE deal_id=v_deal AND metadata->>'transacao'='teste-real-idem-2' AND evento IN ('nova_compra','renovacao')) <> 2
     OR (SELECT count(*) FROM deal_activities WHERE deal_id=v_deal::text AND activity_type='pos_venda_renovacao') <> 1 THEN RAISE EXCEPTION 'T6 falhou: histórico duplicado'; END IF;
  RAISE EXCEPTION 'TESTE_OK_DESFAZER';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM <> 'TESTE_OK_DESFAZER' THEN RAISE; END IF;
 END;
END $patch$;