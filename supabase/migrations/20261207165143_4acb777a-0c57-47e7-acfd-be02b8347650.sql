-- Urgência na cobrança do Consórcio: SOMENTE LEITURA. Nada é gravado, nenhum gatilho, nenhum envio.
-- Os dois números ajustáveis (dias até o próximo vencimento e parcela máxima) são os DEFAULTs de
-- consorcio_cobranca_urgentes; as demais funções recebem NULL e herdam esses padrões.

CREATE OR REPLACE FUNCTION public.consorcio_cobranca_urgentes(p_dias integer DEFAULT 7, p_parcela_max integer DEFAULT 12)
RETURNS TABLE(card_id uuid, proximo_vencimento date, proxima_parcela integer, parcela_atraso integer, parcela_atraso_ate integer, parcelas_atraso_qtd integer, faltam_dias integer)
LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
WITH hoje AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date dia),
-- mesmo critério de "parcela do cliente vencida" da fila/quadro, limitado à parcela máxima
venc AS MATERIALIZED (
  SELECT i.card_id, min(i.numero_parcela) pmin, max(i.numero_parcela) pmax, count(*)::integer qtd
  FROM public.consortium_installments i CROSS JOIN hoje h
  WHERE (SELECT public.consorcio_cobranca_acesso())
    AND i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL
    AND i.data_vencimento<h.dia AND i.numero_parcela<=coalesce(p_parcela_max,12)
  GROUP BY i.card_id)
SELECT v.card_id, n.data_vencimento, n.numero_parcela, v.pmin, v.pmax, v.qtd, n.data_vencimento-h.dia
FROM venc v
JOIN public.consortium_cards c ON c.id=v.card_id AND c.status IS DISTINCT FROM 'cancelado'
CROSS JOIN hoje h
JOIN LATERAL (
  -- próxima parcela do cliente em aberto (hoje em diante)
  SELECT i.data_vencimento, i.numero_parcela FROM public.consortium_installments i
  WHERE i.card_id=v.card_id AND i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL
    AND i.data_vencimento>=h.dia
  ORDER BY i.data_vencimento, i.numero_parcela LIMIT 1) n ON true
WHERE n.data_vencimento<=h.dia+coalesce(p_dias,7);
$function$;

