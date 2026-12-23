-- =====================================================================
-- BU - Radar de Leilões (radar_leiloes) — tudo novo e isolado
-- =====================================================================

-- 1) Grupo, pipeline, etapas, catálogo e mapeamento
INSERT INTO public.crm_groups (id, clint_id, name, display_name, description)
VALUES ('7ada0000-0000-4000-8000-000000000001','bu-radar-leiloes','BU - RADAR DE LEILÕES','BU - RADAR DE LEILÕES','BU Radar de Leilões — criada em 23/12/2026')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.crm_origins (id, clint_id, name, display_name, description, group_id, pipeline_type)
VALUES ('7ada0000-0000-4000-8000-000000000002','pipeline-radar-leiloes-atendimento','Radar de Leilões - Atendimento MCF','Radar de Leilões - Atendimento MCF','Pedidos "Quero que a MCF resolva pra mim" vindos do Radar de Leilões (HARVEY)','7ada0000-0000-4000-8000-000000000001','outros')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.crm_stages (id, clint_id, stage_name, stage_order, color, is_active, origin_id, is_won_stage) VALUES
('7ada0001-0000-4000-8000-000000000001','radar-leiloes-novo-pedido','Novo pedido',0,'#C8FF00',true,'7ada0000-0000-4000-8000-000000000002',false),
('7ada0001-0000-4000-8000-000000000002','radar-leiloes-em-contato','Em contato',1,'#3b82f6',true,'7ada0000-0000-4000-8000-000000000002',false),
('7ada0001-0000-4000-8000-000000000003','radar-leiloes-em-analise','Em análise',2,'#8b5cf6',true,'7ada0000-0000-4000-8000-000000000002',false),
('7ada0001-0000-4000-8000-000000000004','radar-leiloes-dando-lance','Dando lance',3,'#f59e0b',true,'7ada0000-0000-4000-8000-000000000002',false),
('7ada0001-0000-4000-8000-000000000005','radar-leiloes-arrematado','Arrematado',4,'#10b981',true,'7ada0000-0000-4000-8000-000000000002',false),
('7ada0001-0000-4000-8000-000000000006','radar-leiloes-concluido','Concluído',5,'#22c55e',true,'7ada0000-0000-4000-8000-000000000002',false),
('7ada0001-0000-4000-8000-000000000007','radar-leiloes-cancelado','Cancelado / retirado',6,'#ef4444',true,'7ada0000-0000-4000-8000-000000000002',false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bu_catalog (code, label, is_active, sort_order)
VALUES ('radar_leiloes','Radar de Leilões',true,9) ON CONFLICT (code) DO NOTHING;

INSERT INTO public.bu_origin_mapping (bu, entity_type, entity_id, is_default) VALUES
('radar_leiloes','group','7ada0000-0000-4000-8000-000000000001',true),
('radar_leiloes','origin','7ada0000-0000-4000-8000-000000000002',true)
ON CONFLICT (bu, entity_type, entity_id) DO NOTHING;

-- 2) Origem do card: aceita também 'harvey_radar' (valores existentes continuam válidos)
ALTER TABLE public.crm_deals DROP CONSTRAINT crm_deals_data_source_check;
ALTER TABLE public.crm_deals ADD CONSTRAINT crm_deals_data_source_check
  CHECK (data_source = ANY (ARRAY['csv','webhook','manual','bubble','replication','pos_venda_encaminhamento','harvey_radar'])) NOT VALID;
ALTER TABLE public.crm_deals VALIDATE CONSTRAINT crm_deals_data_source_check;

-- 3) Quem acessa a BU: admin ou usuário com a BU no cadastro
CREATE OR REPLACE FUNCTION public.radar_leiloes_pode_acessar()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.profiles p
       WHERE p.id = auth.uid()
         AND 'radar_leiloes' = ANY (coalesce(p.squad, '{}'::text[]))
         AND coalesce(p.access_status, 'ativo') NOT IN ('inativo', 'bloqueado', 'desativado')
    )
  );
$$;
REVOKE ALL ON FUNCTION public.radar_leiloes_pode_acessar() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.radar_leiloes_pode_acessar() TO anon, authenticated, service_role;

-- 4) Esquema interno
CREATE SCHEMA IF NOT EXISTS rl_private;
REVOKE ALL ON SCHEMA rl_private FROM PUBLIC;
GRANT USAGE ON SCHEMA rl_private TO anon, authenticated, service_role;

