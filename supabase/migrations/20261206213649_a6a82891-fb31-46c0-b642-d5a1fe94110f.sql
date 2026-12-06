
CREATE TABLE public.gerente_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL,
  contact_id uuid,
  gerente_anterior_id uuid,
  gerente_novo_id uuid,
  alterado_em timestamptz NOT NULL DEFAULT now(),
  alterado_por uuid,
  origem text NOT NULL DEFAULT 'trigger',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gerente_historico_deal_idx ON public.gerente_historico(deal_id, alterado_em);
CREATE INDEX gerente_historico_contact_idx ON public.gerente_historico(contact_id);
CREATE INDEX gerente_historico_novo_idx ON public.gerente_historico(gerente_novo_id);
CREATE UNIQUE INDEX gerente_historico_backfill_uq ON public.gerente_historico(deal_id, alterado_em, coalesce(gerente_novo_id,'00000000-0000-0000-0000-000000000000'::uuid));
GRANT SELECT ON public.gerente_historico TO authenticated;
GRANT ALL ON public.gerente_historico TO service_role;
ALTER TABLE public.gerente_historico ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gestão e crédito leem histórico de gerente" ON public.gerente_historico FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR public.has_role(auth.uid(),'coordenador')
  OR public.has_role(auth.uid(),'gerente_relacionamento')
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND lower(coalesce(p.squad::text,'')) LIKE '%credito%'));

CREATE OR REPLACE FUNCTION hc_private.tg_gerente_historico() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  BEGIN
    INSERT INTO public.gerente_historico(deal_id,contact_id,gerente_anterior_id,gerente_novo_id,alterado_em,alterado_por,origem)
    VALUES (NEW.id,NEW.contact_id,OLD.owner_profile_id,NEW.owner_profile_id,now(),auth.uid(),'trigger')
    ON CONFLICT DO NOTHING;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'gerente_historico falhou para %: %',NEW.id,SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_gerente_historico AFTER UPDATE OF owner_profile_id ON public.crm_deals
FOR EACH ROW WHEN (NEW.origin_id='b05a0000-0000-4000-8000-000000000002'::uuid AND OLD.owner_profile_id IS DISTINCT FROM NEW.owner_profile_id)
EXECUTE FUNCTION hc_private.tg_gerente_historico();

-- backfill: trocas registradas
INSERT INTO public.gerente_historico(deal_id,contact_id,gerente_anterior_id,gerente_novo_id,alterado_em,alterado_por,origem)
SELECT d.id,d.contact_id,
  nullif(a.metadata->>'previous_owner_profile_id','')::uuid, nullif(a.metadata->>'new_owner_profile_id','')::uuid,
  a.created_at, coalesce(nullif(a.metadata->>'transferred_by_id','')::uuid,a.user_id),'backfill_owner_change'
FROM public.deal_activities a JOIN public.crm_deals d ON d.id::text=a.deal_id::text
WHERE a.activity_type='owner_change' AND d.origin_id='b05a0000-0000-4000-8000-000000000002'
  AND (a.metadata->>'new_owner_profile_id') ~* '^[0-9a-f-]{36}$'
ON CONFLICT DO NOTHING;
-- backfill: cartões criados já com dono (fora da migração de 08/10) e sem troca registrada
INSERT INTO public.gerente_historico(deal_id,contact_id,gerente_anterior_id,gerente_novo_id,alterado_em,origem)
SELECT d.id,d.contact_id,NULL,d.owner_profile_id,d.created_at,'backfill_entrada'
FROM public.crm_deals d
WHERE d.origin_id='b05a0000-0000-4000-8000-000000000002' AND d.owner_profile_id IS NOT NULL
  AND d.created_at::date <> '2026-10-08'
  AND NOT EXISTS (SELECT 1 FROM public.gerente_historico g WHERE g.deal_id=d.id)
ON CONFLICT DO NOTHING;

