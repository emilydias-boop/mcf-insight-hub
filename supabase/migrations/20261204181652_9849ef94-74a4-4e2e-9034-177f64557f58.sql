CREATE TABLE public.consorcio_cobranca_negociacoes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid NOT NULL REFERENCES public.consortium_cards(id), installment_ids uuid[] NOT NULL,
 houve_negociacao boolean NOT NULL, motivo_atraso text CHECK (motivo_atraso IN ('esqueceu','sem_dinheiro','nao_recebeu_boleto','quer_cancelar','discorda_valor','outro')),
 canal text CHECK (canal IN ('whatsapp','ligacao','email')), parcelas_pagas integer, parcelas_abertas integer, data_restante date, conversa text,
 criado_por uuid NOT NULL DEFAULT auth.uid(), criado_nome text NOT NULL DEFAULT '', criado_em timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT negociacao_campos CHECK ((houve_negociacao AND motivo_atraso IS NOT NULL AND canal IS NOT NULL AND parcelas_pagas IS NOT NULL AND parcelas_pagas>=1 AND parcelas_abertas IS NOT NULL AND parcelas_abertas>=0 AND conversa IS NOT NULL AND length(trim(conversa))>=20 AND (parcelas_abertas=0 OR data_restante IS NOT NULL)) OR (NOT houve_negociacao AND motivo_atraso IS NULL AND canal IS NULL AND parcelas_pagas IS NULL AND parcelas_abertas IS NULL AND data_restante IS NULL AND conversa IS NULL))
);
GRANT SELECT, INSERT ON public.consorcio_cobranca_negociacoes TO authenticated;
GRANT ALL ON public.consorcio_cobranca_negociacoes TO service_role;
ALTER TABLE public.consorcio_cobranca_negociacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY negociacoes_ler ON public.consorcio_cobranca_negociacoes FOR SELECT TO authenticated USING ((SELECT public.consorcio_cobranca_acesso()));
CREATE POLICY negociacoes_criar ON public.consorcio_cobranca_negociacoes FOR INSERT TO authenticated WITH CHECK (criado_por=auth.uid());
CREATE FUNCTION public.consorcio_cobranca_negociacao_validar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Faça login para registrar a negociação'; END IF;
 IF coalesce(cardinality(NEW.installment_ids),0)=0 OR EXISTS(SELECT 1 FROM unnest(NEW.installment_ids) x WHERE x IS NULL OR NOT EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=x AND i.card_id=NEW.card_id AND i.tipo='cliente')) THEN RAISE EXCEPTION 'Parcelas de cliente inválidas para esta cota'; END IF;
 NEW.criado_por:=auth.uid(); NEW.criado_em:=now(); SELECT coalesce(p.full_name,'Funcionário') INTO NEW.criado_nome FROM public.profiles p WHERE p.id=auth.uid(); NEW.criado_nome:=coalesce(NEW.criado_nome,'Funcionário');
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_negociacao_validar() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER consorcio_cobranca_negociacao_insert BEFORE INSERT ON public.consorcio_cobranca_negociacoes FOR EACH ROW EXECUTE FUNCTION public.consorcio_cobranca_negociacao_validar();
CREATE INDEX consorcio_negociacoes_card_em ON public.consorcio_cobranca_negociacoes(card_id,criado_em DESC);
CREATE INDEX consorcio_negociacoes_parcelas ON public.consorcio_cobranca_negociacoes USING gin(installment_ids);
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_recuperado(p_mes text DEFAULT NULL) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
WITH m AS (
 SELECT coalesce(to_date(nullif(trim(p_mes),'') || '-01','YYYY-MM-DD'),date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')::date) ini
), mes AS (SELECT ini,(ini::timestamp AT TIME ZONE 'America/Sao_Paulo') t0,((ini+interval '1 month')::timestamp AT TIME ZONE 'America/Sao_Paulo') t1 FROM m),
rec AS (
 SELECT i.id,i.card_id,i.valor_parcela,i.data_vencimento,i.pagamento_confirmado_em conf_em,(i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date baixa,r.responsavel_id
 FROM public.consortium_installments i CROSS JOIN mes LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=i.card_id
 WHERE public.consorcio_cobranca_acesso() AND i.tipo='cliente' AND i.pagamento_confirmado_em IS NOT NULL AND i.pagamento_confirmado_em>=mes.t0 AND i.pagamento_confirmado_em<mes.t1 AND (i.status='pago' OR i.data_pagamento IS NOT NULL) AND (i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date>i.data_vencimento
), cart AS (SELECT responsavel_id id,count(DISTINCT card_id) cotas,count(*) parcelas,coalesce(sum(valor_parcela),0) valor FROM rec GROUP BY responsavel_id),
cont AS (
 SELECT u.criado_por id,count(*) parcelas_contato,coalesce(sum(u.valor_parcela),0) valor_contato FROM (SELECT rec.valor_parcela,(SELECT c.criado_por FROM public.consorcio_cobranca_contatos c WHERE c.card_id=rec.card_id AND c.criado_por IS NOT NULL AND c.criado_em<=rec.conf_em AND (c.criado_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN rec.data_vencimento AND rec.baixa ORDER BY c.criado_em DESC,c.id DESC LIMIT 1) criado_por FROM rec) u WHERE u.criado_por IS NOT NULL GROUP BY u.criado_por
), neg_parcelas AS (
 SELECT rec.id,rec.valor_parcela,n.criado_por,n.houve_negociacao FROM rec JOIN LATERAL (SELECT n.criado_por,n.houve_negociacao FROM public.consorcio_cobranca_negociacoes n WHERE n.card_id=rec.card_id AND n.installment_ids @> ARRAY[rec.id] ORDER BY n.criado_em DESC,n.id DESC LIMIT 1) n ON true
), neg AS (SELECT criado_por id,count(*) parcelas_negociacao,coalesce(sum(valor_parcela),0) valor_negociacao FROM neg_parcelas WHERE houve_negociacao GROUP BY criado_por),
pessoas AS (
 SELECT id,nome FROM public.consorcio_cobradores()
 UNION SELECT x.id,coalesce(pr.full_name,'Sem nome') FROM (SELECT id FROM cart WHERE id IS NOT NULL UNION SELECT id FROM cont UNION SELECT id FROM neg) x LEFT JOIN public.profiles pr ON pr.id=x.id WHERE NOT EXISTS(SELECT 1 FROM public.consorcio_cobradores() c WHERE c.id=x.id)
 UNION SELECT NULL::uuid,'Sem responsável' WHERE EXISTS(SELECT 1 FROM cart WHERE id IS NULL)
), linhas AS (
 SELECT p.id,p.nome,coalesce(a.cotas,0) cotas,coalesce(a.parcelas,0) parcelas,coalesce(a.valor,0) valor,coalesce(b.parcelas_contato,0) parcelas_contato,coalesce(b.valor_contato,0) valor_contato,coalesce(n.parcelas_negociacao,0) parcelas_negociacao,coalesce(n.valor_negociacao,0) valor_negociacao FROM pessoas p LEFT JOIN cart a ON a.id IS NOT DISTINCT FROM p.id LEFT JOIN cont b ON p.id IS NOT NULL AND b.id=p.id LEFT JOIN neg n ON n.id=p.id
)
SELECT jsonb_build_object('mes',to_char((SELECT ini FROM mes),'YYYY-MM'),'linhas',coalesce((SELECT jsonb_agg(to_jsonb(l) ORDER BY l.valor DESC,l.nome) FROM linhas l),'[]'::jsonb),'total',jsonb_build_object('parcelas',(SELECT count(*) FROM rec),'valor',(SELECT coalesce(sum(valor_parcela),0) FROM rec),'parcelas_contato',(SELECT coalesce(sum(parcelas_contato),0) FROM cont),'valor_contato',(SELECT coalesce(sum(valor_contato),0) FROM cont),'parcelas_negociacao',(SELECT count(*) FROM neg_parcelas WHERE houve_negociacao),'valor_negociacao',(SELECT coalesce(sum(valor_parcela),0) FROM neg_parcelas WHERE houve_negociacao),'parcelas_em_dia',(SELECT count(*) FROM neg_parcelas WHERE NOT houve_negociacao),'valor_em_dia',(SELECT coalesce(sum(valor_parcela),0) FROM neg_parcelas WHERE NOT houve_negociacao))) $$;
CREATE FUNCTION public.consorcio_cobranca_recuperado_detalhe(p_mes text,p_pessoa uuid DEFAULT NULL) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
WITH m AS (SELECT coalesce(to_date(nullif(trim(p_mes),'') || '-01','YYYY-MM-DD'),date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')::date) ini),
mes AS (SELECT (ini::timestamp AT TIME ZONE 'America/Sao_Paulo') t0,((ini+interval '1 month')::timestamp AT TIME ZONE 'America/Sao_Paulo') t1 FROM m),
rec AS (
 SELECT i.id,i.card_id,i.valor_parcela,i.data_vencimento,(i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date baixa
 FROM public.consortium_installments i CROSS JOIN mes LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=i.card_id
 WHERE public.consorcio_cobranca_acesso() AND r.responsavel_id IS NOT DISTINCT FROM p_pessoa AND i.tipo='cliente' AND i.pagamento_confirmado_em IS NOT NULL AND i.pagamento_confirmado_em>=mes.t0 AND i.pagamento_confirmado_em<mes.t1 AND (i.status='pago' OR i.data_pagamento IS NOT NULL) AND (i.pagamento_confirmado_em AT TIME ZONE 'America/Sao_Paulo')::date>i.data_vencimento
), cotas AS (SELECT card_id,array_agg(id) ids,count(*) parcelas_pagas,coalesce(sum(valor_parcela),0) valor_pago,max(baixa) ultima_baixa,max(baixa-data_vencimento) maior_atraso_dias FROM rec GROUP BY card_id),
linhas AS (
 SELECT a.card_id,coalesce(nullif(CASE WHEN c.tipo_pessoa='pj' THEN coalesce(c.razao_social,c.nome_completo) ELSE c.nome_completo END,''),'Sem nome') cliente,c.grupo,c.cota,a.parcelas_pagas,a.valor_pago,
 (SELECT count(*) FROM public.consortium_installments i WHERE i.card_id=a.card_id AND i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date) ainda_vencidas,a.ultima_baixa,a.maior_atraso_dias,
 coalesce((SELECT jsonb_agg(jsonb_build_object('houve_negociacao',n.houve_negociacao,'motivo_atraso',n.motivo_atraso,'canal',n.canal,'parcelas_pagas',n.parcelas_pagas,'parcelas_abertas',n.parcelas_abertas,'data_restante',n.data_restante,'conversa',n.conversa,'criado_nome',n.criado_nome,'criado_em',n.criado_em) ORDER BY n.criado_em DESC,n.id DESC) FROM public.consorcio_cobranca_negociacoes n WHERE n.card_id=a.card_id AND n.installment_ids && a.ids),'[]'::jsonb) negociacoes
 FROM cotas a JOIN public.consortium_cards c ON c.id=a.card_id
) SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.valor_pago DESC,l.card_id),'[]'::jsonb) FROM linhas l $$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_recuperado_detalhe(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_recuperado_detalhe(text,uuid) TO authenticated,service_role;