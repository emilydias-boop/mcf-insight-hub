ALTER TABLE public.consorcio_boletos
  ADD COLUMN IF NOT EXISTS agrupado boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pagador_nome text,
  ADD COLUMN IF NOT EXISTS pagador_documento text,
  ADD COLUMN IF NOT EXISTS qtd_itens integer;

CREATE TABLE public.consorcio_boleto_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  boleto_id uuid NOT NULL REFERENCES public.consorcio_boletos(id) ON DELETE CASCADE,
  card_id uuid REFERENCES public.consortium_cards(id),
  installment_id uuid REFERENCES public.consortium_installments(id),
  valor numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (boleto_id, installment_id)
);
CREATE INDEX consorcio_boleto_itens_installment_idx ON public.consorcio_boleto_itens(installment_id);
CREATE INDEX consorcio_boleto_itens_card_idx ON public.consorcio_boleto_itens(card_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.consorcio_boleto_itens TO authenticated;
GRANT ALL ON public.consorcio_boleto_itens TO service_role;
ALTER TABLE public.consorcio_boleto_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Consorcio staff can view consorcio_boleto_itens" ON public.consorcio_boleto_itens FOR SELECT TO authenticated USING (public.can_access_consorcio_pii(auth.uid()));
CREATE POLICY "Consorcio staff can insert consorcio_boleto_itens" ON public.consorcio_boleto_itens FOR INSERT TO authenticated WITH CHECK (public.can_access_consorcio_pii(auth.uid()));
CREATE POLICY "Consorcio staff can update consorcio_boleto_itens" ON public.consorcio_boleto_itens FOR UPDATE TO authenticated USING (public.can_access_consorcio_pii(auth.uid())) WITH CHECK (public.can_access_consorcio_pii(auth.uid()));
CREATE POLICY "Consorcio staff can delete consorcio_boleto_itens" ON public.consorcio_boleto_itens FOR DELETE TO authenticated USING (public.can_access_consorcio_pii(auth.uid()));

INSERT INTO public.consorcio_boleto_itens (boleto_id, card_id, installment_id, valor)
SELECT b.id, b.card_id, b.installment_id, b.valor_extraido
FROM public.consorcio_boletos b WHERE b.installment_id IS NOT NULL
ON CONFLICT (boleto_id, installment_id) DO NOTHING;

DROP FUNCTION public.consorcio_parcelas_cota(uuid, integer, integer);
CREATE FUNCTION public.consorcio_parcelas_cota(p_card_id uuid, p_de integer DEFAULT 1, p_ate integer DEFAULT 12)
 RETURNS TABLE(id uuid, card_id uuid, numero_parcela integer, tipo text, valor_parcela numeric, valor_comissao numeric, data_vencimento date, data_pagamento date, status text, observacao text, pagamento_fonte text, pagamento_confirmado_por uuid, pagamento_confirmado_em timestamp with time zone, conferido_embracon_em date, conferido_embracon_ref text, valor_estimado boolean, pagamento_confirmado_nome text, boleto_id uuid, boleto_linha_digitavel text, boleto_codigo_barras text, boleto_valor numeric, boleto_vencimento date, boleto_storage_path text, boleto_status text, boleto_sent_at timestamp with time zone, boleto_agrupado boolean, boleto_qtd_itens integer)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
 SELECT i.id,i.card_id,i.numero_parcela,i.tipo,i.valor_parcela,i.valor_comissao,i.data_vencimento,i.data_pagamento,i.status,i.observacao,i.pagamento_fonte,i.pagamento_confirmado_por,i.pagamento_confirmado_em,i.conferido_embracon_em,i.conferido_embracon_ref,i.valor_estimado,p.full_name,b.id,b.linha_digitavel,b.codigo_barras,b.valor_extraido,b.vencimento_extraido,b.storage_path,b.status,b.sent_at,coalesce(b.agrupado,false),b.qtd_itens
 FROM public.consortium_installments i
 LEFT JOIN public.profiles p ON p.id=i.pagamento_confirmado_por
 LEFT JOIN LATERAL (
   SELECT b.* FROM public.consorcio_boletos b
   WHERE b.status <> 'failed' AND (b.installment_id=i.id OR b.id IN (SELECT it.boleto_id FROM public.consorcio_boleto_itens it WHERE it.installment_id=i.id))
   ORDER BY b.created_at DESC,b.id DESC LIMIT 1) b ON true
 WHERE i.card_id=p_card_id AND i.numero_parcela BETWEEN greatest(1,p_de) AND p_ate ORDER BY i.numero_parcela;
$function$;
REVOKE ALL ON FUNCTION public.consorcio_parcelas_cota(uuid, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_parcelas_cota(uuid, integer, integer) TO authenticated, service_role;