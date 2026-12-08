-- Cobrança do Consórcio: agrupamento das cotas de uma etapa do quadro por parcelas do CLIENTE
-- que faltam pagar até a 12ª. SOMENTE LEITURA: nada é gravado, nenhum gatilho, nenhum envio.
-- Reaproveita consorcio_cobranca_quadro_base (mesma regra de etapa e mesmo controle de acesso).
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_faltam_ate_12(p_etapa text DEFAULT 'regularizado')
RETURNS TABLE(card_id uuid, faltam_ate_12 integer, proxima_parcela_numero integer, proximo_vencimento date, documento text, dados jsonb)
LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
WITH b AS MATERIALIZED (
  SELECT (q.dados->>'card_id')::uuid card_id, q.dados||jsonb_build_object('etapa',q.etapa) dados
  FROM public.consorcio_cobranca_quadro_base() q
  WHERE (SELECT public.consorcio_cobranca_acesso()) AND (p_etapa IS NULL OR q.etapa=p_etapa))
SELECT b.card_id, f.qtd, n.numero_parcela, n.data_vencimento,
       coalesce(nullif(c.cpf,''),nullif(c.cnpj,'')), b.dados
FROM b
JOIN public.consortium_cards c ON c.id=b.card_id
CROSS JOIN LATERAL (
  -- parcelas do cliente até a 12ª ainda não pagas (vencidas ou a vencer); as da empresa não contam
  SELECT count(*)::integer qtd FROM public.consortium_installments i
  WHERE i.card_id=b.card_id AND i.tipo='cliente' AND i.numero_parcela<=12
    AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL) f
LEFT JOIN LATERAL (
  -- próxima parcela do cliente em aberto
  SELECT i.numero_parcela, i.data_vencimento FROM public.consortium_installments i
  WHERE i.card_id=b.card_id AND i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL
  ORDER BY i.data_vencimento, i.numero_parcela LIMIT 1) n ON true;
$function$;

REVOKE ALL ON FUNCTION public.consorcio_cobranca_faltam_ate_12(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_faltam_ate_12(text) TO authenticated, service_role;