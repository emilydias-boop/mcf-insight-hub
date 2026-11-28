ALTER TABLE public.consorcio_boletos ALTER COLUMN storage_path DROP NOT NULL;
ALTER TABLE public.consorcio_boletos ADD COLUMN origem text DEFAULT NULL, ADD COLUMN nosso_numero text DEFAULT NULL;
CREATE INDEX IF NOT EXISTS consorcio_boletos_installment_recent_idx ON public.consorcio_boletos (installment_id, created_at DESC, id DESC);
-- Existing duplicate linhas digitaveis prevent the requested unique partial index; do not modify them.
DROP FUNCTION public.consorcio_parcelas_cota(uuid, integer, integer);
CREATE FUNCTION public.consorcio_parcelas_cota(p_card_id uuid, p_de integer DEFAULT 1, p_ate integer DEFAULT 12)
RETURNS TABLE(id uuid, card_id uuid, numero_parcela integer, tipo text, valor_parcela numeric, valor_comissao numeric, data_vencimento date, data_pagamento date, status text, observacao text, pagamento_fonte text, pagamento_confirmado_por uuid, pagamento_confirmado_em timestamptz, conferido_embracon_em date, conferido_embracon_ref text, valor_estimado boolean, pagamento_confirmado_nome text, boleto_id uuid, boleto_linha_digitavel text, boleto_codigo_barras text, boleto_valor numeric, boleto_vencimento date, boleto_storage_path text, boleto_status text, boleto_sent_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO public AS $$
 SELECT i.id,i.card_id,i.numero_parcela,i.tipo,i.valor_parcela,i.valor_comissao,i.data_vencimento,i.data_pagamento,i.status,i.observacao,i.pagamento_fonte,i.pagamento_confirmado_por,i.pagamento_confirmado_em,i.conferido_embracon_em,i.conferido_embracon_ref,i.valor_estimado,p.full_name,b.id,b.linha_digitavel,b.codigo_barras,b.valor_extraido,b.vencimento_extraido,b.storage_path,b.status,b.sent_at
 FROM public.consortium_installments i
 LEFT JOIN public.profiles p ON p.id=i.pagamento_confirmado_por
 LEFT JOIN LATERAL (SELECT b.* FROM public.consorcio_boletos b WHERE b.installment_id=i.id AND b.status <> 'failed' ORDER BY b.created_at DESC,b.id DESC LIMIT 1) b ON true
 WHERE i.card_id=p_card_id AND i.numero_parcela BETWEEN greatest(1,p_de) AND p_ate ORDER BY i.numero_parcela;
$$;
REVOKE ALL ON FUNCTION public.consorcio_parcelas_cota(uuid,integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.consorcio_parcelas_cota(uuid,integer,integer) TO authenticated,service_role;