
ALTER TABLE public.harvey_credito_eventos ADD COLUMN IF NOT EXISTS autor_nome text;
ALTER TABLE public.harvey_credito_os ADD COLUMN IF NOT EXISTS casamento_via text;

CREATE INDEX IF NOT EXISTS crm_deals_cpf_digitos_idx ON public.crm_deals ((regexp_replace(coalesce(cpf,''),'\D','','g'))) WHERE cpf IS NOT NULL AND contact_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS crm_deals_harvey_cliente_idx ON public.crm_deals ((custom_fields->>'harvey_cliente_id')) WHERE custom_fields ? 'harvey_cliente_id';
CREATE INDEX IF NOT EXISTS hubla_transactions_doc_digitos_idx ON public.hubla_transactions ((regexp_replace(coalesce(customer_document,''),'\D','','g'))) WHERE customer_document IS NOT NULL;

CREATE OR REPLACE FUNCTION hc_private.casar_contato(_cpf text, _hid text, _email text)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  _c text := nullif(regexp_replace(coalesce(_cpf,''),'\D','','g'),'');
  _e text := nullif(lower(trim(coalesce(_email,''))),'');
  _ids uuid[];
  _via text;
BEGIN
  IF _c IS NOT NULL AND length(_c) = 11 THEN
    SELECT array_agg(DISTINCT d.contact_id) INTO _ids FROM crm_deals d
     WHERE d.cpf IS NOT NULL AND d.contact_id IS NOT NULL AND regexp_replace(coalesce(d.cpf,''),'\D','','g') = _c;
    IF coalesce(cardinality(_ids),0) = 0 THEN
      SELECT array_agg(DISTINCT c.id) INTO _ids FROM hubla_transactions h
        JOIN crm_contacts c ON lower(trim(c.email)) = lower(trim(h.customer_email))
       WHERE h.customer_document IS NOT NULL AND regexp_replace(coalesce(h.customer_document,''),'\D','','g') = _c
         AND coalesce(h.customer_email,'') <> '';
    END IF;
    _via := 'cpf';
  END IF;
  IF coalesce(cardinality(_ids),0) = 0 AND nullif(trim(coalesce(_hid,'')),'') IS NOT NULL THEN
    SELECT array_agg(DISTINCT d.contact_id) INTO _ids FROM crm_deals d
     WHERE d.custom_fields ? 'harvey_cliente_id' AND d.contact_id IS NOT NULL AND d.custom_fields->>'harvey_cliente_id' = trim(_hid);
    _via := 'harvey_cliente_id';
  END IF;
  IF coalesce(cardinality(_ids),0) = 0 AND _e IS NOT NULL THEN
    SELECT array_agg(DISTINCT c.id) INTO _ids FROM crm_contacts c WHERE lower(trim(c.email)) = _e;
    _via := 'email';
  END IF;
  IF coalesce(cardinality(_ids),0) = 1 THEN
    RETURN jsonb_build_object('contact_id', _ids[1], 'via', _via);
  ELSIF coalesce(cardinality(_ids),0) > 1 THEN
    RETURN jsonb_build_object('motivo','multiplos_candidatos','via',_via,'candidatos', to_jsonb(_ids));
  END IF;
  RETURN jsonb_build_object('motivo','sem_casamento');
END $$;

