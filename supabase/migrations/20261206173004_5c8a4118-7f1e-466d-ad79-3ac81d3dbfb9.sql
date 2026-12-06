
CREATE SCHEMA IF NOT EXISTS hc_private;
REVOKE ALL ON SCHEMA hc_private FROM public, anon, authenticated;
GRANT USAGE ON SCHEMA hc_private TO service_role;

CREATE TABLE public.harvey_sync_recebidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text,
  payload jsonb NOT NULL,
  assinatura_ok boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('ok','erro','adiado','pendente')),
  erro text,
  recebido_em timestamptz NOT NULL DEFAULT now(),
  processado_em timestamptz
);
GRANT SELECT ON public.harvey_sync_recebidos TO authenticated;
GRANT ALL ON public.harvey_sync_recebidos TO service_role;
ALTER TABLE public.harvey_sync_recebidos ENABLE ROW LEVEL SECURITY;
CREATE INDEX harvey_sync_recebidos_recebido_idx ON public.harvey_sync_recebidos (recebido_em DESC);
CREATE INDEX harvey_sync_recebidos_status_idx ON public.harvey_sync_recebidos (status);

CREATE TABLE public.harvey_credito_os (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  harvey_os_id text NOT NULL UNIQUE,
  numero_os text,
  contact_id uuid,
  cpf text,
  harvey_cliente_id text,
  email text,
  telefone text,
  nome_cliente text,
  tipo_credito text,
  status text,
  valor_solicitado numeric,
  valor_imovel numeric,
  prazo_meses integer,
  responsavel_harvey_id text,
  responsavel_nome text,
  atribuido_em timestamptz,
  criado_em_harvey timestamptz,
  atualizado_em_harvey timestamptz,
  recebido_em timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.harvey_credito_os TO authenticated;
GRANT ALL ON public.harvey_credito_os TO service_role;
ALTER TABLE public.harvey_credito_os ENABLE ROW LEVEL SECURITY;
CREATE INDEX harvey_credito_os_contact_idx ON public.harvey_credito_os (contact_id);
CREATE INDEX harvey_credito_os_cpf_idx ON public.harvey_credito_os (cpf);
CREATE INDEX harvey_credito_os_cliente_idx ON public.harvey_credito_os (harvey_cliente_id);

CREATE TABLE public.harvey_credito_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  harvey_evento_id text NOT NULL UNIQUE,
  harvey_os_id text NOT NULL,
  numero_os text,
  tipo text NOT NULL CHECK (tipo IN ('transferencia','historico')),
  de_nome text,
  para_nome text,
  acao text,
  descricao text,
  motivo text,
  interno boolean,
  ocorrido_em timestamptz,
  recebido_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.harvey_credito_eventos TO authenticated;
GRANT ALL ON public.harvey_credito_eventos TO service_role;
ALTER TABLE public.harvey_credito_eventos ENABLE ROW LEVEL SECURITY;
CREATE INDEX harvey_credito_eventos_os_idx ON public.harvey_credito_eventos (harvey_os_id, ocorrido_em);

CREATE TABLE public.harvey_sync_pendencias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recebido_id uuid REFERENCES public.harvey_sync_recebidos(id) ON DELETE SET NULL,
  harvey_os_id text,
  harvey_cliente_id text,
  cpf text,
  email text,
  nome text,
  motivo text NOT NULL CHECK (motivo IN ('sem_casamento','multiplos_candidatos')),
  candidatos jsonb,
  status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','resolvida')),
  tentativas integer NOT NULL DEFAULT 0,
  criada_em timestamptz NOT NULL DEFAULT now(),
  resolvida_em timestamptz
);
GRANT SELECT ON public.harvey_sync_pendencias TO authenticated;
GRANT ALL ON public.harvey_sync_pendencias TO service_role;
ALTER TABLE public.harvey_sync_pendencias ENABLE ROW LEVEL SECURITY;
CREATE INDEX harvey_sync_pendencias_status_idx ON public.harvey_sync_pendencias (status, criada_em DESC);
CREATE INDEX harvey_sync_pendencias_recebido_idx ON public.harvey_sync_pendencias (recebido_id);
CREATE UNIQUE INDEX harvey_sync_pendencias_os_aberta_uq ON public.harvey_sync_pendencias (harvey_os_id) WHERE status = 'aberta';

