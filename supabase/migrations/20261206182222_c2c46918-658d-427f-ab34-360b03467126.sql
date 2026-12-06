CREATE TABLE public.cliente_indice_pesos (
  fator text PRIMARY KEY, rotulo text NOT NULL, peso numeric NOT NULL, ordem int NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid
);
GRANT SELECT ON public.cliente_indice_pesos TO authenticated;
GRANT INSERT, UPDATE ON public.cliente_indice_pesos TO authenticated;
GRANT ALL ON public.cliente_indice_pesos TO service_role;
ALTER TABLE public.cliente_indice_pesos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Todos leem pesos" ON public.cliente_indice_pesos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin altera pesos" ON public.cliente_indice_pesos FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admin cria pesos" ON public.cliente_indice_pesos FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.cliente_indice_pesos (fator, rotulo, peso, ordem) VALUES
 ('tempo','Tempo de relacionamento',20,1),('valor','Valor investido',25,2),('produtos','Quantidade de produtos',20,3),
 ('engajamento','Engajamento',20,4),('adimplencia','Adimplência',15,5);

CREATE OR REPLACE FUNCTION public._c360_pode_ver(_ids uuid[])
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador') OR has_role(auth.uid(),'gerente_relacionamento')
   OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND 'credito' = ANY(p.squad))
   OR EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id=ANY(_ids) AND d.owner_profile_id=auth.uid())
   OR EXISTS (SELECT 1 FROM meeting_slot_attendees a JOIN meeting_slots s ON s.id=a.meeting_slot_id
              LEFT JOIN closers cl ON cl.id=s.closer_id LEFT JOIN profiles pr ON pr.id=auth.uid()
              WHERE a.contact_id=ANY(_ids) AND (a.booked_by=auth.uid() OR (cl.email IS NOT NULL AND lower(cl.email)=lower(pr.email))))
$function$;

-- Bloco extra da Visão 360 (crédito HARVEY, jornada, negócios, documentos)
CREATE OR REPLACE FUNCTION public.cliente_360_extra(_contact_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_ids uuid[]; v_em text[]; v_ph text[]; v_pv uuid; v_j jsonb; r jsonb;
BEGIN
  SELECT i.contact_ids,i.emails,i.phones INTO v_ids,v_em,v_ph FROM _c360_ident(_contact_id) i;
  IF v_ids IS NULL OR NOT _c360_pode_ver(v_ids) THEN RAISE EXCEPTION 'sem_permissao: Você não tem acesso a este cliente.'; END IF;
  SELECT d.id INTO v_pv FROM crm_deals d WHERE d.contact_id=ANY(v_ids) AND d.origin_id='b05a0000-0000-4000-8000-000000000002' AND NOT coalesce(d.is_archived,false) ORDER BY d.created_at DESC LIMIT 1;
  IF v_pv IS NOT NULL THEN
    BEGIN v_j := jornada_calcular(v_pv); EXCEPTION WHEN OTHERS THEN v_j := NULL; END;
  END IF;
  SELECT jsonb_build_object(
    'os', coalesce((SELECT jsonb_agg(jsonb_build_object('id',o.harvey_os_id,'numero_os',o.numero_os,'tipo_credito',o.tipo_credito,'status',o.status,
        'valor_solicitado',o.valor_solicitado,'valor_imovel',o.valor_imovel,'prazo_meses',o.prazo_meses,'responsavel',o.responsavel_nome,
        'atribuido_em',o.atribuido_em,'criado_em',o.criado_em_harvey,'atualizado_em',o.atualizado_em_harvey,
        'eventos', coalesce((SELECT jsonb_agg(jsonb_build_object('tipo',e.tipo,'acao',e.acao,'descricao',e.descricao,'de',e.de_nome,'para',e.para_nome,'motivo',e.motivo,'autor',e.autor_nome,'ts',e.ocorrido_em) ORDER BY e.ocorrido_em)
           FROM harvey_credito_eventos e WHERE e.harvey_os_id=o.harvey_os_id),'[]'::jsonb)) ORDER BY o.criado_em_harvey DESC)
      FROM harvey_credito_os o WHERE o.contact_id=ANY(v_ids)),'[]'::jsonb),
    'preanalises', coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.harvey_preanalise_id,'faixa',p.faixa,'score',p.score,'valor_aprovado',p.valor_aprovado,
        'taxa_anual',p.taxa_anual,'prazo_meses',p.prazo_meses,'parcela_max',p.parcela_max,'renda_considerada',p.renda_considerada,'restricao_ativa',p.restricao_ativa,
        'motivos',p.motivos,'simulado',p.simulado,'expira_em',p.expira_em,'criado_em',p.criado_em_harvey) ORDER BY p.criado_em_harvey DESC)
      FROM harvey_preanalises p WHERE p.contact_id=ANY(v_ids)),'[]'::jsonb),
    'aportes', coalesce((SELECT jsonb_agg(jsonb_build_object('id',a.harvey_aporte_id,'investimento_id',a.investimento_id,'valor',a.valor,'data_aporte',a.data_aporte,
        'tipo',a.tipo,'status',a.status,'assinado_em',a.assinado_em,'pago_em',a.pago_em) ORDER BY a.data_aporte)
      FROM harvey_holding_aportes a WHERE a.contact_id=ANY(v_ids)),'[]'::jsonb),
    'pos_venda_deal_id', v_pv,
    'pos_venda_entrada', (SELECT min(a.created_at) FROM deal_activities a WHERE a.deal_id=v_pv::text AND a.activity_type='pos_venda_entrada'),
    'gerente_atribuido_em', (SELECT min(t.created_at) FROM crm_cliente_timeline t WHERE t.deal_id=v_pv),
    'jornada', v_j,
    'negocios', coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.id,'pipeline',coalesce(o.display_name,o.name),'etapa',s.stage_name,'valor',d.value,
        'dono',(SELECT full_name FROM profiles WHERE id=d.owner_profile_id),'criado',d.created_at,'atualizado',d.updated_at,'arquivado',coalesce(d.is_archived,false)) ORDER BY d.created_at DESC)
      FROM crm_deals d LEFT JOIN crm_origins o ON o.id=d.origin_id LEFT JOIN crm_stages s ON s.id=d.stage_id WHERE d.contact_id=ANY(v_ids)),'[]'::jsonb),
    'documentos', coalesce((SELECT jsonb_agg(jsonb_build_object('id',cd.id,'nome',cd.file_name,'tipo',cd.tipo,'criado',cd.created_at) ORDER BY cd.created_at DESC)
      FROM consortium_documents cd JOIN consortium_cards cc ON cc.id=cd.card_id
      WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph)),'[]'::jsonb),
    'interacoes_90d', (SELECT count(*) FROM deal_activities a WHERE a.deal_id IN (SELECT id::text FROM crm_deals WHERE contact_id=ANY(v_ids)) AND a.created_at > now()-interval '90 days')
      + (SELECT count(*) FROM calls c WHERE c.contact_id=ANY(v_ids) AND c.created_at > now()-interval '90 days'),
    'pesos', (SELECT jsonb_agg(jsonb_build_object('fator',fator,'rotulo',rotulo,'peso',peso) ORDER BY ordem) FROM cliente_indice_pesos)
  ) INTO r;
  RETURN r;