CREATE OR REPLACE FUNCTION hc_private.processar(_recebido_id uuid, _tipo text, _item jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  _cli jsonb := coalesce(_item->'cliente','{}'::jsonb);
  _os jsonb; _ev jsonb; _m jsonb; _osid text; _novo timestamptz; _status text := 'ok'; _n int;
  _cpf text := nullif(regexp_replace(coalesce(_cli->>'cpf',''),'\D','','g'),'');
BEGIN
  IF _tipo IN ('credito.preanalise.v1','holding.aporte.v1') THEN
    RETURN jsonb_build_object('status','adiado');
  ELSIF _tipo = 'credito.os.v1' THEN
    _os := _item->'os';
    _osid := nullif(trim(_os->>'id'),'');
    IF _osid IS NULL THEN RAISE EXCEPTION 'os.id ausente'; END IF;
    _novo := (_os->>'atualizado_em')::timestamptz;
    _m := hc_private.casar_contato(_cpf, _cli->>'harvey_cliente_id', _cli->>'email');
    INSERT INTO harvey_credito_os AS t (harvey_os_id, numero_os, contact_id, casamento_via, cpf, harvey_cliente_id, email, telefone, nome_cliente,
      tipo_credito, status, valor_solicitado, valor_imovel, prazo_meses, responsavel_harvey_id, responsavel_nome, atribuido_em,
      criado_em_harvey, atualizado_em_harvey)
    VALUES (_osid, _os->>'numero_os', (_m->>'contact_id')::uuid, CASE WHEN _m ? 'contact_id' THEN _m->>'via' END, _cpf, _cli->>'harvey_cliente_id', lower(nullif(trim(_cli->>'email'),'')),
      _cli->>'telefone', _cli->>'nome', _os->>'tipo_credito', _os->>'status', (_os->>'valor_solicitado')::numeric,
      (_os->>'valor_imovel')::numeric, (_os->>'prazo_meses')::int, _os->'responsavel'->>'id', _os->'responsavel'->>'nome',
      (_os->>'atribuido_em')::timestamptz, (_os->>'criado_em')::timestamptz, _novo)
    ON CONFLICT (harvey_os_id) DO UPDATE SET
      numero_os = EXCLUDED.numero_os, contact_id = coalesce(EXCLUDED.contact_id, t.contact_id),
      casamento_via = CASE WHEN EXCLUDED.contact_id IS NOT NULL THEN EXCLUDED.casamento_via ELSE t.casamento_via END,
      cpf = coalesce(EXCLUDED.cpf, t.cpf),
      harvey_cliente_id = coalesce(EXCLUDED.harvey_cliente_id, t.harvey_cliente_id), email = coalesce(EXCLUDED.email, t.email),
      telefone = coalesce(EXCLUDED.telefone, t.telefone), nome_cliente = coalesce(EXCLUDED.nome_cliente, t.nome_cliente),
      tipo_credito = EXCLUDED.tipo_credito, status = EXCLUDED.status, valor_solicitado = EXCLUDED.valor_solicitado,
      valor_imovel = EXCLUDED.valor_imovel, prazo_meses = EXCLUDED.prazo_meses, responsavel_harvey_id = EXCLUDED.responsavel_harvey_id,
      responsavel_nome = EXCLUDED.responsavel_nome, atribuido_em = EXCLUDED.atribuido_em, criado_em_harvey = EXCLUDED.criado_em_harvey,
      atualizado_em_harvey = EXCLUDED.atualizado_em_harvey, recebido_em = now(), updated_at = now()
    WHERE t.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey >= t.atualizado_em_harvey;
    GET DIAGNOSTICS _n = ROW_COUNT;
    IF _m ? 'motivo' AND NOT EXISTS (SELECT 1 FROM harvey_credito_os WHERE harvey_os_id = _osid AND contact_id IS NOT NULL) THEN
      INSERT INTO harvey_sync_pendencias (recebido_id, harvey_os_id, harvey_cliente_id, cpf, email, nome, motivo, candidatos)
      VALUES (_recebido_id, _osid, _cli->>'harvey_cliente_id', _cpf, lower(nullif(trim(_cli->>'email'),'')), _cli->>'nome', _m->>'motivo', _m->'candidatos')
      ON CONFLICT (harvey_os_id) WHERE status = 'aberta' DO UPDATE SET motivo = EXCLUDED.motivo, candidatos = EXCLUDED.candidatos,
        recebido_id = EXCLUDED.recebido_id, cpf = coalesce(EXCLUDED.cpf, harvey_sync_pendencias.cpf),
        email = coalesce(EXCLUDED.email, harvey_sync_pendencias.email), harvey_cliente_id = coalesce(EXCLUDED.harvey_cliente_id, harvey_sync_pendencias.harvey_cliente_id);
      _status := 'pendente';
    ELSE
      UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em = now() WHERE harvey_os_id = _osid AND status='aberta';
    END IF;
    RETURN jsonb_build_object('status', _status, 'aplicado', _n > 0, 'contact_id', _m->>'contact_id');
  ELSIF _tipo IN ('credito.os_transferencia.v1','credito.os_evento.v1') THEN
    _ev := coalesce(_item->'transferencia', _item->'evento', _item->'os_evento');
    IF _ev IS NULL OR nullif(trim(_ev->>'id'),'') IS NULL THEN RAISE EXCEPTION 'id do evento ausente'; END IF;
    _osid := coalesce(_ev->>'os_id', _ev->>'solicitacao_id', _item->'os'->>'id');
    IF _osid IS NULL THEN RAISE EXCEPTION 'os_id ausente'; END IF;
    INSERT INTO harvey_credito_eventos (harvey_evento_id, harvey_os_id, numero_os, tipo, de_nome, para_nome, autor_nome, acao, descricao, motivo, interno, ocorrido_em)
    VALUES (CASE WHEN _tipo='credito.os_transferencia.v1' THEN 'transf:' ELSE 'hist:' END || (_ev->>'id'), _osid,
      coalesce(_ev->>'numero_os', _item->'os'->>'numero_os'),
      CASE WHEN _tipo='credito.os_transferencia.v1' THEN 'transferencia' ELSE 'historico' END,
      coalesce(_ev->'de_responsavel'->>'nome', _ev->>'de_nome', _ev->>'de_operador'),
      coalesce(_ev->'para_responsavel'->>'nome', _ev->>'para_nome', _ev->>'para_operador'),
      coalesce(_ev->'transferido_por'->>'nome', _ev->'autor'->>'nome', _ev->>'autor_nome'),
      _ev->>'acao', _ev->>'descricao', _ev->>'motivo', (_ev->>'interno')::boolean,
      coalesce((_ev->>'criado_em')::timestamptz, (_ev->>'created_at')::timestamptz, (_ev->>'ocorrido_em')::timestamptz))
    ON CONFLICT (harvey_evento_id) DO NOTHING;
    GET DIAGNOSTICS _n = ROW_COUNT;
    RETURN jsonb_build_object('status','ok','duplicado', _n = 0);
  END IF;
  RAISE EXCEPTION 'tipo desconhecido: %', _tipo;
END $$;
REVOKE ALL ON FUNCTION hc_private.casar_contato(text,text,text) FROM public;
REVOKE ALL ON FUNCTION hc_private.processar(uuid,text,jsonb) FROM public;
GRANT EXECUTE ON FUNCTION hc_private.casar_contato(text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.processar(uuid,text,jsonb) TO service_role;
