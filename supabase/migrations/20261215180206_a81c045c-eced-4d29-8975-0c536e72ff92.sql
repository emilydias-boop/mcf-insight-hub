-- HARVEY v2: categoria do bem da cota (vem de consortium_cards.objetivo; categoria guarda só o canal inside/life)
-- e histórico de lances registrados (salvo). Aditivo: só leitura, nenhuma tabela/dado alterado.
CREATE OR REPLACE FUNCTION harvey_private.categoria_bem(p text)
 RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT CASE lower(btrim(coalesce(p, '')))
  WHEN 'imovel' THEN 'imovel' WHEN 'imóvel' THEN 'imovel' WHEN 'imoveis' THEN 'imovel' WHEN 'imóveis' THEN 'imovel'
  WHEN 'auto' THEN 'auto' WHEN 'automovel' THEN 'auto' WHEN 'automóvel' THEN 'auto'
  WHEN 'moto' THEN 'moto' WHEN 'motocicleta' THEN 'moto'
  WHEN 'servico' THEN 'servicos' WHEN 'serviço' THEN 'servicos' WHEN 'servicos' THEN 'servicos' WHEN 'serviços' THEN 'servicos'
  END $$;
REVOKE ALL ON FUNCTION harvey_private.categoria_bem(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consorcio_relatorio_cota(p_card_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c record; meses jsonb; v_posiciona boolean; v_cat text; v_lances jsonb;
BEGIN
  IF NOT public.can_access_consorcio_pii(auth.uid()) AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'sem acesso' USING ERRCODE='42501';
  END IF;
  SELECT id, nome_completo, razao_social, cpf, cnpj, email, grupo, cota, valor_credito, tipo_produto,
         data_contratacao, data_contemplacao, motivo_contemplacao, status, objetivo, percentual_lance
    INTO c FROM consortium_cards WHERE id = p_card_id;
  IF c.id IS NULL THEN RETURN NULL; END IF;
  v_posiciona := c.motivo_contemplacao IS NULL
                 AND coalesce(c.status::text, '') NOT IN ('contemplado', 'cancelado', 'inativo');

  -- Categoria do bem: objetivo da própria cota; se vazio, a do grupo quando todas as cotas preenchidas concordam.
  IF nullif(btrim(c.objetivo), '') IS NOT NULL THEN
    v_cat := harvey_private.categoria_bem(c.objetivo);
  ELSE
    SELECT CASE WHEN count(*) > 0 AND count(*) = count(harvey_private.categoria_bem(g.objetivo))
                     AND count(DISTINCT harvey_private.categoria_bem(g.objetivo)) = 1
                THEN min(harvey_private.categoria_bem(g.objetivo)) END
      INTO v_cat
    FROM consortium_cards g WHERE g.grupo = c.grupo AND nullif(btrim(g.objetivo), '') IS NOT NULL;
  END IF;

  -- Lances efetivamente registrados (salvo); "contemplou" só quando a cota foi contemplada por lance e este é o lance correspondente.
  WITH l AS (
    SELECT h.id, h.created_at, (h.created_at AT TIME ZONE 'America/Sao_Paulo')::date dia,
           h.tipo_lance, h.percentual_lance, h.valor_lance, h.chance_classificacao, h.posicao_estimada
    FROM consorcio_lance_history h WHERE h.card_id = c.id AND h.salvo IS TRUE
  ), venc AS (
    SELECT l.id FROM l
    WHERE c.motivo_contemplacao ILIKE 'lance%' AND c.data_contemplacao IS NOT NULL AND l.dia <= c.data_contemplacao
      AND (c.percentual_lance IS NULL OR c.percentual_lance = l.percentual_lance)
    ORDER BY l.created_at DESC LIMIT 1
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'data', l.dia, 'mes', to_char(l.dia, 'YYYY-MM'),
      'tipo', CASE WHEN lower(l.tipo_lance) IN ('embutido', 'livre', 'fixo') THEN lower(l.tipo_lance) END,
      'percentual', l.percentual_lance, 'valor', l.valor_lance,
      'chance', l.chance_classificacao, 'posicao_estimada', l.posicao_estimada,
      'resultado', CASE WHEN l.id = (SELECT id FROM venc) THEN 'contemplou' END
    ) ORDER BY l.created_at DESC), '[]'::jsonb)
  INTO v_lances FROM l;

  WITH cal AS (
    SELECT to_char(data_assembleia,'YYYY-MM') mes, numero, data_assembleia, sorteio
    FROM consorcio_calendario_assembleia WHERE grupo = c.grupo
  ), lot AS (
    SELECT DISTINCT ON (consorcio_periodo_mes(periodo)) consorcio_periodo_mes(periodo) mes, id,
           numero_loteria, numero_aplicado, (created_at AT TIME ZONE 'America/Sao_Paulo')::date consultado_em
    FROM consorcio_consulta_loteria
    WHERE grupo = c.grupo AND consorcio_periodo_mes(periodo) IS NOT NULL
    ORDER BY consorcio_periodo_mes(periodo), created_at DESC
  ), pos AS (
    SELECT lot.mes, jsonb_build_object(
             'numero_loteria', r.numero_loteria, 'numero_aplicado', r.numero_aplicado,
             'distancia', r.distancia, 'faixa_aplicada', r.faixa_aplicada,
             'posicao', r.posicao, 'vagas', r.vagas,
             'chance_label', r.chance_label, 'chance_percent', r.chance_percent,
             'percentual_lance_sugerido', r.percentual_lance_sugerido, 'valor_lance', r.valor_lance,
             'consultado_em', lot.consultado_em) posicionamento
    FROM lot JOIN consorcio_consulta_loteria_resultado r ON r.consulta_id = lot.id AND r.card_id = c.id
    WHERE v_posiciona
  ), lan AS (
    SELECT to_char(created_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM') mes,
           jsonb_agg(jsonb_build_object('data',(created_at AT TIME ZONE 'America/Sao_Paulo')::date,
             'tipo',tipo_lance,'percentual',percentual_lance,'valor',valor_lance,
             'chance',chance_classificacao,'posicao_estimada',posicao_estimada) ORDER BY created_at) lances
    FROM consorcio_lance_history WHERE card_id = c.id AND salvo IS TRUE GROUP BY 1
  ), res AS (
    SELECT to_char(data_assembleia,'YYYY-MM') mes,
           jsonb_agg(jsonb_build_object('modalidade',modalidade,'percentual',percentual_lance,'data',dt_contemplacao)) resultados
    FROM consorcio_assembleia_resultados
    WHERE grupo = c.grupo AND cota = c.cota AND data_assembleia IS NOT NULL GROUP BY 1
  ), todos AS (
    SELECT mes FROM cal UNION SELECT mes FROM lot UNION SELECT mes FROM lan UNION SELECT mes FROM res
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'mes', t.mes,
      'assembleia', CASE WHEN cal.mes IS NULL THEN NULL ELSE jsonb_build_object('numero',cal.numero,'data',cal.data_assembleia,'sorteio',cal.sorteio) END,
      'loteria', CASE WHEN lot.mes IS NULL THEN NULL ELSE jsonb_build_object('numero',lot.numero_loteria,'aplicado',lot.numero_aplicado,'consultado_em',lot.consultado_em) END,
      'posicionamento', pos.posicionamento,
      'lances', coalesce(lan.lances,'[]'::jsonb),
      'resultados', coalesce(res.resultados,'[]'::jsonb)
    ) ORDER BY t.mes DESC),'[]'::jsonb)
  INTO meses
  FROM todos t
  LEFT JOIN cal ON cal.mes=t.mes LEFT JOIN lot ON lot.mes=t.mes LEFT JOIN pos ON pos.mes=t.mes
  LEFT JOIN lan ON lan.mes=t.mes LEFT JOIN res ON res.mes=t.mes
  WHERE t.mes >= to_char(coalesce(c.data_contratacao, '2000-01-01'::date),'YYYY-MM');

  RETURN jsonb_build_object(
    'cota', jsonb_build_object('id',c.id,'cliente',coalesce(c.nome_completo,c.razao_social),'cpf',c.cpf,'cnpj',c.cnpj,
      'email',c.email,'grupo',c.grupo,'cota',c.cota,'valor_credito',c.valor_credito,'tipo_produto',c.tipo_produto,
      'data_contratacao',c.data_contratacao,'data_contemplacao',c.data_contemplacao,'motivo_contemplacao',c.motivo_contemplacao,
      'categoria', v_cat,
      'categoria_label', CASE v_cat WHEN 'imovel' THEN 'Imóvel' WHEN 'auto' THEN 'Automóvel' WHEN 'moto' THEN 'Moto' WHEN 'servicos' THEN 'Serviços' END,
      'lances', v_lances, 'lance_atual', v_lances->0),
    'meses', meses);
