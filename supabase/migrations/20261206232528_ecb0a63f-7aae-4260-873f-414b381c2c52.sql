CREATE TABLE public.credito_selo_snapshot (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), calculado_em timestamptz NOT NULL DEFAULT now(), total int NOT NULL, por_selo jsonb NOT NULL);
GRANT SELECT ON public.credito_selo_snapshot TO authenticated;
GRANT ALL ON public.credito_selo_snapshot TO service_role;
ALTER TABLE public.credito_selo_snapshot ENABLE ROW LEVEL SECURITY;
CREATE POLICY "credito le snapshot selo" ON public.credito_selo_snapshot FOR SELECT TO authenticated USING (hc_private.pode_ler_credito());

CREATE OR REPLACE FUNCTION hc_private.credito_selo_snapshot_gerar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' SET statement_timeout TO '300s' AS $$
BEGIN
  INSERT INTO credito_selo_snapshot(total, por_selo)
  WITH cl AS (SELECT contact_id FROM harvey_credito_os UNION SELECT contact_id FROM harvey_preanalises UNION SELECT contact_id FROM harvey_holding_aportes UNION SELECT contact_id FROM harvey_cliente_cadastro),
  s AS (SELECT hc_private.cliente_selo(i.contact_ids,i.emails,i.phones)->>'selo' selo FROM cl CROSS JOIN LATERAL _c360_ident(cl.contact_id) i WHERE cl.contact_id IS NOT NULL)
  SELECT count(*), coalesce((SELECT jsonb_object_agg(coalesce(selo,'sem dado'), n) FROM (SELECT selo, count(*) n FROM s GROUP BY 1) q),'{}'::jsonb) FROM s;
END $$;
REVOKE ALL ON FUNCTION hc_private.credito_selo_snapshot_gerar() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION hc_private.credito_painel_selo() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb;
BEGIN
  IF NOT hc_private.pode_ler_credito() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  SELECT jsonb_build_object('total', total, 'por_selo', por_selo, 'calculado_em', calculado_em) INTO r FROM credito_selo_snapshot ORDER BY calculado_em DESC LIMIT 1;
  RETURN r;
END $$;

SELECT hc_private.credito_selo_snapshot_gerar();
SELECT cron.schedule('credito-selo-snapshot-diario', '0 6 * * *', $c$SELECT hc_private.credito_selo_snapshot_gerar()$c$);