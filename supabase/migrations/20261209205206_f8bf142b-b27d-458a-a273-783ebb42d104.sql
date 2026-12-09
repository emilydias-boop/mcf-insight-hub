ALTER FUNCTION gov_private.competencia_atual() SET search_path TO 'public';
ALTER FUNCTION gov_private.competencia_rotulo(text) SET search_path TO 'public';
ALTER FUNCTION gov_private.one_on_one_status(text, text) SET search_path TO 'public';

ALTER POLICY gov_contratos_pj_ler ON public.gov_contratos_pj
  USING (public.gov_is_rh_admin((SELECT auth.uid())) OR employee_id IN (SELECT e.id FROM public.employees e WHERE e.user_id = (SELECT auth.uid())));
ALTER POLICY gov_pdi_atribuicoes_ler ON public.gov_pdi_atribuicoes
  USING (public.gov_is_rh_admin((SELECT auth.uid())) OR employee_id IN (SELECT e.id FROM public.employees e WHERE e.user_id = (SELECT auth.uid())));
ALTER POLICY gov_one_on_one_comp_ler ON public.gov_one_on_one_competencias
  USING (public.gov_is_rh_admin((SELECT auth.uid())) OR employee_id = (SELECT public.gov_meu_employee()) OR gestor_id = (SELECT public.gov_meu_employee()));