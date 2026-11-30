CREATE TABLE public.consortium_installments_bkp_tottoli_20261130 AS SELECT * FROM public.consortium_installments WHERE card_id='55e70200-3f47-4077-9832-52193808a674';
GRANT ALL ON public.consortium_installments_bkp_tottoli_20261130 TO service_role;
ALTER TABLE public.consortium_installments_bkp_tottoli_20261130 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read backup tottoli" ON public.consortium_installments_bkp_tottoli_20261130 FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

UPDATE public.consortium_installments i SET
  valor_parcela = v.valor,
  data_pagamento = v.dp,
  status = 'pago'
FROM (VALUES
 (1,'2025-04-11'::date,2120.50),(2,'2025-05-13',2120.50),(3,'2025-06-17',2120.50),(4,'2025-07-14',2120.50),
 (5,'2025-08-12',2120.50),(6,'2025-09-09',2120.50),(7,'2025-10-15',2120.50),(8,'2025-11-11',2120.50),
 (9,'2025-12-12',2120.50),(10,'2026-01-12',2120.50),(11,'2026-02-18',2120.50),(12,'2026-03-16',2120.50),
 (13,'2026-04-13',1714.64),(14,'2026-05-15',1714.64),(15,'2026-06-15',1714.64),(16,'2026-07-13',1714.64),
 (17,'2026-08-12',1714.64),(18,'2026-09-15',1714.64),(19,'2026-10-19',1751.22),(20,'2026-11-09',1714.64)
) v(n,dp,valor)
WHERE i.card_id='55e70200-3f47-4077-9832-52193808a674' AND i.tipo='cliente' AND i.numero_parcela=v.n;

UPDATE public.consortium_installments SET valor_parcela=1714.64
WHERE card_id='55e70200-3f47-4077-9832-52193808a674' AND tipo='cliente' AND numero_parcela=21;