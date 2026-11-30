CREATE TABLE public.consortium_installments_bkp_cadastro_20261130 (LIKE public.consortium_installments INCLUDING DEFAULTS);
GRANT ALL ON public.consortium_installments_bkp_cadastro_20261130 TO service_role;
ALTER TABLE public.consortium_installments_bkp_cadastro_20261130 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consortium_installments_bkp_cadastro_20261130 ADD PRIMARY KEY (id);

DO $correcao$
DECLARE n integer;
BEGIN
  PERFORM 1 FROM public.consortium_installments
  WHERE card_id IN ('7327ba83-b03d-41b4-a139-d0b29c81dcbb','dd73bbc0-1442-4742-b9f8-28c2e0892b42')
  ORDER BY id FOR UPDATE;
  IF (SELECT count(*) FROM public.consortium_installments WHERE card_id='7327ba83-b03d-41b4-a139-d0b29c81dcbb') <> 240 THEN
    RAISE EXCEPTION 'Quantidade inesperada na carta alvo';
  END IF;
  IF (SELECT count(*) FROM public.consortium_installments WHERE card_id='dd73bbc0-1442-4742-b9f8-28c2e0892b42' AND numero_parcela BETWEEN 2 AND 240) <> 239
     OR EXISTS (SELECT 1 FROM public.consortium_installments WHERE card_id IN ('7327ba83-b03d-41b4-a139-d0b29c81dcbb','dd73bbc0-1442-4742-b9f8-28c2e0892b42') AND numero_parcela BETWEEN 2 AND 240 GROUP BY card_id,numero_parcela HAVING count(*) <> 1)
     OR EXISTS (SELECT 1 FROM public.consortium_installments i LEFT JOIN public.consortium_installments r ON r.card_id='dd73bbc0-1442-4742-b9f8-28c2e0892b42' AND r.numero_parcela=i.numero_parcela WHERE i.card_id='7327ba83-b03d-41b4-a139-d0b29c81dcbb' AND i.numero_parcela BETWEEN 2 AND 240 AND r.data_vencimento IS NULL) THEN
    RAISE EXCEPTION 'Cronograma ausente ou ambiguo';
  END IF;
  INSERT INTO public.consortium_installments_bkp_cadastro_20261130
  SELECT * FROM public.consortium_installments WHERE card_id='7327ba83-b03d-41b4-a139-d0b29c81dcbb';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 240 THEN RAISE EXCEPTION 'Backup incompleto: %',n; END IF;

  UPDATE public.consortium_installments i
  SET data_vencimento=r.data_vencimento,
      valor_parcela=CASE WHEN i.numero_parcela=18 THEN 378.66 ELSE i.valor_parcela END
  FROM public.consortium_installments r
  WHERE i.card_id='7327ba83-b03d-41b4-a139-d0b29c81dcbb'
    AND r.card_id='dd73bbc0-1442-4742-b9f8-28c2e0892b42'
    AND r.numero_parcela=i.numero_parcela
    AND i.numero_parcela BETWEEN 2 AND 240
    AND (i.data_vencimento IS DISTINCT FROM r.data_vencimento
         OR (i.numero_parcela=18 AND i.valor_parcela IS DISTINCT FROM 378.66));
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 229 THEN RAISE EXCEPTION 'Quantidade inesperada alterada: %',n; END IF;

  IF EXISTS (SELECT 1 FROM public.consortium_installments i JOIN public.consortium_installments_bkp_cadastro_20261130 b USING(id)
    WHERE (to_jsonb(i)-ARRAY['data_vencimento','valor_parcela','updated_at']) IS DISTINCT FROM (to_jsonb(b)-ARRAY['data_vencimento','valor_parcela','updated_at'])
       OR (i.numero_parcela<>18 AND i.valor_parcela IS DISTINCT FROM b.valor_parcela)
       OR (i.numero_parcela NOT BETWEEN 2 AND 240 AND to_jsonb(i) IS DISTINCT FROM to_jsonb(b))) THEN
    RAISE EXCEPTION 'Campo fora do escopo alterado';
  END IF;
  IF EXISTS (SELECT 1 FROM public.consortium_installments i JOIN public.consortium_installments r ON r.card_id='dd73bbc0-1442-4742-b9f8-28c2e0892b42' AND r.numero_parcela=i.numero_parcela
    WHERE i.card_id='7327ba83-b03d-41b4-a139-d0b29c81dcbb' AND i.numero_parcela BETWEEN 2 AND 240
      AND (i.data_vencimento IS DISTINCT FROM r.data_vencimento OR (i.numero_parcela=18 AND i.valor_parcela IS DISTINCT FROM 378.66))) THEN
    RAISE EXCEPTION 'Divergencias apos correcao';
  END IF;
END $correcao$;