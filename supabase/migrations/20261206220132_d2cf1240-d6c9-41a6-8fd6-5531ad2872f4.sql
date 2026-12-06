CREATE OR REPLACE FUNCTION crm_private.crm_owner_opcoes_ids(_ids uuid[])
RETURNS TABLE(id uuid, email text, full_name text, role text, tipo text, fora_da_bu boolean, bus text[])
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _bus text[]; _admin boolean; _pv boolean; _sem_bu boolean;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  -- cada id pode ser uma pipeline (origin) ou um grupo
  WITH alvo AS (
    SELECT o.id oid, o.group_id gid FROM crm_origins o WHERE o.id = ANY(_ids)
    UNION
    SELECT o.id, o.group_id FROM crm_origins o WHERE o.group_id = ANY(_ids)
  ), por_alvo AS (
    SELECT a.oid, array_agg(DISTINCT m.bu) FILTER (WHERE m.bu IS NOT NULL) b
    FROM alvo a LEFT JOIN bu_origin_mapping m
      ON (m.entity_type='origin' AND m.entity_id::text=a.oid::text)
      OR (m.entity_type='group' AND m.entity_id::text=a.gid::text)
    GROUP BY a.oid
  ), grp AS (
    SELECT array_agg(DISTINCT m.bu) b FROM bu_origin_mapping m
    WHERE m.entity_type='group' AND m.entity_id::text = ANY(SELECT x::text FROM unnest(_ids) x)
  )
  SELECT coalesce((SELECT array_agg(DISTINCT u) FROM (SELECT unnest(b) u FROM por_alvo UNION SELECT unnest(b) FROM grp) s WHERE u IS NOT NULL),'{}'),
         EXISTS(SELECT 1 FROM por_alvo WHERE b IS NULL) OR NOT EXISTS(SELECT 1 FROM por_alvo)
    INTO _bus, _sem_bu;
  -- alguma pipeline sem BU → mostra todos (regra aprovada)
  IF _sem_bu THEN _bus := '{}'; END IF;
  _admin := has_role(auth.uid(),'admin');
  _pv := 'pos_venda' = ANY(_bus);
  RETURN QUERY
  WITH base AS (
    SELECT p.id, p.email, p.full_name, coalesce(p.squad,'{}') squad,
      (SELECT string_agg(r.role::text, ',' ORDER BY r.role::text) FROM user_roles r WHERE r.user_id=p.id) roles,
      EXISTS(SELECT 1 FROM pos_venda_gerente_contato g WHERE g.profile_id=p.id) gerente,
      EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=p.id AND r.role='gerente_relacionamento') papel_gr
    FROM profiles p WHERE p.access_status='ativo'
  ), cls AS (
    SELECT b.*,
      CASE WHEN cardinality(_bus)=0 THEN 'bu'
           WHEN _pv AND b.gerente THEN 'gerente'
           WHEN _pv AND 'pos_venda'=ANY(b.squad) AND b.papel_gr AND NOT b.gerente THEN 'onboarding'
           WHEN b.squad && array_remove(_bus,'pos_venda') THEN 'bu'
           ELSE NULL END tipo_calc
    FROM base b
  )
  SELECT c.id, c.email, c.full_name, coalesce(c.roles,''), coalesce(c.tipo_calc,'fora'), c.tipo_calc IS NULL, _bus
  FROM cls c WHERE c.tipo_calc IS NOT NULL OR _admin
  ORDER BY (c.tipo_calc IS NULL), (c.tipo_calc='onboarding'), c.full_name;
END $$;
REVOKE EXECUTE ON FUNCTION crm_private.crm_owner_opcoes_ids(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION crm_private.crm_owner_opcoes_ids(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.crm_owner_opcoes_ids(_ids uuid[])
RETURNS TABLE(id uuid, email text, full_name text, role text, tipo text, fora_da_bu boolean, bus text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT * FROM crm_private.crm_owner_opcoes_ids(_ids)
$$;
REVOKE EXECUTE ON FUNCTION public.crm_owner_opcoes_ids(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_owner_opcoes_ids(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.crm_owner_opcoes(_origin_id uuid)
RETURNS TABLE(id uuid, email text, full_name text, role text, tipo text, fora_da_bu boolean, bus text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT * FROM crm_private.crm_owner_opcoes_ids(ARRAY[_origin_id])
$$;