
CREATE TABLE public.harvey_cliente_cadastro (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  harvey_cliente_id text NOT NULL UNIQUE,
  contact_id uuid, casamento_via text, vinculado_por uuid, vinculado_em timestamptz,
  cpf text, email text, telefone text, nome_cliente text,
  inativo boolean NOT NULL DEFAULT false, inativado_em timestamptz, motivo_inativo text,
  membro_vitalicio boolean NOT NULL DEFAULT false,
  assinaturas jsonb NOT NULL DEFAULT '[]'::jsonb,
  atualizado_em_harvey timestamptz, enviado_em timestamptz,
  recebido_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX harvey_cliente_cadastro_contact_idx ON public.harvey_cliente_cadastro(contact_id);
GRANT SELECT ON public.harvey_cliente_cadastro TO authenticated;
GRANT ALL ON public.harvey_cliente_cadastro TO service_role;
ALTER TABLE public.harvey_cliente_cadastro ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura crédito" ON public.harvey_cliente_cadastro FOR SELECT TO authenticated USING (hc_private.pode_ler_credito());

CREATE OR REPLACE FUNCTION hc_private.processar_cadastro(_recebido_id uuid, _item jsonb)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public' AS $f$
DECLARE
  _cli jsonb := coalesce(_item->'cliente','{}'::jsonb); _c jsonb := _item->'cadastro'; _m jsonb;
  _hid text := nullif(trim(_cli->>'harvey_cliente_id'),'');
  _cpf text := nullif(regexp_replace(coalesce(_cli->>'cpf',''),'\D','','g'),'');
  _em text := lower(nullif(trim(_cli->>'email'),''));
  _novo timestamptz := (_c->>'atualizado_em')::timestamptz;
BEGIN
  IF _hid IS NULL THEN RAISE EXCEPTION 'cliente.harvey_cliente_id ausente'; END IF;
  IF _c IS NULL OR jsonb_typeof(_c)<>'object' THEN RAISE EXCEPTION 'bloco cadastro ausente'; END IF;
  IF _c ? 'assinaturas' AND jsonb_typeof(_c->'assinaturas')<>'array' THEN RAISE EXCEPTION 'cadastro.assinaturas deve ser lista'; END IF;
  _m := hc_private.casar_contato(_cpf, _hid, _em);
  INSERT INTO harvey_cliente_cadastro AS t (harvey_cliente_id, contact_id, casamento_via, cpf, email, telefone, nome_cliente,
    inativo, inativado_em, motivo_inativo, membro_vitalicio, assinaturas, atualizado_em_harvey, enviado_em)
  VALUES (_hid, (_m->>'contact_id')::uuid, CASE WHEN _m ? 'contact_id' THEN _m->>'via' END, _cpf, _em, _cli->>'telefone', _cli->>'nome',
    coalesce((_c->>'inativo')::boolean,false), (_c->>'inativado_em')::timestamptz, _c->>'motivo_inativo',
    coalesce((_c->>'membro_vitalicio')::boolean,false), coalesce(_c->'assinaturas','[]'::jsonb), _novo, (_item->>'enviado_em')::timestamptz)
  ON CONFLICT (harvey_cliente_id) DO UPDATE SET
    contact_id = coalesce(t.contact_id, EXCLUDED.contact_id), casamento_via = coalesce(t.casamento_via, EXCLUDED.casamento_via),
    cpf = coalesce(EXCLUDED.cpf, t.cpf), email = coalesce(EXCLUDED.email, t.email), telefone = coalesce(EXCLUDED.telefone, t.telefone), nome_cliente = coalesce(EXCLUDED.nome_cliente, t.nome_cliente),
    inativo = EXCLUDED.inativo, inativado_em = EXCLUDED.inativado_em, motivo_inativo = EXCLUDED.motivo_inativo,
    membro_vitalicio = EXCLUDED.membro_vitalicio, assinaturas = EXCLUDED.assinaturas,
    atualizado_em_harvey = EXCLUDED.atualizado_em_harvey, enviado_em = EXCLUDED.enviado_em, recebido_em = now(), updated_at = now()
  WHERE t.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey >= t.atualizado_em_harvey;
  IF NOT EXISTS (SELECT 1 FROM harvey_cliente_cadastro WHERE harvey_cliente_id=_hid AND contact_id IS NOT NULL) THEN
    PERFORM hc_private.registrar_pendencia(_recebido_id, 'cadastro', _hid, NULL, _cli, _cpf, _m);
    RETURN jsonb_build_object('status','pendente');
  END IF;
  UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now() WHERE tipo_registro='cadastro' AND registro_id=_hid AND status='aberta';
  RETURN jsonb_build_object('status','ok');
END $f$;
REVOKE ALL ON FUNCTION hc_private.processar_cadastro(uuid,jsonb) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.harvey_credito_receber(_tipo text, _item jsonb, _assinatura_ok boolean DEFAULT true)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE _id uuid; _r jsonb;
BEGIN
  INSERT INTO harvey_sync_recebidos (tipo, payload, assinatura_ok, status) VALUES (_tipo, _item, _assinatura_ok, 'pendente') RETURNING id INTO _id;
  IF NOT _assinatura_ok THEN
    UPDATE harvey_sync_recebidos SET status='erro', erro='assinatura inválida', processado_em=now() WHERE id=_id;
    RETURN jsonb_build_object('id',_id,'status','erro','erro','assinatura inválida');
  END IF;
  BEGIN
    IF _tipo = 'cliente.cadastro.v1' THEN _r := hc_private.processar_cadastro(_id, _item);
    ELSE _r := hc_private.processar(_id, _tipo, _item); END IF;
  EXCEPTION WHEN OTHERS THEN
    UPDATE harvey_sync_recebidos SET status='erro', erro=SQLERRM, processado_em=now() WHERE id=_id;
    RETURN jsonb_build_object('id',_id,'status','erro','erro',SQLERRM);
  END;
  UPDATE harvey_sync_recebidos SET status=_r->>'status', processado_em=now() WHERE id=_id;
  RETURN _r || jsonb_build_object('id',_id);
END $function$;

CREATE OR REPLACE FUNCTION hc_private.aplicar_contato(_p harvey_sync_pendencias, _contact uuid, _via text, _por uuid)
 RETURNS integer LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE _n int := 0; _k int;
BEGIN
  UPDATE harvey_credito_os SET contact_id=_contact, casamento_via=_via, vinculado_por=_por, vinculado_em=CASE WHEN _por IS NOT NULL THEN now() END, updated_at=now()
   WHERE contact_id IS NULL AND (harvey_os_id = CASE WHEN _p.tipo_registro='os' THEN _p.registro_id END OR (_p.harvey_cliente_id IS NOT NULL AND harvey_cliente_id=_p.harvey_cliente_id));
  GET DIAGNOSTICS _k = ROW_COUNT; _n := _n + _k;
  UPDATE harvey_preanalises SET contact_id=_contact, casamento_via=_via, vinculado_por=_por, vinculado_em=CASE WHEN _por IS NOT NULL THEN now() END, updated_at=now()
   WHERE contact_id IS NULL AND (harvey_preanalise_id = CASE WHEN _p.tipo_registro='preanalise' THEN _p.registro_id END OR (_p.harvey_cliente_id IS NOT NULL AND harvey_cliente_id=_p.harvey_cliente_id));
  GET DIAGNOSTICS _k = ROW_COUNT; _n := _n + _k;
  UPDATE harvey_holding_aportes SET contact_id=_contact, casamento_via=_via, vinculado_por=_por, vinculado_em=CASE WHEN _por IS NOT NULL THEN now() END, updated_at=now()
   WHERE contact_id IS NULL AND (harvey_aporte_id = CASE WHEN _p.tipo_registro='aporte' THEN _p.registro_id END OR (_p.harvey_cliente_id IS NOT NULL AND harvey_cliente_id=_p.harvey_cliente_id));
  GET DIAGNOSTICS _k = ROW_COUNT; _n := _n + _k;
  UPDATE harvey_cliente_cadastro SET contact_id=_contact, casamento_via=_via, vinculado_por=_por, vinculado_em=CASE WHEN _por IS NOT NULL THEN now() END, updated_at=now()
   WHERE contact_id IS NULL AND harvey_cliente_id = coalesce(_p.harvey_cliente_id, CASE WHEN _p.tipo_registro='cadastro' THEN _p.registro_id END);
  GET DIAGNOSTICS _k = ROW_COUNT; _n := _n + _k;
  UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now(), contato_vinculado=_contact, vinculado_por=_por,
    vinculado_em=CASE WHEN _por IS NOT NULL THEN now() END, vinculo_modo=_via
   WHERE status='aberta' AND (id=_p.id OR (_p.harvey_cliente_id IS NOT NULL AND harvey_cliente_id=_p.harvey_cliente_id));
  RETURN _n;
END $function$;

-- Status do cadastro calculado na leitura (hoje em São Paulo), nunca gravado fixo.
CREATE OR REPLACE FUNCTION hc_private.cadastro_status(v_ids uuid[])
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c record; v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; v_fim date; v_ult date;
BEGIN
  SELECT * INTO c FROM harvey_cliente_cadastro WHERE contact_id=ANY(v_ids) ORDER BY atualizado_em_harvey DESC NULLS LAST LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT max((a->>'data_fim')::date) INTO v_fim FROM jsonb_array_elements(c.assinaturas) a
   WHERE a->>'status'='ativa' AND nullif(a->>'data_fim','') IS NOT NULL AND (a->>'data_fim')::date >= v_hoje;
  SELECT max((a->>'data_fim')::date) INTO v_ult FROM jsonb_array_elements(c.assinaturas) a WHERE nullif(a->>'data_fim','') IS NOT NULL;
  RETURN jsonb_build_object('fonte','harvey',
    'ativo', NOT c.inativo AND (c.membro_vitalicio OR v_fim IS NOT NULL),
    'inativo', c.inativo, 'inativado_em', c.inativado_em, 'motivo_inativo', c.motivo_inativo,
    'vitalicio', c.membro_vitalicio, 'data_fim', v_fim, 'dias_restantes', v_fim - v_hoje, 'expirada_em', v_ult,
    'produto', (SELECT a->>'produto' FROM jsonb_array_elements(c.assinaturas) a WHERE a->>'status'='ativa' ORDER BY a->>'data_fim' DESC NULLS LAST LIMIT 1));
END $f$;
REVOKE ALL ON FUNCTION hc_private.cadastro_status(uuid[]) FROM public, anon, authenticated;

-- Cartas de consórcio do cliente (tabela da BU Consórcio), com tipo do bem e dados de cancelamento.
CREATE OR REPLACE FUNCTION hc_private.cliente_cartas(v_em text[], v_ph text[])
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',cc.id,'grupo',cc.grupo,'cota',cc.cota,'valor_credito',cc.valor_credito,'status',cc.status,
    'tipo_bem', CASE WHEN lower(coalesce(cc.produto_embracon,''))='auto' THEN 'veiculo' ELSE 'imovel' END,
    'cancelada', cc.status='cancelado',
    'cancelada_em', CASE WHEN cc.status='cancelado' THEN (SELECT max(l.created_at) FROM consortium_card_activity_log l WHERE l.card_id=cc.id AND l.event_type='card_status_changed' AND l.after_value::text ILIKE '%cancel%') END,
    'motivo_cancelamento', CASE WHEN cc.status='cancelado' THEN (SELECT l.description FROM consortium_card_activity_log l WHERE l.card_id=cc.id AND l.event_type='card_status_changed' AND l.after_value::text ILIKE '%cancel%' ORDER BY l.created_at DESC LIMIT 1) END,
    'data_contratacao',cc.data_contratacao) ORDER BY cc.data_contratacao), '[]'::jsonb)
  FROM consortium_cards cc WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph);
