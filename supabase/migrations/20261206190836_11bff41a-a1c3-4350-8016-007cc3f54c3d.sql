
CREATE OR REPLACE FUNCTION hc_private.cliente_selo(v_ids uuid[], v_em text[], v_ph text[])
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
DECLARE v_os text; v_hcad boolean; v_hold boolean; v_cons boolean; v_atr bigint; v_a003 boolean; v_tit uuid[]; v_cards uuid[];
  v_selo text; v_rot text; v_mot text[] := '{}';
BEGIN
  SELECT string_agg(numero_os, ', ' ORDER BY criado_em_harvey DESC) INTO v_os FROM harvey_credito_os WHERE contact_id=ANY(v_ids);
  v_hcad := v_os IS NOT NULL
    OR EXISTS (SELECT 1 FROM harvey_preanalises WHERE contact_id=ANY(v_ids))
    OR EXISTS (SELECT 1 FROM harvey_holding_aportes WHERE contact_id=ANY(v_ids))
    OR EXISTS (SELECT 1 FROM crm_deals WHERE contact_id=ANY(v_ids) AND coalesce(custom_fields->>'harvey_cliente_id','')<>'')
    OR EXISTS (SELECT 1 FROM deal_activities a WHERE a.activity_type='pos_venda_anamnese' AND a.deal_id IN (SELECT id::text FROM crm_deals WHERE contact_id=ANY(v_ids)));
  v_hold := EXISTS (SELECT 1 FROM harvey_holding_aportes WHERE contact_id=ANY(v_ids) AND lower(coalesce(status,''))<>'cancelado');
  SELECT array_agg(id) INTO v_cards FROM consortium_cards cc WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph);
  v_cons := EXISTS (SELECT 1 FROM consortium_cards WHERE id=ANY(v_cards) AND coalesce(status,'')<>'cancelado' AND coalesce(produto_embracon,'')<>'auto');
  SELECT array_agg(t.id) INTO v_tit FROM ar_titulos t WHERE (lower(trim(t.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(t.customer_phone,''),'\D','','g'),9)=ANY(v_ph))
    AND NOT EXISTS (SELECT 1 FROM ar_reembolsos rr WHERE rr.titulo_id=t.id);
  v_a003 := EXISTS (SELECT 1 FROM ar_titulos WHERE id=ANY(v_tit) AND upper(product_code)='A003');
  v_atr := (SELECT count(*) FROM ar_parcelas p WHERE p.titulo_id=ANY(v_tit) AND p.data_pagamento IS NULL AND p.status<>'cancelado' AND p.data_vencimento<current_date)
         + (SELECT count(*) FROM consortium_installments i WHERE i.card_id=ANY(v_cards) AND i.data_pagamento IS NULL AND i.data_vencimento<current_date);
  IF v_hcad THEN v_mot := v_mot || 'Cadastro ativo'::text; END IF;
  IF v_os IS NOT NULL THEN v_mot := v_mot || v_os; END IF;
  IF v_hold THEN v_mot := v_mot || 'aporte holding'::text; END IF;
  IF v_cons THEN v_mot := v_mot || 'carta de consórcio'::text; END IF;
  IF v_a003 THEN v_mot := v_mot || 'comprou A003'::text; END IF;
  v_mot := v_mot || CASE WHEN v_atr=0 THEN '100% em dia' ELSE v_atr||' parcela(s) vencida(s)' END;
  IF v_hcad AND v_os IS NOT NULL AND (v_hold OR v_cons) AND v_atr=0 THEN v_selo:='A+'; v_rot:='Cliente Premium';
  ELSIF v_hcad AND v_os IS NOT NULL THEN v_selo:='A'; v_rot:='Cliente Ouro';
  ELSIF v_a003 THEN v_selo:='B'; v_rot:='Cliente B';
  ELSIF v_hcad THEN v_selo:='C'; v_rot:='Cliente C';
  ELSE v_selo:='D'; v_rot:='Cliente D'; END IF;
  RETURN jsonb_build_object('selo',v_selo,'rotulo',v_rot,'motivo',array_to_string(v_mot,' + '),
    'harvey_ativo',v_hcad,'tem_holding',v_hold,'tem_consorcio',v_cons,'em_dia',v_atr=0,'parcelas_vencidas',v_atr,'tem_os',v_os IS NOT NULL,'tem_a003',v_a003);
END $f$;
REVOKE ALL ON FUNCTION hc_private.cliente_selo(uuid[],text[],text[]) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION hc_private.cliente_360_extra(_contact_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    'documentos', coalesce((SELECT jsonb_agg(jsonb_build_object('id',cd.id,'nome',cd.nome_arquivo,'tipo',cd.tipo,'criado',cd.uploaded_at) ORDER BY cd.uploaded_at DESC)
      FROM consortium_documents cd JOIN consortium_cards cc ON cc.id=cd.card_id
      WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph)),'[]'::jsonb),
    'interacoes_90d', (SELECT count(*) FROM deal_activities a WHERE a.deal_id IN (SELECT id::text FROM crm_deals WHERE contact_id=ANY(v_ids)) AND a.created_at > now()-interval '90 days')
      + (SELECT count(*) FROM calls c WHERE c.contact_id=ANY(v_ids) AND c.created_at > now()-interval '90 days'),
    'selo', hc_private.cliente_selo(v_ids,v_em,v_ph),
    'pesos', (SELECT jsonb_agg(jsonb_build_object('fator',fator,'rotulo',rotulo,'peso',peso) ORDER BY ordem) FROM cliente_indice_pesos)
  ) INTO r;
  RETURN r;
END $function$;

DELETE FROM public.cliente_indice_pesos WHERE fator IN ('valor','produtos','engajamento');
INSERT INTO public.cliente_indice_pesos (fator, rotulo, peso, ordem) VALUES
 ('investimentos','Investimentos (holding e consórcio)',40,1),('adimplencia','Adimplência',25,2),('tempo','Tempo de relacionamento',20,3),('harvey','Cadastro ativo no HARVEY',15,4)
ON CONFLICT (fator) DO UPDATE SET rotulo=EXCLUDED.rotulo, peso=EXCLUDED.peso, ordem=EXCLUDED.ordem, updated_at=now();