END $function$;

CREATE OR REPLACE FUNCTION harvey_private.payload_v2(p_card_id uuid, p_mes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  c public.consortium_cards%ROWTYPE;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_mes text := coalesce(p_mes, to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM'));
  v_cpf text; v_cnpj text; v_doc text; v_status text; v_meses jsonb; v_prox jsonb; v_rel jsonb;
  v_total int; v_pagas int; v_atraso int; v_valor_pago numeric; v_valor_atraso numeric;
BEGIN
  SELECT * INTO c FROM public.consortium_cards WHERE id = p_card_id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  v_rel := public.consorcio_relatorio_cota(p_card_id);
  SELECT coalesce(jsonb_agg(m ORDER BY m->>'mes' DESC), '[]'::jsonb) INTO v_meses
  FROM jsonb_array_elements(coalesce(v_rel->'meses', '[]'::jsonb)) m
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
      'categoria', v_rel #> '{cota,categoria}',
      'categoria_label', v_rel #> '{cota,categoria_label}',
      'administradora', 'Embracon',
      'data_contratacao', c.data_contratacao,
      'status', v_status,
      'data_contemplacao', c.data_contemplacao,
      'motivo_contemplacao', c.motivo_contemplacao,
      'lances', coalesce(v_rel #> '{cota,lances}', '[]'::jsonb),
      'lance_atual', v_rel #> '{cota,lance_atual}'),
    'adimplencia', jsonb_build_object(
      'situacao', CASE WHEN v_total = 0 THEN 'sem_informacao' WHEN v_atraso > 0 THEN 'em_atraso' ELSE 'adimplente' END,
      'parcelas_pagas', v_pagas, 'parcelas_total', v_total, 'parcelas_em_atraso', v_atraso,
      'valor_pago', v_valor_pago, 'valor_em_atraso', v_valor_atraso,
      'proxima_parcela', v_prox,
      'atualizado_em', now()),
    'meses', v_meses);
END $function$;