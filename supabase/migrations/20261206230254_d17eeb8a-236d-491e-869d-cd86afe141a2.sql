CREATE OR REPLACE FUNCTION public.c360_usuario_ativo() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM profiles p WHERE p.id=auth.uid() AND p.access_status='ativo' AND (p.blocked_until IS NULL OR p.blocked_until<now()))
$$;
CREATE OR REPLACE FUNCTION public.c360_pode_ler(_ids uuid[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.c360_usuario_ativo() OR public._c360_pode_ver(_ids)
$$;
CREATE OR REPLACE FUNCTION public.c360_permissoes() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT jsonb_build_object(
    'pode_editar', has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador'),
    'pode_renovar', has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador') OR has_role(auth.uid(),'financeiro') OR has_role(auth.uid(),'gerente_relacionamento'))
$$;
REVOKE ALL ON FUNCTION public.c360_usuario_ativo(), public.c360_pode_ler(uuid[]), public.c360_permissoes() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.c360_usuario_ativo(), public.c360_pode_ler(uuid[]), public.c360_permissoes() TO authenticated, service_role;

DO $$
DECLARE f text; d text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.cliente_360(uuid)','hc_private.cliente_360_extra(uuid)','public.cliente_timeline(uuid)'] LOOP
    d := pg_get_functiondef(f::regprocedure);
    IF position('_c360_pode_ver(' in d)=0 THEN RAISE EXCEPTION 'checagem nao encontrada em %', f; END IF;
    d := replace(replace(d, 'public._c360_pode_ver(', 'public.c360_pode_ler('), '_c360_pode_ver(', 'public.c360_pode_ler(');
    EXECUTE d;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.c360_criar_renovacao(p_deal_id uuid) RETURNS uuid LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NOT coalesce((public.c360_permissoes()->>'pode_renovar')::boolean,false) THEN RAISE EXCEPTION 'Sem permissão para criar oportunidade de renovação'; END IF;
  RETURN public.pos_venda_encaminhar_bu(p_deal_id, 'renovacao');
END $$;
REVOKE ALL ON FUNCTION public.c360_criar_renovacao(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.c360_criar_renovacao(uuid) TO authenticated;

CREATE TABLE public.c360_consultas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), contact_id uuid NOT NULL, aberto_em timestamptz NOT NULL DEFAULT now(), origem text);
GRANT SELECT, INSERT ON public.c360_consultas TO authenticated;
GRANT ALL ON public.c360_consultas TO service_role;
ALTER TABLE public.c360_consultas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "registra propria consulta" ON public.c360_consultas FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());
CREATE POLICY "admin le consultas" ON public.c360_consultas FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE INDEX c360_consultas_contato_idx ON public.c360_consultas(contact_id, aberto_em DESC);

CREATE TABLE public.alerta_os_parada_config (status text PRIMARY KEY, dias int NOT NULL CHECK (dias>0), updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid);
GRANT SELECT, INSERT, UPDATE ON public.alerta_os_parada_config TO authenticated;
GRANT ALL ON public.alerta_os_parada_config TO service_role;
ALTER TABLE public.alerta_os_parada_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "le config" ON public.alerta_os_parada_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin insere config" ON public.alerta_os_parada_config FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "admin edita config" ON public.alerta_os_parada_config FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
INSERT INTO public.alerta_os_parada_config(status,dias) VALUES ('ficha_pendente',7),('documentos_pendentes',7),('revisao_solicitada',5),('em_analise',10),('docs_aprovados',10),('aprovado',15);

CREATE OR REPLACE FUNCTION hc_private.c360_buscar(_q text) RETURNS TABLE(id uuid, name text, email text, phone text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE q text := trim(coalesce(_q,'')); dig text := regexp_replace(coalesce(_q,''),'\D','','g');
BEGIN
  IF NOT public.c360_usuario_ativo() AND NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF length(q) < 3 THEN RETURN; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.email, c.phone FROM crm_contacts c
   WHERE c.name ILIKE '%'||q||'%' OR lower(c.email) LIKE '%'||lower(q)||'%'
      OR (length(dig)>=8 AND right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = right(dig,9))
      OR (length(dig)=11 AND EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id=c.id AND regexp_replace(coalesce(d.cpf,''),'\D','','g')=dig))
   ORDER BY c.name LIMIT 30;
END $$;
CREATE OR REPLACE FUNCTION public.c360_buscar(_q text) RETURNS TABLE(id uuid, name text, email text, phone text) LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT * FROM hc_private.c360_buscar(_q) $$;
REVOKE ALL ON FUNCTION hc_private.c360_buscar(text), public.c360_buscar(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.c360_buscar(text), public.c360_buscar(text) TO authenticated;

CREATE OR REPLACE FUNCTION hc_private.credito_alertas() RETURNS TABLE(tipo text, nivel text, contact_id uuid, nome text, responsavel text, detalhe text, data_ref timestamptz, dias int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF NOT hc_private.pode_ler_credito() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN QUERY
  WITH ger AS (
    SELECT DISTINCT ON (d.contact_id) d.contact_id cid, d.id deal_id, d.owner_profile_id g, pr.full_name gnome
    FROM crm_deals d LEFT JOIN profiles pr ON pr.id=d.owner_profile_id
    WHERE d.origin_id='b05a0000-0000-4000-8000-000000000002' AND NOT coalesce(d.is_archived,false) ORDER BY d.contact_id, d.created_at DESC),
  cad AS (SELECT c.contact_id cid, c.nome_cliente nm, hc_private.cadastro_status_registro(c) s FROM harvey_cliente_cadastro c WHERE c.contact_id IS NOT NULL)
  -- cadastro
  SELECT CASE WHEN (cad.s->>'ativo')::boolean THEN 'cadastro_vencendo' ELSE 'cadastro_expirado' END,
         CASE WHEN (cad.s->>'ativo')::boolean THEN 'alerta' ELSE 'pendencia' END,
         cad.cid, coalesce(ct.name, cad.nm), ger.gnome,
         CASE WHEN (cad.s->>'ativo')::boolean THEN 'Assinatura vence em '||(cad.s->>'dias_restantes')||' dia(s)'
              WHEN (cad.s->>'inativo')::boolean THEN 'Cadastro inativo no HARVEY'
              ELSE 'Assinatura expirada'||coalesce(' em '||to_char((cad.s->>'expirada_em')::date,'DD/MM/YYYY'),'') END,
         coalesce((cad.s->>'data_fim')::date,(cad.s->>'expirada_em')::date)::timestamptz, (cad.s->>'dias_restantes')::int
  FROM cad LEFT JOIN crm_contacts ct ON ct.id=cad.cid LEFT JOIN ger ON ger.cid=cad.cid
  WHERE NOT coalesce((cad.s->>'vitalicio')::boolean,false)
    AND ((NOT (cad.s->>'ativo')::boolean) OR (cad.s->>'dias_restantes')::int <= 30)
  UNION ALL
  -- pre-analise
  SELECT 'preanalise_vencendo', CASE WHEN p.expira_em < now() THEN 'pendencia' ELSE 'alerta' END, p.contact_id, coalesce(ct.name,p.nome_cliente), ger.gnome,
         CASE WHEN p.expira_em < now() THEN 'Pré-análise vencida' ELSE 'Pré-análise vence em '||greatest(0,(p.expira_em::date-hoje))||' dia(s)' END||coalesce(' · faixa '||p.faixa,'')||coalesce(' · aprovado '||hc_private.fmt_brl(p.valor_aprovado),''),
         p.expira_em, (p.expira_em::date-hoje)
  FROM (SELECT DISTINCT ON (x.contact_id) x.* FROM harvey_preanalises x WHERE NOT coalesce(x.simulado,false) AND x.contact_id IS NOT NULL ORDER BY x.contact_id, x.criado_em_harvey DESC) p
  LEFT JOIN crm_contacts ct ON ct.id=p.contact_id LEFT JOIN ger ON ger.cid=p.contact_id
  WHERE p.expira_em < now()+interval '15 days' AND NOT EXISTS (SELECT 1 FROM harvey_credito_os o WHERE o.contact_id=p.contact_id)
  UNION ALL
  -- OS parada
  SELECT 'os_parada', CASE WHEN o.dias > 90 THEN 'antiga' ELSE 'alerta' END, o.contact_id, coalesce(ct.name,o.nome_cliente), coalesce(o.responsavel_nome,'sem analista'),
         o.numero_os||' parada em '||o.status||' há '||o.dias||' dia(s) (prazo '||cfg.dias||')', o.ult, o.dias
  FROM (SELECT x.*, coalesce((SELECT max(e.ocorrido_em) FROM harvey_credito_eventos e WHERE e.harvey_os_id=x.harvey_os_id), x.atualizado_em_harvey, x.criado_em_harvey) ult,
               (hoje - coalesce((SELECT max(e.ocorrido_em) FROM harvey_credito_eventos e WHERE e.harvey_os_id=x.harvey_os_id), x.atualizado_em_harvey, x.criado_em_harvey)::date) dias
        FROM harvey_credito_os x) o
  JOIN alerta_os_parada_config cfg ON cfg.status=o.status
  LEFT JOIN crm_contacts ct ON ct.id=o.contact_id
  WHERE o.dias > cfg.dias
  UNION ALL
  -- Pos-Venda sem 1o contato
  SELECT CASE WHEN a.reun_fut IS NOT NULL THEN 'reuniao_marcada' WHEN a.reun_pass IS NOT NULL THEN 'reuniao_sem_registro' ELSE 'sem_primeiro_contato' END,
         CASE WHEN a.reun_fut IS NOT NULL THEN 'info' WHEN a.reun_pass IS NOT NULL THEN 'pendencia' ELSE 'alerta' END,
         a.contact_id, ct.name, pr.full_name,
         CASE WHEN a.reun_fut IS NOT NULL THEN 'Reunião marcada para '||to_char(a.reun_fut AT TIME ZONE 'America/Sao_Paulo','DD/MM')
              WHEN a.reun_pass IS NOT NULL THEN 'Reunião de '||to_char(a.reun_pass AT TIME ZONE 'America/Sao_Paulo','DD/MM')||' sem registro de realização'
              ELSE 'Gerente atribuído em '||to_char(a.atr AT TIME ZONE 'America/Sao_Paulo','DD/MM')||' sem 1º contato' END,
         a.atr, app_dias_uteis((a.atr AT TIME ZONE 'America/Sao_Paulo')::date, hoje)
  FROM (
    SELECT h.*, d.contact_id,
      (SELECT min(r.inicio) FROM pos_venda_reunioes r WHERE r.deal_id=h.deal_id AND coalesce(r.status,'') NOT IN ('cancelada','realizada','no_show') AND r.inicio>now()) reun_fut,
      (SELECT max(r.inicio) FROM pos_venda_reunioes r WHERE r.deal_id=h.deal_id AND coalesce(r.status,'') NOT IN ('cancelada','realizada') AND r.inicio<=now()) reun_pass,
      EXISTS (SELECT 1 FROM pos_venda_reunioes r WHERE r.deal_id=h.deal_id AND r.status='realizada') realizada
    FROM (SELECT DISTINCT ON (gh.deal_id) gh.deal_id, gh.gerente_novo_id g, gh.alterado_em atr FROM gerente_historico gh WHERE gh.alterado_em >= '2026-11-12' ORDER BY gh.deal_id, gh.alterado_em DESC) h
    JOIN crm_deals d ON d.id=h.deal_id AND d.owner_profile_id=h.g AND NOT coalesce(d.is_archived,false)
    WHERE h.g IN (SELECT profile_id FROM pos_venda_gerente_contato)
      AND NOT EXISTS (SELECT 1 FROM deal_activities x WHERE x.deal_id::text=h.deal_id::text AND x.user_id::text=h.g::text AND x.created_at>=h.atr)
  ) a
  LEFT JOIN crm_contacts ct ON ct.id=a.contact_id LEFT JOIN profiles pr ON pr.id=a.g
  WHERE NOT a.realizada AND (a.reun_fut IS NOT NULL OR a.reun_pass IS NOT NULL OR app_dias_uteis((a.atr AT TIME ZONE 'America/Sao_Paulo')::date, hoje) > 2)
  UNION ALL
  -- aporte em andamento
  SELECT 'aporte_andamento','alerta', ap.contact_id, coalesce(ct.name, ap.nome_cliente), ger.gnome,
         'Aporte '||hc_private.fmt_brl(ap.valor)||' '||CASE ap.status WHEN 'pendente_assinatura' THEN 'aguardando assinatura' ELSE 'aguardando pagamento' END,
         coalesce(ap.assinado_em, ap.criado_em_harvey, ap.data_aporte::timestamptz), (hoje - coalesce(ap.assinado_em, ap.criado_em_harvey, ap.data_aporte::timestamptz)::date)
  FROM harvey_holding_aportes ap LEFT JOIN crm_contacts ct ON ct.id=ap.contact_id LEFT JOIN ger ON ger.cid=ap.contact_id
  WHERE ap.status IN ('pendente_assinatura','assinado_pendente_pagamento') AND coalesce(ap.assinado_em, ap.criado_em_harvey, ap.data_aporte::timestamptz) < now()-interval '7 days'
  UNION ALL
  -- carta cancelada
  SELECT 'carta_cancelada','info', ct.id, coalesce(ct.name, cc.nome_completo), ger.gnome,
         'Carta '||CASE WHEN lower(coalesce(cc.produto_embracon,''))='auto' THEN 'veículo' ELSE 'imóvel' END||' '||coalesce(cc.grupo,'—')||'/'||coalesce(cc.cota,'—')||' cancelada · '||hc_private.fmt_brl(cc.valor_credito),
         cc.updated_at, NULL::int
  FROM consortium_cards cc
  LEFT JOIN LATERAL (SELECT c.id, c.name FROM crm_contacts c WHERE lower(trim(c.email))=lower(trim(cc.email)) AND coalesce(cc.email,'')<>'' ORDER BY c.created_at LIMIT 1) ct ON true
  LEFT JOIN ger ON ger.cid=ct.id
  WHERE cc.status='cancelado';
END $$;
CREATE OR REPLACE FUNCTION public.credito_alertas() RETURNS TABLE(tipo text, nivel text, contact_id uuid, nome text, responsavel text, detalhe text, data_ref timestamptz, dias int)
LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT * FROM hc_private.credito_alertas() $$;
REVOKE ALL ON FUNCTION hc_private.credito_alertas(), public.credito_alertas() FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.credito_alertas(), public.credito_alertas() TO authenticated;

CREATE OR REPLACE FUNCTION hc_private.credito_painel(_ini date DEFAULT NULL, _fim date DEFAULT NULL, _produto text DEFAULT NULL, _gerente uuid DEFAULT NULL, _analista text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb;
BEGIN
  IF NOT hc_private.pode_ler_credito() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  WITH base AS (
    SELECT DISTINCT ON (d.contact_id) d.id deal_id, d.contact_id cid, d.owner_profile_id g, d.stage_id, lower(trim(c.email)) em
    FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id
    WHERE d.origin_id='b05a0000-0000-4000-8000-000000000002' AND NOT coalesce(d.is_archived,false) ORDER BY d.contact_id, d.created_at DESC),
  ent AS (SELECT b.*, e.cod, e.dt FROM base b LEFT JOIN LATERAL (SELECT left(h.product_name,4) cod, h.sale_date::date dt FROM hubla_transactions h
            WHERE lower(h.customer_email)=b.em AND h.product_name ~ '^A00[1-9]' AND coalesce(h.sale_status,'') !~* 'refund' ORDER BY h.sale_date LIMIT 1) e ON true),
  f AS (SELECT * FROM ent WHERE (_ini IS NULL OR ent.dt>=_ini) AND (_fim IS NULL OR ent.dt<=_fim) AND (_produto IS NULL OR ent.cod=_produto) AND (_gerente IS NULL OR ent.g=_gerente)
          AND (_analista IS NULL OR EXISTS (SELECT 1 FROM harvey_credito_os o WHERE o.contact_id=ent.cid AND o.responsavel_nome=_analista))),
  k AS (SELECT f.*, atr.em atr_em,
      (SELECT min(t) FROM (SELECT min(x.created_at) t FROM deal_activities x WHERE x.deal_id::text=f.deal_id::text AND x.user_id::text=f.g::text AND x.created_at>=atr.em
                           UNION ALL SELECT min(rr.created_at) FROM pos_venda_reunioes rr WHERE rr.deal_id=f.deal_id AND coalesce(rr.status,'')<>'cancelada' AND rr.created_at>=atr.em) z) pc_em,
      (SELECT m.etapa_id FROM jornada_mapa_estagios m WHERE m.stage_id=f.stage_id LIMIT 1) fase,
      EXISTS (SELECT 1 FROM harvey_preanalises p WHERE p.contact_id=f.cid AND NOT coalesce(p.simulado,false)) pre,
      EXISTS (SELECT 1 FROM harvey_credito_os o WHERE o.contact_id=f.cid) os,
      EXISTS (SELECT 1 FROM harvey_credito_os o WHERE o.contact_id=f.cid AND o.status IN ('aprovado','contrato_assinado')) aprov,
      EXISTS (SELECT 1 FROM harvey_credito_os o WHERE o.contact_id=f.cid AND o.status='contrato_assinado') contrato,
      EXISTS (SELECT 1 FROM harvey_holding_aportes a WHERE a.contact_id=f.cid AND a.status='valido') aporte,
      EXISTS (SELECT 1 FROM consortium_cards cc WHERE f.em<>'' AND lower(trim(cc.email))=f.em AND coalesce(cc.status,'')<>'cancelado') carta
    FROM f LEFT JOIN LATERAL (SELECT max(h.alterado_em) em FROM gerente_historico h WHERE h.deal_id=f.deal_id AND h.gerente_novo_id=f.g AND h.alterado_em>='2026-11-12') atr ON true)
  SELECT jsonb_build_object(
    'funil', jsonb_build_object(
      'entrada', count(*) FILTER (WHERE cod IS NOT NULL), 'pos_venda', count(*),
      'fases', (SELECT coalesce(jsonb_object_agg(fz, n),'{}'::jsonb) FROM (SELECT coalesce(k2.fase,'sem fase') fz, count(*) n FROM k k2 GROUP BY 1) q),
      'gerente_data_confiavel', count(*) FILTER (WHERE atr_em IS NOT NULL), 'gerente_sem_data', count(*) FILTER (WHERE atr_em IS NULL),
      'primeiro_contato', count(*) FILTER (WHERE pc_em IS NOT NULL), 'preanalise', count(*) FILTER (WHERE pre), 'os', count(*) FILTER (WHERE os),
      'os_aprovada', count(*) FILTER (WHERE aprov), 'contrato', count(*) FILTER (WHERE contrato), 'aporte', count(*) FILTER (WHERE aporte),
      'carta', count(*) FILTER (WHERE carta), 'investimento', count(*) FILTER (WHERE aporte OR carta)),
    'gerentes', (SELECT coalesce(jsonb_agg(row_to_json(q) ORDER BY q.clientes DESC),'[]'::jsonb) FROM (
        SELECT k2.g id, pr.full_name nome, count(*) clientes, count(*) FILTER (WHERE k2.atr_em IS NOT NULL) n_atr, count(*) FILTER (WHERE k2.pc_em IS NOT NULL) n_pc,
          round(avg(extract(epoch FROM k2.pc_em-k2.atr_em)/86400)::numeric,1) dias_pc,
          round(100.0*count(*) FILTER (WHERE k2.pre)/count(*),1) pct_pre, round(100.0*count(*) FILTER (WHERE k2.os)/count(*),1) pct_os,
          round(100.0*count(*) FILTER (WHERE k2.aporte OR k2.carta)/count(*),1) pct_inv
        FROM k k2 LEFT JOIN profiles pr ON pr.id=k2.g GROUP BY 1,2) q),
    'filtrados', count(*))
  INTO r FROM k;
  r := r || jsonb_build_object('analistas', (SELECT coalesce(jsonb_agg(row_to_json(q) ORDER BY q.os DESC),'[]'::jsonb) FROM (
      SELECT coalesce(o.responsavel_nome,'sem analista') nome, count(*) os,
        (SELECT jsonb_object_agg(s, n) FROM (SELECT o2.status s, count(*) n FROM harvey_credito_os o2 WHERE coalesce(o2.responsavel_nome,'sem analista')=coalesce(o.responsavel_nome,'sem analista') GROUP BY 1) z) por_status,
        count(*) FILTER (WHERE o.status IN ('aprovado','contrato_assinado')) aprovadas,
        count(*) FILTER (WHERE o.status IN ('rejeitado','desistencia')) perdidas,
        round(100.0*count(*) FILTER (WHERE o.status IN ('aprovado','contrato_assinado'))/nullif(count(*) FILTER (WHERE o.status IN ('aprovado','contrato_assinado','rejeitado','desistencia')),0),1) taxa_aprovacao,
        (SELECT count(*) FROM harvey_credito_eventos e JOIN harvey_credito_os o3 ON o3.harvey_os_id=e.harvey_os_id WHERE e.tipo='transferencia' AND coalesce(o3.responsavel_nome,'sem analista')=coalesce(o.responsavel_nome,'sem analista')) trocas,
        (SELECT round(avg(extract(epoch FROM w.ts-w.ant)/86400)::numeric,1) FROM (SELECT e.ocorrido_em ts, lag(e.ocorrido_em) OVER (PARTITION BY e.harvey_os_id ORDER BY e.ocorrido_em) ant
            FROM harvey_credito_eventos e JOIN harvey_credito_os o4 ON o4.harvey_os_id=e.harvey_os_id WHERE e.tipo='historico' AND coalesce(o4.responsavel_nome,'sem analista')=coalesce(o.responsavel_nome,'sem analista')) w WHERE w.ant IS NOT NULL) dias_entre_status
      FROM harvey_credito_os o
      WHERE (_analista IS NULL OR o.responsavel_nome=_analista)
      GROUP BY coalesce(o.responsavel_nome,'sem analista')) q));
  RETURN r;
END $$;
CREATE OR REPLACE FUNCTION public.credito_painel(_ini date DEFAULT NULL, _fim date DEFAULT NULL, _produto text DEFAULT NULL, _gerente uuid DEFAULT NULL, _analista text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT hc_private.credito_painel(_ini,_fim,_produto,_gerente,_analista) $$;
REVOKE ALL ON FUNCTION hc_private.credito_painel(date,date,text,uuid,text), public.credito_painel(date,date,text,uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.credito_painel(date,date,text,uuid,text), public.credito_painel(date,date,text,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION hc_private.credito_painel_selo() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb;
BEGIN
  IF NOT hc_private.pode_ler_credito() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  WITH cl AS (SELECT contact_id FROM harvey_credito_os UNION SELECT contact_id FROM harvey_preanalises UNION SELECT contact_id FROM harvey_holding_aportes UNION SELECT contact_id FROM harvey_cliente_cadastro),
  s AS (SELECT hc_private.cliente_selo(i.contact_ids,i.emails,i.phones)->>'selo' selo FROM cl CROSS JOIN LATERAL _c360_ident(cl.contact_id) i WHERE cl.contact_id IS NOT NULL)
  SELECT jsonb_build_object('total', count(*), 'por_selo', (SELECT jsonb_object_agg(coalesce(selo,'sem dado'), n) FROM (SELECT selo, count(*) n FROM s GROUP BY 1) q)) INTO r FROM s;
  RETURN r;
END $$;
CREATE OR REPLACE FUNCTION public.credito_painel_selo() RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT hc_private.credito_painel_selo() $$;
REVOKE ALL ON FUNCTION hc_private.credito_painel_selo(), public.credito_painel_selo() FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.credito_painel_selo(), public.credito_painel_selo() TO authenticated;