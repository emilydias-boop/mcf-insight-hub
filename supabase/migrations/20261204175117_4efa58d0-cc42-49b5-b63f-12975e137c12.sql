CREATE INDEX IF NOT EXISTS consorcio_cobranca_cliente_confirmado_em_idx ON public.consortium_installments (pagamento_confirmado_em) INCLUDE (card_id, valor_parcela, data_vencimento) WHERE tipo = 'cliente' AND pagamento_confirmado_em IS NOT NULL;
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_recuperado(p_mes text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
WITH m AS (
  SELECT coalesce(to_date(nullif(trim(p_mes),'') || '-01','YYYY-MM-DD'), date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date) ini
), mes AS (SELECT ini, (ini::timestamp AT TIME ZONE 'America/Sao_Paulo') t0, ((ini + interval '1 month')::timestamp AT TIME ZONE 'America/Sao_Paulo') t1 FROM m),
rec AS (
  SELECT i.id, i.card_id, i.valor_parcela, i.data_vencimento, i.pagamento_confirmado_em conf_em,
    (i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date baixa, r.responsavel_id
  FROM public.consortium_installments i CROSS JOIN mes
  LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id = i.card_id
  WHERE public.consorcio_cobranca_acesso() AND i.tipo = 'cliente' AND i.pagamento_confirmado_em IS NOT NULL
    AND i.pagamento_confirmado_em >= mes.t0 AND i.pagamento_confirmado_em < mes.t1
    AND (i.status = 'pago' OR i.data_pagamento IS NOT NULL)
    AND (i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date > i.data_vencimento
),
cart AS (SELECT responsavel_id id, count(DISTINCT card_id) cotas, count(*) parcelas, coalesce(sum(valor_parcela),0) valor FROM rec GROUP BY responsavel_id),
cont AS (
  SELECT u.criado_por id, count(*) parcelas_contato, coalesce(sum(u.valor_parcela),0) valor_contato
  FROM (SELECT rec.valor_parcela, (SELECT c.criado_por FROM public.consorcio_cobranca_contatos c
          WHERE c.card_id = rec.card_id AND c.criado_por IS NOT NULL AND c.criado_em <= rec.conf_em
            AND (c.criado_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN rec.data_vencimento AND rec.baixa
          ORDER BY c.criado_em DESC, c.id DESC LIMIT 1) criado_por FROM rec) u
  WHERE u.criado_por IS NOT NULL GROUP BY u.criado_por
),
pessoas AS (
  SELECT id, nome FROM public.consorcio_cobradores()
  UNION SELECT x.id, coalesce(pr.full_name, 'Sem nome') FROM (SELECT id FROM cart WHERE id IS NOT NULL UNION SELECT id FROM cont) x
    LEFT JOIN public.profiles pr ON pr.id = x.id WHERE NOT EXISTS (SELECT 1 FROM public.consorcio_cobradores() c WHERE c.id = x.id)
  UNION SELECT NULL::uuid, 'Sem responsável' WHERE EXISTS (SELECT 1 FROM cart WHERE id IS NULL)
),
linhas AS (
  SELECT p.id, p.nome, coalesce(a.cotas,0) cotas, coalesce(a.parcelas,0) parcelas, coalesce(a.valor,0) valor,
    coalesce(b.parcelas_contato,0) parcelas_contato, coalesce(b.valor_contato,0) valor_contato
  FROM pessoas p LEFT JOIN cart a ON a.id IS NOT DISTINCT FROM p.id LEFT JOIN cont b ON p.id IS NOT NULL AND b.id = p.id
)
SELECT jsonb_build_object(
  'mes', to_char((SELECT ini FROM mes), 'YYYY-MM'),
  'linhas', coalesce((SELECT jsonb_agg(to_jsonb(l) ORDER BY l.valor DESC, l.nome) FROM linhas l), '[]'::jsonb),
  'total', jsonb_build_object('parcelas', (SELECT count(*) FROM rec), 'valor', (SELECT coalesce(sum(valor_parcela),0) FROM rec),
    'parcelas_contato', (SELECT coalesce(sum(parcelas_contato),0) FROM cont), 'valor_contato', (SELECT coalesce(sum(valor_contato),0) FROM cont)));
$$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_recuperado(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_recuperado(text) TO authenticated, service_role;