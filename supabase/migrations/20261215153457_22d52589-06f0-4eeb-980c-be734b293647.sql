-- Resultado por cota da Consulta por Sorteio da Loteria Federal (foto do que a tela calculou).
CREATE TABLE public.consorcio_consulta_loteria_resultado (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consulta_id uuid NOT NULL REFERENCES public.consorcio_consulta_loteria(id) ON DELETE CASCADE,
  card_id uuid NOT NULL REFERENCES public.consortium_cards(id) ON DELETE CASCADE,
  grupo text NOT NULL,
  cota text,
  periodo text,
  numero_loteria text NOT NULL,
  numero_aplicado text,
  distancia integer NOT NULL,
  faixa_aplicada text,
  posicao integer,
  vagas integer,
  chance_label text,
  chance_percent numeric,
  percentual_lance_sugerido numeric,
  valor_lance numeric NOT NULL DEFAULT 0,
  categoria text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  CONSTRAINT consorcio_consulta_loteria_resultado_unico UNIQUE (consulta_id, card_id)
);
COMMENT ON TABLE public.consorcio_consulta_loteria_resultado IS 'Foto por cota de cada consulta da Loteria Federal; vale a última consulta do grupo no período. percentual_lance_sugerido: null = não compensa, 0 = sem lance.';
CREATE INDEX consorcio_consulta_loteria_resultado_card_periodo_idx ON public.consorcio_consulta_loteria_resultado (card_id, periodo);
CREATE INDEX consorcio_consulta_loteria_resultado_consulta_idx ON public.consorcio_consulta_loteria_resultado (consulta_id);

REVOKE ALL ON public.consorcio_consulta_loteria_resultado FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.consorcio_consulta_loteria_resultado TO authenticated;
GRANT ALL ON public.consorcio_consulta_loteria_resultado TO service_role;

ALTER TABLE public.consorcio_consulta_loteria_resultado ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read consulta_loteria_resultado"
  ON public.consorcio_consulta_loteria_resultado FOR SELECT TO authenticated USING (true);
CREATE POLICY "Consorcio staff can insert consulta_loteria_resultado"
  ON public.consorcio_consulta_loteria_resultado FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.can_access_consorcio_pii(auth.uid())));
CREATE POLICY "Service role manages consulta_loteria_resultado"
  ON public.consorcio_consulta_loteria_resultado FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Os dados da consulta (grupo, período, números) vêm sempre do resumo, nunca do navegador.
CREATE FUNCTION public.consorcio_consulta_loteria_resultado_preparar()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
DECLARE p record; v_grupo text;
BEGIN
  SELECT grupo, periodo, numero_loteria, numero_aplicado, created_by INTO p
    FROM public.consorcio_consulta_loteria WHERE id = NEW.consulta_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Consulta da loteria não encontrada' USING ERRCODE = '23503'; END IF;
  IF auth.uid() IS NOT NULL AND p.created_by IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Só quem fez a consulta pode gravar o resultado por cota' USING ERRCODE = '42501';
  END IF;
  SELECT grupo INTO v_grupo FROM public.consortium_cards WHERE id = NEW.card_id;
  IF v_grupo IS DISTINCT FROM p.grupo THEN
    RAISE EXCEPTION 'A cota não pertence ao grupo da consulta' USING ERRCODE = '23514';
  END IF;
  NEW.grupo := p.grupo;
  NEW.periodo := public.consorcio_periodo_mes(p.periodo);
  NEW.numero_loteria := p.numero_loteria;
  NEW.numero_aplicado := p.numero_aplicado;
  NEW.created_by := coalesce(auth.uid(), NEW.created_by);
  NEW.created_at := now();
  RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION public.consorcio_consulta_loteria_resultado_preparar() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER consorcio_consulta_loteria_resultado_preparar
  BEFORE INSERT ON public.consorcio_consulta_loteria_resultado
  FOR EACH ROW EXECUTE FUNCTION public.consorcio_consulta_loteria_resultado_preparar();

-- Relatório da Cota: mesmo conteúdo de antes + "posicionamento" em cada mês (última consulta do grupo no mês).
CREATE OR REPLACE FUNCTION public.consorcio_relatorio_cota(p_card_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c record; meses jsonb; v_posiciona boolean;
BEGIN
  IF NOT public.can_access_consorcio_pii(auth.uid()) AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'sem acesso' USING ERRCODE='42501';
  END IF;
  SELECT id, nome_completo, razao_social, cpf, cnpj, email, grupo, cota, valor_credito, tipo_produto,
         data_contratacao, data_contemplacao, motivo_contemplacao, status
    INTO c FROM consortium_cards WHERE id = p_card_id;
  IF c.id IS NULL THEN RETURN NULL; END IF;
  v_posiciona := c.motivo_contemplacao IS NULL
                 AND coalesce(c.status::text, '') NOT IN ('contemplado', 'cancelado', 'inativo');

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
    FROM consorcio_lance_history WHERE card_id = c.id GROUP BY 1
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
      'data_contratacao',c.data_contratacao,'data_contemplacao',c.data_contemplacao,'motivo_contemplacao',c.motivo_contemplacao),
    'meses', meses);
END $function$;