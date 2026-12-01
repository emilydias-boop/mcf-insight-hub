DO $$
DECLARE
  v_id uuid := '411e4b5d-8183-4d6a-b841-88c71d50955f';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_id AND lower(trim(full_name)) = 'ithaline clara dos santos' AND access_status = 'ativo' AND 'consorcio' = ANY(squad)) THEN
    RAISE EXCEPTION 'Cadastro alvo não corresponde à Ithaline ativa na BU Consórcio';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=v_id AND role='cobranca_consorcio') THEN
    RAISE EXCEPTION 'Acesso existente de Cobrança Consórcio não encontrado';
  END IF;
  INSERT INTO public.user_roles (user_id, role)
  SELECT v_id, 'coordenador'::public.app_role
  WHERE NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=v_id AND role='coordenador');
END $$;