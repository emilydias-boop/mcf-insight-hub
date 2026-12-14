-- Envio automático das cotas de consórcio ao HARVEY (payload v2). Só acrescenta; nada de cobrança/atribuição é alterado.
CREATE SCHEMA IF NOT EXISTS harvey_private;
GRANT USAGE ON SCHEMA harvey_private TO authenticated, service_role;

ALTER TABLE public.consorcio_harvey_envios
  ADD COLUMN IF NOT EXISTS payload_hash text,
  ADD COLUMN IF NOT EXISTS versao text,
  ADD COLUMN IF NOT EXISTS origem text,
  ADD COLUMN IF NOT EXISTS execucao_id uuid;

CREATE TABLE public.consorcio_harvey_sync_execucoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  origem text NOT NULL CHECK (origem IN ('manual','automatico')),
  disparado_por uuid,
  filtro_card_ids uuid[],
  status text NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('em_andamento','concluida','interrompida')),
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  ultimo_passo_em timestamptz NOT NULL DEFAULT now(),
  finalizado_em timestamptz,
  examinadas integer NOT NULL DEFAULT 0,
  enviadas integer NOT NULL DEFAULT 0,
  erros integer NOT NULL DEFAULT 0,
  sem_documento integer NOT NULL DEFAULT 0,
  canceladas integer NOT NULL DEFAULT 0,
  mensagem text
);
CREATE INDEX consorcio_harvey_sync_execucoes_inicio_idx ON public.consorcio_harvey_sync_execucoes (iniciado_em DESC);
GRANT SELECT ON public.consorcio_harvey_sync_execucoes TO authenticated;
GRANT ALL ON public.consorcio_harvey_sync_execucoes TO service_role;
ALTER TABLE public.consorcio_harvey_sync_execucoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins veem execucoes HARVEY" ON public.consorcio_harvey_sync_execucoes FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- Último conteúdo aceito pelo HARVEY por cota. Sem FK de propósito: precisa sobreviver à exclusão da cota.
CREATE TABLE public.consorcio_harvey_sync_estado (
  card_id uuid PRIMARY KEY,
  payload_hash text,
  status_enviado text,
  payload jsonb,
  sem_documento boolean NOT NULL DEFAULT false,
  ultimo_envio_em timestamptz,
  ultimo_erro text,
  ultimo_erro_em timestamptz,
  tentativas integer NOT NULL DEFAULT 0,
  encerrado_em timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX consorcio_harvey_sync_estado_erro_idx ON public.consorcio_harvey_sync_estado (ultimo_erro_em) WHERE ultimo_erro IS NOT NULL;
GRANT SELECT ON public.consorcio_harvey_sync_estado TO authenticated;
GRANT ALL ON public.consorcio_harvey_sync_estado TO service_role;
ALTER TABLE public.consorcio_harvey_sync_estado ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins veem estado HARVEY" ON public.consorcio_harvey_sync_estado FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- Bilhetes internos de uso único: a rotina só roda com um deles.
CREATE TABLE public.consorcio_harvey_sync_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  execucao_id uuid NOT NULL REFERENCES public.consorcio_harvey_sync_execucoes(id) ON DELETE CASCADE,
  cursor_id uuid,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX consorcio_harvey_sync_tickets_execucao_idx ON public.consorcio_harvey_sync_tickets (execucao_id);
GRANT ALL ON public.consorcio_harvey_sync_tickets TO service_role;
ALTER TABLE public.consorcio_harvey_sync_tickets ENABLE ROW LEVEL SECURITY;

-- Cotas já enviadas no formato antigo entram no controle (para o último envio como cancelada, se for o caso).
INSERT INTO public.consorcio_harvey_sync_estado (card_id, payload, ultimo_envio_em)
SELECT DISTINCT ON (card_id) card_id, payload, updated_at FROM public.consorcio_harvey_envios
WHERE status = 'enviado' ORDER BY card_id, updated_at DESC
ON CONFLICT (card_id) DO NOTHING;

-- Conteúdo v2 de uma cota.
CREATE FUNCTION harvey_private.payload_v2(p_card_id uuid, p_mes text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.consortium_cards%ROWTYPE;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_mes text := coalesce(p_mes, to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM'));
  v_cpf text; v_cnpj text; v_doc text; v_status text; v_meses jsonb; v_prox jsonb;
  v_total int; v_pagas int; v_atraso int; v_valor_pago numeric; v_valor_atraso numeric;
BEGIN
  SELECT * INTO c FROM public.consortium_cards WHERE id = p_card_id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT coalesce(jsonb_agg(m ORDER BY m->>'mes' DESC), '[]'::jsonb) INTO v_meses
  FROM jsonb_array_elements(coalesce(public.consorcio_relatorio_cota(p_card_id)->'meses', '[]'::jsonb)) m
  WHERE m->>'mes' <= v_mes;

  v_cpf := regexp_replace(coalesce(c.cpf, ''), '\D', '', 'g');
  v_cnpj := regexp_replace(coalesce(c.cnpj, ''), '\D', '', 'g');
  v_doc := nullif(CASE WHEN c.tipo_pessoa = 'pj' THEN coalesce(nullif(v_cnpj, ''), v_cpf)
                       ELSE coalesce(nullif(v_cpf, ''), v_cnpj) END, '');

  SELECT count(*), count(*) FILTER (WHERE pago), coalesce(sum(valor_parcela) FILTER (WHERE pago), 0),
         count(*) FILTER (WHERE tipo = 'cliente' AND NOT pago AND data_vencimento < v_hoje),
         coalesce(sum(valor_parcela) FILTER (WHERE tipo = 'cliente' AND NOT pago AND data_vencimento < v_hoje), 0)
    INTO v_total, v_pagas, v_valor_pago, v_atraso, v_valor_atraso
  FROM (SELECT i.tipo, i.valor_parcela, i.data_vencimento,
               (i.status IS NOT DISTINCT FROM 'pago' OR i.data_pagamento IS NOT NULL) AS pago
        FROM public.consortium_installments i WHERE i.card_id = c.id) x;

  SELECT jsonb_build_object('numero', i.numero_parcela, 'vencimento', i.data_vencimento, 'valor', i.valor_parcela) INTO v_prox
  FROM public.consortium_installments i
  WHERE i.card_id = c.id AND i.tipo = 'cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL
    AND i.data_vencimento >= v_hoje
  ORDER BY i.data_vencimento, i.numero_parcela LIMIT 1;

  v_status := CASE
    WHEN c.status IN ('cancelado', 'inativo') THEN 'cancelada'
    WHEN v_total > 0 AND v_pagas = v_total THEN 'quitada'
    WHEN c.status = 'contemplado' THEN 'contemplada'
    WHEN c.status = 'descontemplado' THEN 'descontemplada'
    ELSE 'ativa' END;

  RETURN jsonb_build_object(
    'tipo', 'consorcio.relatorio_cota.v2',
    'mes_referencia', v_mes,
    'cota', jsonb_build_object(
      'id', c.id,
      'cliente', coalesce(nullif(btrim(c.nome_completo), ''), nullif(btrim(c.razao_social), '')),
      'documento', v_doc,
      'email', coalesce(nullif(btrim(c.email), ''), nullif(btrim(c.email_comercial), '')),
      'grupo', c.grupo, 'cota', c.cota, 'valor_credito', c.valor_credito,
      'tipo_produto', c.tipo_produto,
      'tipo_produto_label', coalesce((SELECT o.label FROM public.consorcio_tipo_produto_options o WHERE o.name = c.tipo_produto LIMIT 1), initcap(c.tipo_produto)),
      'administradora', 'Embracon',
      'data_contratacao', c.data_contratacao,
      'status', v_status,
      'data_contemplacao', c.data_contemplacao,
      'motivo_contemplacao', c.motivo_contemplacao),
    'adimplencia', jsonb_build_object(
      'situacao', CASE WHEN v_total = 0 THEN 'sem_informacao' WHEN v_atraso > 0 THEN 'em_atraso' ELSE 'adimplente' END,
      'parcelas_pagas', v_pagas, 'parcelas_total', v_total, 'parcelas_em_atraso', v_atraso,
      'valor_pago', v_valor_pago, 'valor_em_atraso', v_valor_atraso,
      'proxima_parcela', v_prox,
      'atualizado_em', now()),
    'meses', v_meses);
END $$;

-- Impressão digital do conteúdo, ignorando o momento do cálculo.
CREATE FUNCTION harvey_private.hash_payload(p jsonb) RETURNS text LANGUAGE sql IMMUTABLE AS
$$ SELECT md5((p #- '{adimplencia,atualizado_em}')::text) $$;

CREATE FUNCTION harvey_private.item(p_card_id uuid, p_mes text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p jsonb := harvey_private.payload_v2(p_card_id, p_mes);
BEGIN
  IF p IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('card_id', p_card_id, 'payload', p, 'hash', harvey_private.hash_payload(p));
END $$;

-- Um bloco da varredura: devolve só o que precisa ser enviado.
CREATE FUNCTION harvey_private.lote(p_execucao uuid, p_cursor uuid, p_tamanho int DEFAULT 40)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ex public.consorcio_harvey_sync_execucoes%ROWTYPE;
  r record; it jsonb; p jsonb; itens jsonb := '[]'::jsonb;
  n int := 0; exam int := 0; prox uuid;
  v_mes text := to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM');
BEGIN
  SELECT * INTO ex FROM public.consorcio_harvey_sync_execucoes WHERE id = p_execucao;
  IF NOT FOUND OR ex.status <> 'em_andamento' THEN RAISE EXCEPTION 'execucao_invalida'; END IF;

  FOR r IN
    SELECT c.id, c.status, e.payload_hash, e.ultimo_envio_em, e.encerrado_em
    FROM public.consortium_cards c
    LEFT JOIN public.consorcio_harvey_sync_estado e ON e.card_id = c.id
    WHERE (p_cursor IS NULL OR c.id > p_cursor)
      AND (ex.filtro_card_ids IS NULL OR c.id = ANY (ex.filtro_card_ids))
    ORDER BY c.id LIMIT greatest(p_tamanho, 1)
  LOOP
    n := n + 1; prox := r.id;
    IF r.status IN ('ativo', 'contemplado', 'descontemplado') THEN
      exam := exam + 1; it := harvey_private.item(r.id, v_mes);
      IF ex.filtro_card_ids IS NOT NULL OR r.payload_hash IS DISTINCT FROM it->>'hash' THEN itens := itens || jsonb_build_array(it); END IF;
    ELSIF ex.filtro_card_ids IS NOT NULL OR (r.ultimo_envio_em IS NOT NULL AND r.encerrado_em IS NULL) THEN
      -- cancelada/inativa: vai uma última vez
      exam := exam + 1; itens := itens || jsonb_build_array(harvey_private.item(r.id, v_mes));
    END IF;
  END LOOP;

  IF n < greatest(p_tamanho, 1) THEN
    prox := NULL;
    IF ex.filtro_card_ids IS NULL THEN
      -- cotas excluídas do cadastro: último envio como cancelada, a partir da última ficha aceita
      FOR r IN
        SELECT e.card_id, e.payload FROM public.consorcio_harvey_sync_estado e
        WHERE e.encerrado_em IS NULL AND e.ultimo_envio_em IS NOT NULL AND e.payload IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM public.consortium_cards c WHERE c.id = e.card_id)
      LOOP
        exam := exam + 1;
        p := jsonb_build_object('tipo', 'consorcio.relatorio_cota.v2', 'mes_referencia', v_mes,
          'cota', coalesce(r.payload->'cota', '{}'::jsonb) || jsonb_build_object('id', r.card_id, 'status', 'cancelada'),
          'adimplencia', coalesce(r.payload->'adimplencia', jsonb_build_object('situacao', 'sem_informacao')) || jsonb_build_object('atualizado_em', now()),
          'meses', coalesce(r.payload->'meses', '[]'::jsonb));
        itens := itens || jsonb_build_array(jsonb_build_object('card_id', r.card_id, 'payload', p, 'hash', harvey_private.hash_payload(p)));
      END LOOP;
    END IF;
  END IF;

  UPDATE public.consorcio_harvey_sync_execucoes SET examinadas = examinadas + exam, ultimo_passo_em = now() WHERE id = p_execucao;
  RETURN jsonb_build_object('proximo_cursor', prox, 'examinadas', exam, 'itens', itens);
END $$;

-- Grava o resultado de um envio (log por cota+mês, estado e totais da execução).
CREATE FUNCTION harvey_private.registrar(p_execucao uuid, p_card_id uuid, p_payload jsonb, p_hash text, p_ok boolean,
  p_http int, p_erro text, p_user uuid, p_origem text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_status text := p_payload #>> '{cota,status}';
  v_semdoc boolean := (p_payload #>> '{cota,documento}') IS NULL;
BEGIN
  IF EXISTS (SELECT 1 FROM public.consortium_cards WHERE id = p_card_id) THEN
    INSERT INTO public.consorcio_harvey_envios (card_id, mes_referencia, status, http_status, erro, payload, enviado_por, updated_at, payload_hash, versao, origem, execucao_id)
    VALUES (p_card_id, p_payload->>'mes_referencia', CASE WHEN p_ok THEN 'enviado' ELSE 'erro' END, p_http, p_erro, p_payload, p_user, now(), p_hash, 'v2', p_origem, p_execucao)
    ON CONFLICT (card_id, mes_referencia) DO UPDATE SET status = EXCLUDED.status, http_status = EXCLUDED.http_status, erro = EXCLUDED.erro,
      payload = EXCLUDED.payload, enviado_por = EXCLUDED.enviado_por, updated_at = now(), payload_hash = EXCLUDED.payload_hash,
      versao = EXCLUDED.versao, origem = EXCLUDED.origem, execucao_id = EXCLUDED.execucao_id;
  END IF;

  IF p_ok THEN
    INSERT INTO public.consorcio_harvey_sync_estado (card_id, payload_hash, status_enviado, payload, sem_documento, ultimo_envio_em, encerrado_em)
    VALUES (p_card_id, p_hash, v_status, p_payload, v_semdoc, now(), CASE WHEN v_status = 'cancelada' THEN now() END)
    ON CONFLICT (card_id) DO UPDATE SET payload_hash = EXCLUDED.payload_hash, status_enviado = EXCLUDED.status_enviado, payload = EXCLUDED.payload,
      sem_documento = EXCLUDED.sem_documento, ultimo_envio_em = now(), ultimo_erro = NULL, ultimo_erro_em = NULL, tentativas = 0,
      encerrado_em = EXCLUDED.encerrado_em, updated_at = now();
  ELSE
    INSERT INTO public.consorcio_harvey_sync_estado (card_id, sem_documento, ultimo_erro, ultimo_erro_em, tentativas)
    VALUES (p_card_id, v_semdoc, left(coalesce(p_erro, 'erro'), 500), now(), 1)
    ON CONFLICT (card_id) DO UPDATE SET sem_documento = EXCLUDED.sem_documento, ultimo_erro = EXCLUDED.ultimo_erro, ultimo_erro_em = now(),
      tentativas = public.consorcio_harvey_sync_estado.tentativas + 1, updated_at = now();
  END IF;

  IF p_execucao IS NOT NULL THEN
    UPDATE public.consorcio_harvey_sync_execucoes SET
      enviadas = enviadas + (p_ok)::int, erros = erros + (NOT p_ok)::int,
      sem_documento = sem_documento + (p_ok AND v_semdoc)::int,
      canceladas = canceladas + (p_ok AND v_status = 'cancelada')::int,
      ultimo_passo_em = now()
    WHERE id = p_execucao;
  END IF;
END $$;

CREATE FUNCTION harvey_private.encerrar(p_execucao uuid, p_status text, p_mensagem text DEFAULT NULL)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.consorcio_harvey_sync_execucoes SET status = p_status, mensagem = p_mensagem, finalizado_em = now(), ultimo_passo_em = now()
  WHERE id = p_execucao AND status = 'em_andamento';
$$;

-- Emite um bilhete de uso único e chama a rotina (também usado para continuar de onde parou).
CREATE FUNCTION harvey_private.chamar(p_execucao uuid, p_cursor uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_token text := gen_random_uuid()::text || gen_random_uuid()::text;
BEGIN
  INSERT INTO public.consorcio_harvey_sync_tickets (token_hash, execucao_id, cursor_id, expires_at)
  VALUES (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), p_execucao, p_cursor, now() + interval '5 minutes');
  PERFORM net.http_post(
    url := 'https://rehcfgqvigfcekiipqkc.supabase.co/functions/v1/harvey-cotas-sync',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-harvey-sync-token', v_token),
    body := '{}'::jsonb);
END $$;

CREATE FUNCTION harvey_private.iniciar(p_origem text, p_user uuid, p_card_ids uuid[] DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('harvey_cotas_sync'));
  UPDATE public.consorcio_harvey_sync_execucoes SET status = 'interrompida', finalizado_em = now(), mensagem = 'Parou sem concluir'
  WHERE status = 'em_andamento' AND ultimo_passo_em < now() - interval '15 minutes';
  IF EXISTS (SELECT 1 FROM public.consorcio_harvey_sync_execucoes WHERE status = 'em_andamento') THEN
    RAISE EXCEPTION 'Já existe uma sincronização em andamento.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.consorcio_harvey_sync_execucoes (origem, disparado_por, filtro_card_ids)
  VALUES (p_origem, p_user, CASE WHEN cardinality(p_card_ids) > 0 THEN p_card_ids END) RETURNING id INTO v_id;
  PERFORM harvey_private.chamar(v_id, NULL);
  RETURN v_id;
END $$;

CREATE FUNCTION harvey_private.cron_disparar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM harvey_private.iniciar('automatico', NULL, NULL);
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'harvey_cotas_sync: %', SQLERRM;
END $$;

CREATE FUNCTION harvey_private.exigir_admin() RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Apenas administradores.' USING ERRCODE = '42501';
  END IF;
END $$;

CREATE FUNCTION harvey_private.painel() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v jsonb;
BEGIN
  PERFORM harvey_private.exigir_admin();
  WITH u AS (
    SELECT c.id, coalesce(nullif(btrim(c.nome_completo), ''), nullif(btrim(c.razao_social), ''), 'Sem nome') cliente, c.grupo, c.cota, c.status,
           (regexp_replace(coalesce(c.cpf, '') || coalesce(c.cnpj, ''), '\D', '', 'g') = '') sem_doc,
           e.payload_hash, e.ultimo_erro, e.ultimo_erro_em, e.tentativas, e.ultimo_envio_em
    FROM public.consortium_cards c LEFT JOIN public.consorcio_harvey_sync_estado e ON e.card_id = c.id
    WHERE c.status IN ('ativo', 'contemplado', 'descontemplado')
  )
  SELECT jsonb_build_object(
    'execucao', (SELECT to_jsonb(x) || jsonb_build_object('disparado_por_nome', (SELECT p.full_name FROM public.profiles p WHERE p.id = x.disparado_por))
                 FROM public.consorcio_harvey_sync_execucoes x ORDER BY x.iniciado_em DESC LIMIT 1),
    'ultima_completa', (SELECT to_jsonb(x) FROM public.consorcio_harvey_sync_execucoes x
                        WHERE x.status = 'concluida' AND x.filtro_card_ids IS NULL ORDER BY x.iniciado_em DESC LIMIT 1),
    'totais', jsonb_build_object(
      'carteira', (SELECT count(*) FROM u),
      'no_harvey', (SELECT count(*) FROM u WHERE payload_hash IS NOT NULL AND ultimo_erro IS NULL),
      'com_erro', (SELECT count(*) FROM u WHERE ultimo_erro IS NOT NULL),
      'nunca_enviadas', (SELECT count(*) FROM u WHERE payload_hash IS NULL AND ultimo_erro IS NULL),
      'sem_documento', (SELECT count(*) FROM u WHERE sem_doc),
      'encerradas', (SELECT count(*) FROM public.consorcio_harvey_sync_estado WHERE encerrado_em IS NOT NULL)),
    'erros', coalesce((SELECT jsonb_agg(jsonb_build_object('card_id', e.card_id, 'cliente', coalesce(c.nome_completo, c.razao_social, e.payload #>> '{cota,cliente}', 'Cota excluída'),
        'grupo', coalesce(c.grupo, e.payload #>> '{cota,grupo}'), 'cota', coalesce(c.cota, e.payload #>> '{cota,cota}'),
        'erro', e.ultimo_erro, 'em', e.ultimo_erro_em, 'tentativas', e.tentativas) ORDER BY e.ultimo_erro_em DESC)
      FROM (SELECT * FROM public.consorcio_harvey_sync_estado WHERE ultimo_erro IS NOT NULL ORDER BY ultimo_erro_em DESC LIMIT 500) e
      LEFT JOIN public.consortium_cards c ON c.id = e.card_id), '[]'::jsonb),
    'sem_documento', coalesce((SELECT jsonb_agg(jsonb_build_object('card_id', id, 'cliente', cliente, 'grupo', grupo, 'cota', cota, 'status', status,
        'enviada', payload_hash IS NOT NULL) ORDER BY cliente, grupo, cota) FROM u WHERE sem_doc), '[]'::jsonb)
  ) INTO v;
  RETURN v;
END $$;

CREATE FUNCTION harvey_private.iniciar_admin(p_card_ids uuid[] DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM harvey_private.exigir_admin();
  RETURN harvey_private.iniciar('manual', auth.uid(), p_card_ids);
END $$;

CREATE FUNCTION harvey_private.previa(p_card_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_access_consorcio_pii(auth.uid()) THEN RAISE EXCEPTION 'sem acesso' USING ERRCODE = '42501'; END IF;
  RETURN harvey_private.payload_v2(p_card_id, NULL);
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA harvey_private FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA harvey_private TO service_role;
GRANT EXECUTE ON FUNCTION harvey_private.painel(), harvey_private.iniciar_admin(uuid[]), harvey_private.previa(uuid) TO authenticated;

-- Tela (só admin)
CREATE FUNCTION public.consorcio_harvey_sync_painel() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.painel() $$;
CREATE FUNCTION public.consorcio_harvey_sync_iniciar(p_card_ids uuid[] DEFAULT NULL) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.iniciar_admin(p_card_ids) $$;
-- Prévia do que o cliente vai receber (mesmo acesso da prévia atual)
CREATE FUNCTION public.consorcio_relatorio_cota_v2(p_card_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.previa(p_card_id) $$;
REVOKE ALL ON FUNCTION public.consorcio_harvey_sync_painel(), public.consorcio_harvey_sync_iniciar(uuid[]), public.consorcio_relatorio_cota_v2(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_harvey_sync_painel(), public.consorcio_harvey_sync_iniciar(uuid[]), public.consorcio_relatorio_cota_v2(uuid) TO authenticated, service_role;

-- Rotina (só service_role)
CREATE FUNCTION public.consorcio_harvey_sync_lote(p_execucao uuid, p_cursor uuid, p_tamanho int DEFAULT 40) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.lote(p_execucao, p_cursor, p_tamanho) $$;
CREATE FUNCTION public.consorcio_harvey_sync_item(p_card_id uuid, p_mes text DEFAULT NULL) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.item(p_card_id, p_mes) $$;
CREATE FUNCTION public.consorcio_harvey_sync_registrar(p_execucao uuid, p_card_id uuid, p_payload jsonb, p_hash text, p_ok boolean, p_http int, p_erro text, p_user uuid, p_origem text)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.registrar(p_execucao, p_card_id, p_payload, p_hash, p_ok, p_http, p_erro, p_user, p_origem) $$;
CREATE FUNCTION public.consorcio_harvey_sync_encerrar(p_execucao uuid, p_status text, p_mensagem text DEFAULT NULL) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.encerrar(p_execucao, p_status, p_mensagem) $$;
CREATE FUNCTION public.consorcio_harvey_sync_continuar(p_execucao uuid, p_cursor uuid) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = public AS
$$ SELECT harvey_private.chamar(p_execucao, p_cursor) $$;
REVOKE ALL ON FUNCTION public.consorcio_harvey_sync_lote(uuid, uuid, int), public.consorcio_harvey_sync_item(uuid, text),
  public.consorcio_harvey_sync_registrar(uuid, uuid, jsonb, text, boolean, int, text, uuid, text),
  public.consorcio_harvey_sync_encerrar(uuid, text, text), public.consorcio_harvey_sync_continuar(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consorcio_harvey_sync_lote(uuid, uuid, int), public.consorcio_harvey_sync_item(uuid, text),
  public.consorcio_harvey_sync_registrar(uuid, uuid, jsonb, text, boolean, int, text, uuid, text),
  public.consorcio_harvey_sync_encerrar(uuid, text, text), public.consorcio_harvey_sync_continuar(uuid, uuid) TO service_role;