ALTER TABLE public.harvey_sync_pendencias
  ADD COLUMN IF NOT EXISTS tipo_registro text NOT NULL DEFAULT 'os',
  ADD COLUMN IF NOT EXISTS registro_id text,
  ADD COLUMN IF NOT EXISTS telefone text,
  ADD COLUMN IF NOT EXISTS contato_vinculado uuid,
  ADD COLUMN IF NOT EXISTS vinculado_por uuid,
  ADD COLUMN IF NOT EXISTS vinculado_em timestamptz,
  ADD COLUMN IF NOT EXISTS vinculo_modo text;
UPDATE public.harvey_sync_pendencias SET registro_id = harvey_os_id WHERE registro_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS harvey_sync_pendencias_reg_aberta_uq ON public.harvey_sync_pendencias (tipo_registro, registro_id) WHERE status = 'aberta';

ALTER TABLE public.harvey_credito_os ADD COLUMN IF NOT EXISTS vinculado_por uuid, ADD COLUMN IF NOT EXISTS vinculado_em timestamptz;

CREATE TABLE public.harvey_preanalises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  harvey_preanalise_id text NOT NULL UNIQUE,
  contact_id uuid, casamento_via text, vinculado_por uuid, vinculado_em timestamptz,
  cpf text, harvey_cliente_id text, email text, telefone text, nome_cliente text,
  cpf_consultado text, faixa text, score int, restricao_ativa boolean,
  renda_declarada numeric, origem_renda text, renda_considerada numeric, parcelas_declaradas numeric,
  divida_total numeric, parcela_max numeric, valor_aprovado numeric, taxa_anual numeric, prazo_meses int,
  motivos jsonb, opcoes_prazo jsonb, provider text, simulado boolean,
  consentimento_em timestamptz, expira_em timestamptz, criado_em_harvey timestamptz,
  recebido_em timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX harvey_preanalises_contact_idx ON public.harvey_preanalises (contact_id);
CREATE INDEX harvey_preanalises_cli_idx ON public.harvey_preanalises (harvey_cliente_id);
GRANT SELECT ON public.harvey_preanalises TO authenticated;
GRANT ALL ON public.harvey_preanalises TO service_role;
ALTER TABLE public.harvey_preanalises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura crédito" ON public.harvey_preanalises FOR SELECT TO authenticated USING (hc_private.pode_ler_credito());

CREATE TABLE public.harvey_holding_aportes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  harvey_aporte_id text NOT NULL UNIQUE,
  contact_id uuid, casamento_via text, vinculado_por uuid, vinculado_em timestamptz,
  cpf text, harvey_cliente_id text, email text, telefone text, nome_cliente text,
  investimento_id text, valor numeric, data_aporte timestamptz, tipo text, status text,
  assinado_em timestamptz, pago_em timestamptz, criado_em_harvey timestamptz, atualizado_em_harvey timestamptz,
  recebido_em timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX harvey_holding_aportes_contact_idx ON public.harvey_holding_aportes (contact_id);
CREATE INDEX harvey_holding_aportes_cli_idx ON public.harvey_holding_aportes (harvey_cliente_id);
GRANT SELECT ON public.harvey_holding_aportes TO authenticated;
GRANT ALL ON public.harvey_holding_aportes TO service_role;
ALTER TABLE public.harvey_holding_aportes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura crédito" ON public.harvey_holding_aportes FOR SELECT TO authenticated USING (hc_private.pode_ler_credito());
CREATE INDEX IF NOT EXISTS harvey_credito_os_contact_idx ON public.harvey_credito_os (contact_id);
CREATE INDEX IF NOT EXISTS harvey_credito_os_cli_idx ON public.harvey_credito_os (harvey_cliente_id);