CREATE OR REPLACE FUNCTION public.consorcio_cobranca_urgencia_resumo(p_dias integer DEFAULT NULL, p_parcela_max integer DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
WITH u AS MATERIALIZED (
  SELECT x.*, r.responsavel_id, cb.nome responsavel,
         coalesce(nullif(c.cpf,''),nullif(c.cnpj,''),c.nome_completo,c.id::text) cliente_chave
  FROM (SELECT * FROM public.consorcio_cobranca_urgentes() WHERE p_dias IS NULL AND p_parcela_max IS NULL
        UNION ALL
        SELECT * FROM public.consorcio_cobranca_urgentes(coalesce(p_dias,7),coalesce(p_parcela_max,12)) WHERE NOT (p_dias IS NULL AND p_parcela_max IS NULL)) x
  JOIN public.consortium_cards c ON c.id=x.card_id
  LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=x.card_id
  LEFT JOIN public.consorcio_cobradores() cb ON cb.id=r.responsavel_id)
SELECT jsonb_build_object(
  'cotas',(SELECT count(*) FROM u),
  'clientes',(SELECT count(DISTINCT cliente_chave) FROM u),
  'datas',coalesce((SELECT jsonb_agg(d ORDER BY d.vencimento) FROM (SELECT proximo_vencimento vencimento, min(faltam_dias) faltam_dias, count(*) cotas, count(DISTINCT cliente_chave) clientes FROM u GROUP BY proximo_vencimento) d),'[]'::jsonb),
  'responsaveis',coalesce((SELECT jsonb_agg(s ORDER BY s.nome) FROM (SELECT responsavel_id id, coalesce(max(responsavel),CASE WHEN responsavel_id IS NULL THEN 'Sem responsável' ELSE 'Sem nome' END) nome, count(*) cotas, count(DISTINCT cliente_chave) clientes FROM u GROUP BY responsavel_id) s),'[]'::jsonb));
$function$;

-- Mesma fila de consorcio_cobranca_fila (que continua intacta), com urgência: selo, filtro e urgentes primeiro.
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_fila_urgencia(p_aba text DEFAULT 'inadimplentes'::text, p_pagina integer DEFAULT 1, p_busca text DEFAULT ''::text, p_grupo text DEFAULT ''::text, p_responsavel text DEFAULT ''::text, p_atraso text DEFAULT ''::text, p_sem_contato integer DEFAULT NULL::integer, p_mes text DEFAULT ''::text, p_vendedor text DEFAULT ''::text, p_mcf text DEFAULT ''::text, p_somente_urgentes boolean DEFAULT false)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
WITH u AS MATERIALIZED(SELECT * FROM public.consorcio_cobranca_urgentes() WHERE p_aba IS DISTINCT FROM 'cancelados'),
base AS MATERIALIZED(SELECT b.*,(u.card_id IS NOT NULL) urgente,u.proximo_vencimento urgente_vencimento,u.faltam_dias urgente_faltam_dias,u.parcela_atraso urgente_parcela,u.parcela_atraso_ate urgente_parcela_ate FROM public.consorcio_cobranca_cotas b LEFT JOIN u ON u.card_id=b.card_id WHERE CASE WHEN p_aba='cancelados' THEN b.status_cota='cancelado' ELSE b.status_cota IS DISTINCT FROM 'cancelado' AND b.vencidas_qtd>0 END),
f AS MATERIALIZED(SELECT * FROM base b WHERE (coalesce(p_busca,'')='' OR concat_ws(' ',cliente,cota,grupo) ILIKE '%'||p_busca||'%') AND (coalesce(p_grupo,'')='' OR grupo=p_grupo) AND (coalesce(p_responsavel,'')='' OR (p_responsavel='sem' AND responsavel_id IS NULL) OR responsavel_id::text=p_responsavel) AND (coalesce(p_atraso,'')='' OR CASE p_atraso WHEN '1-30' THEN dias_atraso BETWEEN 1 AND 30 WHEN '31-60' THEN dias_atraso BETWEEN 31 AND 60 WHEN '61-90' THEN dias_atraso BETWEEN 61 AND 90 WHEN '90+' THEN dias_atraso>90 ELSE false END) AND (p_sem_contato IS NULL OR ultimo_contato_em IS NULL OR (ultimo_contato_em AT TIME ZONE 'America/Sao_Paulo')::date<=(now() AT TIME ZONE 'America/Sao_Paulo')::date-p_sem_contato) AND (coalesce(p_mes,'')='' OR to_char(cancelado_em AT TIME ZONE 'America/Sao_Paulo','YYYY-MM')=p_mes) AND (coalesce(p_vendedor,'')='' OR vendedor ILIKE '%'||p_vendedor||'%') AND (coalesce(p_mcf,'')='' OR CASE p_mcf WHEN 'sim' THEN mcf_pagas_qtd>0 ELSE mcf_pagas_qtd=0 END) AND (NOT coalesce(p_somente_urgentes,false) OR urgente)),
pagina AS(SELECT * FROM f ORDER BY (NOT urgente),urgente_vencimento NULLS LAST,coalesce(aguardando_promessa,false),CASE WHEN proxima_acao_em<=(now() AT TIME ZONE 'America/Sao_Paulo')::date THEN 0 ELSE 1 END,dias_atraso DESC,vencidas_valor DESC,cliente,card_id LIMIT 50 OFFSET (greatest(1,p_pagina)-1)*50)
SELECT jsonb_build_object('linhas',coalesce((SELECT jsonb_agg(to_jsonb(p)) FROM pagina p),'[]'::jsonb),'total',(SELECT count(*) FROM f),'totais',(SELECT jsonb_build_object('cotas',count(*),'parcelas',coalesce(sum(vencidas_qtd),0),'valor',coalesce(sum(vencidas_valor),0),'canceladas_mes',count(*) FILTER(WHERE date_trunc('month',cancelado_em AT TIME ZONE 'America/Sao_Paulo')=date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')),'mcf_perdido',coalesce(sum(mcf_pagas_valor),0)) FROM base));
$function$;

-- Mesmo quadro de consorcio_cobranca_quadro (que continua intacto), com urgência.
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_quadro_urgencia(p_busca text DEFAULT ''::text, p_grupo text DEFAULT ''::text, p_responsavel text DEFAULT ''::text, p_atraso text DEFAULT ''::text, p_sem_contato integer DEFAULT NULL::integer, p_etapa text DEFAULT NULL::text, p_pagina integer DEFAULT 1, p_somente_urgentes boolean DEFAULT false)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
WITH u AS MATERIALIZED(SELECT * FROM public.consorcio_cobranca_urgentes()),
f AS MATERIALIZED(SELECT b.dados||jsonb_build_object('urgente',u.card_id IS NOT NULL,'urgente_vencimento',u.proximo_vencimento,'urgente_faltam_dias',u.faltam_dias,'urgente_parcela',u.parcela_atraso,'urgente_parcela_ate',u.parcela_atraso_ate) dados,b.etapa,b.participou,(u.card_id IS NOT NULL) urgente,u.proximo_vencimento urgente_vencimento FROM public.consorcio_cobranca_quadro_base() b LEFT JOIN u ON u.card_id=(b.dados->>'card_id')::uuid WHERE (coalesce(p_busca,'')='' OR concat_ws(' ',b.dados->>'cliente',b.dados->>'cota',b.dados->>'grupo') ILIKE '%'||p_busca||'%') AND (coalesce(p_grupo,'')='' OR b.dados->>'grupo'=p_grupo) AND (coalesce(p_responsavel,'')='' OR (p_responsavel='sem' AND b.dados->>'responsavel_id' IS NULL) OR b.dados->>'responsavel_id'=p_responsavel) AND (coalesce(p_atraso,'')='' OR CASE p_atraso WHEN '1-30' THEN (b.dados->>'dias_atraso')::integer BETWEEN 1 AND 30 WHEN '31-60' THEN (b.dados->>'dias_atraso')::integer BETWEEN 31 AND 60 WHEN '61-90' THEN (b.dados->>'dias_atraso')::integer BETWEEN 61 AND 90 WHEN '90+' THEN (b.dados->>'dias_atraso')::integer>90 ELSE false END) AND (p_sem_contato IS NULL OR b.dados->>'ultimo_contato_em' IS NULL OR ((b.dados->>'ultimo_contato_em')::timestamptz AT TIME ZONE 'America/Sao_Paulo')::date<=(now() AT TIME ZONE 'America/Sao_Paulo')::date-p_sem_contato) AND (NOT coalesce(p_somente_urgentes,false) OR u.card_id IS NOT NULL)),
r AS (SELECT *,row_number() OVER(PARTITION BY etapa ORDER BY (NOT urgente),urgente_vencimento NULLS LAST,(dados->>'vencidas_valor')::numeric DESC,dados->>'card_id') rn FROM f),cols AS(SELECT unnest(ARRAY['novo','tentando','negociando','promessa','escalado','regularizado','cancelada']) etapa)
SELECT jsonb_build_object('colunas',(SELECT jsonb_agg(jsonb_build_object('etapa',c.etapa,'total',(SELECT count(*) FROM f WHERE etapa=c.etapa),'valor',coalesce((SELECT sum((dados->>'vencidas_valor')::numeric) FROM f WHERE etapa=c.etapa),0),'cartoes',coalesce((SELECT jsonb_agg(dados||jsonb_build_object('etapa',etapa) ORDER BY rn) FROM r WHERE etapa=c.etapa AND rn BETWEEN (greatest(1,p_pagina)-1)*50+1 AND greatest(1,p_pagina)*50),'[]'::jsonb))) FROM cols c WHERE p_etapa IS NULL OR c.etapa=p_etapa),'totais',(SELECT jsonb_build_object('cotas',count(*) FILTER(WHERE etapa NOT IN ('regularizado','cancelada')),'parcelas',coalesce(sum((dados->>'vencidas_qtd')::bigint) FILTER(WHERE etapa NOT IN ('regularizado','cancelada')),0),'valor',coalesce(sum((dados->>'vencidas_valor')::numeric) FILTER(WHERE etapa NOT IN ('regularizado','cancelada')),0)) FROM f));
$function$;

REVOKE ALL ON FUNCTION public.consorcio_cobranca_urgentes(integer,integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_urgencia_resumo(integer,integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_fila_urgencia(text,integer,text,text,text,text,integer,text,text,text,boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_quadro_urgencia(text,text,text,text,integer,text,integer,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_urgentes(integer,integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_urgencia_resumo(integer,integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_fila_urgencia(text,integer,text,text,text,text,integer,text,text,text,boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_quadro_urgencia(text,text,text,text,integer,text,integer,boolean) TO authenticated, service_role;