-- Sala de crise ↔ Reembolsos: o pedido feito pelo caso só registra ("Aguardando aprovação"); a baixa do título acontece quando o Financeiro aprova.

ALTER TABLE public.ar_reembolsos DROP CONSTRAINT IF EXISTS ar_reembolsos_status_check;
ALTER TABLE public.ar_reembolsos ADD CONSTRAINT ar_reembolsos_status_check CHECK (status IN ('solicitado','pendente','pago','cancelado'));

-- Reembolso vinculado: cada mudança vira evento na trilha do caso. Pedido aguardando aprovação só sai desse estado por Aprovar ou Recusar.
CREATE OR REPLACE FUNCTION sc_private.tg_reembolso() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  u uuid := auth.uid(); r ar_reembolsos; c sala_crise_casos; v_nome text; v_forma text; v_det jsonb;
  v_novo boolean; v_pago_antes boolean := false; v_pago boolean; v_acao text; v_txt text; v_pausa int; v_st text; v_reabriu boolean := false;
  v_dec text := coalesce(current_setting('sc.reembolso_decisao', true), ''); v_mot text;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status = 'solicitado' AND NEW.status <> 'solicitado'
     AND NOT ((v_dec = 'aprovar' AND NEW.status = 'pendente') OR (v_dec = 'recusar' AND NEW.status = 'cancelado')) THEN
    RAISE EXCEPTION 'Pedido aguardando aprovação: use Aprovar ou Recusar em Financeiro → A Receber → Reembolsos';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status <> 'solicitado' AND NEW.status = 'solicitado' THEN
    RAISE EXCEPTION 'Um reembolso já lançado não volta para "Aguardando aprovação"';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.sala_crise_caso_id IS NOT NULL AND NEW.sala_crise_caso_id IS DISTINCT FROM OLD.sala_crise_caso_id THEN
    RAISE EXCEPTION 'O vínculo do reembolso com a Sala de crise não pode ser trocado';
  END IF;
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  IF r.sala_crise_caso_id IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id = r.sala_crise_caso_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;

  v_novo := TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.sala_crise_caso_id IS NULL);
  v_pago := TG_OP <> 'DELETE' AND r.status = 'pago' AND r.data_pagamento IS NOT NULL;
  IF TG_OP <> 'INSERT' AND NOT v_novo THEN v_pago_antes := OLD.status = 'pago' AND OLD.data_pagamento IS NOT NULL; END IF;

  v_acao := CASE
    WHEN v_novo AND r.status = 'cancelado' THEN NULL
    WHEN v_novo THEN CASE WHEN TG_OP = 'INSERT' THEN 'solicitado' ELSE 'vinculado' END
    WHEN TG_OP = 'DELETE' THEN CASE WHEN v_pago_antes THEN 'estornado' WHEN OLD.status <> 'cancelado' THEN 'cancelado' END
    WHEN OLD.status = 'solicitado' AND r.status = 'pendente' THEN 'aprovado'
    WHEN OLD.status = 'solicitado' AND r.status = 'cancelado' THEN 'recusado'
    WHEN v_pago AND NOT v_pago_antes THEN 'pago'
    WHEN v_pago_antes AND NOT v_pago THEN CASE WHEN r.status = 'cancelado' THEN 'cancelado' ELSE 'estornado' END
    WHEN OLD.status <> 'cancelado' AND r.status = 'cancelado' THEN 'cancelado'
  END;
  IF v_acao IS NULL THEN RETURN NULL; END IF;

  v_nome := (SELECT full_name FROM profiles WHERE id = u);
  v_forma := (SELECT payment_method FROM ar_titulos WHERE id = r.titulo_id);
  v_det := jsonb_build_object('reembolso_id', r.id, 'valor', r.valor, 'forma', v_forma, 'data_pedido', r.data_pedido,
    'data_prevista', r.data_prevista_pagamento, 'data_pagamento', r.data_pagamento, 'por', v_nome);

  IF v_acao IN ('solicitado','vinculado') THEN
    INSERT INTO sala_crise_eventos(caso_id, evento, para, detalhe, autor_id) VALUES (c.id, 'reembolso_' || v_acao,
      sc_private.brl(r.valor) || coalesce(' · forma: ' || nullif(v_forma, ''), '')
        || ' · ' || coalesce('previsto para ' || to_char(r.data_prevista_pagamento, 'DD/MM/YYYY'), 'sem data prevista')
        || coalesce(' · solicitado por ' || v_nome, '')
        || CASE WHEN r.status = 'solicitado' THEN ' · aguardando aprovação do Financeiro' ELSE '' END,
      v_det || jsonb_build_object('aguardando_aprovacao', r.status = 'solicitado'), u);
  END IF;

  IF v_acao = 'aprovado' THEN
    INSERT INTO sala_crise_eventos(caso_id, evento, para, detalhe, autor_id) VALUES (c.id, 'reembolso_aprovado',
      sc_private.brl(r.valor) || ' · ' || coalesce('previsto para ' || to_char(r.data_prevista_pagamento, 'DD/MM/YYYY'), 'sem data prevista')
        || coalesce(' · aprovado por ' || v_nome, ''),
      v_det || jsonb_build_object('valor_pedido', OLD.valor), u);
  ELSIF v_acao = 'recusado' THEN
    v_mot := nullif(trim(coalesce(current_setting('sc.reembolso_motivo', true), '')), '');
    INSERT INTO sala_crise_eventos(caso_id, evento, para, detalhe, autor_id) VALUES (c.id, 'reembolso_recusado',
      coalesce(v_mot, 'sem motivo informado') || ' · ' || sc_private.brl(r.valor) || coalesce(' · recusado por ' || v_nome, '') || ' · o caso volta a pedir tratativa',
      v_det || jsonb_build_object('motivo_recusa', v_mot), u);
  ELSIF v_acao = 'pago' OR (v_acao IN ('solicitado','vinculado') AND v_pago) THEN
    INSERT INTO sala_crise_eventos(caso_id, evento, para, detalhe, autor_id) VALUES (c.id, 'reembolso_pago',
      sc_private.brl(r.valor) || ' · pago em ' || to_char(r.data_pagamento, 'DD/MM/YYYY') || coalesce(' · baixa por ' || v_nome, ''), v_det, u);
    IF c.status NOT IN ('resolvido','encerrado','mesclado') THEN
      v_txt := 'Reclamação encerrada por reembolso pago em ' || to_char(r.data_pagamento, 'DD/MM/YYYY') || ' — ' || sc_private.brl(r.valor);
      INSERT INTO sala_crise_interacoes(caso_id, tipo, texto, autor_id) VALUES (c.id, 'acao', v_txt, u);
      v_pausa := c.sla_pausado_segundos;
      IF c.status = 'aguardando_cliente' AND c.pausado_desde IS NOT NULL THEN v_pausa := v_pausa + extract(epoch FROM now() - c.pausado_desde)::int; END IF;
      UPDATE sala_crise_casos SET status = 'encerrado', status_antes_reembolso = c.status, encerrado_por_reembolso_id = r.id,
        resolvido_em = now(), encerrado_em = now(), sla_pausado_segundos = v_pausa, pausado_desde = NULL,
        prazo_solucao = created_at + make_interval(hours => sla_solucao_horas) + make_interval(secs => v_pausa),
        solucao = v_txt, causa_raiz = coalesce(causa_raiz, 'Cobrança / financeiro'),
        satisfeito = coalesce(satisfeito, 'sem_retorno'), desfecho = coalesce(desfecho, 'indefinido'),
        autor_ciente_encerramento_em = CASE WHEN autor_id IS NULL OR autor_id = u THEN now() END
      WHERE id = c.id;
    END IF;
  ELSIF v_acao IN ('estornado','cancelado') THEN
    -- Só reabre o que este reembolso encerrou; caso resolvido por outro motivo fica como está.
    IF v_pago_antes AND c.encerrado_por_reembolso_id = r.id AND c.status IN ('resolvido','encerrado') THEN
      v_st := coalesce(c.status_antes_reembolso, 'reaberto');
      UPDATE sala_crise_casos SET status = v_st, resolvido_em = NULL, encerrado_em = NULL,
        pausado_desde = CASE WHEN v_st = 'aguardando_cliente' THEN now() END,
        solucao = CASE WHEN solucao LIKE 'Reclamação encerrada por reembolso pago%' THEN NULL ELSE solucao END
      WHERE id = c.id;
      v_reabriu := true;
    END IF;
    INSERT INTO sala_crise_eventos(caso_id, evento, para, detalhe, autor_id) VALUES (c.id, 'reembolso_' || v_acao,
      CASE WHEN v_acao = 'estornado' THEN CASE WHEN v_reabriu THEN 'caso reaberto' ELSE 'caso mantido como estava' END
           ELSE sc_private.brl(r.valor) || CASE WHEN v_reabriu THEN ' · caso reaberto' ELSE ' · o caso volta a pedir tratativa' END END
        || CASE WHEN TG_OP = 'DELETE' THEN ' · reembolso excluído' ELSE '' END || coalesce(' · por ' || v_nome, ''),
      v_det || jsonb_build_object('reaberto', v_reabriu), u);
  END IF;

  -- Atualiza na hora o alerta do responsável e o aviso de quem abriu (sinal sem dado do cliente).
  INSERT INTO sala_crise_alerta_sinais(user_id, caso_id)
  SELECT DISTINCT x, c.id FROM unnest(ARRAY[c.responsavel_id, c.autor_id]) x WHERE x IS NOT NULL;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION sc_private.tg_reembolso() FROM public, anon, authenticated;

