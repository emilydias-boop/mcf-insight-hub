-- Sugestões de vínculo para pendências do HARVEY (núcleo, sem checagem de permissão; só usado pelas funções abaixo)
CREATE OR REPLACE FUNCTION hc_private.pendencias_desempate_calc()
RETURNS TABLE(pendencia_id uuid, tipo text, contato_id uuid, n_candidatos int, n_pendencias int)
LANGUAGE sql STABLE SET search_path TO 'public' AS $f$
  WITH p AS (
    SELECT DISTINCT ON (coalesce(x.harvey_cliente_id, x.id::text)) x.id, x.motivo, x.email,
      CASE WHEN jsonb_typeof(x.candidatos)='array' THEN x.candidatos ELSE '[]'::jsonb END cands,
      right(regexp_replace(coalesce(x.telefone,''),'\D','','g'),9) fone,
      upper(split_part(trim(coalesce(x.nome,'')),' ',1)) pnome,
      count(*) OVER (PARTITION BY coalesce(x.harvey_cliente_id, x.id::text))::int n_pend
    FROM harvey_sync_pendencias x WHERE x.status='aberta'
    ORDER BY coalesce(x.harvey_cliente_id, x.id::text), x.criada_em, x.id),
  -- vários candidatos: os que têm exatamente o e-mail do HARVEY são o mesmo cliente na Visão 360; escolhe o mais antigo
  em AS (
    SELECT p.id, (array_agg(c.id ORDER BY c.created_at, c.id))[1] contato
    FROM p CROSS JOIN LATERAL jsonb_array_elements_text(p.cands) v JOIN crm_contacts c ON c.id = v::uuid
    WHERE p.motivo='multiplos_candidatos' AND coalesce(p.email,'')<>''
      AND c.merged_into_contact_id IS NULL AND lower(trim(c.email)) = p.email
    GROUP BY p.id),
  -- nenhum candidato: um único contato com os mesmos 9 dígitos de telefone e o mesmo primeiro nome
  tn AS (
    SELECT p.id, (array_agg(c.id))[1] contato
    FROM p JOIN crm_contacts c ON right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = p.fone
    WHERE p.motivo='sem_casamento' AND length(p.fone)=9 AND p.pnome<>'' AND c.merged_into_contact_id IS NULL
      AND upper(split_part(trim(coalesce(c.name,'')),' ',1)) = p.pnome
    GROUP BY p.id HAVING count(*)=1)
  SELECT p.id, 'email'::text, em.contato, jsonb_array_length(p.cands), p.n_pend FROM p JOIN em ON em.id=p.id
  UNION ALL
  SELECT p.id, 'telefone_nome'::text, tn.contato, 0, p.n_pend FROM p JOIN tn ON tn.id=p.id
$f$;

CREATE OR REPLACE FUNCTION hc_private.pendencias_desempate_previa() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NOT coalesce(has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('pendencia_id',s.pendencia_id,'tipo',s.tipo,'n_candidatos',s.n_candidatos,'n_pendencias',s.n_pendencias,
      'nome',p.nome,'cpf',p.cpf,'email',p.email,'telefone',p.telefone,
      'contato',jsonb_build_object('id',c.id,'name',c.name,'email',c.email,'phone',c.phone,'created_at',c.created_at)) ORDER BY s.tipo, p.nome)
    FROM hc_private.pendencias_desempate_calc() s JOIN harvey_sync_pendencias p ON p.id=s.pendencia_id JOIN crm_contacts c ON c.id=s.contato_id),'[]'::jsonb);
END $f$;

CREATE OR REPLACE FUNCTION hc_private.pendencias_desempate_aplicar(_ids uuid[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE _lista jsonb; s jsonb; _p harvey_sync_pendencias; _ap int := 0; _reg int := 0;
BEGIN
  IF NOT coalesce(has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF coalesce(cardinality(_ids),0)=0 THEN RAISE EXCEPTION 'Selecione ao menos uma pendência'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) INTO _lista FROM hc_private.pendencias_desempate_calc() c WHERE c.pendencia_id = ANY(_ids);
  FOR s IN SELECT * FROM jsonb_array_elements(_lista) LOOP
    SELECT * INTO _p FROM harvey_sync_pendencias WHERE id=(s->>'pendencia_id')::uuid AND status='aberta' FOR UPDATE;
    CONTINUE WHEN _p.id IS NULL;
    _reg := _reg + hc_private.aplicar_contato(_p, (s->>'contato_id')::uuid,
      CASE s->>'tipo' WHEN 'email' THEN 'desempate_email' ELSE 'sugestao_telefone_nome' END, auth.uid());
    _ap := _ap + 1;
  END LOOP;
  RETURN jsonb_build_object('aplicadas',_ap,'registros',_reg,'nao_elegiveis',cardinality(_ids)-_ap);
END $f$;

REVOKE ALL ON FUNCTION hc_private.pendencias_desempate_calc() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION hc_private.pendencias_desempate_previa(), hc_private.pendencias_desempate_aplicar(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.pendencias_desempate_previa(), hc_private.pendencias_desempate_aplicar(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.harvey_pendencias_desempate_previa() RETURNS jsonb
LANGUAGE sql STABLE SET search_path TO 'public' AS $f$ SELECT hc_private.pendencias_desempate_previa() $f$;
CREATE OR REPLACE FUNCTION public.harvey_pendencias_desempate_aplicar(_ids uuid[]) RETURNS jsonb
LANGUAGE sql SET search_path TO 'public' AS $f$ SELECT hc_private.pendencias_desempate_aplicar(_ids) $f$;
REVOKE ALL ON FUNCTION public.harvey_pendencias_desempate_previa(), public.harvey_pendencias_desempate_aplicar(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.harvey_pendencias_desempate_previa(), public.harvey_pendencias_desempate_aplicar(uuid[]) TO authenticated, service_role;