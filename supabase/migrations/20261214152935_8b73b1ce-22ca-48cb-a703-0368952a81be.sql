-- Segurança do RH: fecha leituras e escritas do colaborador comum (só permissões).

-- Auxiliares (gov_private, fora da API): vínculo do usuário com o cadastro por user_id/profile_id.
CREATE OR REPLACE FUNCTION gov_private.rh_meu_cadastro(_employee uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.employees e
                  WHERE e.id = _employee AND (e.user_id = auth.uid() OR e.profile_id = auth.uid()))
$$;
CREATE OR REPLACE FUNCTION gov_private.rh_tenho_nota(_exam uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.employee_exam_scores s JOIN public.employees e ON e.id = s.employee_id
                  WHERE s.exam_id = _exam AND (e.user_id = auth.uid() OR e.profile_id = auth.uid()))
$$;
-- Arquivo liberado ao colaborador: documento dele marcado como visível ou NFSe dele.
CREATE OR REPLACE FUNCTION gov_private.rh_arquivo_liberado(_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.employee_documents d
                  WHERE d.storage_path = _name AND d.visivel_colaborador IS TRUE
                    AND public.is_my_employee_folder(d.employee_id::text))
      OR EXISTS (SELECT 1 FROM public.rh_nfse n
                  WHERE n.storage_path = _name AND public.is_my_employee_folder(n.employee_id::text))
$$;
REVOKE ALL ON FUNCTION gov_private.rh_meu_cadastro(uuid), gov_private.rh_tenho_nota(uuid), gov_private.rh_arquivo_liberado(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION gov_private.rh_meu_cadastro(uuid), gov_private.rh_tenho_nota(uuid), gov_private.rh_arquivo_liberado(text) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS employee_documents_storage_path_idx ON public.employee_documents (storage_path);
CREATE INDEX IF NOT EXISTS rh_nfse_storage_path_idx ON public.rh_nfse (storage_path);

-- 1) Provas e notas
DROP POLICY IF EXISTS "Auth read exams" ON public.employee_exams;
DROP POLICY IF EXISTS "Auth insert exams" ON public.employee_exams;
DROP POLICY IF EXISTS "Auth update exams" ON public.employee_exams;
DROP POLICY IF EXISTS "Auth delete exams" ON public.employee_exams;
DROP POLICY IF EXISTS "Auth read scores" ON public.employee_exam_scores;
DROP POLICY IF EXISTS "Auth insert scores" ON public.employee_exam_scores;
DROP POLICY IF EXISTS "Auth update scores" ON public.employee_exam_scores;
DROP POLICY IF EXISTS "Auth delete scores" ON public.employee_exam_scores;

CREATE POLICY "Admin e RH gerenciam provas" ON public.employee_exams FOR ALL TO authenticated
  USING (public.gov_is_rh_admin((SELECT auth.uid()))) WITH CHECK (public.gov_is_rh_admin((SELECT auth.uid())));
CREATE POLICY "Colaborador ve provas em que tem nota" ON public.employee_exams FOR SELECT TO authenticated
  USING (gov_private.rh_tenho_nota(id));
CREATE POLICY "Admin e RH gerenciam notas de prova" ON public.employee_exam_scores FOR ALL TO authenticated
  USING (public.gov_is_rh_admin((SELECT auth.uid()))) WITH CHECK (public.gov_is_rh_admin((SELECT auth.uid())));
CREATE POLICY "Colaborador ve as proprias notas de prova" ON public.employee_exam_scores FOR SELECT TO authenticated
  USING (gov_private.rh_meu_cadastro(employee_id));

-- 2) PDI: admin/RH e gestor (gov_dossie_gestor já inclui admin/RH); colaborador só lê e comenta.
DROP POLICY IF EXISTS "Authenticated can insert PDI" ON public.employee_pdi;
DROP POLICY IF EXISTS "Authenticated can update PDI" ON public.employee_pdi;
CREATE POLICY "RH, admin e gestor veem PDI" ON public.employee_pdi FOR SELECT TO authenticated
  USING (public.gov_dossie_gestor(employee_id));