-- BU Crédito: mesmo mecanismo do menu (/credito/crm), profiles.squad contém 'credito'.
CREATE OR REPLACE FUNCTION public.harvey_pode_ler_credito()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR public.has_role(auth.uid(),'coordenador')
      OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND 'credito' = ANY(p.squad));
$$;
REVOKE ALL ON FUNCTION public.harvey_pode_ler_credito() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.harvey_pode_ler_credito() TO authenticated, service_role;

CREATE POLICY "Gestão lê recebidos HARVEY" ON public.harvey_sync_recebidos FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR public.has_role(auth.uid(),'coordenador'));
CREATE POLICY "Gestão e BU Crédito leem OS HARVEY" ON public.harvey_credito_os FOR SELECT TO authenticated
  USING ((SELECT public.harvey_pode_ler_credito()));
CREATE POLICY "Gestão e BU Crédito leem eventos HARVEY" ON public.harvey_credito_eventos FOR SELECT TO authenticated
  USING ((SELECT public.harvey_pode_ler_credito()));
CREATE POLICY "Gestão lê pendências HARVEY" ON public.harvey_sync_pendencias FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR public.has_role(auth.uid(),'coordenador'));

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
     WHERE d.contact_id IS NOT NULL AND regexp_replace(coalesce(d.cpf,''),'\D','','g') = _c;
    IF coalesce(cardinality(_ids),0) = 0 THEN
      SELECT array_agg(DISTINCT c.id) INTO _ids FROM hubla_transactions h
        JOIN crm_contacts c ON lower(trim(c.email)) = lower(trim(h.customer_email))
       WHERE regexp_replace(coalesce(h.customer_document,''),'\D','','g') = _c
         AND coalesce(h.customer_email,'') <> '';
    END IF;
    _via := 'cpf';
  END IF;
  IF coalesce(cardinality(_ids),0) = 0 AND nullif(trim(coalesce(_hid,'')),'') IS NOT NULL THEN
    SELECT array_agg(DISTINCT d.contact_id) INTO _ids FROM crm_deals d
     WHERE d.contact_id IS NOT NULL AND d.custom_fields->>'harvey_cliente_id' = trim(_hid);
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
    INSERT INTO harvey_credito_os AS t (harvey_os_id, numero_os, contact_id, cpf, harvey_cliente_id, email, telefone, nome_cliente,
      tipo_credito, status, valor_solicitado, valor_imovel, prazo_meses, responsavel_harvey_id, responsavel_nome, atribuido_em,
      criado_em_harvey, atualizado_em_harvey)
    VALUES (_osid, _os->>'numero_os', (_m->>'contact_id')::uuid, _cpf, _cli->>'harvey_cliente_id', lower(nullif(trim(_cli->>'email'),'')),
      _cli->>'telefone', _cli->>'nome', _os->>'tipo_credito', _os->>'status', (_os->>'valor_solicitado')::numeric,
      (_os->>'valor_imovel')::numeric, (_os->>'prazo_meses')::int, _os->'responsavel'->>'id', _os->'responsavel'->>'nome',
      (_os->>'atribuido_em')::timestamptz, (_os->>'criado_em')::timestamptz, _novo)
    ON CONFLICT (harvey_os_id) DO UPDATE SET
      numero_os = EXCLUDED.numero_os, contact_id = coalesce(EXCLUDED.contact_id, t.contact_id), cpf = coalesce(EXCLUDED.cpf, t.cpf),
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
    INSERT INTO harvey_credito_eventos (harvey_evento_id, harvey_os_id, numero_os, tipo, de_nome, para_nome, acao, descricao, motivo, interno, ocorrido_em)
    VALUES (CASE WHEN _tipo='credito.os_transferencia.v1' THEN 'transf:' ELSE 'hist:' END || (_ev->>'id'), _osid,
      coalesce(_ev->>'numero_os', _item->'os'->>'numero_os'),
      CASE WHEN _tipo='credito.os_transferencia.v1' THEN 'transferencia' ELSE 'historico' END,
      coalesce(_ev->>'de_nome', _ev->>'de_operador'),
      coalesce(_ev->>'para_nome', _ev->>'para_operador'),
      _ev->>'acao', _ev->>'descricao', _ev->>'motivo', (_ev->>'interno')::boolean,
      coalesce((_ev->>'created_at')::timestamptz, (_ev->>'ocorrido_em')::timestamptz))
    ON CONFLICT (harvey_evento_id) DO NOTHING;
    GET DIAGNOSTICS _n = ROW_COUNT;
    RETURN jsonb_build_object('status','ok','duplicado', _n = 0);
  END IF;
  RAISE EXCEPTION 'tipo desconhecido: %', _tipo;
