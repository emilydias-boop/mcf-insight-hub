CREATE TABLE public.consorcio_cobranca_responsavel_bkp_20261209 AS
SELECT * FROM public.consorcio_cobranca_responsavel;

ALTER TABLE public.consorcio_cobranca_responsavel_bkp_20261209 ADD PRIMARY KEY (card_id);

GRANT SELECT ON public.consorcio_cobranca_responsavel_bkp_20261209 TO authenticated;
GRANT ALL ON public.consorcio_cobranca_responsavel_bkp_20261209 TO service_role;

ALTER TABLE public.consorcio_cobranca_responsavel_bkp_20261209 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bkp_cobranca_responsavel_20261209_ler"
ON public.consorcio_cobranca_responsavel_bkp_20261209
FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'manager')));