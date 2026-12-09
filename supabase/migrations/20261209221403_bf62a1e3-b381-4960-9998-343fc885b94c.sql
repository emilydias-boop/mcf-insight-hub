-- Desligados com distrato: demissão pela rescisão, fora do 1:1 mensal e sem alerta de "contrato original" para quem só tem distrato.

-- Admissão só quando vazia. Demissão só quando vazia e a situação contratual é distrato (mesmo com cadastro ativo). Nunca muda status.
CREATE OR REPLACE FUNCTION gov_private.contratos_aplicar_datas(p_employee uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record; v_adm int := 0; v_dem int := 0;
BEGIN
  FOR r IN SELECT p.*, e.data_admissao, e.data_demissao, e.status FROM gov_private.contratos_pessoas() p
           JOIN public.employees e ON e.id = p.employee_id
           WHERE p.vinculo_status = 'vinculado' AND (p_employee IS NULL OR p.employee_id = p_employee) LOOP
    IF r.data_admissao IS NULL AND r.admissao_sugerida IS NOT NULL THEN
      UPDATE public.employees SET data_admissao = r.admissao_sugerida WHERE id = r.employee_id AND data_admissao IS NULL;
      INSERT INTO public.audit_logs(action, table_name, record_id, old_data, new_data, user_id)
      VALUES ('gov_contrato_admissao_preenchida','employees',r.employee_id,jsonb_build_object('data_admissao',NULL),
        jsonb_build_object('data_admissao',r.admissao_sugerida,'fonte',r.admissao_fonte),auth.uid());
      v_adm := v_adm + 1;
    END IF;
    IF r.data_demissao IS NULL AND r.rescisao_em IS NOT NULL AND r.status_contratual = 'distrato' THEN
      UPDATE public.employees SET data_demissao = r.rescisao_em WHERE id = r.employee_id AND data_demissao IS NULL;
      INSERT INTO public.audit_logs(action, table_name, record_id, old_data, new_data, user_id)
      VALUES ('gov_contrato_demissao_preenchida','employees',r.employee_id,jsonb_build_object('data_demissao',NULL),
        jsonb_build_object('data_demissao',r.rescisao_em,'fonte','distrato'),auth.uid());
      v_dem := v_dem + 1;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('admissoes_preenchidas',v_adm,'demissoes_preenchidas',v_dem);
END $$;

-- Conferência: quem só tem distrato não recebe a falta do contrato original como alerta (a tela mostra como nota).
CREATE OR REPLACE FUNCTION gov_private.gov_contratos_conferencia() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM gov_private.exigir_rh();
  RETURN (SELECT coalesce(jsonb_agg(x ORDER BY x->>'nome'), '[]'::jsonb) FROM (
    SELECT to_jsonb(p) || jsonb_build_object(
      'nome', coalesce(e.nome_completo, p.parceiro_nome),
      'cadastro_status', e.status, 'admissao_cadastrada', e.data_admissao, 'demissao_cadastrada', e.data_demissao,
      'so_distrato', (p.documento_atual IS NULL),
      'admissao_divergente', (e.id IS NOT NULL AND e.data_admissao IS NOT NULL AND p.admissao_sugerida IS NOT NULL AND e.data_admissao <> p.admissao_sugerida),
      'alertas', (SELECT coalesce(jsonb_agg(DISTINCT a), '[]'::jsonb) FROM (
          SELECT c.observacao a FROM public.gov_contratos_pj c WHERE c.pessoa_chave = p.pessoa_chave AND nullif(c.observacao,'') IS NOT NULL
            AND NOT (p.documento_atual IS NULL AND c.observacao ILIKE 'Só há distrato%')
          UNION ALL SELECT 'Distrato assinado, mas o cadastro está ativo.' WHERE p.rescisao_em IS NOT NULL AND e.status = 'ativo'
          UNION ALL SELECT 'Cadastro desligado sem data de demissão.' WHERE e.status = 'desligado' AND e.data_demissao IS NULL
          UNION ALL SELECT 'Vínculo feito só por primeiro e último nome — confirme.' WHERE p.vinculo_status = 'divergente'
          UNION ALL SELECT 'Só tem contrato do modelo antigo — migração para modelo v2 pendente.' WHERE p.so_modelo_antigo AND e.status = 'ativo') z),
      'contratos', (SELECT jsonb_agg(to_jsonb(c) ORDER BY coalesce(c.inicio_vigencia, c.assinado_em), c.assinado_em, c.id) FROM public.gov_contratos_pj c WHERE c.pessoa_chave = p.pessoa_chave)) x
    FROM gov_private.contratos_pessoas() p LEFT JOIN public.employees e ON e.id = p.employee_id) s);
END $$;

-- 1:1 mensal: quem tem distrato fica fora (não cria competência nem avisa); competência ainda pendente e sem registro dessa pessoa é retirada.
CREATE OR REPLACE FUNCTION gov_private.one_on_one_abrir(p_competencia text, p_avisar boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_criadas int; v_avisos int := 0; r record; v_user uuid; v_rot text := gov_private.competencia_rotulo(p_competencia);
  v_fora uuid[];
BEGIN
  SELECT coalesce(array_agg(p.employee_id), '{}') INTO v_fora FROM gov_private.contratos_pessoas() p
   WHERE p.employee_id IS NOT NULL AND p.status_contratual = 'distrato';
  DELETE FROM public.gov_one_on_one_competencias c
   WHERE c.competencia = p_competencia AND c.employee_id = ANY(v_fora) AND c.status = 'pendente' AND c.registro_id IS NULL;
  INSERT INTO public.gov_one_on_one_competencias(employee_id, gestor_id, competencia)
  SELECT e.id, public.gov_superior_imediato(e.id), p_competencia FROM public.employees e
   WHERE e.status = 'ativo' AND NOT (e.id = ANY(v_fora))
  ON CONFLICT (employee_id, competencia) DO NOTHING;
  GET DIAGNOSTICS v_criadas = ROW_COUNT;
  IF p_avisar THEN
    FOR r IN SELECT c.gestor_id, count(*) n FROM public.gov_one_on_one_competencias c
             WHERE c.competencia = p_competencia AND c.aviso_enviado_em IS NULL AND c.status = 'pendente' AND c.gestor_id IS NOT NULL GROUP BY c.gestor_id LOOP
      v_user := gov_private.usuario_do_colaborador(r.gestor_id);
      IF v_user IS NOT NULL THEN
        INSERT INTO public.alertas(tipo, titulo, descricao, user_id, metadata)
        VALUES ('aviso', '1:1 mensal — ' || v_rot, 'Você tem ' || r.n || ' 1:1 com fechamento mensal a realizar neste mês. Veja em Meu RH › Dossiê.', v_user,
          jsonb_build_object('kind','one_on_one_gestor','competencia',p_competencia));
        v_avisos := v_avisos + 1;
      END IF;
    END LOOP;
    FOR r IN SELECT c.id, c.employee_id FROM public.gov_one_on_one_competencias c
             WHERE c.competencia = p_competencia AND c.aviso_enviado_em IS NULL AND c.status = 'pendente' LOOP
      v_user := gov_private.usuario_do_colaborador(r.employee_id);
      IF v_user IS NOT NULL THEN
        INSERT INTO public.alertas(tipo, titulo, descricao, user_id, metadata)
        VALUES ('aviso', '1:1 mensal — ' || v_rot, 'Você tem direito a um 1:1 neste mês com seu gestor direto. Se ainda não aconteceu, cobre seu gestor em Meu RH › Dossiê.', v_user,
          jsonb_build_object('kind','one_on_one','competencia',p_competencia,'employee_id',r.employee_id));
        v_avisos := v_avisos + 1;
      END IF;
      UPDATE public.gov_one_on_one_competencias SET aviso_enviado_em = now(), updated_at = now() WHERE id = r.id;
    END LOOP;
  END IF;
  RETURN jsonb_build_object('competencia',p_competencia,'criadas',v_criadas,'avisos',v_avisos);
END $$;