DO $$ DECLARE a uuid; m jsonb; h text; BEGIN
 m:=obj_description('public.consorcio_cobranca_cotas'::regclass,'pg_class')::jsonb;
 SELECT user_id INTO a FROM public.user_roles WHERE role='admin' LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',a::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true); PERFORM set_config('role','authenticated',true);
 SELECT md5(jsonb_agg(to_jsonb(v) ORDER BY card_id)::text) INTO h FROM public.consorcio_cobranca_cotas v;
 PERFORM set_config('role','none',true);
 EXECUTE 'COMMENT ON VIEW public.consorcio_cobranca_cotas IS '||quote_literal((m||jsonb_build_object('view_hash_antes',h))::text);
END $$;
CREATE OR REPLACE VIEW public.consorcio_cobranca_cotas WITH(security_invoker=true) AS
WITH stats AS (SELECT i.card_id,count(*) geradas,max(i.numero_parcela) FILTER(WHERE i.status='pago' OR i.data_pagamento IS NOT NULL) ultima_paga,max(i.data_pagamento) ultima_data_paga,
 count(*) FILTER(WHERE i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date) vencidas_qtd,
 coalesce(sum(i.valor_parcela) FILTER(WHERE i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date),0) vencidas_valor,
 min(i.data_vencimento) FILTER(WHERE i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date) primeira_vencida,
 count(*) FILTER(WHERE i.status='pago' OR i.data_pagamento IS NOT NULL) pagas_qtd,coalesce(sum(i.valor_parcela) FILTER(WHERE i.status='pago' OR i.data_pagamento IS NOT NULL),0) pagas_valor,
 count(*) FILTER(WHERE i.tipo='empresa' AND (i.status='pago' OR i.data_pagamento IS NOT NULL)) mcf_pagas_qtd,coalesce(sum(i.valor_parcela) FILTER(WHERE i.tipo='empresa' AND (i.status='pago' OR i.data_pagamento IS NOT NULL)),0) mcf_pagas_valor,
 count(*) FILTER(WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL) abertas_qtd,coalesce(sum(i.valor_parcela) FILTER(WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL),0) abertas_valor
 FROM public.consortium_installments i GROUP BY i.card_id)
SELECT c.id card_id,coalesce(nullif(CASE WHEN c.tipo_pessoa='pj' THEN coalesce(c.razao_social,c.nome_completo) ELSE c.nome_completo END,''),'Sem nome') cliente,coalesce(nullif(c.telefone,''),c.telefone_comercial) telefone,c.grupo,c.cota,c.status status_cota,c.vendedor_name vendedor,c.valor_credito,c.observacoes motivo,c.prazo_meses prazo,
 coalesce(s.geradas,0) parcelas_geradas,coalesce(s.ultima_paga,0) ultima_paga,s.ultima_data_paga,coalesce(s.vencidas_qtd,0) vencidas_qtd,coalesce(s.vencidas_valor,0) vencidas_valor,coalesce((now() AT TIME ZONE 'America/Sao_Paulo')::date-s.primeira_vencida,0) dias_atraso,coalesce(s.pagas_qtd,0) pagas_qtd,coalesce(s.pagas_valor,0) pagas_valor,coalesce(s.mcf_pagas_qtd,0) mcf_pagas_qtd,coalesce(s.mcf_pagas_valor,0) mcf_pagas_valor,coalesce(s.abertas_qtd,0) abertas_qtd,coalesce(s.abertas_valor,0) abertas_valor,
 r.responsavel_id,cb.nome responsavel,l.criado_em ultimo_contato_em,l.criado_nome ultimo_contato_por,l.resultado ultimo_resultado,l.data_promessa,l.proxima_acao_em,(l.resultado='promessa_pagamento' AND l.data_promessa>(now() AT TIME ZONE 'America/Sao_Paulo')::date) aguardando_promessa,log.cancelado_em,
 coalesce(vc.qtd,0) vencidas_cancelamento_qtd,coalesce(vc.valor,0) vencidas_cancelamento_valor,
 coalesce(vc.cliente_qtd,0) vencidas_cancelamento_cliente_qtd,coalesce(vc.cliente_valor,0) vencidas_cancelamento_cliente_valor,
 coalesce(vc.mcf_qtd,0) vencidas_cancelamento_mcf_qtd,coalesce(vc.mcf_valor,0) vencidas_cancelamento_mcf_valor
FROM public.consortium_cards c LEFT JOIN stats s ON s.card_id=c.id LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=c.id LEFT JOIN public.consorcio_cobradores() cb ON cb.id=r.responsavel_id
LEFT JOIN LATERAL(SELECT l.* FROM public.consorcio_cobranca_contatos l WHERE l.card_id=c.id ORDER BY l.criado_em DESC,l.id DESC LIMIT 1) l ON true
LEFT JOIN LATERAL(SELECT max(a.created_at) cancelado_em FROM public.consortium_card_activity_log a WHERE c.status='cancelado' AND a.card_id=c.id AND a.event_type='card_status_changed' AND a.after_value->>'status'='cancelado') log ON c.status='cancelado'
LEFT JOIN LATERAL(
 SELECT count(*) qtd,coalesce(sum(i.valor_parcela),0) valor,
  count(*) FILTER(WHERE i.tipo='cliente') cliente_qtd,coalesce(sum(i.valor_parcela) FILTER(WHERE i.tipo='cliente'),0) cliente_valor,
  count(*) FILTER(WHERE i.tipo='empresa') mcf_qtd,coalesce(sum(i.valor_parcela) FILTER(WHERE i.tipo='empresa'),0) mcf_valor
 FROM public.consortium_installments i
 WHERE c.status='cancelado' AND i.card_id=c.id AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL
  AND ((log.cancelado_em IS NOT NULL AND i.data_vencimento<=(log.cancelado_em AT TIME ZONE 'America/Sao_Paulo')::date)
   OR (log.cancelado_em IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date))
) vc ON c.status='cancelado'
WHERE (SELECT public.consorcio_cobranca_acesso());
DO $$ DECLARE a uuid; m jsonb; h text; BEGIN
 m:=obj_description('public.consorcio_cobranca_cotas'::regclass,'pg_class')::jsonb;
 SELECT user_id INTO a FROM public.user_roles WHERE role='admin' LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',a::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true); PERFORM set_config('role','authenticated',true);
 SELECT md5(jsonb_agg(to_jsonb(v) ORDER BY card_id)::text) INTO h FROM public.consorcio_cobranca_cotas v;
 IF h IS DISTINCT FROM m->>'view_hash_antes' THEN RAISE EXCEPTION 'A view mudou resultados'; END IF;
 PERFORM set_config('role','none',true);
 EXECUTE 'COMMENT ON VIEW public.consorcio_cobranca_cotas IS '||quote_literal((m||jsonb_build_object('view_hash_depois',h))::text);
END $$;