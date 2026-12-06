CREATE OR REPLACE FUNCTION public.crm_bus_da_origem(_origin_id uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT coalesce(array_agg(DISTINCT m.bu) FILTER (WHERE m.bu IS NOT NULL), '{}')
  FROM crm_origins o
  JOIN bu_origin_mapping m ON (m.entity_type='origin' AND m.entity_id::text=o.id::text)
                           OR (m.entity_type='group' AND m.entity_id::text=o.group_id::text)
  WHERE o.id=_origin_id
$$;
GRANT EXECUTE ON FUNCTION public.crm_bus_da_origem(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.crm_owner_opcoes(_origin_id uuid)
RETURNS TABLE(id uuid, email text, full_name text, role text, tipo text, fora_da_bu boolean, bus text[])
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _bus text[]; _admin boolean; _pv boolean;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT coalesce(array_agg(DISTINCT m.bu),'{}') INTO _bus
    FROM crm_origins o JOIN bu_origin_mapping m ON (m.entity_type='origin' AND m.entity_id::text=o.id::text)
      OR (m.entity_type='group' AND m.entity_id::text=o.group_id::text)
   WHERE o.id=_origin_id;
  _admin := has_role(auth.uid(),'admin');
  _pv := 'pos_venda' = ANY(_bus);
  RETURN QUERY
  WITH base AS (
    SELECT p.id, p.email, p.full_name, p.squad,
      (SELECT string_agg(r.role::text, ',' ORDER BY r.role::text) FROM user_roles r WHERE r.user_id=p.id) roles,
      EXISTS(SELECT 1 FROM pos_venda_gerente_contato g WHERE g.profile_id=p.id) gerente,
      EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=p.id AND r.role='gerente_relacionamento') papel_gr
    FROM profiles p WHERE p.access_status='ativo'
  ), cls AS (
    SELECT b.*,
      CASE WHEN cardinality(_bus)=0 THEN 'bu'
           WHEN _pv AND b.gerente THEN 'gerente'
           WHEN _pv AND 'pos_venda'=ANY(coalesce(b.squad,'{}')) AND b.papel_gr AND NOT b.gerente THEN 'onboarding'
           WHEN NOT _pv AND coalesce(b.squad,'{}') && _bus THEN 'bu'
           WHEN _pv AND cardinality(_bus)>1 AND coalesce(b.squad,'{}') && array_remove(_bus,'pos_venda') THEN 'bu'
           ELSE NULL END tipo_calc
    FROM base b
  )
  SELECT c.id, c.email, c.full_name, coalesce(c.roles,''),
         coalesce(c.tipo_calc,'fora'), c.tipo_calc IS NULL, _bus
  FROM cls c
  WHERE c.tipo_calc IS NOT NULL OR _admin
  ORDER BY (c.tipo_calc IS NULL), (c.tipo_calc='onboarding'), c.full_name;
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_owner_opcoes(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_owner_opcoes(uuid) TO authenticated, service_role;

CREATE TABLE public.crm_owner_fora_bu_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL,
  origin_id uuid,
  bus text[],
  owner_anterior uuid,
  owner_novo uuid,
  alterado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.crm_owner_fora_bu_log TO authenticated;
GRANT ALL ON public.crm_owner_fora_bu_log TO service_role;
ALTER TABLE public.crm_owner_fora_bu_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gestao le log de dono fora da BU" ON public.crm_owner_fora_bu_log
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador'));

CREATE OR REPLACE FUNCTION public.tg_crm_owner_fora_bu_log()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _bus text[]; _ok boolean;
BEGIN
  BEGIN
    IF auth.uid() IS NULL OR coalesce(auth.role(),'') <> 'authenticated' THEN RETURN NEW; END IF;
    IF has_role(auth.uid(),'admin') OR NEW.owner_profile_id IS NULL THEN RETURN NEW; END IF;
    _bus := crm_bus_da_origem(NEW.origin_id);
    IF cardinality(_bus)=0 THEN RETURN NEW; END IF;
    SELECT coalesce(p.squad,'{}') && _bus INTO _ok FROM profiles p WHERE p.id=NEW.owner_profile_id;
    IF coalesce(_ok,false) = false THEN
      INSERT INTO crm_owner_fora_bu_log(deal_id, origin_id, bus, owner_anterior, owner_novo, alterado_por)
      VALUES (NEW.id, NEW.origin_id, _bus, OLD.owner_profile_id, NEW.owner_profile_id, auth.uid());
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_crm_owner_fora_bu_log() FROM public, anon, authenticated;

CREATE TRIGGER crm_owner_fora_bu_log_trg
AFTER UPDATE OF owner_profile_id ON public.crm_deals
FOR EACH ROW WHEN (OLD.owner_profile_id IS DISTINCT FROM NEW.owner_profile_id)
EXECUTE FUNCTION public.tg_crm_owner_fora_bu_log();