-- Pedido de reembolso a partir do caso: só registra o pedido. Não mexe no título nem nas parcelas; a baixa é do Financeiro, ao aprovar.
CREATE OR REPLACE FUNCTION sc_private.reembolso_solicitar(_caso uuid, p jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); c sala_crise_casos; t ar_titulos; v_id uuid; v_valor numeric; v_pedido date; v_prev date; v_motivo text;
BEGIN
  IF u IS NULL OR NOT sc_private.pode_tratar(_caso, u) THEN RAISE EXCEPTION 'Só o responsável ou a moderação solicitam reembolso'; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id = _caso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF c.status IN ('resolvido','encerrado','mesclado') THEN RAISE EXCEPTION 'O caso já está resolvido, encerrado ou mesclado'; END IF;
  IF EXISTS (SELECT 1 FROM ar_reembolsos r WHERE r.sala_crise_caso_id = _caso AND r.status <> 'cancelado') THEN RAISE EXCEPTION 'Este caso já tem um reembolso em andamento'; END IF;
  SELECT * INTO t FROM ar_titulos WHERE id = sc_private.uuid_seguro(p->>'titulo_id');
  IF NOT FOUND THEN RAISE EXCEPTION 'Escolha o título do cliente'; END IF;
  IF NOT sc_private.eh_mod(u) AND NOT sc_private.titulo_do_caso(_caso, t.id) THEN RAISE EXCEPTION 'Este título não é do cliente do caso'; END IF;
  IF EXISTS (SELECT 1 FROM ar_reembolsos r WHERE r.titulo_id = t.id AND r.status <> 'cancelado') THEN
    RAISE EXCEPTION 'Este título já tem reembolso registrado. Use "Vincular reembolso existente".';
  END IF;
  BEGIN
    v_valor := (p->>'valor')::numeric;
    v_pedido := coalesce(nullif(p->>'data_pedido', '')::date, (now() AT TIME ZONE 'America/Sao_Paulo')::date);
    v_prev := nullif(p->>'data_prevista_pagamento', '')::date;
  EXCEPTION WHEN others THEN RAISE EXCEPTION 'Valor ou data inválidos'; END;
  IF v_valor IS NULL OR v_valor <= 0 THEN RAISE EXCEPTION 'Informe um valor de reembolso válido'; END IF;
  v_motivo := left(nullif(trim(coalesce(p->>'motivo', '')), ''), 2000);

  INSERT INTO ar_reembolsos(titulo_id, valor, motivo, data_pedido, data_prevista_pagamento, status, created_by, sala_crise_caso_id)
  VALUES (t.id, v_valor, v_motivo, v_pedido, v_prev, 'solicitado', u, _caso) RETURNING id INTO v_id;
  INSERT INTO ar_historico(titulo_id, tipo, descricao, valor, metadata, created_by)
  VALUES (t.id, 'reembolso_pedido_sala_crise', 'Pedido de reembolso da Sala de crise (' || c.protocolo || ') — aguardando aprovação' || coalesce(' — ' || v_motivo, ''), v_valor,
    jsonb_build_object('reembolso_id', v_id, 'data_prevista', v_prev, 'sala_crise_caso_id', _caso, 'protocolo', c.protocolo), u);
  INSERT INTO audit_logs(user_id, action, table_name, record_id, new_data)
  VALUES (u, 'create', 'ar_reembolsos', v_id, jsonb_build_object('origem', 'sala_crise', 'status', 'solicitado', 'sala_crise_caso_id', _caso, 'protocolo', c.protocolo,
    'titulo_id', t.id, 'valor', v_valor, 'data_pedido', v_pedido, 'data_prevista_pagamento', v_prev, 'motivo', v_motivo));
  RETURN v_id;
