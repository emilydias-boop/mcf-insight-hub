CREATE TABLE public.consortium_installments_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installment_id uuid,
  card_id uuid,
  numero_parcela int,
  acao text NOT NULL CHECK (acao IN ('INSERT','UPDATE','DELETE')),
  campos_alterados text[],
  dados_antes jsonb,
  dados_depois jsonb,
  alterado_por uuid DEFAULT auth.uid(),
  alterado_em timestamptz NOT NULL DEFAULT now(),
  origem text DEFAULT current_setting('application_name', true)
);
GRANT SELECT ON public.consortium_installments_historico TO authenticated;
GRANT ALL ON public.consortium_installments_historico TO service_role;
ALTER TABLE public.consortium_installments_historico ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Consorcio staff can view installments history" ON public.consortium_installments_historico
  FOR SELECT TO authenticated USING ((SELECT public.can_access_consorcio_pii(auth.uid())));
CREATE INDEX idx_ci_hist_installment ON public.consortium_installments_historico(installment_id, alterado_em);
CREATE INDEX idx_ci_hist_card ON public.consortium_installments_historico(card_id, alterado_em);

CREATE OR REPLACE FUNCTION public._tg_consortium_installments_historico()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o jsonb; n jsonb; k text; campos text[] := '{}'; a jsonb := '{}'; d jsonb := '{}';
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.consortium_installments_historico(installment_id, card_id, numero_parcela, acao, campos_alterados, dados_antes, dados_depois)
    VALUES (NEW.id, NEW.card_id, NEW.numero_parcela, 'INSERT', NULL, NULL, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.consortium_installments_historico(installment_id, card_id, numero_parcela, acao, campos_alterados, dados_antes, dados_depois)
    VALUES (OLD.id, OLD.card_id, OLD.numero_parcela, 'DELETE', NULL, to_jsonb(OLD), NULL);
    RETURN OLD;
  END IF;
  o := to_jsonb(OLD); n := to_jsonb(NEW);
  FOR k IN SELECT jsonb_object_keys(n) LOOP
    IF k <> 'updated_at' AND (o -> k) IS DISTINCT FROM (n -> k) THEN
      campos := campos || k;
      a := a || jsonb_build_object(k, o -> k);
      d := d || jsonb_build_object(k, n -> k);
    END IF;
  END LOOP;
  IF array_length(campos, 1) IS NOT NULL THEN
    INSERT INTO public.consortium_installments_historico(installment_id, card_id, numero_parcela, acao, campos_alterados, dados_antes, dados_depois)
    VALUES (NEW.id, NEW.card_id, NEW.numero_parcela, 'UPDATE', campos, a, d);
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._tg_consortium_installments_historico() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER tg_consortium_installments_historico
AFTER INSERT OR UPDATE OR DELETE ON public.consortium_installments
FOR EACH ROW EXECUTE FUNCTION public._tg_consortium_installments_historico();