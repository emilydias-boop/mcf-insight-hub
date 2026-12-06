CREATE OR REPLACE FUNCTION hc_private.cadastro_status_registro(c public.harvey_cliente_cadastro)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$
  WITH params AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS hoje),
  fim AS (
    SELECT max((a->>'data_fim')::date) AS data_fim
    FROM params, jsonb_array_elements(c.assinaturas) a
    WHERE a->>'status'='ativa' AND nullif(a->>'data_fim','') IS NOT NULL
      AND (a->>'data_fim')::date >= (SELECT hoje FROM params)
  ),
  ult AS (
    SELECT max((a->>'data_fim')::date) AS data_fim
    FROM jsonb_array_elements(c.assinaturas) a
    WHERE nullif(a->>'data_fim','') IS NOT NULL
  )
  SELECT jsonb_build_object(
    'fonte','harvey', 'harvey_cliente_id', c.harvey_cliente_id,
    'ativo', NOT c.inativo AND (c.membro_vitalicio OR fim.data_fim IS NOT NULL),
    'inativo', c.inativo, 'inativado_em', c.inativado_em, 'motivo_inativo', c.motivo_inativo,
    'vitalicio', c.membro_vitalicio, 'data_fim', fim.data_fim,
    'dias_restantes', fim.data_fim - (SELECT hoje FROM params), 'expirada_em', ult.data_fim,
    'produto', (SELECT a->>'produto' FROM jsonb_array_elements(c.assinaturas) a
                WHERE a->>'status'='ativa' ORDER BY a->>'data_fim' DESC NULLS LAST LIMIT 1)
  )
  FROM fim, ult
$f$;

CREATE OR REPLACE FUNCTION hc_private.cadastro_status(v_ids uuid[])
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$
  SELECT hc_private.cadastro_status_registro(h)
  FROM harvey_cliente_cadastro h
  WHERE h.contact_id=ANY(v_ids)
  ORDER BY h.atualizado_em_harvey DESC NULLS LAST
  LIMIT 1
$f$;