$f$;
REVOKE ALL ON FUNCTION hc_private.cliente_cartas(text[],text[]) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION hc_private.fmt_brl(v numeric) RETURNS text LANGUAGE sql IMMUTABLE AS $f$
  SELECT 'R$ ' || CASE WHEN v >= 1000 AND round(v) % 1000 = 0 THEN replace(to_char(round(v)/1000,'FM999,999,990'),',','.') || ' mil'
                       ELSE replace(to_char(round(v),'FM999,999,999,990'),',','.') END $f$;

CREATE OR REPLACE FUNCTION hc_private.cliente_selo(v_ids uuid[], v_em text[], v_ph text[])
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_os record; v_cad jsonb; v_hcad boolean; v_cadtxt text; v_hold numeric; v_cons boolean; v_atr bigint; v_a003 boolean; v_tit uuid[]; v_cards uuid[];
  v_compra record; v_selo text; v_rot text; v_partes text[] := '{}'; v_inv text[] := '{}'; r record; v_falta text;
BEGIN
  SELECT numero_os, status INTO v_os FROM harvey_credito_os WHERE contact_id=ANY(v_ids) ORDER BY criado_em_harvey DESC NULLS LAST LIMIT 1;
  v_cad := hc_private.cadastro_status(v_ids);
  IF v_cad IS NOT NULL THEN
    v_hcad := (v_cad->>'ativo')::boolean;
    v_cadtxt := CASE WHEN (v_cad->>'inativo')::boolean THEN 'Cadastro inativo' || coalesce(' desde '||to_char((v_cad->>'inativado_em')::timestamptz AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY'),'')
      WHEN (v_cad->>'vitalicio')::boolean THEN 'Cadastro vitalício'
      WHEN v_hcad THEN 'Cadastro ativo (renova em '||(v_cad->>'dias_restantes')||' dias)'
      ELSE 'Cadastro expirado' || coalesce(' em '||to_char((v_cad->>'expirada_em')::date,'DD/MM/YYYY'),'') END;
  ELSE
    v_hcad := v_os.numero_os IS NOT NULL
      OR EXISTS (SELECT 1 FROM harvey_preanalises WHERE contact_id=ANY(v_ids))
      OR EXISTS (SELECT 1 FROM harvey_holding_aportes WHERE contact_id=ANY(v_ids))
      OR EXISTS (SELECT 1 FROM crm_deals WHERE contact_id=ANY(v_ids) AND coalesce(custom_fields->>'harvey_cliente_id','')<>'')
      OR EXISTS (SELECT 1 FROM deal_activities a WHERE a.activity_type='pos_venda_anamnese' AND a.deal_id IN (SELECT id::text FROM crm_deals WHERE contact_id=ANY(v_ids)));
    v_cadtxt := CASE WHEN v_hcad THEN 'Cadastro ativo (regra provisória, sem status do HARVEY)' ELSE 'Sem cadastro no HARVEY' END;
  END IF;
  SELECT sum(valor) INTO v_hold FROM harvey_holding_aportes WHERE contact_id=ANY(v_ids) AND lower(coalesce(status,''))<>'cancelado';
  SELECT array_agg(id) INTO v_cards FROM consortium_cards cc WHERE lower(trim(cc.email))=ANY(v_em) OR right(regexp_replace(coalesce(cc.telefone,''),'\D','','g'),9)=ANY(v_ph);
  v_cons := EXISTS (SELECT 1 FROM consortium_cards WHERE id=ANY(v_cards) AND coalesce(status,'')<>'cancelado');
  SELECT array_agg(t.id) INTO v_tit FROM ar_titulos t WHERE (lower(trim(t.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(t.customer_phone,''),'\D','','g'),9)=ANY(v_ph))
    AND NOT EXISTS (SELECT 1 FROM ar_reembolsos rr WHERE rr.titulo_id=t.id);
  v_a003 := EXISTS (SELECT 1 FROM ar_titulos WHERE id=ANY(v_tit) AND upper(product_code)='A003');
  SELECT product_code, product_name, sale_date INTO v_compra FROM ar_titulos WHERE id=ANY(v_tit)
    ORDER BY (upper(coalesce(product_code,'')) ~ '^A00[1-9]$') DESC, sale_date DESC NULLS LAST LIMIT 1;
  v_atr := (SELECT count(*) FROM ar_parcelas p WHERE p.titulo_id=ANY(v_tit) AND p.data_pagamento IS NULL AND p.status<>'cancelado' AND p.data_vencimento<current_date)
         + (SELECT count(*) FROM consortium_installments i JOIN consortium_cards c ON c.id=i.card_id WHERE i.card_id=ANY(v_cards) AND coalesce(c.status,'')<>'cancelado' AND i.data_pagamento IS NULL AND i.data_vencimento<current_date);

  v_partes := v_partes || CASE WHEN v_compra.sale_date IS NOT NULL OR v_compra.product_code IS NOT NULL
    THEN 'Comprou '||coalesce(v_compra.product_code, v_compra.product_name, 'produto')||CASE WHEN v_compra.product_code IS NOT NULL AND v_compra.product_name IS NOT NULL THEN ' ('||v_compra.product_name||')' ELSE '' END
         ||coalesce(' em '||to_char(v_compra.sale_date,'DD/MM/YYYY'),'') ELSE 'Sem compra registrada' END;
  v_partes := v_partes || v_cadtxt;
  v_partes := v_partes || CASE WHEN v_os.numero_os IS NOT NULL THEN v_os.numero_os||' em '||coalesce(v_os.status,'sem status') ELSE 'sem OS de crédito' END;
  FOR r IN SELECT CASE WHEN lower(coalesce(produto_embracon,''))='auto' THEN 'veículo' ELSE 'imóvel' END tb, sum(valor_credito) v, count(*) n
           FROM consortium_cards WHERE id=ANY(v_cards) AND coalesce(status,'')<>'cancelado' GROUP BY 1 ORDER BY 1 DESC LOOP
    v_inv := v_inv || ((CASE WHEN r.n>1 THEN r.n||' cartas de consórcio ' ELSE 'Carta de consórcio ' END)||r.tb||' '||hc_private.fmt_brl(coalesce(r.v,0)));
  END LOOP;
  IF v_hold IS NOT NULL THEN v_inv := v_inv || ('Holding '||hc_private.fmt_brl(v_hold)); END IF;
  v_partes := v_partes || CASE WHEN cardinality(v_inv)>0 THEN array_to_string(v_inv,' · ') ELSE 'sem investimento' END;
  v_partes := v_partes || CASE WHEN v_atr=0 THEN '100% em dia' ELSE v_atr||' parcela(s) vencida(s)' END;

  IF v_hcad AND v_os.numero_os IS NOT NULL AND (v_hold IS NOT NULL OR v_cons) AND v_atr=0 THEN v_selo:='A+'; v_rot:='Cliente Premium';
  ELSIF v_hcad AND v_os.numero_os IS NOT NULL THEN v_selo:='A'; v_rot:='Cliente Ouro';
    v_falta := 'Para Premium: ' || array_to_string(array_remove(ARRAY[
      CASE WHEN v_hold IS NULL AND NOT v_cons THEN 'falta investimento' END,
      CASE WHEN v_atr>0 THEN 'quitar '||v_atr||' parcela(s) vencida(s)' END], NULL), ' e ');
    v_partes := v_partes || v_falta;
  ELSIF v_a003 THEN v_selo:='B'; v_rot:='Cliente B';
  ELSIF v_hcad THEN v_selo:='C'; v_rot:='Cliente C';
  ELSE v_selo:='D'; v_rot:='Cliente D'; END IF;
  RETURN jsonb_build_object('selo',v_selo,'rotulo',v_rot,'motivo',array_to_string(v_partes,' · '),'dica',array_to_string(v_partes,' · '),
    'harvey_ativo',v_hcad,'cadastro_fonte',CASE WHEN v_cad IS NULL THEN 'provisoria' ELSE 'harvey' END,
    'tem_holding',v_hold IS NOT NULL,'tem_consorcio',v_cons,'em_dia',v_atr=0,'parcelas_vencidas',v_atr,'tem_os',v_os.numero_os IS NOT NULL,'tem_a003',v_a003);
END $f$;
REVOKE ALL ON FUNCTION hc_private.cliente_selo(uuid[],text[],text[]) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION hc_private.cliente_360_extra(_contact_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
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
    'cartas', hc_private.cliente_cartas(v_em,v_ph),
    'pesos', (SELECT jsonb_agg(jsonb_build_object('fator',fator,'rotulo',rotulo,'peso',peso) ORDER BY ordem) FROM cliente_indice_pesos)
  ) INTO r;
  RETURN r;
END $function$;
