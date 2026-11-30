CREATE TABLE public.consortium_installments_bkp_valor_newcon_20261130 AS SELECT i.* FROM public.consortium_installments i JOIN public.consorcio_boletos b ON b.installment_id=i.id WHERE b.origem='newcon' AND b.vencimento_extraido='2026-12-10' AND b.status<>'failed' AND i.valor_parcela IS DISTINCT FROM b.valor_extraido;
GRANT ALL ON public.consortium_installments_bkp_valor_newcon_20261130 TO service_role;
ALTER TABLE public.consortium_installments_bkp_valor_newcon_20261130 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin le backup" ON public.consortium_installments_bkp_valor_newcon_20261130 FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
GRANT SELECT ON public.consortium_installments_bkp_valor_newcon_20261130 TO authenticated;