-- Painel do CEO: ensaios com ROLLBACK. Executar como operador autorizado.
-- Usa um admin existente sem criar/alterar usuários; só os pesos NOVOS são alterados, e desfeitos.
BEGIN;
DO $$
DECLARE admin_id uuid;
BEGIN
  SELECT user_id INTO admin_id FROM public.user_roles WHERE role='admin' ORDER BY user_id LIMIT 1;
  IF admin_id IS NULL THEN RAISE EXCEPTION 'Teste requer admin existente'; END IF;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
  IF ceo_private.turno('2026-12-08 05:59:59-03') <> 'madrugada' THEN RAISE EXCEPTION 'Madrugada'; END IF;
  IF ceo_private.turno('2026-12-08 06:00-03') <> 'manha' THEN RAISE EXCEPTION 'Manhã'; END IF;
  IF ceo_private.turno('2026-12-08 12:00-03') <> 'tarde' THEN RAISE EXCEPTION 'Tarde'; END IF;
  IF ceo_private.turno('2026-12-08 18:00-03') <> 'noite' THEN RAISE EXCEPTION 'Noite'; END IF;
  IF ceo_private.horas_uteis('2026-12-03 15:00-03','2026-12-10 15:00-03') <> 120
     OR ceo_private.prazo_util('2026-12-03 15:00-03',120) <> '2026-12-10 15:00-03'::timestamptz
    THEN RAISE EXCEPTION '120h úteis desde entrada'; END IF;
  IF ceo_private.horas_uteis('2026-12-04 18:00-03','2026-12-07 06:00-03') <> 12 THEN RAISE EXCEPTION 'Fim de semana contou'; END IF;
  IF ceo_private.produto_codigo('R013 - Renovação Growth') IS NOT NULL THEN RAISE EXCEPTION 'R013 pontuou'; END IF;
  IF ceo_private.produto_codigo('R003 - Recorrência') <> 'R003' THEN RAISE EXCEPTION 'R003 excluído'; END IF;
  IF ceo_private.produto_codigo('A001 -#B - COMPLETO') <> 'A001' THEN RAISE EXCEPTION 'Variação A001 excluída'; END IF;
  IF NOT ceo_private.pessoa_evento('sdr','closer','{"pessoas":["sdr","closer"]}'::jsonb)
     OR ceo_private.pessoa_evento('outro','closer','{"pessoas":["sdr","closer"]}'::jsonb)
     THEN RAISE EXCEPTION 'Filtro cruzado de pessoa'; END IF;
END $$;

-- Um snapshot apenas de fontes existentes: nenhuma escrita nas carteiras.
DO $$
DECLARE r jsonb; a numeric; b numeric; t timestamptz; n integer;
BEGIN
  r := public.ceo_bu_resumo('incorporador','2026-12-01','2026-12-08');
  SELECT count(*) INTO n FROM public.caucoes_efetivas('2026-12-01','2026-12-08','incorporador') WHERE refunded_at IS NULL;
  IF coalesce((r->'cards'->'contrato'->>'n')::integer,0) <> n THEN RAISE EXCEPTION 'Reembolso não abatido na venda original'; END IF;
  SELECT count(*) INTO n FROM public.ceo_bu_registros('credito','2026-12-01','2026-12-08','os_aberta',NULL,NULL,NULL,5,0);
  IF n > 5 THEN RAISE EXCEPTION 'Paginação excedida'; END IF;
  r := public.ceo_credito_sla_registros(NULL,NULL,5,0);
  IF jsonb_array_length(r->'registros')>5 THEN RAISE EXCEPTION 'Paginação OS excedida'; END IF;
  IF EXISTS(SELECT 1 FROM public.ceo_credito_os_sla() WHERE vence_em IS DISTINCT FROM entrada_em + interval '72 hours') THEN RAISE EXCEPTION 'Prazo 72h'; END IF;
  IF EXISTS(SELECT 1 FROM public.ceo_ranking('2026-01-01','2026-12-31') k WHERE k.pontos <> k.contratos*(SELECT pontos FROM ceo_ranking_pesos WHERE chave='contrato') + k.produtos*(SELECT pontos FROM ceo_ranking_pesos WHERE chave='produto_final') OR (k.meses IS NOT NULL AND k.media <> round(k.pontos/k.meses,2))) THEN RAISE EXCEPTION 'Pontos ou média'; END IF;
END $$;

-- Comparação período atual x anterior: bases (primeiro dia com dado) por unidade, só leitura.
DO $$
DECLARE b jsonb; r jsonb;
BEGIN
  b := public.ceo_bu_bases('consorcio');
  IF (b->>'adimplencia')::date IS DISTINCT FROM (SELECT min(dia) FROM public.ceo_consorcio_adimplencia_diaria) THEN RAISE EXCEPTION 'Base de adimplência'; END IF;
  IF (public.ceo_bu_bases('incorporador')->>'ads')::date IS DISTINCT FROM (SELECT min(date) FROM public.ads_insights_daily) THEN RAISE EXCEPTION 'Base de anúncios'; END IF;
  IF NOT (public.ceo_bu_bases('pos_venda') ? 'fila_entrada' AND public.ceo_bu_bases('credito') ? 'os') THEN RAISE EXCEPTION 'Bases incompletas'; END IF;
  -- período anterior ao início da foto de adimplência não tem foto: a tela mostra "sem base", não zero
  r := public.ceo_bu_resumo('consorcio', ((b->>'adimplencia')::date - 40), ((b->>'adimplencia')::date - 31));
  IF r->'extras'->'adimplencia_fim_periodo' IS NOT NULL AND jsonb_typeof(r->'extras'->'adimplencia_fim_periodo') <> 'null' THEN RAISE EXCEPTION 'Foto de adimplência antes do início'; END IF;
  BEGIN PERFORM public.ceo_bu_bases('outra'); RAISE EXCEPTION 'Unidade inválida aceita'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
  IF has_function_privilege('anon','public.ceo_bu_bases(text)','execute') THEN RAISE EXCEPTION 'Visitante executa bases'; END IF;
END $$;

-- Permissões reais como authenticated: admin altera; usuário inexistente não lê/não altera.
SET LOCAL ROLE authenticated;
UPDATE public.ceo_ranking_pesos SET pontos=2 WHERE chave='contrato';
DO $$ BEGIN IF (SELECT pontos FROM public.ceo_ranking_pesos WHERE chave='contrato')<>2 THEN RAISE EXCEPTION 'Admin não alterou'; END IF; END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}',true);
UPDATE public.ceo_ranking_pesos SET pontos=99 WHERE chave='contrato';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.ceo_ranking_pesos)<>0 OR (SELECT count(*) FROM public.ceo_consorcio_adimplencia_diaria)<>0 THEN RAISE EXCEPTION 'Vazamento de RLS'; END IF;
  BEGIN PERFORM public.ceo_bu_resumo('credito','2026-12-01','2026-12-08'); RAISE EXCEPTION 'Não-admin leu BU'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.ceo_ranking('2026-01-01','2026-12-31'); RAISE EXCEPTION 'Não-admin leu ranking'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.ceo_bu_bases('consorcio'); RAISE EXCEPTION 'Não-admin leu bases'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
DO $$ BEGIN IF (SELECT pontos FROM public.ceo_ranking_pesos WHERE chave='contrato')<>2 THEN RAISE EXCEPTION 'Não-admin alterou'; END IF; END $$;
SELECT 'OK: turnos, 120h úteis, 72h OS, produtos, filtro cruzado, reembolso, paginação, pontos/média e permissões. Tudo será desfeito.' AS resultado;
ROLLBACK;
