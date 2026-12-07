-- 1) Marcação reversível de título duplicado (nenhum dado é apagado)
ALTER TABLE public.ar_titulos
  ADD COLUMN IF NOT EXISTS duplicado_de_titulo_id uuid REFERENCES public.ar_titulos(id),
  ADD COLUMN IF NOT EXISTS duplicado_em timestamptz,
  ADD COLUMN IF NOT EXISTS duplicado_por uuid,
  ADD COLUMN IF NOT EXISTS duplicado_motivo text,
  ADD COLUMN IF NOT EXISTS status_antes_duplicado text;

CREATE INDEX IF NOT EXISTS idx_ar_titulos_duplicado_de
  ON public.ar_titulos (duplicado_de_titulo_id) WHERE duplicado_de_titulo_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.ar_marcar_duplicado(p_titulo_id uuid, p_principal_id uuid, p_motivo text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_t public.ar_titulos%ROWTYPE;
  v_p public.ar_titulos%ROWTYPE;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
BEGIN
  IF v_uid IS NOT NULL THEN
    IF NOT public.can_manage_ar(v_uid) THEN
      RAISE EXCEPTION 'Sem permissão para gerir Contas a Receber' USING ERRCODE = '42501';
    END IF;
  ELSIF current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    RAISE EXCEPTION 'Sem permissão para gerir Contas a Receber' USING ERRCODE = '42501';
  END IF;

  IF p_titulo_id IS NULL OR p_principal_id IS NULL OR p_titulo_id = p_principal_id THEN
    RAISE EXCEPTION 'Informe dois títulos diferentes';
  END IF;

  -- trava as duas linhas sempre na mesma ordem
  PERFORM 1 FROM public.ar_titulos WHERE id IN (p_titulo_id, p_principal_id) ORDER BY id FOR UPDATE;
  SELECT * INTO v_t FROM public.ar_titulos WHERE id = p_titulo_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Título duplicado não encontrado'; END IF;
  SELECT * INTO v_p FROM public.ar_titulos WHERE id = p_principal_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Título principal não encontrado'; END IF;

  IF v_t.duplicado_de_titulo_id IS NOT NULL THEN
    RAISE EXCEPTION 'Este título já está marcado como duplicado';
  END IF;
  IF v_p.duplicado_de_titulo_id IS NOT NULL THEN
    RAISE EXCEPTION 'O título principal está marcado como duplicado de outro';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ar_titulos WHERE duplicado_de_titulo_id = p_titulo_id) THEN
    RAISE EXCEPTION 'Este título é o principal de outro duplicado';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ar_parcelas WHERE titulo_id = p_titulo_id AND status = 'pago') THEN
    RAISE EXCEPTION 'O título tem parcela paga; confira manualmente antes de marcar como duplicado';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ar_reembolsos WHERE titulo_id = p_titulo_id) THEN
    RAISE EXCEPTION 'O título tem reembolso registrado; confira manualmente antes de marcar como duplicado';
  END IF;

  UPDATE public.ar_titulos
     SET status_antes_duplicado = status,
         status = 'cancelado',
         duplicado_de_titulo_id = p_principal_id,
         duplicado_em = now(),
         duplicado_por = v_uid,
         duplicado_motivo = v_motivo
   WHERE id = p_titulo_id;

  INSERT INTO public.ar_historico (titulo_id, tipo, descricao, valor, metadata, created_by) VALUES
    (p_titulo_id, 'marcado_duplicado',
     'Título marcado como duplicado do título ' || p_principal_id || coalesce(' — ' || v_motivo, ''),
     v_t.valor_total,
     jsonb_build_object('principal_titulo_id', p_principal_id, 'status_anterior', v_t.status, 'motivo', v_motivo),
     v_uid),
    (p_principal_id, 'duplicado_vinculado',
     'Título ' || p_titulo_id || ' marcado como duplicado deste' || coalesce(' — ' || v_motivo, ''),
     NULL,
     jsonb_build_object('duplicado_titulo_id', p_titulo_id, 'motivo', v_motivo),
     v_uid);

  RETURN jsonb_build_object('titulo_id', p_titulo_id, 'principal_id', p_principal_id,
                            'status_anterior', v_t.status, 'status', 'cancelado');
END;
$fn$;