-- bloco gerente + 1º contato + onboarding para a Visão 360
CREATE OR REPLACE FUNCTION hc_private.cliente_gerente_onboarding(_deal uuid, _ids uuid[], _entrada date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE d record; v_ger boolean; v_desde timestamptz; v_hist jsonb; v_pc record; fase text; hist jsonb:='{"f3":null,"f4":null,"f5":null,"f6":null,"f7":null,"f8":null}'::jsonb;
  fonte jsonb:='{}'::jsonb; ev record; h boolean; v_os timestamptz; v_ap date; perdido boolean;
BEGIN
  IF _deal IS NULL THEN RETURN NULL; END IF;
  SELECT id,stage_id,owner_profile_id,created_at INTO d FROM crm_deals WHERE id=_deal;
  v_ger := EXISTS (SELECT 1 FROM pos_venda_gerente_contato g WHERE g.profile_id=d.owner_profile_id);
  SELECT max(alterado_em) INTO v_desde FROM gerente_historico WHERE deal_id=_deal AND gerente_novo_id=d.owner_profile_id;
  SELECT coalesce(jsonb_agg(jsonb_build_object('de',(SELECT full_name FROM profiles WHERE id=g.gerente_anterior_id),
      'para',(SELECT full_name FROM profiles WHERE id=g.gerente_novo_id),'em',g.alterado_em,
      'por',(SELECT full_name FROM profiles WHERE id=g.alterado_por),'origem',g.origem) ORDER BY g.alterado_em),'[]'::jsonb)
    INTO v_hist FROM gerente_historico g WHERE g.deal_id=_deal;
  SELECT a.created_at, a.activity_type INTO v_pc FROM deal_activities a
   WHERE a.deal_id=_deal::text AND a.user_id=d.owner_profile_id
     AND a.activity_type IN ('pos_venda_nota_contato','contato_registrado','pos_venda_reuniao_agendada','call','click_to_call','ligacao_sonax_atendimento')
   ORDER BY a.created_at LIMIT 1;
  -- fases (mesma regra da jornada; sem checagem de papel, acesso já validado pela Visão 360)
  SELECT e.codigo_trilha INTO fase FROM jornada_mapa_estagios m JOIN jornada_etapas e ON e.id=m.etapa_id AND e.ativa WHERE m.stage_id=d.stage_id;
  perdido := fase IS NULL AND EXISTS (SELECT 1 FROM crm_stages s WHERE s.id=d.stage_id AND s.stage_name ILIKE 'perdido%');
  fase := coalesce(fase,'f3');
  h := EXISTS(SELECT 1 FROM deal_activities WHERE deal_id=_deal::text AND activity_type='pos_venda_anamnese');
  IF h AND fase='f3' THEN fase:='f4'; END IF;
  FOR ev IN
    WITH fatos AS (
      SELECT CASE WHEN a.activity_type='pos_venda_entrada' THEN 'f3' WHEN a.activity_type='pos_venda_anamnese' THEN 'f4' ELSE e.codigo_trilha END codigo,a.created_at
      FROM deal_activities a
      LEFT JOIN crm_stages s ON s.origin_id='b05a0000-0000-4000-8000-000000000002' AND s.id::text=CASE WHEN coalesce(a.metadata->>'to_stage_id','')<>'' THEN a.metadata->>'to_stage_id' WHEN a.to_stage ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN a.to_stage ELSE (SELECT s2.id::text FROM crm_stages s2 WHERE s2.origin_id='b05a0000-0000-4000-8000-000000000002' AND s2.stage_name=a.to_stage ORDER BY s2.id LIMIT 1) END
      LEFT JOIN jornada_mapa_estagios m ON m.stage_id=s.id
      LEFT JOIN jornada_etapas e ON e.id=m.etapa_id AND e.ativa
      WHERE a.deal_id=_deal::text AND a.activity_type IN ('stage_change','pos_venda_entrada','pos_venda_anamnese'))
    SELECT codigo,max(created_at) ocorrido FROM fatos WHERE codigo IN ('f3','f4','f5','f6','f7','f8') GROUP BY codigo
  LOOP hist:=jsonb_set(hist,ARRAY[ev.codigo],to_jsonb(ev.ocorrido)); fonte:=fonte||jsonb_build_object(ev.codigo,'estagio'); END LOOP;
  SELECT min(criado_em_harvey) INTO v_os FROM harvey_credito_os WHERE contact_id=ANY(_ids);
  IF hist->>'f7' IS NULL AND v_os IS NOT NULL THEN hist:=jsonb_set(hist,'{f7}',to_jsonb(v_os)); fonte:=fonte||'{"f7":"harvey_os"}'; END IF;
  SELECT min(data_aporte) INTO v_ap FROM harvey_holding_aportes WHERE contact_id=ANY(_ids) AND coalesce(status,'')<>'cancelado';
  IF hist->>'f8' IS NULL AND v_ap IS NOT NULL THEN hist:=jsonb_set(hist,'{f8}',to_jsonb(v_ap)); fonte:=fonte||'{"f8":"harvey_aporte"}'; END IF;
  IF v_ap IS NOT NULL AND fase < 'f8' THEN fase:='f8'; ELSIF v_os IS NOT NULL AND fase < 'f7' THEN fase:='f7'; END IF;
  RETURN jsonb_build_object(
    'gerente', jsonb_build_object('nome', CASE WHEN v_ger THEN (SELECT full_name FROM profiles WHERE id=d.owner_profile_id) END,
        'dono_nao_gerente', CASE WHEN NOT v_ger THEN (SELECT full_name FROM profiles WHERE id=d.owner_profile_id) END,
        'desde', CASE WHEN v_ger THEN v_desde END, 'historico', v_hist),
    'primeiro_contato', CASE WHEN v_pc.created_at IS NULL THEN NULL ELSE jsonb_build_object('em',v_pc.created_at,'tipo',v_pc.activity_type,
        'dias_desde_compra', CASE WHEN _entrada IS NOT NULL THEN (v_pc.created_at AT TIME ZONE 'America/Sao_Paulo')::date - _entrada END,
        'dias_desde_atribuicao', CASE WHEN v_desde IS NOT NULL THEN (v_pc.created_at AT TIME ZONE 'America/Sao_Paulo')::date - (v_desde AT TIME ZONE 'America/Sao_Paulo')::date END) END,
    'onboarding', jsonb_build_object('etapa_atual',fase,'historico',hist,'fonte',fonte,'harvey_confirmado',h,'perdido',perdido));
END $$;
REVOKE ALL ON FUNCTION hc_private.cliente_gerente_onboarding(uuid,uuid[],date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION hc_private.cliente_gerente_onboarding(uuid,uuid[],date) TO service_role;

-- média por gerente (Sprint 5)
CREATE OR REPLACE FUNCTION public.gerente_primeiro_contato(_inicio date DEFAULT NULL, _fim date DEFAULT NULL)
RETURNS TABLE(gerente_id uuid, gerente text, clientes bigint, com_contato bigint, media_dias numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  WITH base AS (
    SELECT d.id, d.owner_profile_id o, d.created_at,
      (SELECT min(a.created_at) FROM deal_activities a WHERE a.deal_id=d.id::text AND a.user_id=d.owner_profile_id
        AND a.activity_type IN ('pos_venda_nota_contato','contato_registrado','pos_venda_reuniao_agendada','call','click_to_call','ligacao_sonax_atendimento')) pc,
      (SELECT max(g.alterado_em) FROM gerente_historico g WHERE g.deal_id=d.id AND g.gerente_novo_id=d.owner_profile_id) desde
    FROM crm_deals d JOIN pos_venda_gerente_contato gc ON gc.profile_id=d.owner_profile_id
    WHERE d.origin_id='b05a0000-0000-4000-8000-000000000002' AND NOT coalesce(d.is_archived,false)
      AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR public.has_role(auth.uid(),'coordenador') OR auth.role()='service_role')
      AND (_inicio IS NULL OR d.created_at::date>=_inicio) AND (_fim IS NULL OR d.created_at::date<=_fim))
  SELECT b.o, p.full_name, count(*), count(b.pc),
    round(avg(extract(epoch FROM b.pc-b.desde)/86400) FILTER (WHERE b.pc IS NOT NULL AND b.desde IS NOT NULL AND b.pc>=b.desde),1)
  FROM base b JOIN profiles p ON p.id=b.o GROUP BY b.o,p.full_name ORDER BY 2 $$;
REVOKE ALL ON FUNCTION public.gerente_primeiro_contato(date,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gerente_primeiro_contato(date,date) TO authenticated, service_role;