-- casamento com desempate pelo Pós-Venda
CREATE OR REPLACE FUNCTION hc_private.casar_contato(_cpf text, _hid text, _email text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $f$
DECLARE
  _c text := nullif(regexp_replace(coalesce(_cpf,''),'\D','','g'),'');
  _e text := nullif(lower(trim(coalesce(_email,''))),'');
  _ids uuid[]; _pv uuid[]; _via text;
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
  IF coalesce(cardinality(_ids),0) > 1 AND _c IS NOT NULL AND length(_c) = 11 THEN
    SELECT array_agg(DISTINCT d.contact_id) INTO _pv FROM crm_deals d
     WHERE d.contact_id = ANY(_ids) AND d.origin_id = 'b05a0000-0000-4000-8000-000000000002'
       AND regexp_replace(coalesce(d.cpf,''),'\D','','g') = _c;
    IF coalesce(cardinality(_pv),0) = 1 THEN
      RETURN jsonb_build_object('contact_id', _pv[1], 'via', 'cpf_pos_venda');
    END IF;
  END IF;
  IF coalesce(cardinality(_ids),0) = 1 THEN
    RETURN jsonb_build_object('contact_id', _ids[1], 'via', _via);
  ELSIF coalesce(cardinality(_ids),0) > 1 THEN
    RETURN jsonb_build_object('motivo','multiplos_candidatos','via',_via,'candidatos', to_jsonb(_ids));
  END IF;
  RETURN jsonb_build_object('motivo','sem_casamento');
END $f$;

-- pendência genérica
CREATE OR REPLACE FUNCTION hc_private.registrar_pendencia(_recebido_id uuid, _tipo_reg text, _reg text, _os text, _cli jsonb, _cpf text, _m jsonb)
 RETURNS void LANGUAGE sql SET search_path TO 'public' AS $f$
  INSERT INTO harvey_sync_pendencias (recebido_id, tipo_registro, registro_id, harvey_os_id, harvey_cliente_id, cpf, email, telefone, nome, motivo, candidatos)
  VALUES (_recebido_id, _tipo_reg, _reg, _os, _cli->>'harvey_cliente_id', _cpf, lower(nullif(trim(_cli->>'email'),'')), _cli->>'telefone', _cli->>'nome', _m->>'motivo', _m->'candidatos')
  ON CONFLICT (tipo_registro, registro_id) WHERE status = 'aberta' DO UPDATE SET motivo = EXCLUDED.motivo, candidatos = EXCLUDED.candidatos,
    recebido_id = EXCLUDED.recebido_id, telefone = coalesce(EXCLUDED.telefone, harvey_sync_pendencias.telefone);
$f$;

CREATE OR REPLACE FUNCTION hc_private.processar(_recebido_id uuid, _tipo text, _item jsonb)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE
  _cli jsonb := coalesce(_item->'cliente','{}'::jsonb);
  _os jsonb; _ev jsonb; _m jsonb; _osid text; _novo timestamptz; _status text := 'ok'; _n int; _x jsonb; _rid text;
  _cpf text := nullif(regexp_replace(coalesce(_cli->>'cpf',''),'\D','','g'),'');
  _em text := lower(nullif(trim(_cli->>'email'),''));
BEGIN
  IF _tipo = 'credito.preanalise.v1' THEN
    _x := _item->'preanalise'; _rid := nullif(trim(_x->>'id'),'');
    IF _rid IS NULL THEN RAISE EXCEPTION 'preanalise.id ausente'; END IF;
    _m := hc_private.casar_contato(coalesce(_cpf, _x->>'cpf_consultado'), _cli->>'harvey_cliente_id', _em);
    INSERT INTO harvey_preanalises AS t (harvey_preanalise_id, contact_id, casamento_via, cpf, harvey_cliente_id, email, telefone, nome_cliente,
      cpf_consultado, faixa, score, restricao_ativa, renda_declarada, origem_renda, renda_considerada, parcelas_declaradas, divida_total,
      parcela_max, valor_aprovado, taxa_anual, prazo_meses, motivos, opcoes_prazo, provider, simulado, consentimento_em, expira_em, criado_em_harvey)
    VALUES (_rid, (_m->>'contact_id')::uuid, CASE WHEN _m ? 'contact_id' THEN _m->>'via' END, _cpf, _cli->>'harvey_cliente_id', _em, _cli->>'telefone', _cli->>'nome',
      _x->>'cpf_consultado', _x->>'faixa', (_x->>'score')::numeric::int, (_x->>'restricao_ativa')::boolean, (_x->>'renda_declarada')::numeric, _x->>'origem_renda',
      (_x->>'renda_considerada')::numeric, (_x->>'parcelas_declaradas')::numeric, (_x->>'divida_total')::numeric, (_x->>'parcela_max')::numeric,
      (_x->>'valor_aprovado')::numeric, (_x->>'taxa_anual')::numeric, (_x->>'prazo_meses')::numeric::int, _x->'motivos', _x->'opcoes_prazo', _x->>'provider',
      (_x->>'simulado')::boolean, (_x->>'consentimento_em')::timestamptz, (_x->>'expira_em')::timestamptz, (_x->>'criado_em')::timestamptz)
    ON CONFLICT (harvey_preanalise_id) DO UPDATE SET contact_id = coalesce(t.contact_id, EXCLUDED.contact_id),
      casamento_via = coalesce(t.casamento_via, EXCLUDED.casamento_via), faixa = EXCLUDED.faixa, score = EXCLUDED.score,
      restricao_ativa = EXCLUDED.restricao_ativa, renda_declarada = EXCLUDED.renda_declarada, origem_renda = EXCLUDED.origem_renda,
      renda_considerada = EXCLUDED.renda_considerada, parcelas_declaradas = EXCLUDED.parcelas_declaradas, divida_total = EXCLUDED.divida_total,
      parcela_max = EXCLUDED.parcela_max, valor_aprovado = EXCLUDED.valor_aprovado, taxa_anual = EXCLUDED.taxa_anual, prazo_meses = EXCLUDED.prazo_meses,
      motivos = EXCLUDED.motivos, opcoes_prazo = EXCLUDED.opcoes_prazo, provider = EXCLUDED.provider, simulado = EXCLUDED.simulado,
      consentimento_em = EXCLUDED.consentimento_em, expira_em = EXCLUDED.expira_em, recebido_em = now(), updated_at = now();
    IF NOT EXISTS (SELECT 1 FROM harvey_preanalises WHERE harvey_preanalise_id=_rid AND contact_id IS NOT NULL) THEN
      PERFORM hc_private.registrar_pendencia(_recebido_id, 'preanalise', _rid, NULL, _cli, _cpf, _m); _status := 'pendente';
    ELSE
      UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now() WHERE tipo_registro='preanalise' AND registro_id=_rid AND status='aberta';
    END IF;
    RETURN jsonb_build_object('status', _status);
  ELSIF _tipo = 'holding.aporte.v1' THEN
    _x := _item->'aporte'; _rid := nullif(trim(_x->>'id'),'');
    IF _rid IS NULL THEN RAISE EXCEPTION 'aporte.id ausente'; END IF;
    _m := hc_private.casar_contato(_cpf, _cli->>'harvey_cliente_id', _em);
    INSERT INTO harvey_holding_aportes AS t (harvey_aporte_id, contact_id, casamento_via, cpf, harvey_cliente_id, email, telefone, nome_cliente,
      investimento_id, valor, data_aporte, tipo, status, assinado_em, pago_em, criado_em_harvey, atualizado_em_harvey)
    VALUES (_rid, (_m->>'contact_id')::uuid, CASE WHEN _m ? 'contact_id' THEN _m->>'via' END, _cpf, _cli->>'harvey_cliente_id', _em, _cli->>'telefone', _cli->>'nome',
      _x->>'investimento_id', (_x->>'valor')::numeric, (_x->>'data_aporte')::timestamptz, _x->>'tipo', _x->>'status',
      (_x->>'assinado_em')::timestamptz, (_x->>'pago_em')::timestamptz, (_x->>'criado_em')::timestamptz, (_x->>'atualizado_em')::timestamptz)
    ON CONFLICT (harvey_aporte_id) DO UPDATE SET contact_id = coalesce(t.contact_id, EXCLUDED.contact_id),
      casamento_via = coalesce(t.casamento_via, EXCLUDED.casamento_via), investimento_id = EXCLUDED.investimento_id, valor = EXCLUDED.valor,
      data_aporte = EXCLUDED.data_aporte, tipo = EXCLUDED.tipo, status = EXCLUDED.status, assinado_em = EXCLUDED.assinado_em,
      pago_em = EXCLUDED.pago_em, atualizado_em_harvey = EXCLUDED.atualizado_em_harvey, recebido_em = now(), updated_at = now()
    WHERE t.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey >= t.atualizado_em_harvey;
    IF NOT EXISTS (SELECT 1 FROM harvey_holding_aportes WHERE harvey_aporte_id=_rid AND contact_id IS NOT NULL) THEN
      PERFORM hc_private.registrar_pendencia(_recebido_id, 'aporte', _rid, NULL, _cli, _cpf, _m); _status := 'pendente';
    ELSE
      UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now() WHERE tipo_registro='aporte' AND registro_id=_rid AND status='aberta';
    END IF;
    RETURN jsonb_build_object('status', _status);
  ELSIF _tipo = 'credito.os.v1' THEN
    _os := _item->'os';
    _osid := nullif(trim(_os->>'id'),'');
    IF _osid IS NULL THEN RAISE EXCEPTION 'os.id ausente'; END IF;
    _novo := (_os->>'atualizado_em')::timestamptz;
    _m := hc_private.casar_contato(_cpf, _cli->>'harvey_cliente_id', _cli->>'email');
    INSERT INTO harvey_credito_os AS t (harvey_os_id, numero_os, contact_id, casamento_via, cpf, harvey_cliente_id, email, telefone, nome_cliente,
      tipo_credito, status, valor_solicitado, valor_imovel, prazo_meses, responsavel_harvey_id, responsavel_nome, atribuido_em,
      criado_em_harvey, atualizado_em_harvey)
    VALUES (_osid, _os->>'numero_os', (_m->>'contact_id')::uuid, CASE WHEN _m ? 'contact_id' THEN _m->>'via' END, _cpf, _cli->>'harvey_cliente_id', _em,
      _cli->>'telefone', _cli->>'nome', _os->>'tipo_credito', _os->>'status', (_os->>'valor_solicitado')::numeric,
      (_os->>'valor_imovel')::numeric, (_os->>'prazo_meses')::int, _os->'responsavel'->>'id', _os->'responsavel'->>'nome',
      (_os->>'atribuido_em')::timestamptz, (_os->>'criado_em')::timestamptz, _novo)
    ON CONFLICT (harvey_os_id) DO UPDATE SET
      numero_os = EXCLUDED.numero_os, contact_id = coalesce(t.contact_id, EXCLUDED.contact_id),
      casamento_via = CASE WHEN t.contact_id IS NULL AND EXCLUDED.contact_id IS NOT NULL THEN EXCLUDED.casamento_via ELSE t.casamento_via END,
      cpf = coalesce(EXCLUDED.cpf, t.cpf),
      harvey_cliente_id = coalesce(EXCLUDED.harvey_cliente_id, t.harvey_cliente_id), email = coalesce(EXCLUDED.email, t.email),
      telefone = coalesce(EXCLUDED.telefone, t.telefone), nome_cliente = coalesce(EXCLUDED.nome_cliente, t.nome_cliente),
      tipo_credito = EXCLUDED.tipo_credito, status = EXCLUDED.status, valor_solicitado = EXCLUDED.valor_solicitado,
      valor_imovel = EXCLUDED.valor_imovel, prazo_meses = EXCLUDED.prazo_meses, responsavel_harvey_id = EXCLUDED.responsavel_harvey_id,
      responsavel_nome = EXCLUDED.responsavel_nome, atribuido_em = EXCLUDED.atribuido_em, criado_em_harvey = EXCLUDED.criado_em_harvey,
      atualizado_em_harvey = EXCLUDED.atualizado_em_harvey, recebido_em = now(), updated_at = now()
    WHERE t.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey IS NULL OR EXCLUDED.atualizado_em_harvey >= t.atualizado_em_harvey;
    GET DIAGNOSTICS _n = ROW_COUNT;
    IF NOT EXISTS (SELECT 1 FROM harvey_credito_os WHERE harvey_os_id = _osid AND contact_id IS NOT NULL) THEN
      PERFORM hc_private.registrar_pendencia(_recebido_id, 'os', _osid, _osid, _cli, _cpf, _m);
      _status := 'pendente';
    ELSE
      UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em = now() WHERE tipo_registro='os' AND registro_id = _osid AND status='aberta';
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
END $function$;

-- aplica um contato a todos os registros do mesmo cliente HARVEY
CREATE OR REPLACE FUNCTION hc_private.aplicar_contato(_p public.harvey_sync_pendencias, _contact uuid, _via text, _por uuid)
 RETURNS int LANGUAGE plpgsql SET search_path TO 'public' AS $f$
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
  UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now(), contato_vinculado=_contact, vinculado_por=_por,
    vinculado_em=CASE WHEN _por IS NOT NULL THEN now() END, vinculo_modo=_via
   WHERE status='aberta' AND (id=_p.id OR (_p.harvey_cliente_id IS NOT NULL AND harvey_cliente_id=_p.harvey_cliente_id));
  RETURN _n;
END $f$;

CREATE OR REPLACE FUNCTION hc_private.pode_gerir() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador');
$f$;

CREATE OR REPLACE FUNCTION hc_private.reprocessar(_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE _p record; _m jsonb; _res int := 0; _tot int := 0;
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão para reprocessar'; END IF;
  FOR _p IN SELECT * FROM harvey_sync_pendencias WHERE status='aberta' AND (_id IS NULL OR id=_id) LOOP
    _tot := _tot + 1;
    _m := hc_private.casar_contato(_p.cpf, _p.harvey_cliente_id, _p.email);
    IF _m ? 'contact_id' THEN
      PERFORM hc_private.aplicar_contato(_p::public.harvey_sync_pendencias, (_m->>'contact_id')::uuid, _m->>'via', NULL);
      _res := _res + 1;
    ELSE
      UPDATE harvey_sync_pendencias SET motivo=_m->>'motivo', candidatos=_m->'candidatos', tentativas=tentativas+1 WHERE id=_p.id;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('analisadas',_tot,'resolvidas',_res);
END $f$;

-- reprocessa avisos adiados (servidor)
CREATE OR REPLACE FUNCTION hc_private.reprocessar_adiados(_limite int DEFAULT 1000)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public' AS $f$
DECLARE _r record; _x jsonb; _ok int := 0; _pend int := 0; _err int := 0;
BEGIN
  FOR _r IN SELECT id, tipo, payload FROM harvey_sync_recebidos WHERE status='adiado' AND assinatura_ok ORDER BY recebido_em LIMIT _limite LOOP
    BEGIN
      _x := hc_private.processar(_r.id, _r.tipo, _r.payload);
      UPDATE harvey_sync_recebidos SET status=_x->>'status', erro=NULL, processado_em=now() WHERE id=_r.id;
      IF _x->>'status'='ok' THEN _ok := _ok+1; ELSE _pend := _pend+1; END IF;
    EXCEPTION WHEN OTHERS THEN
      UPDATE harvey_sync_recebidos SET status='erro', erro=SQLERRM, processado_em=now() WHERE id=_r.id; _err := _err+1;
    END;
  END LOOP;
  RETURN jsonb_build_object('ok',_ok,'pendente',_pend,'erro',_err);
END $f$;
REVOKE ALL ON FUNCTION hc_private.reprocessar_adiados(int) FROM public, anon, authenticated;

-- RPCs da tela
CREATE OR REPLACE FUNCTION public.harvey_pendencia_candidatos(_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE _p harvey_sync_pendencias;
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  SELECT * INTO _p FROM harvey_sync_pendencias WHERE id=_id;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'email',c.email,'phone',c.phone,'created_at',c.created_at,
      'negocios', coalesce((SELECT jsonb_agg(jsonb_build_object('pipeline',coalesce(o.display_name,o.name),'etapa',s.stage_name,'cpf',d.cpf,'criado',d.created_at) ORDER BY d.created_at)
         FROM crm_deals d LEFT JOIN crm_origins o ON o.id=d.origin_id LEFT JOIN crm_stages s ON s.id=d.stage_id WHERE d.contact_id=c.id),'[]'::jsonb)) ORDER BY c.created_at)
    FROM crm_contacts c WHERE c.id IN (SELECT jsonb_array_elements_text(coalesce(_p.candidatos,'[]'::jsonb))::uuid)),'[]'::jsonb);