CREATE POLICY "RH, admin e gestor inserem PDI" ON public.employee_pdi FOR INSERT TO authenticated
  WITH CHECK (public.gov_dossie_gestor(employee_id));
CREATE POLICY "RH, admin e gestor alteram PDI" ON public.employee_pdi FOR UPDATE TO authenticated
  USING (public.gov_dossie_gestor(employee_id)) WITH CHECK (public.gov_dossie_gestor(employee_id));

-- 3) Arquivos (bucket user-files)
DROP POLICY IF EXISTS "Colaborador visualiza apenas seus arquivos user-files" ON storage.objects;
DROP POLICY IF EXISTS "Colaboradores podem atualizar suas NFSe" ON storage.objects;
DROP POLICY IF EXISTS "Colaboradores podem fazer upload de suas NFSe" ON storage.objects;

CREATE POLICY "Colaborador ve arquivos que enviou ou liberados user-files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'user-files' AND (
    owner_id = (SELECT auth.uid())::text
    OR gov_private.rh_arquivo_liberado(name)
    OR ((storage.foldername(name))[1] = 'rh-tickets' AND public.is_my_employee_folder((storage.foldername(name))[2]))
  ));
CREATE POLICY "Colaborador atualiza so arquivos que enviou user-files" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'user-files' AND owner_id = (SELECT auth.uid())::text
    AND (storage.foldername(name))[1] IN (SELECT e.id::text FROM public.employees e WHERE e.user_id = auth.uid())
    AND lower(coalesce((storage.foldername(name))[2], '')) <> 'contratos-pj')
  WITH CHECK (bucket_id = 'user-files' AND owner_id = (SELECT auth.uid())::text
    AND (storage.foldername(name))[1] IN (SELECT e.id::text FROM public.employees e WHERE e.user_id = auth.uid())
    AND lower(coalesce((storage.foldername(name))[2], '')) <> 'contratos-pj');
CREATE POLICY "Colaborador envia arquivos na propria pasta user-files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'user-files' AND (
    ((storage.foldername(name))[1] IN (SELECT e.id::text FROM public.employees e WHERE e.user_id = auth.uid())
      AND lower(coalesce((storage.foldername(name))[2], '')) <> 'contratos-pj')
    OR ((storage.foldername(name))[1] = 'rh-tickets'
      AND (storage.foldername(name))[2] IN (SELECT e.id::text FROM public.employees e WHERE e.user_id = auth.uid()))
  ));