END $$;

CREATE OR REPLACE FUNCTION public.harvey_credito_receber(_tipo text, _item jsonb, _assinatura_ok boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _id uuid; _r jsonb;
BEGIN
  INSERT INTO harvey_sync_recebidos (tipo, payload, assinatura_ok, status) VALUES (_tipo, _item, _assinatura_ok, 'pendente') RETURNING id INTO _id;
  IF NOT _assinatura_ok THEN
    UPDATE harvey_sync_recebidos SET status='erro', erro='assinatura inválida', processado_em=now() WHERE id=_id;
    RETURN jsonb_build_object('id',_id,'status','erro','erro','assinatura inválida');
  END IF;
  BEGIN
    _r := hc_private.processar(_id, _tipo, _item);
  EXCEPTION WHEN OTHERS THEN
    UPDATE harvey_sync_recebidos SET status='erro', erro=SQLERRM, processado_em=now() WHERE id=_id;
    RETURN jsonb_build_object('id',_id,'status','erro','erro',SQLERRM);
  END;
  UPDATE harvey_sync_recebidos SET status=_r->>'status', processado_em=now() WHERE id=_id;
  RETURN _r || jsonb_build_object('id',_id);
END $$;
REVOKE ALL ON FUNCTION public.harvey_credito_receber(text, jsonb, boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.harvey_credito_receber(text, jsonb, boolean) TO service_role;
REVOKE ALL ON FUNCTION hc_private.casar_contato(text,text,text) FROM public;
REVOKE ALL ON FUNCTION hc_private.processar(uuid,text,jsonb) FROM public;
GRANT EXECUTE ON FUNCTION hc_private.casar_contato(text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION hc_private.processar(uuid,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.harvey_credito_reprocessar(_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _p record; _m jsonb; _res int := 0; _tot int := 0;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Apenas admin pode reprocessar'; END IF;
  FOR _p IN SELECT * FROM harvey_sync_pendencias WHERE status='aberta' AND (_id IS NULL OR id=_id) LOOP
    _tot := _tot + 1;
    _m := hc_private.casar_contato(_p.cpf, _p.harvey_cliente_id, _p.email);
    IF _m ? 'contact_id' THEN
      UPDATE harvey_credito_os SET contact_id = (_m->>'contact_id')::uuid, updated_at = now() WHERE harvey_os_id = _p.harvey_os_id AND contact_id IS NULL;
      UPDATE harvey_sync_pendencias SET status='resolvida', resolvida_em=now(), tentativas=tentativas+1 WHERE id=_p.id;
      _res := _res + 1;
    ELSE
      UPDATE harvey_sync_pendencias SET motivo=_m->>'motivo', candidatos=_m->'candidatos', tentativas=tentativas+1 WHERE id=_p.id;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('analisadas',_tot,'resolvidas',_res);
END $$;
REVOKE ALL ON FUNCTION public.harvey_credito_reprocessar(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.harvey_credito_reprocessar(uuid) TO authenticated, service_role;