END $f$;

CREATE OR REPLACE FUNCTION public.harvey_buscar_contatos(_q text)
 RETURNS TABLE(id uuid, name text, email text, phone text, cpf text, created_at timestamptz)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE _t text := trim(coalesce(_q,'')); _d text := regexp_replace(coalesce(_q,''),'\D','','g');
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF length(_t) < 3 THEN RETURN; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.email, c.phone,
    (SELECT d.cpf FROM crm_deals d WHERE d.contact_id=c.id AND d.cpf IS NOT NULL LIMIT 1), c.created_at
  FROM crm_contacts c
  WHERE c.merged_into_contact_id IS NULL AND (
    c.name ILIKE '%'||_t||'%' OR lower(c.email) = lower(_t) OR c.email ILIKE '%'||_t||'%'
    OR (length(_d) >= 8 AND right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = right(_d,9))
    OR (length(_d) = 11 AND EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id=c.id AND d.cpf IS NOT NULL AND regexp_replace(d.cpf,'\D','','g')=_d)))
  ORDER BY c.created_at LIMIT 20;
END $f$;

CREATE OR REPLACE FUNCTION public.harvey_pendencia_vincular(_id uuid, _contact_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE _p harvey_sync_pendencias; _n int;
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  SELECT * INTO _p FROM harvey_sync_pendencias WHERE id=_id AND status='aberta';
  IF _p.id IS NULL THEN RAISE EXCEPTION 'Pendência já resolvida ou inexistente'; END IF;
  IF NOT EXISTS (SELECT 1 FROM crm_contacts WHERE id=_contact_id) THEN RAISE EXCEPTION 'Contato não encontrado'; END IF;
  _n := hc_private.aplicar_contato(_p, _contact_id, 'manual', auth.uid());
  RETURN jsonb_build_object('registros', _n);
END $f$;

CREATE OR REPLACE FUNCTION public.harvey_pendencia_criar_contato(_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE _p harvey_sync_pendencias; _c uuid; _n int;
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  SELECT * INTO _p FROM harvey_sync_pendencias WHERE id=_id AND status='aberta';
  IF _p.id IS NULL THEN RAISE EXCEPTION 'Pendência já resolvida ou inexistente'; END IF;
  IF _p.motivo <> 'sem_casamento' THEN RAISE EXCEPTION 'Esta pendência tem contatos candidatos; escolha um deles'; END IF;
  INSERT INTO crm_contacts (clint_id, name, email, phone, custom_fields)
  VALUES ('harvey-'||coalesce(_p.harvey_cliente_id, _p.id::text), coalesce(nullif(trim(_p.nome),''),'Cliente HARVEY'), _p.email, _p.telefone,
          jsonb_build_object('harvey_cliente_id', _p.harvey_cliente_id, 'cpf', _p.cpf, 'origem','harvey_credito'))
  RETURNING id INTO _c;
  _n := hc_private.aplicar_contato(_p, _c, 'manual_novo_contato', auth.uid());
  RETURN jsonb_build_object('contact_id', _c, 'registros', _n);
END $f$;

REVOKE ALL ON FUNCTION public.harvey_pendencia_candidatos(uuid), public.harvey_buscar_contatos(text), public.harvey_pendencia_vincular(uuid,uuid), public.harvey_pendencia_criar_contato(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.harvey_pendencia_candidatos(uuid), public.harvey_buscar_contatos(text), public.harvey_pendencia_vincular(uuid,uuid), public.harvey_pendencia_criar_contato(uuid) TO authenticated;