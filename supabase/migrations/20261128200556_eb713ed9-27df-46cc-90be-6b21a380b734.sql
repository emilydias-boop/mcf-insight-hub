CREATE TABLE public.consortium_installments_bkp_tipo_20261128 (id uuid PRIMARY KEY,card_id uuid,numero_parcela integer,tipo text,status text,data_pagamento date,valor_parcela numeric);
GRANT SELECT ON public.consortium_installments_bkp_tipo_20261128 TO authenticated;
GRANT ALL ON public.consortium_installments_bkp_tipo_20261128 TO service_role;
ALTER TABLE public.consortium_installments_bkp_tipo_20261128 ENABLE ROW LEVEL SECURITY;
CREATE POLICY backup_admin_read ON public.consortium_installments_bkp_tipo_20261128 FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'::public.app_role));
DO $$ DECLARE v_backup integer;v_updated integer; BEGIN
LOCK TABLE public.consortium_installments IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO public.consortium_installments_bkp_tipo_20261128(id,card_id,numero_parcela,tipo,status,data_pagamento,valor_parcela) SELECT id,card_id,numero_parcela,tipo,status,data_pagamento,valor_parcela FROM public.consortium_installments WHERE numero_parcela>12 AND tipo='empresa';
GET DIAGNOSTICS v_backup=ROW_COUNT;
IF v_backup<>435 THEN RAISE EXCEPTION 'Contagem inesperada: %',v_backup; END IF;
UPDATE public.consortium_installments SET tipo='cliente' WHERE numero_parcela>12 AND tipo='empresa';
GET DIAGNOSTICS v_updated=ROW_COUNT;
IF v_updated<>v_backup THEN RAISE EXCEPTION 'Atualizadas % diferente de backup %',v_updated,v_backup; END IF;
IF EXISTS(SELECT 1 FROM public.consortium_installments_bkp_tipo_20261128 b JOIN public.consortium_installments i USING(id) WHERE i.tipo<>'cliente' OR ROW(i.card_id,i.numero_parcela,i.status,i.data_pagamento,i.valor_parcela) IS DISTINCT FROM ROW(b.card_id,b.numero_parcela,b.status,b.data_pagamento,b.valor_parcela)) THEN RAISE EXCEPTION 'Backup diverge dos campos preservados'; END IF;
END $$;