CREATE OR REPLACE FUNCTION hc_private.cliente_selo(v_ids uuid[], v_em text[], v_ph text[], v_cad jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$
DECLARE
  v_os record; v_hcad boolean; v_vital boolean; v_cadtxt text; v_hold numeric; v_cons boolean;
  v_atr bigint; v_a003 boolean; v_tit uuid[]; v_cards uuid[]; v_compras text[]; v_resumo text;
  v_selo text; v_rot text; v_partes text[] := '{}'; v_inv text[] := '{}'; r record; v_falta text;
BEGIN
  SELECT o.numero_os, o.status INTO v_os
  FROM harvey_credito_os o
  WHERE o.contact_id=ANY(v_ids)
    OR (v_cad->>'harvey_cliente_id' IS NOT NULL AND o.harvey_cliente_id=v_cad->>'harvey_cliente_id')
  ORDER BY o.criado_em_harvey DESC NULLS LAST LIMIT 1;
  IF v_cad IS NOT NULL THEN
    v_hcad := coalesce((v_cad->>'ativo')::boolean,false);
    v_vital := v_hcad AND coalesce((v_cad->>'vitalicio')::boolean,false);
    v_cadtxt := CASE
      WHEN coalesce((v_cad->>'inativo')::boolean,false) THEN 'Cadastro inativo' || coalesce(' desde '||to_char((v_cad->>'inativado_em')::timestamptz AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY'),'')
      WHEN v_vital THEN 'Membro vitalício'
      WHEN v_hcad THEN 'Cadastro ativo (renova em '||(v_cad->>'dias_restantes')||' dias)'
      ELSE 'Cadastro expirado' || coalesce(' em '||to_char((v_cad->>'expirada_em')::date,'DD/MM/YYYY'),'') END;
  ELSE
    v_vital := false;
    v_hcad := v_os.numero_os IS NOT NULL
      OR EXISTS (SELECT 1 FROM harvey_preanalises WHERE contact_id=ANY(v_ids))
      OR EXISTS (SELECT 1 FROM harvey_holding_aportes WHERE contact_id=ANY(v_ids))
      OR EXISTS (SELECT 1 FROM crm_deals WHERE contact_id=ANY(v_ids) AND coalesce(custom_fields->>'harvey_cliente_id','')<>'')
      OR EXISTS (SELECT 1 FROM deal_activities a WHERE a.activity_type='pos_venda_anamnese' AND a.deal_id IN (SELECT id::text FROM crm_deals WHERE contact_id=ANY(v_ids)));
    v_cadtxt := CASE WHEN v_hcad THEN 'Cadastro ativo (regra provisória, sem status do HARVEY)' ELSE 'Sem cadastro no HARVEY' END;
  END IF;
  SELECT sum(a.valor) INTO v_hold FROM harvey_holding_aportes a
  WHERE (a.contact_id=ANY(v_ids) OR (v_cad->>'harvey_cliente_id' IS NOT NULL AND a.harvey_cliente_id=v_cad->>'harvey_cliente_id'))
    AND lower(coalesce(a.status,''))<>'cancelado';
  SELECT array_agg(cc.id) INTO v_cards FROM consortium_cards cc
  WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph);
  v_cons := EXISTS (SELECT 1 FROM consortium_cards WHERE id=ANY(v_cards) AND coalesce(status,'')<>'cancelado');
  SELECT array_agg(t.id) INTO v_tit FROM ar_titulos t
  WHERE (lower(trim(t.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(t.customer_phone,''),'\D','','g'),9)=ANY(v_ph))
    AND NOT EXISTS (SELECT 1 FROM ar_reembolsos rr WHERE rr.titulo_id=t.id);
  v_a003 := EXISTS (SELECT 1 FROM ar_titulos WHERE id=ANY(v_tit) AND upper(product_code)='A003');
  SELECT array_agg(texto ORDER BY ordem) INTO v_compras FROM (
    SELECT row_number() OVER (ORDER BY sale_date ASC NULLS LAST, id) ordem,
      coalesce(nullif(product_code,''), nullif(product_name,''), 'sem código') || ' em ' ||
      coalesce(to_char(sale_date AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY'), 'sem dado') ||
      CASE WHEN row_number() OVER (ORDER BY sale_date ASC NULLS LAST, id)=1 THEN ' (entrada)' ELSE '' END texto
    FROM ar_titulos WHERE id=ANY(v_tit)
  ) compras;
  v_atr := (SELECT count(*) FROM ar_parcelas p WHERE p.titulo_id=ANY(v_tit) AND p.data_pagamento IS NULL AND p.status<>'cancelado' AND p.data_vencimento<current_date)
         + (SELECT count(*) FROM consortium_installments i JOIN consortium_cards c ON c.id=i.card_id WHERE i.card_id=ANY(v_cards) AND coalesce(c.status,'')<>'cancelado' AND i.data_pagamento IS NULL AND i.data_vencimento<current_date);
  v_partes := v_partes || CASE WHEN cardinality(v_compras)>0 THEN 'Compras: '||array_to_string(v_compras,' · ') ELSE 'Sem compra registrada' END;
  v_resumo := CASE WHEN cardinality(v_compras)>5 THEN 'Compras: '||array_to_string(v_compras[cardinality(v_compras)-4:cardinality(v_compras)],' · ')||' · +'||(cardinality(v_compras)-5)||' anteriores' ELSE v_partes[1] END;
  v_partes := v_partes || v_cadtxt;
  v_partes := v_partes || CASE WHEN v_os.numero_os IS NOT NULL THEN v_os.numero_os||' em '||coalesce(v_os.status,'sem status') ELSE 'sem OS de crédito' END;
  FOR r IN SELECT CASE WHEN lower(coalesce(produto_embracon,''))='auto' THEN 'veículo' ELSE 'imóvel' END tb, sum(valor_credito) v, count(*) n
           FROM consortium_cards WHERE id=ANY(v_cards) AND coalesce(status,'')<>'cancelado' GROUP BY 1 ORDER BY 1 DESC LOOP
    v_inv := v_inv || ((CASE WHEN r.n>1 THEN r.n||' cartas de consórcio ' ELSE 'Carta de consórcio ' END)||r.tb||' '||hc_private.fmt_brl(coalesce(r.v,0)));
  END LOOP;
  IF v_hold IS NOT NULL THEN v_inv := v_inv || ('Holding '||hc_private.fmt_brl(v_hold)); END IF;
  v_partes := v_partes || CASE WHEN cardinality(v_inv)>0 THEN array_to_string(v_inv,' · ') ELSE 'sem investimento' END;
  v_partes := v_partes || CASE WHEN v_atr=0 THEN '100% em dia' ELSE v_atr||' parcela(s) vencida(s)' END;
  IF v_hcad AND (v_os.numero_os IS NOT NULL OR v_vital) AND (v_hold IS NOT NULL OR v_cons) AND v_atr=0 THEN
    v_selo:='A+'; v_rot:='Cliente Premium';
  ELSIF v_hcad AND (v_os.numero_os IS NOT NULL OR v_vital) THEN
    v_selo:='A'; v_rot:='Cliente Ouro';
    v_falta := 'Para Premium: ' || array_to_string(array_remove(ARRAY[
      CASE WHEN v_hold IS NULL AND NOT v_cons THEN 'falta investimento' END,
      CASE WHEN v_atr>0 THEN 'quitar '||v_atr||' parcela(s) vencida(s)' END], NULL), ' e ');
    v_partes := v_partes || v_falta;
  ELSIF v_a003 THEN v_selo:='B'; v_rot:='Cliente B';
  ELSIF v_hcad THEN v_selo:='C'; v_rot:='Cliente C';
  ELSE v_selo:='D'; v_rot:='Cliente D'; END IF;
  RETURN jsonb_build_object(
    'selo',v_selo,'rotulo',v_rot,'motivo',array_to_string(v_partes,' · '),'dica',array_to_string(v_partes,' · '),
    'dica_resumida',v_resumo||' · '||array_to_string(v_partes[2:cardinality(v_partes)],' · '),
    'harvey_ativo',v_hcad,'vitalicio',v_vital,'cadastro_fonte',CASE WHEN v_cad IS NULL THEN 'provisoria' ELSE 'harvey' END,
    'tem_holding',v_hold IS NOT NULL,'tem_consorcio',v_cons,'em_dia',v_atr=0,'parcelas_vencidas',v_atr,
    'tem_os',v_os.numero_os IS NOT NULL,'tem_a003',v_a003);
END
$f$;

CREATE OR REPLACE FUNCTION hc_private.cliente_selo(v_ids uuid[], v_em text[], v_ph text[])
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$ SELECT hc_private.cliente_selo(v_ids,v_em,v_ph,hc_private.cadastro_status(v_ids)) $f$;

CREATE OR REPLACE FUNCTION hc_private.renovacao_resumo(p_cad jsonb, p_a006_em timestamptz)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$
DECLARE
  v_ativo boolean := coalesce((p_cad->>'ativo')::boolean,false);
  v_inativo boolean := coalesce((p_cad->>'inativo')::boolean,false);
  v_vital boolean := coalesce((p_cad->>'vitalicio')::boolean,false);
  v_dias integer := nullif(p_cad->>'dias_restantes','')::integer;
  v_expirada date := nullif(p_cad->>'expirada_em','')::date;
  v_inativado timestamptz := nullif(p_cad->>'inativado_em','')::timestamptz;
  v_base boolean; v_situacao text; v_caso text; v_ref date;
BEGIN
  v_base := p_cad IS NOT NULL AND NOT (v_ativo AND (v_vital OR coalesce(v_dias,1000000)>90));
  v_situacao := CASE WHEN p_cad IS NULL THEN NULL WHEN v_inativo THEN 'inativo' WHEN v_ativo THEN 'vence_90' ELSE 'expirado' END;
  IF NOT v_base THEN
    v_caso := 'nao_elegivel';
  ELSIF p_a006_em IS NULL THEN
    v_caso := 'nunca_comprou';
  ELSIF NOT v_ativo THEN
    v_ref := coalesce(v_expirada,(v_inativado AT TIME ZONE 'America/Sao_Paulo')::date);
    IF v_ref IS NOT NULL AND (p_a006_em AT TIME ZONE 'America/Sao_Paulo')::date > v_ref THEN
      v_caso := 'inconsistencia';
    ELSE
      v_caso := 'renovou_e_expirou';
    END IF;
  ELSE
    v_caso := 'renovacao_anterior';
  END IF;
  RETURN jsonb_build_object(
    'ativo',v_ativo,'inativo',v_inativo,'vitalicio',v_vital,'elegivel',v_base AND v_caso<>'inconsistencia',
    'inconsistencia',v_caso='inconsistencia','situacao',v_situacao,'caso',v_caso,
    'a006_em',p_a006_em,'expirada_em',v_expirada,'dias_restantes',v_dias);
END
$f$;

CREATE OR REPLACE FUNCTION hc_private.cliente_renovacao(v_ids uuid[], v_em text[], v_ph text[])
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$
DECLARE v_cad jsonb; v_a006 timestamptz;
BEGIN
  v_cad := hc_private.cadastro_status(v_ids);
  IF v_cad IS NULL THEN RETURN NULL; END IF;
  SELECT max(t.sale_date) INTO v_a006 FROM ar_titulos t
  WHERE (lower(trim(t.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(t.customer_phone,''),'\D','','g'),9)=ANY(v_ph))
    AND (upper(t.product_code)='A006' OR t.product_name ILIKE '%Renovação Parceiro MCF%')
    AND NOT EXISTS (SELECT 1 FROM ar_reembolsos rr WHERE rr.titulo_id=t.id);
  RETURN hc_private.renovacao_resumo(v_cad,v_a006);
END
$f$;

CREATE OR REPLACE FUNCTION hc_private.cliente_360_extra(_contact_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $f$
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
    'cadastro', hc_private.cadastro_status(v_ids),
    'renovacao', hc_private.cliente_renovacao(v_ids,v_em,v_ph),
    'cartas', hc_private.cliente_cartas(v_em,v_ph),
    'pesos', (SELECT jsonb_agg(jsonb_build_object('fator',fator,'rotulo',rotulo,'peso',peso) ORDER BY ordem) FROM cliente_indice_pesos)
  ) INTO r;
  RETURN r;
END
$f$;

CREATE OR REPLACE FUNCTION hc_private.renovacao_oportunidades_lista()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $f$
DECLARE
  r record; v_cad jsonb; v_resumo jsonb; v_selo jsonb; v_ids uuid[]; v_em text[]; v_ph text[];
  v_a006 timestamptz; v_produtos text; v_pv uuid; v_gerente text; v_os_num text; v_os_status text;
  v_os_andamento boolean; v_tem_os boolean; v_out jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador') OR has_role(auth.uid(),'financeiro')) THEN
    RAISE EXCEPTION 'sem_permissao: Você não tem acesso às oportunidades de renovação.' USING ERRCODE='42501';
  END IF;
  FOR r IN
    SELECT h.*, h AS cadastro_registro, c.name AS crm_nome, c.email AS crm_email, c.phone AS crm_telefone
    FROM harvey_cliente_cadastro h LEFT JOIN crm_contacts c ON c.id=h.contact_id
  LOOP
    v_cad := hc_private.cadastro_status_registro(r.cadastro_registro);
    IF coalesce((v_cad->>'ativo')::boolean,false)
       AND (coalesce((v_cad->>'vitalicio')::boolean,false) OR coalesce(nullif(v_cad->>'dias_restantes','')::integer,1000000)>90) THEN
      CONTINUE;
    END IF;
    IF r.contact_id IS NOT NULL THEN
      SELECT i.contact_ids,i.emails,i.phones INTO v_ids,v_em,v_ph FROM _c360_ident(r.contact_id) i;
    ELSE
      v_ids := '{}'::uuid[]; v_em := '{}'::text[]; v_ph := '{}'::text[];
    END IF;
    v_em := ARRAY(SELECT DISTINCT lower(trim(u.x)) FROM unnest(coalesce(v_em,'{}'::text[]) || ARRAY[r.email]) u(x) WHERE nullif(trim(u.x),'') IS NOT NULL);
    v_ph := ARRAY(SELECT DISTINCT right(regexp_replace(u.x,'\D','','g'),9) FROM unnest(coalesce(v_ph,'{}'::text[]) || ARRAY[r.telefone]) u(x) WHERE length(regexp_replace(u.x,'\D','','g'))>=9);
    SELECT max(t.sale_date) FILTER (WHERE upper(t.product_code)='A006' OR t.product_name ILIKE '%Renovação Parceiro MCF%'),
      string_agg(coalesce(nullif(t.product_code,''),nullif(t.product_name,''),'sem código')||' em '||coalesce(to_char(t.sale_date AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY'),'sem dado'),' · ' ORDER BY t.sale_date,t.id)
      INTO v_a006,v_produtos
    FROM ar_titulos t
    WHERE (lower(trim(t.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(t.customer_phone,''),'\D','','g'),9)=ANY(v_ph))
      AND NOT EXISTS (SELECT 1 FROM ar_reembolsos rr WHERE rr.titulo_id=t.id);
    v_resumo := hc_private.renovacao_resumo(v_cad,v_a006);
    IF NOT coalesce((v_resumo->>'elegivel')::boolean,false) AND NOT coalesce((v_resumo->>'inconsistencia')::boolean,false) THEN CONTINUE; END IF;
    v_selo := hc_private.cliente_selo(v_ids,v_em,v_ph,v_cad);
    SELECT d.id,p.full_name INTO v_pv,v_gerente FROM crm_deals d LEFT JOIN profiles p ON p.id=d.owner_profile_id
    WHERE d.contact_id=ANY(v_ids) AND d.origin_id='b05a0000-0000-4000-8000-000000000002' AND NOT coalesce(d.is_archived,false)
    ORDER BY d.created_at DESC LIMIT 1;
    SELECT o.numero_os,o.status INTO v_os_num,v_os_status FROM harvey_credito_os o
    WHERE o.contact_id=ANY(v_ids) OR o.harvey_cliente_id=r.harvey_cliente_id::text
    ORDER BY o.criado_em_harvey DESC NULLS LAST LIMIT 1;
    v_tem_os := v_os_num IS NOT NULL;
    v_os_andamento := EXISTS (SELECT 1 FROM harvey_credito_os o
      WHERE (o.contact_id=ANY(v_ids) OR o.harvey_cliente_id=r.harvey_cliente_id::text)
        AND o.status IN ('ficha_pendente','documentos_pendentes','docs_aprovados','em_analise','revisao_solicitada','aprovado'));
    v_out := v_out || jsonb_build_array(jsonb_build_object(
      'cadastro_id',r.id,'contact_id',r.contact_id,'nome',coalesce(r.crm_nome,r.nome_cliente),
      'telefone',coalesce(r.crm_telefone,r.telefone),'email',coalesce(r.crm_email,r.email),
      'selo',v_selo->>'selo','rotulo_selo',v_selo->>'rotulo','dica_selo',v_selo->>'dica',
      'produtos',v_produtos,'data_expiracao',v_resumo->>'expirada_em','dias_restantes',nullif(v_resumo->>'dias_restantes','')::integer,
      'situacao',v_resumo->>'situacao','a006_caso',v_resumo->>'caso','a006_em',v_resumo->>'a006_em',
      'elegivel',(v_resumo->>'elegivel')::boolean,'inconsistencia',(v_resumo->>'inconsistencia')::boolean,
      'gerente',v_gerente,'pos_venda_deal_id',v_pv,'tem_os',v_tem_os,'status_os',v_os_status,
      'os_andamento',v_os_andamento,'tem_investimento',coalesce((v_selo->>'tem_holding')::boolean,false) OR coalesce((v_selo->>'tem_consorcio')::boolean,false),
      'prioridade',(CASE WHEN v_os_andamento THEN 0 ELSE 100 END)+(CASE v_selo->>'selo' WHEN 'A+' THEN 0 WHEN 'A' THEN 10 ELSE 20 END)
    ));
  END LOOP;
  RETURN v_out;
END
$f$;

CREATE OR REPLACE FUNCTION public.renovacao_oportunidades_lista()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = public
AS $f$ SELECT hc_private.renovacao_oportunidades_lista() $f$;

CREATE OR REPLACE FUNCTION pv_private.pos_venda_encaminhar_bu(p_deal_id uuid, p_bu text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid := auth.uid(); v_deal crm_deals%ROWTYPE; v_contact crm_contacts%ROWTYPE;
  v_origin uuid; v_stage uuid; v_dest uuid; v_criado boolean := false;
  v_email text; v_fone text; v_rotulo text; v_tag text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sem permissão para encaminhar cliente' USING ERRCODE='42501'; END IF;
  IF p_bu='renovacao' THEN
    IF NOT (has_role(v_uid,'admin') OR has_role(v_uid,'manager') OR has_role(v_uid,'coordenador') OR has_role(v_uid,'financeiro') OR has_role(v_uid,'gerente_relacionamento')) THEN
      RAISE EXCEPTION 'Sem permissão para encaminhar cliente para Renovação' USING ERRCODE='42501';
    END IF;
  ELSIF NOT (has_role(v_uid,'gerente_relacionamento') OR has_role(v_uid,'admin')) THEN
    RAISE EXCEPTION 'Sem permissão para encaminhar cliente para outra BU' USING ERRCODE='42501';
  END IF;
  IF p_bu NOT IN ('consorcio','solar','credito','renovacao') THEN RAISE EXCEPTION 'BU de destino inválida: %',p_bu; END IF;
  v_rotulo := CASE p_bu WHEN 'consorcio' THEN 'Consórcio' WHEN 'solar' THEN 'War Room' WHEN 'credito' THEN 'Crédito' ELSE 'Renovação' END;
  v_tag := 'Encaminhado: '||v_rotulo;
  SELECT * INTO v_deal FROM crm_deals WHERE id=p_deal_id;
  IF NOT FOUND OR v_deal.origin_id IS DISTINCT FROM 'b05a0000-0000-4000-8000-000000000002'::uuid THEN RAISE EXCEPTION 'Negócio não pertence ao Pós-venda'; END IF;
  IF p_bu='renovacao' THEN
    v_origin := 'c17b6926-65b7-4be3-b273-ab2b3964603d'::uuid;
  ELSE
    SELECT entity_id INTO v_origin FROM bu_origin_mapping WHERE bu=p_bu AND entity_type='origin' AND is_default IS TRUE LIMIT 1;
  END IF;
  IF v_origin IS NULL THEN RAISE EXCEPTION 'Funil padrão da BU % não encontrado',p_bu; END IF;
  IF v_deal.contact_id IS NOT NULL THEN SELECT * INTO v_contact FROM crm_contacts WHERE id=v_deal.contact_id; END IF;
  v_email := nullif(lower(trim(v_contact.email)),'');
  v_fone := nullif(right(regexp_replace(coalesce(v_contact.phone,''),'\D','','g'),9),'');
  IF length(coalesce(v_fone,''))<9 THEN v_fone:=NULL; END IF;
  SELECT d.id INTO v_dest FROM crm_deals d LEFT JOIN crm_contacts c ON c.id=d.contact_id
  WHERE d.origin_id=v_origin AND coalesce(d.is_archived,false)=false AND d.merged_into_deal_id IS NULL
    AND ((v_deal.contact_id IS NOT NULL AND d.contact_id=v_deal.contact_id)
      OR (v_email IS NOT NULL AND lower(trim(c.email))=v_email)
      OR (v_fone IS NOT NULL AND right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9)=v_fone))
  ORDER BY d.created_at DESC LIMIT 1;
  IF v_dest IS NULL THEN
    SELECT id INTO v_stage FROM crm_stages WHERE origin_id=v_origin AND coalesce(is_active,true) AND upper(stage_name)='ENCAMINHADO GR' LIMIT 1;
    IF v_stage IS NULL THEN SELECT id INTO v_stage FROM crm_stages WHERE origin_id=v_origin AND coalesce(is_active,true) ORDER BY stage_order LIMIT 1; END IF;
    INSERT INTO crm_deals (clint_id,name,contact_id,origin_id,stage_id,data_source,tags,replicated_from_deal_id,replicated_at,cpf)
    VALUES ('pos-venda-enc-'||gen_random_uuid(),v_deal.name,v_deal.contact_id,v_origin,v_stage,'pos_venda_encaminhamento',ARRAY['Encaminhado pelo Pós-venda'],v_deal.id,now(),v_deal.cpf)
    RETURNING id INTO v_dest;
    v_criado := true;
  END IF;
  UPDATE crm_deals SET tags=array_append(coalesce(tags,'{}'),v_tag) WHERE id=v_deal.id AND NOT (v_tag=ANY(coalesce(tags,'{}')));
  INSERT INTO deal_activities (deal_id,activity_type,description,user_id,metadata)
  VALUES (v_deal.id::text,'encaminhamento_bu','Encaminhado para '||v_rotulo||' pelo Pós-venda',v_uid,jsonb_build_object('tipo','encaminhamento_bu','bu',p_bu,'deal_destino_id',v_dest,'cartao_criado',v_criado));
  INSERT INTO crm_cliente_timeline (contact_id,deal_id,evento,origin_de,origin_para,deal_destino_id,nota,actor_id,metadata)
  VALUES (v_deal.contact_id,v_deal.id,'encaminhamento_bu',v_deal.origin_id,v_origin,v_dest,'Encaminhado para '||v_rotulo,v_uid,jsonb_build_object('bu',p_bu,'cartao_criado',v_criado));
  RETURN v_dest;
END
$f$;

REVOKE ALL ON FUNCTION hc_private.cadastro_status_registro(public.harvey_cliente_cadastro) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION hc_private.cliente_selo(uuid[],text[],text[],jsonb) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION hc_private.renovacao_resumo(jsonb,timestamptz) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION hc_private.cliente_renovacao(uuid[],text[],text[]) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION hc_private.renovacao_oportunidades_lista() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.renovacao_oportunidades_lista() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION hc_private.cadastro_status_registro(public.harvey_cliente_cadastro) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.cliente_selo(uuid[],text[],text[],jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.renovacao_resumo(jsonb,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.cliente_renovacao(uuid[],text[],text[]) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.renovacao_oportunidades_lista() TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.renovacao_oportunidades_lista() TO authenticated,service_role;

DO $test$
DECLARE v jsonb; v_lista jsonb;
BEGIN
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub','a15cb111-8831-4146-892a-d61ca674628a',true);
  v := public.cliente_360_extra('85a790bf-0074-4792-afc4-36985be66a28');
  IF v->'selo'->>'selo' IS DISTINCT FROM 'A' THEN RAISE EXCEPTION 'Teste Daniel: selo inesperado: %',v->'selo'; END IF;
  IF v->'cadastro'->>'dias_restantes' IS DISTINCT FROM '265' THEN RAISE EXCEPTION 'Teste Daniel: cadastro inesperado: %',v->'cadastro'; END IF;
  IF NOT coalesce((v->'selo'->>'tem_consorcio')::boolean,false) THEN RAISE EXCEPTION 'Teste Daniel: consórcio não reconhecido'; END IF;
  IF v->'selo'->>'dica' NOT ILIKE '%Membro%' AND v->'selo'->>'dica' NOT ILIKE '%renova em 265 dias%' THEN RAISE EXCEPTION 'Teste Daniel: dica ausente'; END IF;
  v_lista := public.renovacao_oportunidades_lista();
  IF jsonb_typeof(v_lista) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Lista de renovação não retornou array'; END IF;
  RESET ROLE;
END
$test$;