CREATE TABLE rl_private.clientes (
  harvey_cliente_id uuid PRIMARY KEY,
  contact_id uuid,
  ultimo_gerado_em timestamptz,
  ultimo_evento_id uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE rl_private.eventos (
  id_evento uuid PRIMARY KEY,
  harvey_cliente_id uuid NOT NULL,
  gerado_em timestamptz,
  resultado text NOT NULL,
  deal_id uuid,
  recebido_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX eventos_cliente_idx ON rl_private.eventos (harvey_cliente_id, recebido_em DESC);
REVOKE ALL ON rl_private.clientes, rl_private.eventos FROM PUBLIC, anon, authenticated;
GRANT ALL ON rl_private.clientes, rl_private.eventos TO service_role;

-- 5) Imóveis da carteira por card
CREATE TABLE public.radar_leiloes_imoveis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.crm_deals(id) ON DELETE CASCADE,
  harvey_cliente_id uuid NOT NULL,
  imovel_id text NOT NULL,
  titulo text,
  endereco text,
  bairro text,
  cidade text,
  uf text,
  modalidade text,
  preco numeric,
  avaliacao numeric,
  etapa_cliente text,
  pedido_mcf boolean NOT NULL DEFAULT false,
  pedido_em timestamptz,
  situacao_pedido text,
  ja_pedido boolean NOT NULL DEFAULT false,
  removido boolean NOT NULL DEFAULT false,
  removido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (deal_id, imovel_id)
);
CREATE INDEX radar_leiloes_imoveis_cliente_idx ON public.radar_leiloes_imoveis (harvey_cliente_id, imovel_id);
GRANT SELECT ON public.radar_leiloes_imoveis TO authenticated;
GRANT ALL ON public.radar_leiloes_imoveis TO service_role;
ALTER TABLE public.radar_leiloes_imoveis ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Radar de Leilões: admin e BU leem imóveis" ON public.radar_leiloes_imoveis
  FOR SELECT TO authenticated USING ((SELECT public.radar_leiloes_pode_acessar()));
CREATE TRIGGER trg_radar_leiloes_imoveis_updated BEFORE UPDATE ON public.radar_leiloes_imoveis
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 6) RLS dos cards: restrição só para a pipeline do Radar; demais pipelines intactas
CREATE POLICY "Radar de Leilões: só admin e BU" ON public.crm_deals
  AS RESTRICTIVE FOR ALL TO public
  USING (origin_id IS DISTINCT FROM '7ada0000-0000-4000-8000-000000000002'::uuid OR (SELECT public.radar_leiloes_pode_acessar()))
  WITH CHECK (origin_id IS DISTINCT FROM '7ada0000-0000-4000-8000-000000000002'::uuid OR (SELECT public.radar_leiloes_pode_acessar()));

CREATE POLICY "Radar de Leilões: BU atualiza cards" ON public.crm_deals
  FOR UPDATE TO authenticated
  USING (origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid AND (SELECT public.radar_leiloes_pode_acessar()))
  WITH CHECK (origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid AND (SELECT public.radar_leiloes_pode_acessar()));

-- Histórico dos cards do Radar: mesma restrição
CREATE OR REPLACE FUNCTION rl_private.deal_ids_txt()
RETURNS SETOF text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT d.id::text FROM public.crm_deals d WHERE d.origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid;
$$;
REVOKE ALL ON FUNCTION rl_private.deal_ids_txt() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rl_private.deal_ids_txt() TO anon, authenticated, service_role;

CREATE POLICY "Radar de Leilões: histórico só admin e BU" ON public.deal_activities
  AS RESTRICTIVE FOR SELECT TO public
  USING ((SELECT public.radar_leiloes_pode_acessar()) OR deal_id NOT IN (SELECT rl_private.deal_ids_txt()));