-- 4) Observação geral: passa a viver em tabela só de admin/RH; a coluna antiga fica vazia e travada.
CREATE TABLE public.employee_observacoes_rh (
  employee_id uuid PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  observacao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid DEFAULT auth.uid()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_observacoes_rh TO authenticated;
GRANT ALL ON public.employee_observacoes_rh TO service_role;
ALTER TABLE public.employee_observacoes_rh ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin e RH gerenciam observacoes do colaborador" ON public.employee_observacoes_rh FOR ALL TO authenticated
  USING (public.gov_is_rh_admin((SELECT auth.uid()))) WITH CHECK (public.gov_is_rh_admin((SELECT auth.uid())));
CREATE TRIGGER update_employee_observacoes_rh_updated_at BEFORE UPDATE ON public.employee_observacoes_rh
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.employee_observacoes_rh (employee_id, observacao, updated_by)
SELECT id, observacao_geral, NULL FROM public.employees WHERE nullif(btrim(observacao_geral), '') IS NOT NULL
ON CONFLICT (employee_id) DO NOTHING;
UPDATE public.employees e SET observacao_geral = NULL
 WHERE e.observacao_geral IS NOT NULL
   AND (nullif(btrim(e.observacao_geral), '') IS NULL
        OR EXISTS (SELECT 1 FROM public.employee_observacoes_rh o WHERE o.employee_id = e.id AND o.observacao = e.observacao_geral));

CREATE OR REPLACE FUNCTION public.employees_block_self_sensitive_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  is_hr boolean;
  is_lead boolean;
BEGIN
  -- service_role / jobs internos (sem auth.uid()) passam livremente
  IF uid IS NULL THEN
    RETURN NEW;
  END IF;

  is_hr := public.has_role(uid, 'admin'::app_role) OR public.has_role(uid, 'rh'::app_role);
  is_lead := is_hr
    OR public.has_role(uid, 'manager'::app_role)
    OR public.has_role(uid, 'coordenador'::app_role);

  IF NOT is_hr THEN
    IF NEW.salario_base IS DISTINCT FROM OLD.salario_base
       OR NEW.ote_mensal IS DISTINCT FROM OLD.ote_mensal
       OR NEW.tipo_variavel IS DISTINCT FROM OLD.tipo_variavel
       OR NEW.descricao_comissao IS DISTINCT FROM OLD.descricao_comissao
       OR NEW.modelo_fechamento IS DISTINCT FROM OLD.modelo_fechamento
       OR NEW.fechamento_manual IS DISTINCT FROM OLD.fechamento_manual
       OR NEW.banco IS DISTINCT FROM OLD.banco
       OR NEW.agencia IS DISTINCT FROM OLD.agencia
       OR NEW.conta IS DISTINCT FROM OLD.conta
       OR NEW.tipo_conta IS DISTINCT FROM OLD.tipo_conta
       OR NEW.pix IS DISTINCT FROM OLD.pix
       OR NEW.cargo IS DISTINCT FROM OLD.cargo
       OR NEW.cargo_catalogo_id IS DISTINCT FROM OLD.cargo_catalogo_id
       OR NEW.nivel IS DISTINCT FROM OLD.nivel
       OR NEW.departamento IS DISTINCT FROM OLD.departamento
       OR NEW.data_admissao IS DISTINCT FROM OLD.data_admissao
       OR NEW.data_demissao IS DISTINCT FROM OLD.data_demissao
       OR NEW.tipo_contrato IS DISTINCT FROM OLD.tipo_contrato
       OR NEW.jornada_trabalho IS DISTINCT FROM OLD.jornada_trabalho
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.profile_id IS DISTINCT FROM OLD.profile_id
       OR NEW.observacao_geral IS DISTINCT FROM OLD.observacao_geral
    THEN
      RAISE EXCEPTION 'Apenas Admin ou RH podem alterar remuneração, dados bancários, cargo, contrato, vínculos ou observações deste colaborador';
    END IF;
  END IF;

  IF NOT is_lead THEN
    IF NEW.squad IS DISTINCT FROM OLD.squad
       OR NEW.gestor_id IS DISTINCT FROM OLD.gestor_id
       OR NEW.sdr_id IS DISTINCT FROM OLD.sdr_id
    THEN
      RAISE EXCEPTION 'Apenas liderança (Admin, RH, Gestor ou Coordenador) pode alterar squad, gestor ou vínculo de SDR';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- 5) Notas: o colaborador só lê o que o RH marcar como visível.
ALTER TABLE public.employee_notes ADD COLUMN IF NOT EXISTS visivel_colaborador boolean NOT NULL DEFAULT false;
DROP POLICY IF EXISTS "Colaborador pode ver notas nao privadas" ON public.employee_notes;
CREATE POLICY "Colaborador ve notas liberadas pelo RH" ON public.employee_notes FOR SELECT TO authenticated
  USING (visivel_colaborador = true AND gov_private.rh_meu_cadastro(employee_id));

-- 6) Flags antigas: o colaborador não lê mais as próprias.
DROP POLICY IF EXISTS "Users can view own flags" ON public.user_flags;

-- 7) Documentos enviados pelo colaborador: só para si, pendentes, visíveis e não obrigatórios.
DROP POLICY IF EXISTS "Colaborador pode enviar seus documentos" ON public.employee_documents;
CREATE POLICY "Colaborador pode enviar seus documentos" ON public.employee_documents FOR INSERT TO authenticated
  WITH CHECK (gov_private.rh_meu_cadastro(employee_id)
    AND status = 'pendente'
    AND uploaded_by = (SELECT auth.uid())
    AND visivel_colaborador = true
    AND coalesce(obrigatorio, false) = false);