CREATE OR REPLACE FUNCTION public.consorcio_cobranca_negociacao_validar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Faça login para registrar a negociação'; END IF;
 IF coalesce(cardinality(NEW.installment_ids),0)=0 OR EXISTS(SELECT 1 FROM unnest(NEW.installment_ids) x WHERE x IS NULL OR NOT EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=x AND i.card_id=NEW.card_id AND i.tipo='cliente')) THEN RAISE EXCEPTION 'Parcelas de cliente inválidas para esta cota'; END IF;
 IF EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id = ANY(NEW.installment_ids) AND NOT (coalesce(i.status='pago',false) OR i.data_pagamento IS NOT NULL)) THEN RAISE EXCEPTION 'A parcela ainda não está baixada'; END IF;
 IF NOT (public.consorcio_cobranca_acesso() AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'))) AND EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=ANY(NEW.installment_ids) AND NOT (coalesce(i.pagamento_confirmado_por=auth.uid(),false) OR (i.pagamento_confirmado_por IS NULL AND EXISTS(SELECT 1 FROM public.consorcio_cobranca_responsavel r WHERE r.card_id=i.card_id AND r.responsavel_id=auth.uid())))) THEN RAISE EXCEPTION 'Você não pode registrar negociação para esta parcela'; END IF;
 -- Serializa somente inserções de negociação; não bloqueia nem altera parcelas.
 PERFORM pg_advisory_xact_lock(hashtextextended(x::text,0)) FROM (SELECT DISTINCT unnest(NEW.installment_ids) x) ids ORDER BY x;
 IF EXISTS(SELECT 1 FROM public.consorcio_cobranca_negociacoes n WHERE n.installment_ids && NEW.installment_ids) THEN RAISE EXCEPTION 'Esta parcela já tem negociação registrada'; END IF;
 NEW.criado_por:=auth.uid(); NEW.criado_em:=now(); SELECT coalesce(p.full_name,'Funcionário') INTO NEW.criado_nome FROM public.profiles p WHERE p.id=auth.uid(); NEW.criado_nome:=coalesce(NEW.criado_nome,'Funcionário');
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.consorcio_cobranca_recuperado_detalhe(p_mes text,p_pessoa uuid DEFAULT NULL::uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $function$
WITH m AS (SELECT coalesce(to_date(nullif(trim(p_mes),'') || '-01','YYYY-MM-DD'),date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')::date) ini),
mes AS (SELECT (ini::timestamp AT TIME ZONE 'America/Sao_Paulo') t0,((ini+interval '1 month')::timestamp AT TIME ZONE 'America/Sao_Paulo') t1 FROM m),
rec AS (
 SELECT (EXISTS(SELECT 1 FROM public.consorcio_cobranca_negociacoes n WHERE n.card_id=i.card_id AND n.installment_ids @> ARRAY[i.id] AND NOT n.houve_negociacao) OR (coalesce(i.data_pagamento<=i.data_vencimento,false) AND NOT EXISTS(SELECT 1 FROM public.consorcio_cobranca_negociacoes n WHERE n.card_id=i.card_id AND n.installment_ids @> ARRAY[i.id] AND n.houve_negociacao))) em_dia,
 i.id,i.card_id,i.numero_parcela,i.valor_parcela,i.data_vencimento,i.pagamento_confirmado_em,i.pagamento_confirmado_por,(i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date baixa,
 (coalesce(i.pagamento_confirmado_por=auth.uid(),false) OR (i.pagamento_confirmado_por IS NULL AND r.responsavel_id=auth.uid()) OR (public.consorcio_cobranca_acesso() AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')))) IS TRUE pode_registrar
 FROM public.consortium_installments i CROSS JOIN mes LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=i.card_id
 WHERE public.consorcio_cobranca_acesso() AND r.responsavel_id IS NOT DISTINCT FROM p_pessoa AND i.tipo='cliente' AND i.pagamento_confirmado_em IS NOT NULL AND i.pagamento_confirmado_em>=mes.t0 AND i.pagamento_confirmado_em<mes.t1 AND (i.status='pago' OR i.data_pagamento IS NOT NULL) AND (i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date>i.data_vencimento
), cotas AS (SELECT card_id,array_agg(id) ids,count(*) FILTER(WHERE NOT em_dia) parcelas_atraso,count(*) FILTER(WHERE em_dia) parcelas_baixa_em_dia,count(*) parcelas_pagas,coalesce(sum(valor_parcela),0) valor_pago,max(baixa) ultima_baixa,max(baixa-data_vencimento) maior_atraso_dias FROM rec GROUP BY card_id),
linhas AS (
 SELECT a.card_id,coalesce(nullif(CASE WHEN c.tipo_pessoa='pj' THEN coalesce(c.razao_social,c.nome_completo) ELSE c.nome_completo END,''),'Sem nome') cliente,c.grupo,c.cota,a.parcelas_atraso,a.parcelas_baixa_em_dia,a.parcelas_pagas,a.valor_pago,
 (SELECT count(*) FROM public.consortium_installments i WHERE i.card_id=a.card_id AND i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date) ainda_vencidas,a.ultima_baixa,a.maior_atraso_dias,
 coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'numero_parcela',i.numero_parcela,'data_vencimento',i.data_vencimento,'valor_parcela',i.valor_parcela,'data_baixa',i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo','pagamento_confirmado_por',i.pagamento_confirmado_por,'pode_registrar',i.pode_registrar) ORDER BY i.numero_parcela,i.id) FROM rec i WHERE i.card_id=a.card_id AND NOT EXISTS(SELECT 1 FROM public.consorcio_cobranca_negociacoes n WHERE n.installment_ids @> ARRAY[i.id])),'[]'::jsonb) parcelas_sem_negociacao,
 EXISTS(SELECT 1 FROM rec i WHERE i.card_id=a.card_id AND i.pode_registrar AND NOT EXISTS(SELECT 1 FROM public.consorcio_cobranca_negociacoes n WHERE n.installment_ids @> ARRAY[i.id])) pode_registrar,
 coalesce((SELECT jsonb_agg(jsonb_build_object('houve_negociacao',n.houve_negociacao,'motivo_atraso',n.motivo_atraso,'canal',n.canal,'parcelas_pagas',n.parcelas_pagas,'parcelas_abertas',n.parcelas_abertas,'data_restante',n.data_restante,'conversa',n.conversa,'criado_nome',n.criado_nome,'criado_em',n.criado_em,'registrada_depois_baixa',EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=ANY(n.installment_ids) AND n.criado_em>i.pagamento_confirmado_em+interval '10 minutes')) ORDER BY n.criado_em DESC,n.id DESC) FROM public.consorcio_cobranca_negociacoes n WHERE n.card_id=a.card_id AND n.installment_ids && a.ids),'[]'::jsonb) negociacoes
 FROM cotas a JOIN public.consortium_cards c ON c.id=a.card_id
) SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.valor_pago DESC,l.card_id),'[]'::jsonb) FROM linhas l $function$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_recuperado_detalhe(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_recuperado_detalhe(text,uuid) TO authenticated,service_role;