-- 7) Leitura normalizada da carteira recebida
CREATE OR REPLACE FUNCTION rl_private.imoveis_payload(p jsonb)
RETURNS TABLE (imovel_id text, titulo text, endereco text, bairro text, cidade text, uf text, modalidade text,
               preco numeric, avaliacao numeric, etapa_cliente text, ativo boolean, pedido_em timestamptz, situacao_pedido text)
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT DISTINCT ON (btrim(e->>'imovel_id'))
         btrim(e->>'imovel_id'),
         nullif(btrim(e->>'titulo'),''), nullif(btrim(e->>'endereco'),''), nullif(btrim(e->>'bairro'),''),
         nullif(btrim(e->>'cidade'),''), nullif(btrim(e->>'uf'),''), nullif(btrim(e->>'modalidade'),''),
         nullif(e->>'preco','')::numeric, nullif(e->>'avaliacao','')::numeric,
         nullif(btrim(e->>'etapa_cliente'),''),
         coalesce((e->>'pedido_mcf')::boolean, false) AND coalesce(e->>'situacao_pedido','pedido') <> 'retirado',
         nullif(e->>'pedido_em','')::timestamptz,
         nullif(btrim(e->>'situacao_pedido'),'')
    FROM jsonb_array_elements(coalesce(p->'imoveis','[]'::jsonb)) WITH ORDINALITY AS t(e, ord)
   WHERE coalesce(btrim(e->>'imovel_id'),'') <> ''
   ORDER BY btrim(e->>'imovel_id'), ord DESC;
$$;
REVOKE ALL ON FUNCTION rl_private.imoveis_payload(jsonb) FROM PUBLIC, anon, authenticated;

