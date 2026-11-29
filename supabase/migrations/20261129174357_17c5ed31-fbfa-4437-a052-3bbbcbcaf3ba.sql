ALTER TABLE public.consortium_installments DISABLE TRIGGER tg_log_consortium_installment_activity;
ALTER TABLE public.consortium_installments DISABLE TRIGGER update_consortium_installments_updated_at;
DO $$
DECLARE r record; n int;
BEGIN
FOR r IN SELECT * FROM (VALUES
 ('541cc897-f2cc-4745-87ec-8d53a7bbfee5'::uuid,5000::numeric),('3afec8a2-b627-45ff-95d8-3f494f80df6d',1000),('dc4a7c71-c525-4ee2-b85c-ec351dacc99c',50),('1a434f48-0697-4636-8d1a-c7c1ba3f8aa3',2000),('539d7a11-d2b6-45b9-98f5-7738bc43d9ac',0.1),('842b531b-cd69-446a-b75a-be89ddffa1d8',2083.33),('776edc37-9eae-4f58-9cd5-a77a5ac8dea7',1500),('39df5958-43a4-4414-a3c4-ae23f1a3c6a1',4000),('12ce0630-e855-4c70-b782-a6a625c4fb08',4166.67)) v(card_id, errado)
LOOP
 UPDATE public.consortium_installments i SET valor_parcela = CASE WHEN i.numero_parcela<=12 THEN round(c.parcela_1a_12a::numeric,2) ELSE round(c.parcela_demais::numeric,2) END
 FROM public.consortium_cards c WHERE c.id=r.card_id AND i.card_id=r.card_id AND round(i.valor_parcela::numeric,2)=r.errado;
 GET DIAGNOSTICS n = ROW_COUNT;
 INSERT INTO public.consortium_card_activity_log(card_id,event_category,event_type,actor_name,description,before_value,after_value,metadata)
 SELECT r.card_id,'parcela','installment_value_changed','Sistema','Valor das parcelas corrigido de '||r.errado||' para o cadastro da carta',
  jsonb_build_object('valor_parcela_anterior',r.errado,'parcelas_corrigidas',n),
  jsonb_build_object('parcela_1a_12a',round(c.parcela_1a_12a::numeric,2),'parcela_demais',round(c.parcela_demais::numeric,2)),
  jsonb_build_object('motivo','correcao_autorizada_grimaldo','data','2026-11-29')
 FROM public.consortium_cards c WHERE c.id=r.card_id;
END LOOP;
END $$;
ALTER TABLE public.consortium_installments ENABLE TRIGGER tg_log_consortium_installment_activity;
ALTER TABLE public.consortium_installments ENABLE TRIGGER update_consortium_installments_updated_at;