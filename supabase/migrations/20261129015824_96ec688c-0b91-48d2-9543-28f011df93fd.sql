CREATE TABLE public.consorcio_cobranca_etapa (card_id uuid PRIMARY KEY REFERENCES public.consortium_cards(id), etapa text NOT NULL CHECK(etapa IN ('novo','tentando','negociando','promessa','escalado','regularizado','cancelada')), movido_por uuid NOT NULL, movido_em timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.consorcio_cobranca_etapa TO authenticated;
GRANT ALL ON public.consorcio_cobranca_etapa TO service_role;
ALTER TABLE public.consorcio_cobranca_etapa ENABLE ROW LEVEL SECURITY;
CREATE POLICY quadro_etapa_ler ON public.consorcio_cobranca_etapa FOR SELECT TO authenticated USING(public.consorcio_cobranca_acesso());
CREATE TABLE public.consorcio_cobranca_etapa_hist (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid NOT NULL REFERENCES public.consortium_cards(id), de text, para text NOT NULL CHECK(para IN ('novo','tentando','negociando','promessa','escalado','regularizado','cancelada')), motivo text NOT NULL CHECK(motivo IN ('manual','contato','automatico')), por uuid, em timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.consorcio_cobranca_etapa_hist TO authenticated;
GRANT SELECT, INSERT ON public.consorcio_cobranca_etapa_hist TO service_role;
ALTER TABLE public.consorcio_cobranca_etapa_hist ENABLE ROW LEVEL SECURITY;
CREATE POLICY quadro_hist_ler ON public.consorcio_cobranca_etapa_hist FOR SELECT TO authenticated USING(public.consorcio_cobranca_acesso());
CREATE INDEX quadro_hist_cota_em ON public.consorcio_cobranca_etapa_hist(card_id,em DESC,id DESC);
CREATE INDEX quadro_hist_dia ON public.consorcio_cobranca_etapa_hist(em,por,para);
CREATE FUNCTION public.consorcio_cobranca_etapa_calcular(p_status text,p_vencidas bigint,p_dias integer,p_manual text,p_movido timestamptz,p_resultado text,p_contato timestamptz,p_promessa date,p_hoje date) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
WITH m AS (SELECT CASE
 WHEN p_manual='escalado' THEN 'escalado'
 WHEN p_resultado='promessa_pagamento' AND p_promessa>=p_hoje THEN 'promessa'
 WHEN p_manual IN ('novo','tentando','negociando','promessa') AND (p_contato IS NULL OR p_movido>p_contato) THEN p_manual
 WHEN p_resultado='promessa_pagamento' THEN 'tentando'
 WHEN p_resultado IN ('negociando','recusou','ja_pagou_conferir') THEN 'negociando'
 WHEN p_resultado IN ('sem_resposta','numero_errado') THEN 'tentando'
 ELSE 'novo' END etapa)
SELECT CASE WHEN p_status='cancelado' THEN 'cancelada' WHEN p_vencidas=0 THEN 'regularizado' WHEN p_dias>90 AND etapa IN ('novo','tentando') THEN 'escalado' ELSE etapa END FROM m;
$$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_etapa_calcular(text,bigint,integer,text,timestamptz,text,timestamptz,date,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_etapa_calcular(text,bigint,integer,text,timestamptz,text,timestamptz,date,date) TO authenticated,service_role;
CREATE FUNCTION public.consorcio_cobranca_quadro_base(p_ignorar_contato uuid DEFAULT NULL) RETURNS TABLE(dados jsonb,etapa text,participou boolean) LANGUAGE sql STABLE SET search_path=public AS $$
WITH hoje AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date dia),
stats AS MATERIALIZED (SELECT i.card_id,count(*) FILTER(WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<h.dia) vencidas_qtd,coalesce(sum(i.valor_parcela) FILTER(WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<h.dia),0) vencidas_valor,min(i.data_vencimento) FILTER(WHERE i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<h.dia) primeira_vencida,max(i.data_pagamento) ultima_data_paga FROM public.consortium_installments i CROSS JOIN hoje h WHERE (SELECT public.consorcio_cobranca_acesso()) AND i.tipo='cliente' GROUP BY i.card_id),
b AS (SELECT c.id card_id,coalesce(nullif(CASE WHEN c.tipo_pessoa='pj' THEN coalesce(c.razao_social,c.nome_completo) ELSE c.nome_completo END,''),'Sem nome') cliente,coalesce(nullif(c.telefone,''),c.telefone_comercial) telefone,c.grupo,c.cota,c.status status_cota,c.vendedor_name vendedor,c.valor_credito,c.observacoes motivo,coalesce(s.vencidas_qtd,0) vencidas_qtd,coalesce(s.vencidas_valor,0) vencidas_valor,coalesce(h.dia-s.primeira_vencida,0) dias_atraso,s.ultima_data_paga,r.responsavel_id,cb.nome responsavel,l.criado_em ultimo_contato_em,l.criado_nome ultimo_contato_por,l.resultado ultimo_resultado,l.data_promessa,l.proxima_acao_em,e.etapa etapa_manual,e.movido_em,(e.card_id IS NOT NULL OR l.id IS NOT NULL OR r.card_id IS NOT NULL) participou,lg.cancelado_em,h.dia hoje FROM public.consortium_cards c CROSS JOIN hoje h LEFT JOIN stats s ON s.card_id=c.id LEFT JOIN public.consorcio_cobranca_etapa e ON e.card_id=c.id LEFT JOIN public.consorcio_cobranca_responsavel r ON r.card_id=c.id LEFT JOIN public.consorcio_cobradores() cb ON cb.id=r.responsavel_id LEFT JOIN LATERAL(SELECT * FROM public.consorcio_cobranca_contatos ct WHERE ct.card_id=c.id AND (p_ignorar_contato IS NULL OR ct.id<>p_ignorar_contato) ORDER BY ct.criado_em DESC,ct.id DESC LIMIT 1) l ON true LEFT JOIN LATERAL(SELECT al.created_at cancelado_em FROM public.consortium_card_activity_log al WHERE c.status='cancelado' AND al.card_id=c.id AND al.event_type='card_status_changed' AND al.after_value->>'status'='cancelado' ORDER BY al.created_at DESC LIMIT 1) lg ON true WHERE (SELECT public.consorcio_cobranca_acesso()))
SELECT to_jsonb(b)-'hoje'-'participou',public.consorcio_cobranca_etapa_calcular(status_cota,vencidas_qtd,dias_atraso,etapa_manual,movido_em,ultimo_resultado,ultimo_contato_em,data_promessa,hoje),participou FROM b WHERE CASE WHEN status_cota='cancelado' THEN participou AND (cancelado_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN hoje-30 AND hoje WHEN vencidas_qtd=0 THEN participou AND ultima_data_paga BETWEEN hoje-30 AND hoje ELSE true END;
$$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_quadro_base(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_quadro_base(uuid) TO authenticated,service_role;
CREATE FUNCTION public.consorcio_cobranca_quadro(p_busca text DEFAULT '',p_grupo text DEFAULT '',p_responsavel text DEFAULT '',p_atraso text DEFAULT '',p_sem_contato integer DEFAULT NULL,p_etapa text DEFAULT NULL,p_pagina integer DEFAULT 1) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
WITH f AS MATERIALIZED(SELECT * FROM public.consorcio_cobranca_quadro_base() b WHERE (coalesce(p_busca,'')='' OR concat_ws(' ',dados->>'cliente',dados->>'cota',dados->>'grupo') ILIKE '%'||p_busca||'%') AND (coalesce(p_grupo,'')='' OR dados->>'grupo'=p_grupo) AND (coalesce(p_responsavel,'')='' OR (p_responsavel='sem' AND dados->>'responsavel_id' IS NULL) OR dados->>'responsavel_id'=p_responsavel) AND (coalesce(p_atraso,'')='' OR CASE p_atraso WHEN '1-30' THEN (dados->>'dias_atraso')::integer BETWEEN 1 AND 30 WHEN '31-60' THEN (dados->>'dias_atraso')::integer BETWEEN 31 AND 60 WHEN '61-90' THEN (dados->>'dias_atraso')::integer BETWEEN 61 AND 90 WHEN '90+' THEN (dados->>'dias_atraso')::integer>90 ELSE false END) AND (p_sem_contato IS NULL OR dados->>'ultimo_contato_em' IS NULL OR ((dados->>'ultimo_contato_em')::timestamptz AT TIME ZONE 'America/Sao_Paulo')::date<=(now() AT TIME ZONE 'America/Sao_Paulo')::date-p_sem_contato)),
r AS (SELECT *,row_number() OVER(PARTITION BY etapa ORDER BY (dados->>'vencidas_valor')::numeric DESC,dados->>'card_id') rn FROM f),cols AS(SELECT unnest(ARRAY['novo','tentando','negociando','promessa','escalado','regularizado','cancelada']) etapa)
SELECT jsonb_build_object('colunas',(SELECT jsonb_agg(jsonb_build_object('etapa',c.etapa,'total',(SELECT count(*) FROM f WHERE etapa=c.etapa),'valor',coalesce((SELECT sum((dados->>'vencidas_valor')::numeric) FROM f WHERE etapa=c.etapa),0),'cartoes',coalesce((SELECT jsonb_agg(dados||jsonb_build_object('etapa',etapa) ORDER BY rn) FROM r WHERE etapa=c.etapa AND rn BETWEEN (greatest(1,p_pagina)-1)*50+1 AND greatest(1,p_pagina)*50),'[]'::jsonb))) FROM cols c WHERE p_etapa IS NULL OR c.etapa=p_etapa),'totais',(SELECT jsonb_build_object('cotas',count(*) FILTER(WHERE etapa NOT IN ('regularizado','cancelada')),'parcelas',coalesce(sum((dados->>'vencidas_qtd')::bigint) FILTER(WHERE etapa NOT IN ('regularizado','cancelada')),0),'valor',coalesce(sum((dados->>'vencidas_valor')::numeric) FILTER(WHERE etapa NOT IN ('regularizado','cancelada')),0)) FROM f));
$$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_quadro(text,text,text,text,integer,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_quadro(text,text,text,text,integer,text,integer) TO authenticated,service_role;
CREATE FUNCTION consorcio_cobranca_private.mover(p_card_id uuid,p_etapa text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b record; efetiva text; BEGIN
 IF NOT public.consorcio_cobranca_acesso() OR NOT public.can_access_consorcio_pii(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF p_etapa NOT IN ('novo','tentando','negociando','promessa','escalado') OR p_etapa IS NULL THEN RAISE EXCEPTION 'Etapa automática ou inválida'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_card_id::text,0));
 SELECT * INTO b FROM public.consorcio_cobranca_quadro_base() WHERE dados->>'card_id'=p_card_id::text;
 IF NOT FOUND OR b.etapa IN ('regularizado','cancelada') THEN RAISE EXCEPTION 'Cota não está inadimplente'; END IF;
 IF NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')) AND NOT EXISTS(SELECT 1 FROM public.consorcio_cobranca_responsavel WHERE card_id=p_card_id AND responsavel_id=auth.uid()) THEN RAISE EXCEPTION 'Somente o responsável pode mover esta cota'; END IF;
 efetiva:=public.consorcio_cobranca_etapa_calcular(b.dados->>'status_cota',(b.dados->>'vencidas_qtd')::bigint,(b.dados->>'dias_atraso')::integer,p_etapa,now(),b.dados->>'ultimo_resultado',(b.dados->>'ultimo_contato_em')::timestamptz,(b.dados->>'data_promessa')::date,(now() AT TIME ZONE 'America/Sao_Paulo')::date);
 IF efetiva<>p_etapa THEN RAISE EXCEPTION 'A prioridade automática mantém a cota em %',efetiva; END IF;
 INSERT INTO public.consorcio_cobranca_etapa(card_id,etapa,movido_por,movido_em) VALUES(p_card_id,p_etapa,auth.uid(),now()) ON CONFLICT(card_id) DO UPDATE SET etapa=excluded.etapa,movido_por=excluded.movido_por,movido_em=excluded.movido_em;
 INSERT INTO public.consorcio_cobranca_etapa_hist(card_id,de,para,motivo,por) VALUES(p_card_id,b.etapa,efetiva,'manual',auth.uid()); RETURN efetiva;
END; $$;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.mover(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION consorcio_cobranca_private.mover(uuid,text) TO authenticated;
CREATE FUNCTION public.consorcio_cobranca_mover(p_card_id uuid,p_etapa text) RETURNS text LANGUAGE sql SET search_path=public AS $$ SELECT consorcio_cobranca_private.mover(p_card_id,p_etapa); $$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_mover(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_mover(uuid,text) TO authenticated;
CREATE FUNCTION public.consorcio_cobranca_contato_etapa() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE anterior text; atual text; BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.card_id::text,0));
 SELECT etapa INTO anterior FROM public.consorcio_cobranca_quadro_base(NEW.id) WHERE dados->>'card_id'=NEW.card_id::text;
 SELECT etapa INTO atual FROM public.consorcio_cobranca_quadro_base() WHERE dados->>'card_id'=NEW.card_id::text;
 IF atual IS NOT NULL THEN INSERT INTO public.consorcio_cobranca_etapa_hist(card_id,de,para,motivo,por) VALUES(NEW.card_id,anterior,atual,'contato',NEW.criado_por); END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_contato_etapa() FROM PUBLIC;
CREATE TRIGGER cobranca_contato_etapa AFTER INSERT ON public.consorcio_cobranca_contatos FOR EACH ROW EXECUTE FUNCTION public.consorcio_cobranca_contato_etapa();
CREATE FUNCTION consorcio_cobranca_private.sincronizar() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b record; anterior text; total integer:=0; BEGIN
 IF NOT public.consorcio_cobranca_acesso() OR NOT public.can_access_consorcio_pii(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 FOR b IN SELECT * FROM public.consorcio_cobranca_quadro_base() LOOP
 PERFORM pg_advisory_xact_lock(hashtextextended(b.dados->>'card_id',0));
 SELECT para INTO anterior FROM public.consorcio_cobranca_etapa_hist WHERE card_id=(b.dados->>'card_id')::uuid ORDER BY em DESC,id DESC LIMIT 1;
 IF (anterior IS NOT NULL AND anterior<>b.etapa) OR (anterior IS NULL AND b.participou AND b.etapa IN ('regularizado','cancelada')) OR (anterior IS NULL AND b.etapa='escalado' AND b.dados->>'etapa_manual' IS DISTINCT FROM 'escalado') THEN
 INSERT INTO public.consorcio_cobranca_etapa_hist(card_id,de,para,motivo,por) VALUES((b.dados->>'card_id')::uuid,coalesce(anterior,'novo'),b.etapa,'automatico',NULL); total:=total+1;
 END IF;
 END LOOP; RETURN total;
END; $$;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.sincronizar() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION consorcio_cobranca_private.sincronizar() TO authenticated;
CREATE FUNCTION public.consorcio_cobranca_quadro_sincronizar() RETURNS integer LANGUAGE sql SET search_path=public AS $$ SELECT consorcio_cobranca_private.sincronizar(); $$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_quadro_sincronizar() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_quadro_sincronizar() TO authenticated;
CREATE FUNCTION public.consorcio_cobranca_quadro_placar() RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
WITH h AS(SELECT * FROM public.consorcio_cobranca_etapa_hist WHERE (em AT TIME ZONE 'America/Sao_Paulo')::date=(now() AT TIME ZONE 'America/Sao_Paulo')::date),b AS MATERIALIZED(SELECT * FROM public.consorcio_cobranca_quadro_base()) SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'movidos_promessa',(SELECT count(*) FROM h WHERE por=c.id AND para='promessa' AND de IS DISTINCT FROM para),'regularizados',(SELECT count(*) FROM b WHERE etapa='regularizado' AND dados->>'responsavel_id'=c.id::text AND (dados->>'ultima_data_paga')::date=(now() AT TIME ZONE 'America/Sao_Paulo')::date))),'[]'::jsonb) FROM public.consorcio_cobradores() c;
$$;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_quadro_placar() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_quadro_placar() TO authenticated,service_role;