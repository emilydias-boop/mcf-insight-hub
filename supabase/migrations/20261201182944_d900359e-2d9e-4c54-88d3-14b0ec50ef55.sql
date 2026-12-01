DO $$
DECLARE
 v_target uuid := '411e4b5d-8183-4d6a-b841-88c71d50955f';
 v_antony uuid := 'd77b494c-7b81-4714-a941-8e8d051b72f2';
 v_emily uuid := '3e91331b-dc4c-4126-83e8-4435e3cc9b76';
 v_before jsonb;
 v_after jsonb;
 v_roles_before public.app_role[];
BEGIN
 IF (SELECT count(*) FROM public.profiles WHERE id IN (v_target,v_antony,v_emily) AND access_status='ativo' AND 'consorcio'=ANY(squad)) <> 3 THEN
  RAISE EXCEPTION 'Os três cadastros ativos de Consórcio não foram confirmados';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=v_target AND lower(trim(full_name))='ithaline clara dos santos') THEN
  RAISE EXCEPTION 'Cadastro alvo divergente';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.user_roles a JOIN public.user_roles e ON e.role=a.role WHERE a.user_id=v_antony AND e.user_id=v_emily AND a.role='assistente_administrativo') THEN
  RAISE EXCEPTION 'Cargo não é comum aos dois usuários de referência';
 END IF;
 SELECT jsonb_build_object('profile',to_jsonb(p),'permissions',(SELECT coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.id),'[]'::jsonb) FROM public.user_permissions u WHERE u.user_id=v_target)) INTO v_before FROM public.profiles p WHERE p.id=v_target;
 SELECT array_agg(role ORDER BY role) INTO v_roles_before FROM public.user_roles WHERE user_id=v_target;
 INSERT INTO public.user_roles(user_id,role)
 SELECT v_target,'assistente_administrativo'::public.app_role
 WHERE NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=v_target AND role='assistente_administrativo');
 SELECT jsonb_build_object('profile',to_jsonb(p),'permissions',(SELECT coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.id),'[]'::jsonb) FROM public.user_permissions u WHERE u.user_id=v_target)) INTO v_after FROM public.profiles p WHERE p.id=v_target;
 IF v_before IS DISTINCT FROM v_after OR EXISTS (SELECT 1 FROM unnest(v_roles_before) r WHERE NOT EXISTS (SELECT 1 FROM public.user_roles u WHERE u.user_id=v_target AND u.role=r)) THEN
  RAISE EXCEPTION 'Acessos preexistentes não foram preservados';
 END IF;
END $$;