END $$;

-- Aprovação pelo Financeiro: ajusta valor e data prevista, faz a baixa de sempre no título e o pedido vira "A pagar".
CREATE OR REPLACE FUNCTION sc_private.reembolso_aprovar(_reembolso uuid, p jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); r ar_reembolsos; t ar_titulos; v_valor numeric; v_prev date; v_prot text;
BEGIN
  IF u IS NULL OR NOT coalesce(public.can_manage_ar(u), false) THEN RAISE EXCEPTION 'Só o Financeiro aprova pedidos de reembolso'; END IF;
  SELECT * INTO r FROM ar_reembolsos WHERE id = _reembolso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido de reembolso não encontrado'; END IF;
  IF r.status <> 'solicitado' THEN RAISE EXCEPTION 'Este pedido não está aguardando aprovação'; END IF;
  SELECT * INTO t FROM ar_titulos WHERE id = r.titulo_id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM ar_reembolsos x WHERE x.titulo_id = r.titulo_id AND x.id <> r.id AND x.status IN ('pendente','pago')) THEN
    RAISE EXCEPTION 'Este título já tem outro reembolso lançado. Recuse o pedido ou confira o reembolso existente.';
  END IF;
  BEGIN
    v_valor := coalesce(nullif(p->>'valor', '')::numeric, r.valor);
    v_prev := CASE WHEN coalesce(p, '{}'::jsonb) ? 'data_prevista_pagamento' THEN nullif(p->>'data_prevista_pagamento', '')::date ELSE r.data_prevista_pagamento END;
  EXCEPTION WHEN others THEN RAISE EXCEPTION 'Valor ou data inválidos'; END;
  IF v_valor IS NULL OR v_valor <= 0 THEN RAISE EXCEPTION 'Informe um valor de reembolso válido'; END IF;
  v_prot := (SELECT protocolo FROM sala_crise_casos WHERE id = r.sala_crise_caso_id);

  PERFORM set_config('sc.reembolso_decisao', 'aprovar', true);
  UPDATE ar_reembolsos SET status = 'pendente', valor = v_valor, data_prevista_pagamento = v_prev WHERE id = r.id;
  PERFORM set_config('sc.reembolso_decisao', '', true);
  -- Mesma baixa do Financeiro: estorna o que estava pago, marca o título como reembolsado e tira as parcelas da cobrança.
  UPDATE ar_parcelas SET status = 'pendente', valor_pago = 0, data_pagamento = NULL, forma_pagamento = NULL WHERE titulo_id = t.id AND status = 'pago';
  UPDATE ar_titulos SET status = 'reembolsado' WHERE id = t.id;
  UPDATE ar_parcelas SET status = 'cancelado' WHERE titulo_id = t.id AND status IN ('pendente','atrasado');
  INSERT INTO ar_historico(titulo_id, tipo, descricao, valor, metadata, created_by)
  VALUES (t.id, 'reembolso_aprovado', 'Reembolso aprovado pelo Financeiro (baixa sem numerário)' || coalesce(' — pedido da Sala de crise (' || v_prot || ')', '') || ' — ' || coalesce(r.motivo, 'sem motivo'), v_valor,
    jsonb_build_object('reembolso_id', r.id, 'data_prevista', v_prev, 'valor_pedido', r.valor, 'sala_crise_caso_id', r.sala_crise_caso_id, 'protocolo', v_prot), u);
  INSERT INTO audit_logs(user_id, action, table_name, record_id, old_data, new_data)
  VALUES (u, 'update', 'ar_reembolsos', r.id, jsonb_build_object('status', 'solicitado', 'valor', r.valor, 'data_prevista_pagamento', r.data_prevista_pagamento),
    jsonb_build_object('status', 'pendente', 'valor', v_valor, 'data_prevista_pagamento', v_prev, 'decisao', 'aprovado', 'protocolo', v_prot));
