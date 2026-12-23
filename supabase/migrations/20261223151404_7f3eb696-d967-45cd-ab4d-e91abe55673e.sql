CREATE TABLE public.radar_leiloes_alertas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.crm_deals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  visto_em timestamptz,
  CONSTRAINT radar_leiloes_alertas_deal_user_key UNIQUE (deal_id, user_id)
);
CREATE INDEX radar_leiloes_alertas_pendentes_idx ON public.radar_leiloes_alertas (user_id, criado_em) WHERE visto_em IS NULL;

GRANT SELECT ON public.radar_leiloes_alertas TO authenticated;
GRANT ALL ON public.radar_leiloes_alertas TO service_role;
ALTER TABLE public.radar_leiloes_alertas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Alerta do Radar: só o próprio usuário com acesso à BU"
  ON public.radar_leiloes_alertas FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.radar_leiloes_pode_acessar()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.radar_leiloes_alertas;

-- Um alerta por admin ativo e por usuário ativo da BU, no momento em que o recebimento do HARVEY cria o card.
-- Qualquer falha aqui vira só um aviso no log: o card é criado do mesmo jeito.
CREATE OR REPLACE FUNCTION rl_private.tg_alerta_novo_card()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  BEGIN
    INSERT INTO public.radar_leiloes_alertas (deal_id, user_id)
    SELECT NEW.id, p.id
      FROM public.profiles p
     WHERE coalesce(p.access_status::text, 'ativo') NOT IN ('inativo', 'bloqueado', 'desativado')
       AND (public.has_role(p.id, 'admin'::app_role)
            OR 'radar_leiloes' = ANY (coalesce(p.squad, '{}'::text[])))
    ON CONFLICT (deal_id, user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'radar_leiloes_alertas: alerta não gerado para o card % (%)', NEW.id, SQLERRM;
  END;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION rl_private.tg_alerta_novo_card() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER radar_leiloes_alerta_novo_card
  AFTER INSERT ON public.crm_deals
  FOR EACH ROW
  WHEN (NEW.origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid AND NEW.data_source = 'harvey_radar')
  EXECUTE FUNCTION rl_private.tg_alerta_novo_card();

-- Conteúdo dos alertas pendentes do usuário, lido do próprio card na hora de exibir.
CREATE OR REPLACE FUNCTION rl_private.meus_alertas()
RETURNS TABLE (id uuid, deal_id uuid, criado_em timestamptz, nome text, radar jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT a.id, a.deal_id, a.criado_em, d.name, d.custom_fields -> 'radar'
    FROM public.radar_leiloes_alertas a
    JOIN public.crm_deals d ON d.id = a.deal_id
   WHERE a.user_id = auth.uid()
     AND a.visto_em IS NULL
     AND d.origin_id = '7ada0000-0000-4000-8000-000000000002'::uuid
     AND rl_private.pode_acessar()
   ORDER BY a.criado_em, a.id;
$$;

-- Marca como vistos só os alertas do próprio usuário (todos os pendentes quando p_ids é nulo).
CREATE OR REPLACE FUNCTION rl_private.alertas_marcar_vistos(p_ids uuid[])
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_n integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  UPDATE public.radar_leiloes_alertas a
     SET visto_em = now()
   WHERE a.user_id = auth.uid()
     AND a.visto_em IS NULL
     AND (p_ids IS NULL OR a.id = ANY (p_ids));
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;

REVOKE ALL ON FUNCTION rl_private.meus_alertas() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION rl_private.alertas_marcar_vistos(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION rl_private.meus_alertas() TO authenticated;
GRANT EXECUTE ON FUNCTION rl_private.alertas_marcar_vistos(uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.radar_leiloes_meus_alertas()
RETURNS TABLE (id uuid, deal_id uuid, criado_em timestamptz, nome text, radar jsonb)
LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT * FROM rl_private.meus_alertas(); $$;

CREATE OR REPLACE FUNCTION public.radar_leiloes_alertas_marcar_vistos(p_ids uuid[] DEFAULT NULL)
RETURNS integer LANGUAGE sql SET search_path TO 'public' AS $$ SELECT rl_private.alertas_marcar_vistos(p_ids); $$;

REVOKE ALL ON FUNCTION public.radar_leiloes_meus_alertas() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.radar_leiloes_alertas_marcar_vistos(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.radar_leiloes_meus_alertas() TO authenticated;
GRANT EXECUTE ON FUNCTION public.radar_leiloes_alertas_marcar_vistos(uuid[]) TO authenticated;