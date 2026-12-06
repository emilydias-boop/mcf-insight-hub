CREATE OR REPLACE FUNCTION public.cliente_timeline(_contact_id uuid)
 RETURNS TABLE(ts timestamp with time zone, tipo text, bu text, titulo text, detalhe text, ator text, deal_id uuid)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  FROM deal_activities a WHERE a.deal_id IN (SELECT id FROM deals) AND NOT (a.activity_type='owner_change' AND a.deal_id IN (SELECT id FROM deals WHERE origin_id='b05a0000-0000-4000-8000-000000000002'))
  UNION ALL
  SELECT g.alterado_em,'troca_gerente','Pós Venda', CASE WHEN g.gerente_anterior_id IS NULL THEN 'Gerente atribuído' ELSE 'Troca de gerente' END,
         concat_ws(' → ',(SELECT full_name FROM profiles WHERE id=g.gerente_anterior_id),(SELECT full_name FROM profiles WHERE id=g.gerente_novo_id)),
         (SELECT full_name FROM profiles WHERE id=g.alterado_por), g.deal_id
  FROM gerente_historico g WHERE g.deal_id IN (SELECT id FROM deals)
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

DO $do$
DECLARE src text;
BEGIN
  SELECT pg_get_functiondef('hc_private.cliente_360_extra(uuid)'::regprocedure) INTO src;
  IF position('gerente_onboarding' in src)=0 THEN
    src := replace(src, '''jornada'', v_j,', '''jornada'', v_j,
    ''gerente_onboarding'', hc_private.cliente_gerente_onboarding(v_pv, v_ids, NULL),');
    EXECUTE src;
  END IF;
END $do$;