END $$;

-- Recusa pelo Financeiro: exige motivo, o pedido vai para cancelado e o caso segue aberto.
CREATE OR REPLACE FUNCTION sc_private.reembolso_recusar(_reembolso uuid, _motivo text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); r ar_reembolsos; v_mot text := left(trim(coalesce(_motivo, '')), 1000); v_prot text;
BEGIN
  IF u IS NULL OR NOT coalesce(public.can_manage_ar(u), false) THEN RAISE EXCEPTION 'Só o Financeiro recusa pedidos de reembolso'; END IF;
  IF length(v_mot) < 5 THEN RAISE EXCEPTION 'Informe o motivo da recusa'; END IF;
  SELECT * INTO r FROM ar_reembolsos WHERE id = _reembolso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido de reembolso não encontrado'; END IF;
  IF r.status <> 'solicitado' THEN RAISE EXCEPTION 'Este pedido não está aguardando aprovação'; END IF;
  v_prot := (SELECT protocolo FROM sala_crise_casos WHERE id = r.sala_crise_caso_id);
  PERFORM set_config('sc.reembolso_decisao', 'recusar', true); PERFORM set_config('sc.reembolso_motivo', v_mot, true);
  UPDATE ar_reembolsos SET status = 'cancelado' WHERE id = r.id;
  PERFORM set_config('sc.reembolso_decisao', '', true); PERFORM set_config('sc.reembolso_motivo', '', true);
  INSERT INTO ar_historico(titulo_id, tipo, descricao, valor, metadata, created_by)
  VALUES (r.titulo_id, 'reembolso_recusado', 'Pedido de reembolso' || coalesce(' da Sala de crise (' || v_prot || ')', '') || ' recusado pelo Financeiro — motivo: ' || v_mot, r.valor,
    jsonb_build_object('reembolso_id', r.id, 'motivo_recusa', v_mot, 'sala_crise_caso_id', r.sala_crise_caso_id, 'protocolo', v_prot), u);
  INSERT INTO audit_logs(user_id, action, table_name, record_id, old_data, new_data)
  VALUES (u, 'update', 'ar_reembolsos', r.id, jsonb_build_object('status', 'solicitado'),
    jsonb_build_object('status', 'cancelado', 'decisao', 'recusado', 'motivo_recusa', v_mot, 'protocolo', v_prot));