CREATE OR REPLACE FUNCTION public.ar_desfazer_duplicado(p_titulo_id uuid, p_motivo text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_t public.ar_titulos%ROWTYPE;
  v_status text;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
BEGIN
  IF v_uid IS NOT NULL THEN
    IF NOT public.can_manage_ar(v_uid) THEN
      RAISE EXCEPTION 'Sem permissão para gerir Contas a Receber' USING ERRCODE = '42501';
    END IF;
  ELSIF current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    RAISE EXCEPTION 'Sem permissão para gerir Contas a Receber' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_t FROM public.ar_titulos WHERE id = p_titulo_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Título não encontrado'; END IF;
  IF v_t.duplicado_de_titulo_id IS NULL THEN
    RAISE EXCEPTION 'Este título não está marcado como duplicado';
  END IF;

  -- só devolve o status anterior se ninguém mudou o status depois da marcação
  v_status := CASE WHEN v_t.status = 'cancelado' THEN coalesce(v_t.status_antes_duplicado, 'aberto') ELSE v_t.status END;

  UPDATE public.ar_titulos
     SET status = v_status,
         duplicado_de_titulo_id = NULL,
         duplicado_em = NULL,
         duplicado_por = NULL,
         duplicado_motivo = NULL,
         status_antes_duplicado = NULL
   WHERE id = p_titulo_id;

  INSERT INTO public.ar_historico (titulo_id, tipo, descricao, valor, metadata, created_by) VALUES
    (p_titulo_id, 'duplicado_desfeito',
     'Marcação de duplicado desfeita (era duplicado do título ' || v_t.duplicado_de_titulo_id || ')' || coalesce(' — ' || v_motivo, ''),
     v_t.valor_total,
     jsonb_build_object('principal_titulo_id', v_t.duplicado_de_titulo_id, 'status_restaurado', v_status, 'motivo', v_motivo),
     v_uid),
    (v_t.duplicado_de_titulo_id, 'duplicado_desvinculado',
     'Título ' || p_titulo_id || ' deixou de ser duplicado deste' || coalesce(' — ' || v_motivo, ''),
     NULL,
     jsonb_build_object('duplicado_titulo_id', p_titulo_id, 'motivo', v_motivo),
     v_uid);

  RETURN jsonb_build_object('titulo_id', p_titulo_id, 'status', v_status);
END;
$fn$;

REVOKE ALL ON FUNCTION public.ar_marcar_duplicado(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.ar_desfazer_duplicado(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ar_marcar_duplicado(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ar_desfazer_duplicado(uuid, text) TO authenticated, service_role;

-- 2) Leitura: títulos repetidos da mesma venda (somente para quem gere o A Receber)
CREATE OR REPLACE FUNCTION public.ar_titulos_repetidos()
RETURNS TABLE (
  grupo text, criterio text, titulo_id uuid,
  customer_name text, customer_email text, product_code text, product_name text,
  valor_total numeric, status text, tipo text, sale_date timestamptz, created_at timestamptz,
  cobranca_hubla integer, parcelas_total integer, parcelas_pagas integer, valor_pago numeric,
  tem_reembolso boolean, duplicado_de_titulo_id uuid, duplicado_em timestamptz, duplicado_motivo text,
  sugerido_principal boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  WITH perm AS (SELECT public.can_manage_ar(auth.uid()) AS ok),
  base AS (
    SELECT t.id, t.customer_name, t.customer_email, t.product_code, t.product_name, t.valor_total,
           t.status, t.tipo, t.sale_date, t.created_at,
           t.duplicado_de_titulo_id, t.duplicado_em, t.duplicado_motivo,
           h.installment_number AS inst,
           nullif(h.raw_data->'event'->'invoice'->'smartInstallment'->>'cycleId', '') AS ciclo,
           coalesce(pa.n, 0) AS n, coalesce(pa.pagas, 0) AS pagas, coalesce(pa.pago, 0) AS pago,
           EXISTS (SELECT 1 FROM public.ar_reembolsos r WHERE r.titulo_id = t.id) AS reemb
    FROM public.ar_titulos t
    CROSS JOIN perm
    LEFT JOIN public.hubla_transactions h ON h.id = t.hubla_transaction_id
    LEFT JOIN LATERAL (
      SELECT count(*)::int AS n,
             count(*) FILTER (WHERE p.status = 'pago')::int AS pagas,
             sum(coalesce(p.valor_pago, p.valor)) FILTER (WHERE p.status = 'pago') AS pago
      FROM public.ar_parcelas p WHERE p.titulo_id = t.id
    ) pa ON true
    WHERE perm.ok
  ),
  g1 AS (
    SELECT 'ciclo:' || b.ciclo AS grupo, 'mesma_assinatura'::text AS criterio, b.id
    FROM base b
    WHERE b.ciclo IS NOT NULL
      AND (SELECT count(*) FROM base b2 WHERE b2.ciclo = b.ciclo) > 1
  ),
  resto AS (
    SELECT b.*, lower(btrim(b.customer_email)) AS e
    FROM base b
    WHERE b.customer_email IS NOT NULL AND btrim(b.customer_email) <> ''
      AND NOT EXISTS (SELECT 1 FROM g1 WHERE g1.id = b.id)
  ),
  g2 AS (
    SELECT 'cliente:' || r.e || '|' || coalesce(r.product_code, '') || '|' || r.valor_total AS grupo,
           'mesmo_cliente_produto_valor'::text AS criterio, r.id
    FROM resto r
    JOIN (
      SELECT e, product_code, valor_total FROM resto
      GROUP BY 1, 2, 3
      HAVING count(*) FILTER (WHERE n = 0) > 0 AND count(*) FILTER (WHERE n > 0) > 0
    ) k ON k.e = r.e AND k.product_code IS NOT DISTINCT FROM r.product_code AND k.valor_total = r.valor_total
  ),
  g AS (SELECT * FROM g1 UNION ALL SELECT * FROM g2)
  SELECT g.grupo, g.criterio, b.id, b.customer_name, b.customer_email, b.product_code, b.product_name,
         b.valor_total, b.status, b.tipo, b.sale_date, b.created_at, b.inst, b.n, b.pagas, b.pago, b.reemb,
         b.duplicado_de_titulo_id, b.duplicado_em, b.duplicado_motivo,
         row_number() OVER (PARTITION BY g.grupo
                            ORDER BY (b.duplicado_de_titulo_id IS NULL) DESC, b.n DESC, b.sale_date ASC NULLS LAST, b.id) = 1
  FROM g JOIN base b ON b.id = g.id
  ORDER BY g.grupo, b.sale_date NULLS LAST, b.id;
$fn$;

REVOKE ALL ON FUNCTION public.ar_titulos_repetidos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ar_titulos_repetidos() TO authenticated, service_role;