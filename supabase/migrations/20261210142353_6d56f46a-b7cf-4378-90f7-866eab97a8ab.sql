-- Cliente 360: cada negócio do CRM passa a informar a BU (bu_origin_mapping; funil antes do grupo, padrão primeiro). Só leitura.
CREATE OR REPLACE FUNCTION hc_private.cliente_360_extra(_contact_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_ids uuid[]; v_em text[]; v_ph text[]; v_pv uuid; v_j jsonb; r jsonb;
BEGIN
  SELECT i.contact_ids,i.emails,i.phones INTO v_ids,v_em,v_ph FROM _c360_ident(_contact_id) i;
  IF v_ids IS NULL OR NOT public.c360_pode_ler(v_ids) THEN RAISE EXCEPTION 'sem_permissao: Você não tem acesso a este cliente.'; END IF;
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
    'gerente_onboarding', hc_private.cliente_gerente_onboarding(v_pv, v_ids, NULL),
    'negocios', coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.id,'pipeline',coalesce(o.display_name,o.name),'etapa',s.stage_name,'valor',d.value,
        'bu',bm.bu,'bu_rotulo',coalesce(bm.rotulo,bm.bu),
        'dono',(SELECT full_name FROM profiles WHERE id=d.owner_profile_id),'criado',d.created_at,'atualizado',d.updated_at,'arquivado',coalesce(d.is_archived,false)) ORDER BY d.created_at DESC)
      FROM crm_deals d LEFT JOIN crm_origins o ON o.id=d.origin_id LEFT JOIN crm_stages s ON s.id=d.stage_id
        LEFT JOIN LATERAL (SELECT m.bu, (SELECT b.label FROM bu_catalog b WHERE b.code=m.bu) rotulo FROM bu_origin_mapping m
          WHERE (m.entity_type='origin' AND m.entity_id=d.origin_id) OR (m.entity_type='group' AND m.entity_id=o.group_id)
          ORDER BY (m.entity_type='origin') DESC, m.is_default DESC, m.created_at LIMIT 1) bm ON true
      WHERE d.contact_id=ANY(v_ids)),'[]'::jsonb),
    'documentos', coalesce((SELECT jsonb_agg(jsonb_build_object('id',cd.id,'nome',cd.nome_arquivo,'tipo',cd.tipo,'criado',cd.uploaded_at) ORDER BY cd.uploaded_at DESC)
      FROM consortium_documents cd JOIN consortium_cards cc ON cc.id=cd.card_id
      WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph)),'[]'::jsonb),
    'interacoes_90d', (SELECT count(*) FROM deal_activities a WHERE a.deal_id IN (SELECT id::text FROM crm_deals WHERE contact_id=ANY(v_ids)) AND a.created_at > now()-interval '90 days')
      + (SELECT count(*) FROM calls c WHERE c.contact_id=ANY(v_ids) AND c.created_at > now()-interval '90 days'),
    'selo', hc_private.cliente_selo(v_ids,v_em,v_ph),
    'cadastro', hc_private.cadastro_status(v_ids),
    'renovacao', hc_private.cliente_renovacao(v_ids,v_em,v_ph),
    'cartas', hc_private.cliente_cartas(v_em,v_ph),
    'pesos', (SELECT jsonb_agg(jsonb_build_object('fator',fator,'rotulo',rotulo,'peso',peso) ORDER BY ordem) FROM cliente_indice_pesos)
  ) INTO r;
  RETURN r;
END
$function$;