END $$;


-- "Desde quando" do selo passa a contar também a aprovação; o resumo do caso traz o motivo da recusa.
CREATE OR REPLACE FUNCTION sc_private.caso_json(c sala_crise_casos, u uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,'status',c.status,'gravidade',c.gravidade,'bu',c.bu,'produto',c.produto,
    'tipo',(SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id),'tipo_id',c.tipo_id,'canal',c.canal,'nome',c.nome,'contact_id',c.contact_id,
    'cliente',(SELECT name FROM crm_contacts WHERE id=c.contact_id),'sem_vinculo',c.contact_id IS NULL,
    'responsavel_id',c.responsavel_id,'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
    'autor',(SELECT full_name FROM profiles WHERE id=c.autor_id),'created_at',c.created_at,'delegado_em',c.delegado_em,
    'prazo_delegacao',c.prazo_delegacao,'prazo_solucao',c.prazo_solucao,'pausado_desde',c.pausado_desde,'sla_pausado_segundos',c.sla_pausado_segundos,
    'sla_delegacao_horas',c.sla_delegacao_horas,'sla_solucao_horas',c.sla_solucao_horas,
    'resolvido_em',c.resolvido_em,'encerrado_em',c.encerrado_em,'mesclado_em',(SELECT protocolo FROM sala_crise_casos WHERE id=c.mesclado_em_id),
    'pode_ver',sc_private.pode_ver(c.id,u),'pode_tratar',sc_private.pode_tratar(c.id,u))
  || jsonb_build_object('responsavel_desde',c.responsavel_desde,'visualizado_pelo_responsavel_em',c.visualizado_pelo_responsavel_em,'primeira_tratativa_em',c.primeira_tratativa_em)
  || coalesce((SELECT jsonb_build_object('reembolso_status', r.status, 'reembolso_desde',
        (SELECT max(e.created_at) FROM sala_crise_eventos e WHERE e.caso_id = c.id AND e.evento IN ('reembolso_solicitado','reembolso_vinculado','reembolso_estornado','reembolso_aprovado')))
      FROM ar_reembolsos r WHERE r.sala_crise_caso_id = c.id AND r.status <> 'cancelado' LIMIT 1), '{}'::jsonb)
