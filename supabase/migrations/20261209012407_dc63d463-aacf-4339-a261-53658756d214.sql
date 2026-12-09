-- Cobrança do Consórcio — aba "Carteira": todas as cotas ativas/contempladas/descontempladas,
-- com as parcelas do CLIENTE que faltam até a 12ª (mesma regra de consorcio_cobranca_faltam_ate_12).
-- SOMENTE LEITURA: nada é gravado, nenhum gatilho, nenhum envio. Roda com os direitos de quem chama (RLS preservado).
-- Cobrador recebe só as cotas dele; admin/manager recebem todas.
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_carteira()
RETURNS jsonb
LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
WITH hoje AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date dia),
eu AS MATERIALIZED (
  SELECT auth.uid() id, public.consorcio_cobranca_acesso() acesso,
         coalesce(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'), false) gestor),
c AS MATERIALIZED (
  SELECT c.id card_id,
         coalesce(nullif(CASE WHEN c.tipo_pessoa='pj' THEN coalesce(c.razao_social,c.nome_completo) ELSE c.nome_completo END,''),'Sem nome') cliente,
         coalesce(nullif(c.cpf,''),nullif(c.cnpj,'')) documento,
         coalesce(nullif(c.telefone,''),c.telefone_comercial) telefone,
         c.grupo, c.cota, c.status status_cota, r.responsavel_id
  FROM public.consortium_cards c
  CROSS JOIN eu
  LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=c.id
  WHERE eu.acesso AND c.status IN ('ativo','contemplado','descontemplado')
    AND (eu.gestor OR r.responsavel_id=eu.id)),
p AS MATERIALIZED (
  -- só parcelas do cliente; as da empresa (MCF) não contam
  SELECT i.card_id,
         count(*) FILTER (WHERE i.numero_parcela<=12 AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL)::integer faltam,
         count(*) FILTER (WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<h.dia)::integer vencidas,
         (array_agg(i.numero_parcela ORDER BY i.data_vencimento, i.numero_parcela) FILTER (WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL))[1] proxima_numero,
         min(i.data_vencimento) FILTER (WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL) proximo_vencimento
  FROM public.consortium_installments i CROSS JOIN hoje h
  WHERE i.tipo='cliente' AND i.card_id IN (SELECT card_id FROM c)
  GROUP BY i.card_id)
SELECT jsonb_build_object(
  'hoje', (SELECT dia FROM hoje),
  'gestor', (SELECT gestor FROM eu),
  'cotas', coalesce((SELECT jsonb_agg(jsonb_build_object(
      'card_id', c.card_id, 'cliente', c.cliente, 'documento', c.documento, 'telefone', c.telefone,
      'grupo', c.grupo, 'cota', c.cota, 'status_cota', c.status_cota,
      'responsavel_id', c.responsavel_id, 'responsavel', cb.nome,
      'tem_parcela_cliente', p.card_id IS NOT NULL,
      'faltam_ate_12', p.faltam,
      'proxima_parcela_numero', p.proxima_numero, 'proximo_vencimento', p.proximo_vencimento,
      'vencidas_qtd', coalesce(p.vencidas,0),
      'urgente', u.card_id IS NOT NULL, 'urgente_vencimento', u.proximo_vencimento, 'urgente_faltam_dias', u.faltam_dias,
      'urgente_parcela', u.parcela_atraso, 'urgente_parcela_ate', u.parcela_atraso_ate)
      ORDER BY c.cliente, c.grupo, c.cota, c.card_id)
    FROM c
    LEFT JOIN p ON p.card_id=c.card_id
    LEFT JOIN public.consorcio_cobradores() cb ON cb.id=c.responsavel_id
    LEFT JOIN public.consorcio_cobranca_urgentes() u ON u.card_id=c.card_id), '[]'::jsonb));
$function$;

REVOKE ALL ON FUNCTION public.consorcio_cobranca_carteira() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_carteira() TO authenticated, service_role;