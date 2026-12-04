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
 NEW.criado_por:=auth.uid(); NEW.criado_em:=now(); SELECT coalesce(p.full_name,'Funcionário') INTO NEW.criado_nome FROM public.profiles p WHERE p.id=auth.uid(); NEW.criado_nome:=coalesce(NEW.criado_nome,'Funcionário');
 RETURN NEW;
END $function$;