$$;

CREATE OR REPLACE FUNCTION sc_private.meus_alertas() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'protocolo',c.protocolo,
      'cliente',coalesce((SELECT name FROM crm_contacts WHERE id=c.contact_id), c.nome),'bu',coalesce(c.bu, c.responsavel_bu),
      'gravidade',c.gravidade,'status',c.status,'created_at',c.created_at,'delegado_em',c.delegado_em,'resolvido_em',c.resolvido_em,
      'responsavel_id',c.responsavel_id,'responsavel_desde',c.responsavel_desde,
      'visualizado_pelo_responsavel_em',c.visualizado_pelo_responsavel_em,'primeira_tratativa_em',c.primeira_tratativa_em,
      'reembolso_status',(SELECT r.status FROM ar_reembolsos r WHERE r.sala_crise_caso_id = c.id AND r.status <> 'cancelado' LIMIT 1),
      'reembolso_desde',(SELECT max(e.created_at) FROM sala_crise_eventos e WHERE e.caso_id = c.id AND e.evento IN ('reembolso_solicitado','reembolso_vinculado','reembolso_estornado','reembolso_aprovado')))
    ORDER BY c.responsavel_desde DESC NULLS LAST), '[]'::jsonb)
  FROM sala_crise_casos c
  WHERE auth.uid() IS NOT NULL AND c.responsavel_id = auth.uid() AND c.status NOT IN ('resolvido','encerrado','mesclado')
$$;

