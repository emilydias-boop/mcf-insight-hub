DO $$
DECLARE admin_id uuid; q text; label text; plano jsonb; resultados jsonb:='{}'::jsonb; anterior jsonb; resumo jsonb; rodada integer; qtd bigint; parcelas bigint; valor numeric; BEGIN
 anterior:=obj_description('public.consorcio_cobranca_cotas'::regclass,'pg_class')::jsonb;
 SELECT user_id INTO admin_id FROM public.user_roles WHERE role='admin' LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
 PERFORM set_config('role','authenticated',true);
 FOR rodada IN 1..3 LOOP
 FOR label,q IN SELECT * FROM (VALUES
 ('quadro','SELECT public.consorcio_cobranca_quadro()'),
 ('quadro_responsavel','SELECT public.consorcio_cobranca_quadro(p_responsavel=>''d77b494c-7b81-4714-a941-8e8d051b72f2'')'),
 ('fila','SELECT public.consorcio_cobranca_fila()'),
 ('fila_responsavel','SELECT public.consorcio_cobranca_fila(p_responsavel=>''d77b494c-7b81-4714-a941-8e8d051b72f2'')'),
 ('fila_cancelados','SELECT public.consorcio_cobranca_fila(p_aba=>''cancelados'')'),
 ('placar','SELECT public.consorcio_cobranca_placar()'),
 ('quadro_placar','SELECT public.consorcio_cobranca_quadro_placar()'),
 ('view','SELECT * FROM public.consorcio_cobranca_cotas')
 ) t(label,q) LOOP
 EXECUTE 'EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '||q INTO plano;
 resultados:=jsonb_set(resultados,ARRAY[label],coalesce(resultados->label,'[]'::jsonb)||plano);
 END LOOP;
 END LOOP;
 SELECT jsonb_agg(to_jsonb(s) ORDER BY responsavel_id,etapa) INTO resumo FROM (SELECT dados->>'responsavel_id' responsavel_id,etapa,count(*) cotas,sum((dados->>'vencidas_qtd')::bigint) parcelas,sum((dados->>'vencidas_valor')::numeric) valor FROM public.consorcio_cobranca_quadro_base() GROUP BY 1,2) s;
 IF resumo IS DISTINCT FROM anterior->'etapas_responsaveis_antes' THEN RAISE EXCEPTION 'Resultados por etapa/responsável mudaram'; END IF;
 SELECT count(*),sum(vencidas_qtd),round(sum(vencidas_valor),2) INTO qtd,parcelas,valor FROM public.consorcio_cobranca_cotas WHERE status_cota IS DISTINCT FROM 'cancelado' AND vencidas_qtd>0;
 IF qtd<>1331 OR parcelas<>2905 OR valor<>3328983.50 THEN RAISE EXCEPTION 'Totais divergentes: %, %, %',qtd,parcelas,valor; END IF;
 PERFORM set_config('role','none',true);
 EXECUTE 'COMMENT ON VIEW public.consorcio_cobranca_cotas IS '||quote_literal((anterior||jsonb_build_object('depois',resultados,'etapas_responsaveis_depois',resumo,'totais',jsonb_build_object('cotas',qtd,'parcelas',parcelas,'valor',valor)))::text);
END $$;