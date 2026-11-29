DO $$
DECLARE admin_id uuid; q text; label text; plano jsonb; resultados jsonb:='{}'::jsonb; anterior jsonb; resumo jsonb; BEGIN
 anterior:=obj_description('public.consorcio_cobranca_cotas'::regclass,'pg_class')::jsonb;
 SELECT user_id INTO admin_id FROM public.user_roles WHERE role='admin' LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
 PERFORM set_config('role','authenticated',true);
 FOR label,q IN SELECT * FROM (VALUES
 ('quadro','SELECT public.consorcio_cobranca_quadro()'),
 ('quadro_responsavel','SELECT public.consorcio_cobranca_quadro(p_responsavel=>''d77b494c-7b81-4714-a941-8e8d051b72f2'')'),
 ('fila','SELECT public.consorcio_cobranca_fila()'),
 ('fila_cancelados','SELECT public.consorcio_cobranca_fila(p_aba=>''cancelados'')'),
 ('placar','SELECT public.consorcio_cobranca_placar()'),
 ('quadro_placar','SELECT public.consorcio_cobranca_quadro_placar()'),
 ('view','SELECT * FROM public.consorcio_cobranca_cotas'),
 ('stats_quadro','SELECT card_id,count(*) FROM consortium_installments WHERE tipo=''cliente'' AND ((status IS DISTINCT FROM ''pago'' AND data_pagamento IS NULL AND data_vencimento<(now() AT TIME ZONE ''America/Sao_Paulo'')::date) OR data_pagamento BETWEEN (now() AT TIME ZONE ''America/Sao_Paulo'')::date-30 AND (now() AT TIME ZONE ''America/Sao_Paulo'')::date) GROUP BY card_id')
 ) t(label,q) LOOP
 EXECUTE 'EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '||q INTO plano;
 resultados:=resultados||jsonb_build_object(label,plano);
 END LOOP;
 SELECT jsonb_agg(to_jsonb(s) ORDER BY responsavel_id,etapa) INTO resumo FROM (SELECT dados->>'responsavel_id' responsavel_id,etapa,count(*) cotas,sum((dados->>'vencidas_qtd')::bigint) parcelas,sum((dados->>'vencidas_valor')::numeric) valor FROM public.consorcio_cobranca_quadro_base() GROUP BY 1,2) s;
 IF resumo IS DISTINCT FROM anterior->'etapas_responsaveis_antes' THEN RAISE EXCEPTION 'Resultados por etapa/responsável mudaram'; END IF;
 PERFORM set_config('role','none',true);
 EXECUTE 'COMMENT ON VIEW public.consorcio_cobranca_cotas IS '||quote_literal((anterior||jsonb_build_object('apos_indices',resultados,'etapas_responsaveis_depois',resumo))::text);
END $$;