END $f$;
REVOKE ALL ON FUNCTION public.cliente_360_extra(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cliente_360_extra(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.cliente_timeline(_contact_id uuid)
 RETURNS TABLE(ts timestamp with time zone, tipo text, bu text, titulo text, detalhe text, ator text, deal_id uuid)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_ids uuid[]; v_em text[]; v_ph text[];
BEGIN
  SELECT i.contact_ids,i.emails,i.phones INTO v_ids,v_em,v_ph FROM _c360_ident(_contact_id) i;
  IF v_ids IS NULL OR NOT _c360_pode_ver(v_ids) THEN RAISE EXCEPTION 'sem_permissao: Você não tem acesso a este cliente.'; END IF;
  RETURN QUERY
  WITH deals AS (SELECT d.id,d.created_at,d.origin_id,d.owner_profile_id,o.display_name,o.name oname FROM crm_deals d LEFT JOIN crm_origins o ON o.id=d.origin_id WHERE d.contact_id=ANY(v_ids))
  SELECT d.created_at,'lead','CRM','Entrada como lead', coalesce(d.display_name,d.oname), (SELECT full_name FROM profiles WHERE id=d.owner_profile_id), d.id FROM deals d
  UNION ALL
  SELECT a.created_at, CASE WHEN a.activity_type ILIKE '%stage%' THEN 'etapa' ELSE 'atividade' END, 'CRM',
         CASE WHEN a.to_stage IS NOT NULL THEN 'Mudou de etapa' ELSE coalesce(initcap(replace(a.activity_type,'_',' ')),'Atividade') END,
         CASE WHEN a.to_stage IS NOT NULL THEN coalesce(a.from_stage,'—')||' → '||a.to_stage ELSE left(a.description,300) END,
         (SELECT full_name FROM profiles WHERE id=a.user_id), a.deal_id
  FROM deal_activities a WHERE a.deal_id IN (SELECT id FROM deals)
  UNION ALL
  SELECT coalesce(c.started_at,c.created_at),'ligacao','CRM','Ligação '||coalesce(c.outcome,c.status,''), left(coalesce(c.ai_summary,c.summary,c.notes),300),(SELECT full_name FROM profiles WHERE id=c.user_id), c.deal_id
  FROM calls c WHERE c.contact_id=ANY(v_ids) OR c.deal_id IN (SELECT id FROM deals)
  UNION ALL
  SELECT s.scheduled_at,'reuniao','Agenda', upper(coalesce(s.meeting_type,'r1'))||' · '||coalesce(a.status,s.status),
         'Closer: '||coalesce(cl.name,'—'), (SELECT full_name FROM profiles WHERE id=a.booked_by), a.deal_id
  FROM meeting_slot_attendees a JOIN meeting_slots s ON s.id=a.meeting_slot_id LEFT JOIN closers cl ON cl.id=s.closer_id
  WHERE a.contact_id=ANY(v_ids) OR a.deal_id IN (SELECT id FROM deals)
  UNION ALL
  SELECT a.contract_paid_at,'contrato','Incorporador','Contrato A000 pago', 'Closer: '||coalesce(cl.name,'—'), NULL, a.deal_id
  FROM meeting_slot_attendees a JOIN meeting_slots s ON s.id=a.meeting_slot_id LEFT JOIN closers cl ON cl.id=s.closer_id
  WHERE a.contract_paid_at IS NOT NULL AND (a.contact_id=ANY(v_ids) OR a.deal_id IN (SELECT id FROM deals))
  UNION ALL
  SELECT h.sale_date, CASE WHEN h.sale_status='refunded' THEN 'reembolso' ELSE 'venda' END, 'Incorporador',
         CASE WHEN h.sale_status='refunded' THEN 'Reembolso · ' ELSE 'Compra · ' END||coalesce(h.product_name,''),
         coalesce(h.source,'')||' · bruto '||to_char(coalesce(h.gross_override,h.product_price,0),'FM999G999G990D00'), NULL, h.linked_deal_id
  FROM hubla_transactions h
  WHERE (lower(trim(h.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(h.customer_phone,''),'\D','','g'),9)=ANY(v_ph))
    AND coalesce(h.installment_number,1)<=1 AND h.sale_date IS NOT NULL
  UNION ALL
  SELECT t.created_at, t.evento, 'Pós Venda',
         CASE t.evento WHEN 'entrada' THEN 'Entrada no Pós Venda' ELSE initcap(replace(t.evento,'_',' ')) END,
         concat_ws(' · ', nullif(concat_ws(' → ',t.origin_de,t.origin_para),''), nullif(concat_ws(' → ',t.stage_de,t.stage_para),''), t.nota),
         (SELECT full_name FROM profiles WHERE id=t.actor_id), t.deal_id
  FROM crm_cliente_timeline t WHERE t.contact_id=ANY(v_ids) OR t.deal_id IN (SELECT id FROM deals)
  UNION ALL
  SELECT coalesce(cc.data_contratacao::timestamptz,cc.created_at),'consorcio','Consórcio','Cota de consórcio · '||coalesce(cc.status,''),
         'Grupo '||coalesce(cc.grupo,'—')||' cota '||coalesce(cc.cota,'—')||' · crédito '||to_char(coalesce(cc.valor_credito,0),'FM999G999G990D00'), cc.vendedor_name, NULL
  FROM consortium_cards cc WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph)
  UNION ALL
  SELECT coalesce(cv.data_assinatura::timestamptz,cv.created_at),'credito','Crédito','Operação de crédito · '||coalesce(cv.status,''),
         concat_ws(' · ',cv.banco,cv.modalidade,to_char(coalesce(cv.valor_credito,0),'FM999G999G990D00')), NULL, cv.deal_id
  FROM credito_vendas cv WHERE cv.contact_id=ANY(v_ids) OR cv.deal_id IN (SELECT id FROM deals)
  UNION ALL
  SELECT o.criado_em_harvey,'credito_os','Crédito','OS aberta · '||coalesce(o.numero_os,''), concat_ws(' · ',o.tipo_credito,'solicitado '||to_char(coalesce(o.valor_solicitado,0),'FM999G999G990D00')), o.responsavel_nome, NULL
  FROM harvey_credito_os o WHERE o.contact_id=ANY(v_ids)
  UNION ALL
  SELECT e.ocorrido_em, CASE WHEN e.tipo='transferencia' THEN 'credito_transf' ELSE 'credito_status' END, 'Crédito',
         CASE WHEN e.tipo='transferencia' THEN 'Troca de responsável · '||coalesce(e.numero_os,'') ELSE coalesce(initcap(replace(e.acao,'_',' ')),'Evento')||' · '||coalesce(e.numero_os,'') END,
         CASE WHEN e.tipo='transferencia' THEN concat_ws(' · ', coalesce(e.de_nome,'—')||' → '||coalesce(e.para_nome,'—'), e.motivo) ELSE left(e.descricao,300) END,
         e.autor_nome, NULL
  FROM harvey_credito_eventos e JOIN harvey_credito_os o ON o.harvey_os_id=e.harvey_os_id WHERE o.contact_id=ANY(v_ids)
  UNION ALL
  SELECT p.criado_em_harvey,'preanalise','Crédito','Pré-análise · faixa '||coalesce(p.faixa,'—'), 'Aprovado '||to_char(coalesce(p.valor_aprovado,0),'FM999G999G990D00'), NULL, NULL
  FROM harvey_preanalises p WHERE p.contact_id=ANY(v_ids)
  UNION ALL
  SELECT coalesce(a.data_aporte,a.criado_em_harvey),'aporte','Holding','Aporte holding · '||coalesce(a.status,''), concat_ws(' · ',a.tipo,to_char(coalesce(a.valor,0),'FM999G999G990D00')), NULL, NULL
  FROM harvey_holding_aportes a WHERE a.contact_id=ANY(v_ids);
END $function$;

-- Lista Crédito 360
CREATE OR REPLACE FUNCTION hc_private.credito_360_lista()
 RETURNS TABLE(contact_id uuid, nome text, produto_entrada text, entrada_em date, gerente text, analista text, numero_os text, status_os text, valor numeric, data_ref timestamptz, tem_preanalise boolean, faixa text)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NOT hc_private.pode_ler_credito() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN QUERY
  WITH cli AS (
    SELECT o.contact_id cid, coalesce(o.harvey_cliente_id, o.cpf, o.harvey_os_id) chave, o.nome_cliente nm FROM harvey_credito_os o
    UNION SELECT p.contact_id, coalesce(p.harvey_cliente_id, p.cpf, p.harvey_preanalise_id), p.nome_cliente FROM harvey_preanalises p),
  u AS (SELECT DISTINCT ON (coalesce(cid::text, chave)) cid, chave, nm FROM cli ORDER BY coalesce(cid::text, chave), nm)
  SELECT u.cid, coalesce(c.name, u.nm),
    ent.product_code, ent.sale_date::date,
    (SELECT pr.full_name FROM crm_deals d JOIN profiles pr ON pr.id=d.owner_profile_id WHERE d.contact_id=u.cid AND d.origin_id='b05a0000-0000-4000-8000-000000000002' ORDER BY d.created_at DESC LIMIT 1),
    os.responsavel_nome, os.numero_os, os.status, os.valor_solicitado, coalesce(os.atualizado_em_harvey, os.criado_em_harvey, pa.criado_em_harvey),
    pa.harvey_preanalise_id IS NOT NULL, pa.faixa
  FROM u LEFT JOIN crm_contacts c ON c.id=u.cid
  LEFT JOIN LATERAL (SELECT * FROM harvey_credito_os o WHERE (u.cid IS NOT NULL AND o.contact_id=u.cid) OR (u.cid IS NULL AND coalesce(o.harvey_cliente_id,o.cpf,o.harvey_os_id)=u.chave) ORDER BY o.criado_em_harvey DESC NULLS LAST LIMIT 1) os ON true
  LEFT JOIN LATERAL (SELECT * FROM harvey_preanalises p WHERE (u.cid IS NOT NULL AND p.contact_id=u.cid) OR (u.cid IS NULL AND coalesce(p.harvey_cliente_id,p.cpf,p.harvey_preanalise_id)=u.chave) ORDER BY p.criado_em_harvey DESC NULLS LAST LIMIT 1) pa ON true
  LEFT JOIN LATERAL (SELECT t.product_code, t.sale_date FROM ar_titulos t WHERE c.email IS NOT NULL AND lower(trim(t.customer_email))=lower(trim(c.email)) AND t.sale_date IS NOT NULL ORDER BY t.sale_date LIMIT 1) ent ON true;
END $f$;
CREATE OR REPLACE FUNCTION public.credito_360_lista()
 RETURNS TABLE(contact_id uuid, nome text, produto_entrada text, entrada_em date, gerente text, analista text, numero_os text, status_os text, valor numeric, data_ref timestamptz, tem_preanalise boolean, faixa text)
 LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public' AS $$ SELECT * FROM hc_private.credito_360_lista() $$;
REVOKE ALL ON FUNCTION public.credito_360_lista() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.credito_360_lista() TO authenticated;
CREATE INDEX IF NOT EXISTS harvey_credito_eventos_os_idx ON public.harvey_credito_eventos (harvey_os_id, ocorrido_em);