CREATE OR REPLACE FUNCTION sc_private.caso(_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); c sala_crise_casos; j jsonb;
BEGIN
  SELECT * INTO c FROM sala_crise_casos WHERE id=_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF NOT sc_private.pode_ver(_id,u) THEN
    IF c.autor_id=u THEN RETURN sc_private.caso_json(c,u) || jsonb_build_object('limitado',true); END IF;
    RAISE EXCEPTION 'sem_permissao: Você não tem acesso ao detalhe deste caso.';
  END IF;
  j := sc_private.caso_json(c,u) || jsonb_build_object('limitado',false,'descricao',c.descricao,'cpf',c.cpf,'telefone',c.telefone,'email',c.email,
    'candidatos',(SELECT jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'email',x.email)) FROM crm_contacts x WHERE x.id IN (SELECT (jsonb_array_elements_text(coalesce(c.candidatos,'[]')))::uuid)),
    'causa_raiz',c.causa_raiz,'causa_raiz_detalhe',c.causa_raiz_detalhe,'solucao',c.solucao,'satisfeito',c.satisfeito,'desfecho',c.desfecho,
    'eh_mod',sc_private.eh_mod(u),
    'interacoes',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'tipo',i.tipo,'texto',i.texto,'autor',(SELECT full_name FROM profiles WHERE id=i.autor_id),'created_at',i.created_at) ORDER BY i.created_at) FROM sala_crise_interacoes i WHERE i.caso_id=_id),'[]'),
    'eventos',coalesce((SELECT jsonb_agg(jsonb_build_object('evento',e.evento,'de',e.de,'para',e.para,'detalhe',e.detalhe,'autor',coalesce((SELECT full_name FROM profiles WHERE id=e.autor_id), CASE WHEN e.autor_id IS NULL THEN 'Cliente (link público) / sistema' END),'created_at',e.created_at) ORDER BY e.created_at) FROM sala_crise_eventos e WHERE e.caso_id=_id),'[]'),
    'anexos',coalesce((SELECT jsonb_agg(jsonb_build_object('id',a.id,'path',a.path,'nome',a.nome,'tamanho',a.tamanho,'created_at',a.created_at) ORDER BY a.created_at) FROM sala_crise_anexos a WHERE a.caso_id=_id),'[]'))
    || jsonb_build_object(
      -- Resumo do reembolso para quem vê o caso (o ativo; se não houver, o último cancelado). Editar e pagar continuam só no Financeiro.
      'reembolso',(SELECT jsonb_build_object('id',r.id,'status',r.status,'valor',r.valor,'data_pedido',r.data_pedido,'data_prevista_pagamento',r.data_prevista_pagamento,
          'data_pagamento',r.data_pagamento,'motivo',r.motivo,'forma',t.payment_method,'produto',coalesce(t.product_code,t.product_name),
          'solicitante',(SELECT full_name FROM profiles WHERE id=r.created_by),
          'recusa_motivo',(SELECT e.detalhe->>'motivo_recusa' FROM sala_crise_eventos e WHERE e.caso_id=_id AND e.evento='reembolso_recusado' AND e.detalhe->>'reembolso_id'=r.id::text ORDER BY e.created_at DESC LIMIT 1))
        FROM ar_reembolsos r LEFT JOIN ar_titulos t ON t.id=r.titulo_id WHERE r.sala_crise_caso_id=_id ORDER BY (r.status<>'cancelado') DESC, r.created_at DESC LIMIT 1),
      'pode_reembolso', sc_private.pode_tratar(_id,u) AND c.status NOT IN ('resolvido','encerrado','mesclado')
        AND NOT EXISTS (SELECT 1 FROM ar_reembolsos r WHERE r.sala_crise_caso_id=_id AND r.status<>'cancelado'));
  RETURN j;
END $$;

CREATE OR REPLACE FUNCTION public.sala_crise_reembolso_aprovar(_reembolso uuid, p jsonb) RETURNS void LANGUAGE sql SET search_path = public AS $$ SELECT sc_private.reembolso_aprovar(_reembolso, p) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_reembolso_recusar(_reembolso uuid, _motivo text) RETURNS void LANGUAGE sql SET search_path = public AS $$ SELECT sc_private.reembolso_recusar(_reembolso, _motivo) $$;
REVOKE ALL ON FUNCTION sc_private.reembolso_aprovar(uuid,jsonb), sc_private.reembolso_recusar(uuid,text), public.sala_crise_reembolso_aprovar(uuid,jsonb), public.sala_crise_reembolso_recusar(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION sc_private.reembolso_aprovar(uuid,jsonb), sc_private.reembolso_recusar(uuid,text), public.sala_crise_reembolso_aprovar(uuid,jsonb), public.sala_crise_reembolso_recusar(uuid,text) TO authenticated;