-- Resumo mostrado no card
CREATE OR REPLACE FUNCTION rl_private.resumo(p_deal uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT jsonb_build_object(
    'pedidos_ativos', count(*) FILTER (WHERE r.pedido_mcf AND NOT r.removido),
    'carteira_total', count(*) FILTER (WHERE NOT r.removido),
    'ultimo_pedido', (
      SELECT jsonb_build_object('imovel_id', u.imovel_id, 'titulo', u.titulo, 'cidade', u.cidade, 'uf', u.uf,
                                'preco', u.preco, 'pedido_em', u.pedido_em)
        FROM public.radar_leiloes_imoveis u
       WHERE u.deal_id = p_deal AND u.ja_pedido
       ORDER BY (u.pedido_mcf AND NOT u.removido) DESC, u.pedido_em DESC NULLS LAST, u.created_at DESC
       LIMIT 1),
    'atualizado_em', now())
  FROM public.radar_leiloes_imoveis r WHERE r.deal_id = p_deal;
$$;
REVOKE ALL ON FUNCTION rl_private.resumo(uuid) FROM PUBLIC, anon, authenticated;

-- 8) Gravação transacional do pedido (só service_role)
CREATE OR REPLACE FUNCTION public.radar_leiloes_registrar_pedido(p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c_origin    constant uuid := '7ada0000-0000-4000-8000-000000000002';
  c_novo      constant uuid := '7ada0001-0000-4000-8000-000000000001';
  c_concluido constant uuid := '7ada0001-0000-4000-8000-000000000006';
  c_cancelado constant uuid := '7ada0001-0000-4000-8000-000000000007';
  v_evt uuid; v_cli uuid; v_ger timestamptz;
  v_nome text; v_email text; v_email_norm text; v_tel text; v_phone9 text;
  v_ult timestamptz; v_contact uuid; v_aux uuid; v_i int;
  v_deal uuid; v_stage uuid; v_cf jsonb;
  v_ativos int; v_ativos_antes int := 0;
  v_novos jsonb := '[]'::jsonb; v_retirados jsonb := '[]'::jsonb; v_n int := 0; v_r int := 0;
  v_acao text; v_motivo text; v_radar jsonb; v_lista text;
BEGIN
  IF p->>'evento' IS DISTINCT FROM 'radar.carteira.v1' THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'evento_invalido');
  END IF;
  BEGIN
    v_evt := (p->>'id_evento')::uuid;
    v_cli := (p#>>'{cliente,harvey_cliente_id}')::uuid;
    v_ger := (p->>'gerado_em')::timestamptz;
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'dados_invalidos');
  END;
  IF v_evt IS NULL OR v_cli IS NULL OR v_ger IS NULL OR jsonb_typeof(p->'imoveis') IS DISTINCT FROM 'array' THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'dados_invalidos');
  END IF;

  v_nome  := nullif(btrim(p#>>'{cliente,nome}'), '');
  v_email := nullif(btrim(p#>>'{cliente,email}'), '');
  v_email_norm := lower(v_email);
  v_tel   := nullif(btrim(p#>>'{cliente,telefone}'), '');
  v_phone9 := right(regexp_replace(coalesce(v_tel, ''), '\D', '', 'g'), 9);
  IF length(v_phone9) < 9 THEN v_phone9 := NULL; END IF;

  -- Um cliente por vez
  PERFORM pg_advisory_xact_lock(hashtextextended('radar_leiloes:' || v_cli::text, 0));

  -- Idempotência por id_evento
  IF EXISTS (SELECT 1 FROM rl_private.eventos WHERE id_evento = v_evt) THEN
    RETURN jsonb_build_object('ok', true, 'acao', 'ja_processado');
  END IF;

  SELECT c.contact_id, c.ultimo_gerado_em INTO v_contact, v_ult
    FROM rl_private.clientes c WHERE c.harvey_cliente_id = v_cli;

  -- Evento fora de ordem
  IF v_ult IS NOT NULL AND v_ger < v_ult THEN
    INSERT INTO rl_private.eventos (id_evento, harvey_cliente_id, gerado_em, resultado)
    VALUES (v_evt, v_cli, v_ger, 'evento_antigo');
    RETURN jsonb_build_object('ok', true, 'acao', 'ignorado', 'motivo', 'evento_antigo');
  END IF;

  SELECT count(*) FILTER (WHERE i.ativo) INTO v_ativos FROM rl_private.imoveis_payload(p) i;

  -- Card aberto do cliente (um só)
  SELECT d.id, d.stage_id, coalesce(d.custom_fields, '{}'::jsonb), coalesce(v_contact, d.contact_id)
    INTO v_deal, v_stage, v_cf, v_contact
    FROM public.crm_deals d
   WHERE d.origin_id = c_origin
     AND d.custom_fields ? 'harvey_cliente_id'
     AND d.custom_fields->>'harvey_cliente_id' = v_cli::text
     AND NOT d.is_archived
     AND d.stage_id IS DISTINCT FROM c_concluido
     AND d.stage_id IS DISTINCT FROM c_cancelado
   ORDER BY d.created_at DESC
   LIMIT 1
   FOR UPDATE;

  IF v_deal IS NULL THEN
    -- Pedido NOVO: imóvel nunca pedido antes ou com pedido_em mais recente que o registrado
    SELECT coalesce(jsonb_agg(jsonb_build_object('imovel_id', i.imovel_id, 'titulo', i.titulo, 'cidade', i.cidade, 'uf', i.uf)
                              ORDER BY i.pedido_em DESC NULLS LAST), '[]'::jsonb)
      INTO v_novos
      FROM rl_private.imoveis_payload(p) i
     WHERE i.ativo
       AND NOT EXISTS (
         SELECT 1 FROM public.radar_leiloes_imoveis r
          WHERE r.harvey_cliente_id = v_cli AND r.imovel_id = i.imovel_id AND r.ja_pedido
            AND (i.pedido_em IS NULL OR (r.pedido_em IS NOT NULL AND r.pedido_em >= i.pedido_em)));
    v_n := jsonb_array_length(v_novos);

    IF v_n = 0 THEN
      v_acao := 'ignorado';
      v_motivo := CASE WHEN v_ativos = 0 THEN 'sem_pedido_ativo' ELSE 'sem_pedido_novo' END;
    ELSE
      -- Contato: harvey_cliente_id -> e-mail -> 9 últimos dígitos do telefone -> novo
      FOR v_i IN 1..5 LOOP
        EXIT WHEN v_contact IS NULL;
        SELECT c.merged_into_contact_id INTO v_aux FROM public.crm_contacts c WHERE c.id = v_contact;
        IF NOT FOUND THEN v_contact := NULL; EXIT; END IF;
        EXIT WHEN v_aux IS NULL;
        v_contact := v_aux;
      END LOOP;
      IF v_contact IS NOT NULL AND EXISTS (SELECT 1 FROM public.crm_contacts c WHERE c.id = v_contact AND c.is_archived) THEN
        v_contact := NULL;
      END IF;
      IF v_contact IS NULL THEN
        SELECT c.id INTO v_contact
          FROM public.crm_deals d JOIN public.crm_contacts c ON c.id = d.contact_id
         WHERE d.custom_fields ? 'harvey_cliente_id' AND d.custom_fields->>'harvey_cliente_id' = v_cli::text
           AND NOT c.is_archived AND c.merged_into_contact_id IS NULL
         ORDER BY d.created_at LIMIT 1;
      END IF;
      IF v_contact IS NULL AND v_email_norm IS NOT NULL THEN
        SELECT c.id INTO v_contact FROM public.crm_contacts c
         WHERE lower(btrim(c.email)) = v_email_norm AND NOT c.is_archived AND c.merged_into_contact_id IS NULL
         ORDER BY c.created_at LIMIT 1;
      END IF;
      IF v_contact IS NULL AND v_phone9 IS NOT NULL THEN
        SELECT c.id INTO v_contact FROM public.crm_contacts c
         WHERE right(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g'), 9) = v_phone9
           AND NOT c.is_archived AND c.merged_into_contact_id IS NULL
         ORDER BY c.created_at LIMIT 1;
      END IF;

      IF v_contact IS NULL THEN
        BEGIN
          INSERT INTO public.crm_contacts (clint_id, name, email, phone, origin_id, custom_fields)
          VALUES ('radar-leiloes-' || gen_random_uuid()::text,
                  coalesce(v_nome, v_email, 'Cliente Radar de Leilões'), v_email, v_tel, c_origin,
                  jsonb_build_object('harvey_cliente_id', v_cli::text, 'origem', 'radar_leiloes'))
          RETURNING id INTO v_contact;
        EXCEPTION WHEN unique_violation THEN
          SELECT c.id INTO v_contact FROM public.crm_contacts c
           WHERE NOT c.is_archived AND c.merged_into_contact_id IS NULL
             AND ((v_email_norm IS NOT NULL AND lower(btrim(c.email)) = v_email_norm)
               OR (v_phone9 IS NOT NULL AND right(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g'), 9) = v_phone9))
           ORDER BY c.created_at LIMIT 1;
          IF v_contact IS NULL THEN RAISE; END IF;
        END;
      ELSE
        -- Só completa o que está vazio, e só se nenhum outro contato ativo já usa o dado
        IF v_email IS NOT NULL THEN
          UPDATE public.crm_contacts c SET email = v_email
           WHERE c.id = v_contact AND coalesce(btrim(c.email), '') = ''
             AND NOT EXISTS (SELECT 1 FROM public.crm_contacts o WHERE o.id <> c.id AND lower(btrim(o.email)) = v_email_norm
                                AND NOT o.is_archived AND o.merged_into_contact_id IS NULL);
        END IF;
        IF v_tel IS NOT NULL AND v_phone9 IS NOT NULL THEN
          UPDATE public.crm_contacts c SET phone = v_tel
           WHERE c.id = v_contact AND coalesce(btrim(c.phone), '') = ''
             AND NOT EXISTS (SELECT 1 FROM public.crm_contacts o WHERE o.id <> c.id
                                AND right(regexp_replace(coalesce(o.phone, ''), '\D', '', 'g'), 9) = v_phone9
                                AND NOT o.is_archived AND o.merged_into_contact_id IS NULL);
        END IF;
      END IF;

      INSERT INTO public.crm_deals (clint_id, name, value, stage_id, contact_id, origin_id, tags, custom_fields, data_source, stage_moved_at)
      VALUES ('radar-leiloes-' || gen_random_uuid()::text,
              coalesce(v_nome, (SELECT c.name FROM public.crm_contacts c WHERE c.id = v_contact), 'Cliente Radar de Leilões'),
              0, c_novo, v_contact, c_origin, ARRAY['Pediu para a MCF resolver'],
              jsonb_build_object('harvey_cliente_id', v_cli::text), 'harvey_radar', now())
      RETURNING id INTO v_deal;

      INSERT INTO public.radar_leiloes_imoveis (deal_id, harvey_cliente_id, imovel_id, titulo, endereco, bairro, cidade, uf, modalidade,
                                                preco, avaliacao, etapa_cliente, pedido_mcf, pedido_em, situacao_pedido, ja_pedido)
      SELECT v_deal, v_cli, i.imovel_id, i.titulo, i.endereco, i.bairro, i.cidade, i.uf, i.modalidade,
             i.preco, i.avaliacao, i.etapa_cliente, i.ativo, i.pedido_em, i.situacao_pedido, i.ativo
        FROM rl_private.imoveis_payload(p) i;

      v_radar := rl_private.resumo(v_deal) || jsonb_build_object('pedido_retirado', false);
      UPDATE public.crm_deals SET custom_fields = jsonb_set(coalesce(custom_fields, '{}'::jsonb), '{radar}', v_radar)
       WHERE id = v_deal;

      SELECT string_agg(coalesce(x->>'titulo', 'Imóvel ' || (x->>'imovel_id')), '; ') INTO v_lista FROM jsonb_array_elements(v_novos) x;
      INSERT INTO public.deal_activities (deal_id, activity_type, description, metadata)
      VALUES (v_deal::text, 'radar_pedido_recebido',
              'Pedido recebido pelo Radar de Leilões — ' || v_n || CASE WHEN v_n = 1 THEN ' imóvel: ' ELSE ' imóveis: ' END || v_lista,
              jsonb_build_object('id_evento', v_evt, 'imoveis', v_novos, 'origem', 'harvey_radar'));
      v_acao := 'criado';
    END IF;
  ELSE
    SELECT count(*) FILTER (WHERE r.pedido_mcf AND NOT r.removido) INTO v_ativos_antes
      FROM public.radar_leiloes_imoveis r WHERE r.deal_id = v_deal;

    SELECT coalesce(jsonb_agg(jsonb_build_object('imovel_id', i.imovel_id, 'titulo', i.titulo, 'cidade', i.cidade, 'uf', i.uf)
                              ORDER BY i.pedido_em DESC NULLS LAST), '[]'::jsonb)
      INTO v_novos
      FROM rl_private.imoveis_payload(p) i
      LEFT JOIN public.radar_leiloes_imoveis r ON r.deal_id = v_deal AND r.imovel_id = i.imovel_id
     WHERE i.ativo
       AND (r.id IS NULL OR NOT r.ja_pedido
            OR (i.pedido_em IS NOT NULL AND (r.pedido_em IS NULL OR i.pedido_em > r.pedido_em)));
    v_n := jsonb_array_length(v_novos);

    SELECT coalesce(jsonb_agg(jsonb_build_object('imovel_id', r.imovel_id, 'titulo', r.titulo, 'cidade', r.cidade, 'uf', r.uf)), '[]'::jsonb)
      INTO v_retirados
      FROM public.radar_leiloes_imoveis r
      LEFT JOIN rl_private.imoveis_payload(p) i ON i.imovel_id = r.imovel_id
     WHERE r.deal_id = v_deal AND r.pedido_mcf AND NOT r.removido
       AND (i.imovel_id IS NULL OR NOT i.ativo);
    v_r := jsonb_array_length(v_retirados);

    INSERT INTO public.radar_leiloes_imoveis AS r (deal_id, harvey_cliente_id, imovel_id, titulo, endereco, bairro, cidade, uf, modalidade,
                                                   preco, avaliacao, etapa_cliente, pedido_mcf, pedido_em, situacao_pedido, ja_pedido)
    SELECT v_deal, v_cli, i.imovel_id, i.titulo, i.endereco, i.bairro, i.cidade, i.uf, i.modalidade,
           i.preco, i.avaliacao, i.etapa_cliente, i.ativo, i.pedido_em, i.situacao_pedido, i.ativo
      FROM rl_private.imoveis_payload(p) i
    ON CONFLICT (deal_id, imovel_id) DO UPDATE SET
      titulo = coalesce(EXCLUDED.titulo, r.titulo), endereco = coalesce(EXCLUDED.endereco, r.endereco),
      bairro = coalesce(EXCLUDED.bairro, r.bairro), cidade = coalesce(EXCLUDED.cidade, r.cidade), uf = coalesce(EXCLUDED.uf, r.uf),
      modalidade = coalesce(EXCLUDED.modalidade, r.modalidade),
      preco = coalesce(EXCLUDED.preco, r.preco), avaliacao = coalesce(EXCLUDED.avaliacao, r.avaliacao),
      etapa_cliente = EXCLUDED.etapa_cliente,
      pedido_mcf = EXCLUDED.pedido_mcf, pedido_em = coalesce(EXCLUDED.pedido_em, r.pedido_em),
      situacao_pedido = EXCLUDED.situacao_pedido, ja_pedido = r.ja_pedido OR EXCLUDED.ja_pedido,
      removido = false, removido_em = NULL;

    -- Saiu da carteira: marca como removido, nunca apaga
    UPDATE public.radar_leiloes_imoveis r
       SET removido = true, removido_em = now(), pedido_mcf = false
     WHERE r.deal_id = v_deal AND NOT r.removido
       AND NOT EXISTS (SELECT 1 FROM rl_private.imoveis_payload(p) i WHERE i.imovel_id = r.imovel_id);

    v_radar := coalesce(v_cf->'radar', '{}'::jsonb) || rl_private.resumo(v_deal);
    IF v_ativos = 0 AND (v_ativos_antes > 0 OR coalesce((v_cf#>>'{radar,pedido_retirado}')::boolean, false)) THEN
      v_radar := v_radar || jsonb_build_object('pedido_retirado', true,
                   'retirado_em', coalesce(v_cf#>'{radar,retirado_em}', to_jsonb(now())));
    ELSIF v_ativos > 0 THEN
      v_radar := (v_radar - 'retirado_em') || jsonb_build_object('pedido_retirado', false);
    END IF;
    -- Sinal de pedido novo num card já em atendimento
    IF v_n > 0 AND v_stage IS DISTINCT FROM c_novo THEN
      v_radar := v_radar || jsonb_build_object('novo_pedido_em', now());
    END IF;

    -- Não muda etapa, responsável nem nome
    UPDATE public.crm_deals SET custom_fields = jsonb_set(coalesce(custom_fields, '{}'::jsonb), '{radar}', v_radar)
     WHERE id = v_deal;

    IF v_n > 0 THEN
      INSERT INTO public.deal_activities (deal_id, activity_type, description, metadata)
      SELECT v_deal::text, 'radar_novo_imovel',
             'Novo imóvel pedido: ' || coalesce(x->>'titulo', 'Imóvel ' || (x->>'imovel_id'))
               || coalesce(' — ' || nullif(concat_ws('/', x->>'cidade', x->>'uf'), ''), ''),
             jsonb_build_object('id_evento', v_evt, 'imovel', x, 'origem', 'harvey_radar')
        FROM jsonb_array_elements(v_novos) x;
    END IF;
    IF v_r > 0 THEN
      INSERT INTO public.deal_activities (deal_id, activity_type, description, metadata)
      SELECT v_deal::text, 'radar_pedido_retirado',
             'Pedido retirado pelo cliente: ' || coalesce(x->>'titulo', 'Imóvel ' || (x->>'imovel_id'))
               || CASE WHEN v_ativos = 0 THEN ' (nenhum pedido ativo)' ELSE '' END,
             jsonb_build_object('id_evento', v_evt, 'imovel', x, 'sem_pedido_ativo', v_ativos = 0, 'origem', 'harvey_radar')
        FROM jsonb_array_elements(v_retirados) x;
    END IF;
    v_acao := 'atualizado';
  END IF;

  INSERT INTO rl_private.clientes (harvey_cliente_id, contact_id, ultimo_gerado_em, ultimo_evento_id)
  VALUES (v_cli, v_contact, v_ger, v_evt)
  ON CONFLICT (harvey_cliente_id) DO UPDATE SET
    contact_id = coalesce(EXCLUDED.contact_id, rl_private.clientes.contact_id),
    ultimo_gerado_em = EXCLUDED.ultimo_gerado_em, ultimo_evento_id = EXCLUDED.ultimo_evento_id, updated_at = now();

  INSERT INTO rl_private.eventos (id_evento, harvey_cliente_id, gerado_em, resultado, deal_id)
  VALUES (v_evt, v_cli, v_ger, coalesce(v_motivo, v_acao), v_deal);

  RETURN jsonb_build_object('ok', true, 'acao', v_acao, 'motivo', v_motivo,
                            'novos_pedidos', v_n, 'pedidos_retirados', v_r);
END $$;
REVOKE ALL ON FUNCTION public.radar_leiloes_registrar_pedido(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.radar_leiloes_registrar_pedido(jsonb) TO service_role;

-- 9) Equipe marca o aviso de "novo pedido" como visto
CREATE OR REPLACE FUNCTION public.radar_leiloes_marcar_visto(p_deal_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.radar_leiloes_pode_acessar() THEN
    RAISE EXCEPTION 'Sem acesso à BU Radar de Leilões' USING ERRCODE = '42501';
  END IF;
  UPDATE public.crm_deals
     SET custom_fields = custom_fields #- '{radar,novo_pedido_em}'
   WHERE id = p_deal_id AND origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid
     AND custom_fields #> '{radar,novo_pedido_em}' IS NOT NULL;
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.radar_leiloes_marcar_visto(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.radar_leiloes_marcar_visto(uuid) TO authenticated, service_role;