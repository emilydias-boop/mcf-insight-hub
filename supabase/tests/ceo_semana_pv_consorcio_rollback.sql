-- Painel do CEO: semana configurável e encaminhamentos Pós-Venda → Consórcio.
-- Ensaio sem gravação: o bloco termina com um erro proposital (ENSAIO_OK_DESFEITO + números), que desfaz tudo.
-- Qualquer outra mensagem de erro é uma falha do ensaio. Executar como operador autorizado.
DO $$
DECLARE admin_id uuid; nov jsonb; dez jsonb; rn jsonb; rd jsonb; cn jsonb; cd jsonb; s jsonb; a int; b int; c int; saida text;
BEGIN
  SELECT user_id INTO admin_id FROM public.user_roles WHERE role='admin' ORDER BY user_id LIMIT 1;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
  nov := public.ceo_bu_pv_consorcio('2026-11-01','2026-11-30'); dez := public.ceo_bu_pv_consorcio('2026-12-01','2026-12-10');
  rn := public.ceo_bu_resumo('pos_venda','2026-11-01','2026-11-30')->'cards'; rd := public.ceo_bu_resumo('pos_venda','2026-12-01','2026-12-10')->'cards';
  cn := public.ceo_bu_resumo('consorcio','2026-11-01','2026-11-30')->'cards'; cd := public.ceo_bu_resumo('consorcio','2026-12-01','2026-12-10')->'cards';
  -- bloco e cards da aba dizem o mesmo
  IF (nov->'total'->>'encaminhamentos')::int <> (rn->'enc_consorcio'->>'n')::int OR (dez->'total'->>'cartas')::int <> coalesce((rd->'carta_encaminhada'->>'n')::int,0) THEN RAISE EXCEPTION 'Bloco x cards'; END IF;
  -- soma dos GRs = total
  IF (SELECT sum((g->>'encaminhamentos')::int) FROM jsonb_array_elements(nov->'grs') g) <> (nov->'total'->>'encaminhamentos')::int
     OR (SELECT coalesce(sum((g->>'valor')::numeric),0) FROM jsonb_array_elements(dez->'grs') g) <> (dez->'total'->>'valor')::numeric THEN RAISE EXCEPTION 'Soma dos GRs'; END IF;
  -- confere com a aba Consórcio: encaminhamentos iguais; vendido pelos encaminhados = com vínculo + sem vínculo
  IF (rn->'enc_consorcio'->>'n')::int <> (cn->'encaminhamento'->>'n')::int OR (rd->'enc_consorcio'->>'n')::int <> (cd->'encaminhamento'->>'n')::int THEN RAISE EXCEPTION 'Encaminhamentos x aba Consórcio'; END IF;
  IF coalesce((rn->'carta_encaminhada'->>'valor')::numeric,0) + coalesce((rn->'carta_sem_vinculo'->>'valor')::numeric,0) <> coalesce((cn->'venda_encaminhada'->>'valor')::numeric,0)
     OR coalesce((rd->'carta_encaminhada'->>'valor')::numeric,0) + coalesce((rd->'carta_sem_vinculo'->>'valor')::numeric,0) <> coalesce((cd->'venda_encaminhada'->>'valor')::numeric,0) THEN RAISE EXCEPTION 'Valor x aba Consórcio'; END IF;
  -- semana de 7 dias começando na quinta, virando mês (26/11 a 02/12) e ano (31/12 a 06/01)
  IF extract(dow from date '2026-11-26') <> 4 OR extract(dow from date '2026-12-31') <> 4 OR date '2026-12-31' + 6 <> date '2027-01-06' THEN RAISE EXCEPTION 'Quinta'; END IF;
  a := coalesce((public.ceo_bu_resumo('pos_venda','2026-11-26','2026-12-02')->'cards'->'enc_consorcio'->>'n')::int,0);
  b := coalesce((public.ceo_bu_resumo('pos_venda','2026-11-26','2026-11-30')->'cards'->'enc_consorcio'->>'n')::int,0);
  c := coalesce((public.ceo_bu_resumo('pos_venda','2026-12-01','2026-12-02')->'cards'->'enc_consorcio'->>'n')::int,0);
  IF a <> b + c THEN RAISE EXCEPTION 'Semana na virada do mês: % <> % + %', a, b, c; END IF;
  s := public.ceo_bu_pv_consorcio('2026-12-31','2027-01-06');
  IF (s->'periodo'->>'fim') <> '2027-01-06' OR (s->'total'->>'encaminhamentos')::int <> 0 THEN RAISE EXCEPTION 'Semana na virada do ano'; END IF;
  -- filtro cruzado: pessoa e turno
  s := public.ceo_bu_pv_consorcio('2026-11-01','2026-11-30',NULL,nov->'grs'->0->>'pessoa_id');
  IF jsonb_array_length(s->'grs') <> 1 OR (s->'total'->>'encaminhamentos') <> (nov->'grs'->0->>'encaminhamentos') THEN RAISE EXCEPTION 'Filtro de pessoa'; END IF;
  IF (SELECT sum((public.ceo_bu_pv_consorcio('2026-11-01','2026-11-30',t)->'total'->>'encaminhamentos')::int) FROM unnest(array['manha','tarde','noite','madrugada']) t) <> (nov->'total'->>'encaminhamentos')::int THEN RAISE EXCEPTION 'Turnos'; END IF;
  IF NOT (public.ceo_bu_bases('pos_venda') ? 'enc_consorcio') THEN RAISE EXCEPTION 'Base nova'; END IF;
  -- configuração: admin altera, valor inválido recusado, não-admin não lê nem altera
  SET LOCAL ROLE authenticated;
  UPDATE public.ceo_config SET valor='seg' WHERE chave='semana_inicio';
  IF (SELECT valor FROM public.ceo_config WHERE chave='semana_inicio') <> 'seg' THEN RAISE EXCEPTION 'Admin não alterou a semana'; END IF;
  BEGIN UPDATE public.ceo_config SET valor='quinta a quinta' WHERE chave='semana_inicio'; RAISE EXCEPTION 'Valor inválido aceito'; EXCEPTION WHEN check_violation THEN NULL; END;
  PERFORM set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}',true);
  UPDATE public.ceo_config SET valor='dom' WHERE chave='semana_inicio';
  IF (SELECT count(*) FROM public.ceo_config) <> 0 THEN RAISE EXCEPTION 'Não-admin leu a configuração'; END IF;
  BEGIN PERFORM public.ceo_bu_pv_consorcio('2026-12-01','2026-12-10'); RAISE EXCEPTION 'Não-admin leu o bloco'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RESET ROLE;
  IF (SELECT valor FROM public.ceo_config WHERE chave='semana_inicio') <> 'seg' THEN RAISE EXCEPTION 'Não-admin alterou a semana'; END IF;
  IF has_function_privilege('anon','public.ceo_bu_pv_consorcio(date,date,text,text)','execute') THEN RAISE EXCEPTION 'Visitante executa'; END IF;
  saida := jsonb_build_object('nov', nov - 'gerado_em', 'dez', dez - 'gerado_em',
    'cons_nov', jsonb_build_object('enc', cn->'encaminhamento', 'venda_enc', cn->'venda_encaminhada'),
    'cons_dez', jsonb_build_object('enc', cd->'encaminhamento', 'venda_enc', cd->'venda_encaminhada'),
    'pv_nov', jsonb_build_object('enc', rn->'enc_consorcio', 'carta', rn->'carta_encaminhada', 'sem', rn->'carta_sem_vinculo'),
    'pv_dez', jsonb_build_object('enc', rd->'enc_consorcio', 'carta', rd->'carta_encaminhada', 'sem', rd->'carta_sem_vinculo'))::text;
  RAISE EXCEPTION 'ENSAIO_OK_DESFEITO %', saida;
END $$;
