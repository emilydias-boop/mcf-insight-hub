CREATE OR REPLACE FUNCTION public.consorcio_cobranca_negociacao_validar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Faça login para registrar a negociação'; END IF;
 IF coalesce(cardinality(NEW.installment_ids),0)=0 OR EXISTS(SELECT 1 FROM unnest(NEW.installment_ids) x WHERE x IS NULL OR NOT EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=x AND i.card_id=NEW.card_id AND i.tipo='cliente')) THEN RAISE EXCEPTION 'Parcelas de cliente inválidas para esta cota'; END IF;
 IF EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id = ANY(NEW.installment_ids) AND NOT (coalesce(i.status='pago',false) OR i.data_pagamento IS NOT NULL)) THEN RAISE EXCEPTION 'A parcela ainda não está baixada'; END IF;
 IF NOT (public.consorcio_cobranca_acesso() AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'))) AND EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=ANY(NEW.installment_ids) AND NOT (coalesce(i.pagamento_confirmado_por=auth.uid(),false) OR (i.pagamento_confirmado_por IS NULL AND EXISTS(SELECT 1 FROM public.consorcio_cobranca_responsavel r WHERE r.card_id=i.card_id AND r.responsavel_id=auth.uid())))) THEN RAISE EXCEPTION 'Você não pode registrar negociação para esta parcela'; END IF;
 -- Serializa somente inserções de negociação; não bloqueia nem altera parcelas.
 PERFORM pg_advisory_xact_lock(hashtextextended(x::text,0)) FROM (SELECT DISTINCT unnest(NEW.installment_ids) x) ids ORDER BY x;
 IF EXISTS(SELECT 1 FROM public.consorcio_cobranca_negociacoes n WHERE n.installment_ids && NEW.installment_ids) THEN RAISE EXCEPTION 'Esta parcela já tem negociação registrada'; END IF;
 NEW.criado_por:=auth.uid(); NEW.criado_em:=now(); SELECT coalesce(p.full_name,'Sem nome') INTO NEW.criado_nome FROM public.profiles p WHERE p.id=auth.uid(); NEW.criado_nome:=coalesce(NEW.criado_nome,'Sem nome');
 RETURN NEW;
END $function$
