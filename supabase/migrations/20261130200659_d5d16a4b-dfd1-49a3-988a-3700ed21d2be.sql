CREATE TABLE public.consortium_cards_bkp_cadastro_20261130 (LIKE public.consortium_cards INCLUDING DEFAULTS);
GRANT ALL ON public.consortium_cards_bkp_cadastro_20261130 TO service_role;
ALTER TABLE public.consortium_cards_bkp_cadastro_20261130 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Backup accessible only to service role" ON public.consortium_cards_bkp_cadastro_20261130 FOR SELECT TO service_role USING (true);
ALTER TABLE public.consortium_cards_bkp_cadastro_20261130 ADD PRIMARY KEY (id);

DO $correcao$
DECLARE n integer;
BEGIN
  PERFORM 1 FROM public.consortium_cards WHERE id IN ('8c428518-d0ac-4713-90cb-3d509c412650','6820da0b-a413-4448-8cf4-284b8875496f') ORDER BY id FOR UPDATE;
  PERFORM 1 FROM public.consortium_installments WHERE card_id='8c428518-d0ac-4713-90cb-3d509c412650' AND numero_parcela=18 FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM public.consortium_cards WHERE id='8c428518-d0ac-4713-90cb-3d509c412650' AND grupo='7257' AND cota='2381')
    OR NOT EXISTS (SELECT 1 FROM public.consortium_cards WHERE id='6820da0b-a413-4448-8cf4-284b8875496f' AND grupo='9945' AND cota='185' AND status='ativo' AND data_contemplacao IS NULL)
    OR (SELECT count(*) FROM public.consortium_installments WHERE card_id='8c428518-d0ac-4713-90cb-3d509c412650' AND numero_parcela=18)<>1
    OR NOT EXISTS (SELECT 1 FROM public.consortium_installments WHERE id='990b2166-21d9-4f51-8684-1fb3ecc73c06' AND card_id='8c428518-d0ac-4713-90cb-3d509c412650' AND numero_parcela=18 AND data_vencimento='2026-12-10' AND valor_parcela=500) THEN
    RAISE EXCEPTION 'Estado das cartas ou parcela diverge da conferencia';
  END IF;
  PERFORM 1 FROM public.outbound_webhook_configs WHERE is_active AND 'consorcio'=ANY(sources) AND 'consorcio.venda.atualizada'=ANY(events) FOR SHARE;
  IF (SELECT count(*) FROM public.outbound_webhook_configs WHERE is_active AND 'consorcio'=ANY(sources) AND 'consorcio.venda.atualizada'=ANY(events))<>1
    OR NOT EXISTS (SELECT 1 FROM public.outbound_webhook_configs WHERE id='fd05d695-84cd-4bb9-b035-d30edc699a96' AND name='Consórcio - Vendas para Grima' AND is_active AND 'consorcio'=ANY(sources) AND 'consorcio.venda.atualizada'=ANY(events)) THEN
    RAISE EXCEPTION 'Configuracao de webhook diferente da autorizada';
  END IF;

  INSERT INTO public.consortium_cards_bkp_cadastro_20261130
  SELECT * FROM public.consortium_cards WHERE id IN ('8c428518-d0ac-4713-90cb-3d509c412650','6820da0b-a413-4448-8cf4-284b8875496f');
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>2 THEN RAISE EXCEPTION 'Backup das cartas incompleto'; END IF;
  INSERT INTO public.consortium_installments_bkp_cadastro_20261130
  SELECT * FROM public.consortium_installments WHERE id='990b2166-21d9-4f51-8684-1fb3ecc73c06';
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Backup da parcela incompleto'; END IF;

  UPDATE public.consortium_cards SET cota='591'
  WHERE id='8c428518-d0ac-4713-90cb-3d509c412650' AND cota IS DISTINCT FROM '591';
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Quantidade inesperada no item 2 carta'; END IF;
  UPDATE public.consortium_installments SET valor_parcela=378.92
  WHERE id='990b2166-21d9-4f51-8684-1fb3ecc73c06' AND card_id='8c428518-d0ac-4713-90cb-3d509c412650' AND numero_parcela=18 AND data_vencimento='2026-12-10' AND valor_parcela IS DISTINCT FROM 378.92;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Quantidade inesperada no item 2 parcela'; END IF;
  UPDATE public.consortium_cards SET status='contemplado',data_contemplacao='2026-09-15'
  WHERE id='6820da0b-a413-4448-8cf4-284b8875496f' AND (status IS DISTINCT FROM 'contemplado' OR data_contemplacao IS DISTINCT FROM DATE '2026-09-15');
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Quantidade inesperada no item 3'; END IF;

  IF EXISTS (SELECT 1 FROM public.consortium_cards c JOIN public.consortium_cards_bkp_cadastro_20261130 b USING(id)
    WHERE (c.id='8c428518-d0ac-4713-90cb-3d509c412650' AND (to_jsonb(c)-ARRAY['cota','updated_at']) IS DISTINCT FROM (to_jsonb(b)-ARRAY['cota','updated_at']))
       OR (c.id='6820da0b-a413-4448-8cf4-284b8875496f' AND (to_jsonb(c)-ARRAY['status','data_contemplacao','updated_at']) IS DISTINCT FROM (to_jsonb(b)-ARRAY['status','data_contemplacao','updated_at'])))
    OR EXISTS (SELECT 1 FROM public.consortium_installments i JOIN public.consortium_installments_bkp_cadastro_20261130 b USING(id)
      WHERE i.id='990b2166-21d9-4f51-8684-1fb3ecc73c06' AND (to_jsonb(i)-ARRAY['valor_parcela','updated_at']) IS DISTINCT FROM (to_jsonb(b)-ARRAY['valor_parcela','updated_at'])) THEN
    RAISE EXCEPTION 'Campo fora do escopo alterado';
  END IF;
  IF (SELECT count(*) FROM public.outbound_webhook_queue WHERE config_id='fd05d695-84cd-4bb9-b035-d30edc699a96' AND event='consorcio.venda.atualizada' AND transaction_id IN ('8c428518-d0ac-4713-90cb-3d509c412650','6820da0b-a413-4448-8cf4-284b8875496f') AND created_at=now())<>2 THEN
    RAISE EXCEPTION 'Quantidade inesperada de eventos enfileirados';
  END IF;
END $correcao$;