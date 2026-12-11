CREATE FUNCTION public.credito_revisita_acesso() RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$ SELECT cr_private.acesso() $$;
REVOKE ALL ON FUNCTION public.credito_revisita_acesso() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.credito_revisita_acesso() TO authenticated,service_role;
DO $m$ DECLARE s text; BEGIN
SELECT pg_get_functiondef('cr_private.api(text,jsonb)'::regprocedure) INTO s;
IF position('SELECT * INTO r FROM credito_revisitas' IN s)=0 THEN RAISE EXCEPTION 'Trecho esperado ausente'; END IF;
s:=replace(s,'SELECT * INTO r FROM credito_revisitas', $x$IF _acao='usuarios' THEN
IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'nome',full_name) ORDER BY full_name),'[]') FROM profiles WHERE access_status='ativo');
ELSIF _acao='buscar_os' THEN
IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
RETURN (SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') FROM (SELECT o.id,o.numero_os,o.nome_cliente nome,o.status,o.valor_solicitado valor,o.tipo_credito,c.banco,c.parceiro_id,c.closer_original_id,c.analista_original_id,c.assinatura_corrigida FROM harvey_credito_os o LEFT JOIN credito_revisita_os_complemento c ON c.id=o.id WHERE coalesce(_p->>'q','')<>'' AND (o.nome_cliente ILIKE '%'||(_p->>'q')||'%' OR o.numero_os ILIKE '%'||(_p->>'q')||'%') ORDER BY o.criado_em_harvey DESC LIMIT 30) x);
END IF;
SELECT * INTO r FROM credito_revisitas$x$);
s:=replace(s,'ELSIF _acao=''selo'' THEN', $x$ELSIF _acao='candidatas' THEN
RETURN (SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') FROM (SELECT id,numero_os,nome_cliente,cpf,valor_solicitado FROM harvey_credito_os WHERE id<>ALL(r.os_ids) AND criado_em_harvey>r.created_at AND (r.cpf IS NULL OR cr_private.cpf(cpf)=r.cpf) AND NOT EXISTS(SELECT 1 FROM credito_revisitas rr WHERE rr.nova_os_id=harvey_credito_os.id) AND (r.cpf IS NOT NULL OR coalesce(_p->>'q','')<>'' AND nome_cliente ILIKE '%'||(_p->>'q')||'%') ORDER BY criado_em_harvey DESC LIMIT 30) x);
ELSIF _acao='selo' THEN$x$);
EXECUTE s;
SELECT pg_get_functiondef('cr_private.elegiveis(integer,integer,boolean,date)'::regprocedure) INTO s;
s:=replace(s,'o.responsavel_nome,o.criado_em_harvey','coalesce(h.responsavel,o.responsavel_nome) responsavel_nome,o.criado_em_harvey');
s:=replace(s,'LEFT JOIN credito_revisita_equipe e ON lower(trim(o.responsavel_nome))','LEFT JOIN LATERAL(SELECT para_nome responsavel FROM harvey_credito_eventos WHERE harvey_os_id=o.harvey_os_id AND tipo=''transferencia'' AND ocorrido_em<=a.em ORDER BY ocorrido_em DESC LIMIT 1) h ON true LEFT JOIN credito_revisita_equipe e ON lower(trim(coalesce(h.responsavel,o.responsavel_nome)))');
EXECUTE s;
END $m$;