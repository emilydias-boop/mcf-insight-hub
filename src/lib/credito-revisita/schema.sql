CREATE SCHEMA cr_private;
REVOKE ALL ON SCHEMA cr_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA cr_private TO authenticated, service_role;
CREATE FUNCTION cr_private.gestao() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM profiles WHERE id=auth.uid() AND access_status='ativo') AND EXISTS(SELECT 1 FROM user_roles WHERE user_id=auth.uid() AND role IN ('admin','manager','coordenador'))
$$;
CREATE FUNCTION cr_private.cpf(v text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT CASE WHEN length(regexp_replace(coalesce(v,''),'\D','','g')) BETWEEN 1 AND 11 THEN lpad(regexp_replace(v,'\D','','g'),11,'0') END $$;
CREATE TABLE public.credito_revisita_equipe (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text NOT NULL, user_id uuid, papel text NOT NULL CHECK(papel IN ('closer','analista')), nomes_harvey text[] NOT NULL DEFAULT '{}', ativo boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.credito_revisita_equipe TO authenticated;
GRANT ALL ON public.credito_revisita_equipe TO service_role;
ALTER TABLE public.credito_revisita_equipe ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.credito_revisita_duplas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), closer_id uuid NOT NULL REFERENCES credito_revisita_equipe(id), analista_id uuid NOT NULL REFERENCES credito_revisita_equipe(id), ordem integer NOT NULL DEFAULT 0, ativa boolean NOT NULL DEFAULT true, UNIQUE(closer_id,analista_id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.credito_revisita_duplas TO authenticated;
GRANT ALL ON public.credito_revisita_duplas TO service_role;
ALTER TABLE public.credito_revisita_duplas ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.credito_revisita_parceiros (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text NOT NULL, contato text, user_id uuid, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.credito_revisita_parceiros TO authenticated;
GRANT ALL ON public.credito_revisita_parceiros TO service_role;
ALTER TABLE public.credito_revisita_parceiros ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.credito_revisita_os_complemento (id uuid PRIMARY KEY REFERENCES harvey_credito_os(id), banco text, parceiro_id uuid REFERENCES credito_revisita_parceiros(id), closer_original_id uuid REFERENCES credito_revisita_equipe(id), analista_original_id uuid REFERENCES credito_revisita_equipe(id), assinatura_corrigida date, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.credito_revisita_os_complemento TO authenticated;
GRANT ALL ON public.credito_revisita_os_complemento TO service_role;
ALTER TABLE public.credito_revisita_os_complemento ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.credito_revisitas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cliente_chave text NOT NULL, cpf text, nome text NOT NULL, os_ids uuid[] NOT NULL, os_original jsonb NOT NULL, status text NOT NULL DEFAULT 'a_contatar' CHECK(status IN ('a_contatar','em_contato','com_interesse','nova_os','sem_interesse','sem_retorno')), oportunidade text NOT NULL DEFAULT 'outro' CHECK(oportunidade IN ('home_equity','termino_obra','financiamento_garantia','outro')), dupla_id uuid NOT NULL REFERENCES credito_revisita_duplas(id), par_original jsonb NOT NULL, motivo text NOT NULL, proximo_contato timestamptz, nova_os_id uuid REFERENCES harvey_credito_os(id), valor_gerado numeric, enviado_por uuid NOT NULL, encerrado_em timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.credito_revisitas TO authenticated;
GRANT ALL ON public.credito_revisitas TO service_role;
ALTER TABLE public.credito_revisitas ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.credito_revisita_interacoes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revisita_id uuid NOT NULL REFERENCES credito_revisitas(id), texto text NOT NULL, autor_id uuid, tipo text NOT NULL DEFAULT 'interacao' , created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.credito_revisita_interacoes TO authenticated;
GRANT ALL ON public.credito_revisita_interacoes TO service_role;
ALTER TABLE public.credito_revisita_interacoes ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON credito_revisita_equipe(user_id);
CREATE INDEX ON credito_revisita_duplas(closer_id);
CREATE INDEX ON credito_revisita_duplas(analista_id);
CREATE INDEX ON credito_revisita_parceiros(user_id);
CREATE INDEX ON credito_revisita_os_complemento(parceiro_id);
CREATE INDEX ON credito_revisita_os_complemento(closer_original_id);
CREATE INDEX ON credito_revisita_os_complemento(analista_original_id);
CREATE INDEX ON credito_revisitas(dupla_id);
CREATE INDEX ON credito_revisitas(nova_os_id);
CREATE INDEX ON credito_revisitas(cpf,created_at);
CREATE INDEX ON credito_revisitas(status,proximo_contato);
CREATE INDEX ON credito_revisita_interacoes(revisita_id,created_at);
CREATE UNIQUE INDEX credito_revisita_cliente_aberto ON credito_revisitas(cliente_chave) WHERE encerrado_em IS NULL;
CREATE FUNCTION cr_private.ativo(_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM credito_revisita_equipe e WHERE e.id=_id AND e.ativo AND (e.user_id IS NULL OR EXISTS(SELECT 1 FROM profiles p WHERE p.id=e.user_id AND p.access_status='ativo')))
$$;
CREATE FUNCTION cr_private.acesso(_dupla uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT cr_private.gestao() OR EXISTS(SELECT 1 FROM credito_revisita_duplas d JOIN credito_revisita_equipe e ON e.id IN(d.closer_id,d.analista_id) JOIN profiles p ON p.id=e.user_id WHERE p.id=auth.uid() AND p.access_status='ativo' AND e.ativo AND (_dupla IS NULL OR d.id=_dupla))
$$;
CREATE POLICY "revisita leitura autorizada" ON credito_revisita_equipe FOR SELECT TO authenticated USING (cr_private.gestao());
CREATE POLICY "revisita leitura autorizada" ON credito_revisita_duplas FOR SELECT TO authenticated USING (cr_private.gestao());
CREATE POLICY "revisita leitura autorizada" ON credito_revisita_parceiros FOR SELECT TO authenticated USING (cr_private.gestao());
CREATE POLICY "revisita leitura autorizada" ON credito_revisita_os_complemento FOR SELECT TO authenticated USING (cr_private.gestao());
CREATE POLICY "revisita leitura autorizada" ON credito_revisitas FOR SELECT TO authenticated USING (cr_private.acesso(dupla_id));
CREATE POLICY "revisita leitura autorizada" ON credito_revisita_interacoes FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM credito_revisitas r WHERE r.id=revisita_id AND cr_private.acesso(r.dupla_id)));
CREATE FUNCTION cr_private.touch() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER revisita_touch BEFORE UPDATE ON credito_revisita_equipe FOR EACH ROW EXECUTE FUNCTION cr_private.touch();
CREATE TRIGGER revisita_touch BEFORE UPDATE ON credito_revisita_duplas FOR EACH ROW EXECUTE FUNCTION cr_private.touch();
CREATE TRIGGER revisita_touch BEFORE UPDATE ON credito_revisita_parceiros FOR EACH ROW EXECUTE FUNCTION cr_private.touch();
CREATE TRIGGER revisita_touch BEFORE UPDATE ON credito_revisita_os_complemento FOR EACH ROW EXECUTE FUNCTION cr_private.touch();
CREATE TRIGGER revisita_touch BEFORE UPDATE ON credito_revisitas FOR EACH ROW EXECUTE FUNCTION cr_private.touch();
CREATE TRIGGER revisita_touch BEFORE UPDATE ON credito_revisita_interacoes FOR EACH ROW EXECUTE FUNCTION cr_private.touch();
CREATE FUNCTION cr_private.historico_imutavel() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Histórico imutável'; END $$;
CREATE TRIGGER revisita_historico_imutavel BEFORE UPDATE OR DELETE ON credito_revisita_interacoes FOR EACH ROW EXECUTE FUNCTION cr_private.historico_imutavel();
INSERT INTO credito_revisita_equipe(id,nome,user_id,papel,nomes_harvey,ativo) VALUES
 ('cc000001-0000-4000-8000-000000000001','Marceline Cunha','094a75c9-7e87-4886-be1a-1dba4297173f','closer',ARRAY['Marceline Cunha'],true),
 ('cc000001-0000-4000-8000-000000000002','Raquel Peclat Motta','067914c8-9fc7-4701-a330-42e5e89adb00','analista',ARRAY['Raquel Peclat Motta'],true),
 ('cc000001-0000-4000-8000-000000000003','Thayna Alves de Jesus','7af57c44-7f4e-45e9-8845-a81337a8c818','closer',ARRAY['Thayna Alves de Jesus'],true),
 ('cc000001-0000-4000-8000-000000000004','Nathaly Keity Barros de Andrade',NULL,'analista',ARRAY['Nathaly Keity Barros de Andrade'],true),
 ('cc000001-0000-4000-8000-000000000005','Stephany Martins','fe247e45-d7de-40ee-a57b-20452e2e7195','closer',ARRAY['Stephany Martins'],false);
INSERT INTO credito_revisita_duplas(id,closer_id,analista_id,ordem) VALUES
 ('cc000002-0000-4000-8000-000000000001','cc000001-0000-4000-8000-000000000001','cc000001-0000-4000-8000-000000000002',1),
 ('cc000002-0000-4000-8000-000000000002','cc000001-0000-4000-8000-000000000003','cc000001-0000-4000-8000-000000000004',2);
CREATE FUNCTION cr_private.elegiveis(_min integer DEFAULT 6,_max integer DEFAULT 12,_mais boolean DEFAULT false,_hoje date DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r jsonb;
BEGIN
 IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
 IF _min<0 OR _max<_min OR _max>120 THEN RAISE EXCEPTION 'Janela inválida'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY assinatura), '[]') INTO r FROM (
 SELECT o.id, o.contact_id, o.numero_os, o.nome_cliente nome, cr_private.cpf(o.cpf) cpf, coalesce(cr_private.cpf(o.cpf),'os:'||o.id) cliente_chave,
 o.tipo_credito, o.valor_solicitado valor, o.responsavel_nome, o.criado_em_harvey, coalesce(c.assinatura_corrigida,(a.em AT TIME ZONE 'America/Sao_Paulo')::date, (o.atualizado_em_harvey AT TIME ZONE 'America/Sao_Paulo')::date) assinatura,
 CASE WHEN c.assinatura_corrigida IS NOT NULL THEN 'corrigida' WHEN a.em IS NOT NULL THEN 'evento' ELSE 'atualização (estimada)' END fonte_assinatura,
 c.banco, pa.nome parceiro, c.parceiro_id, coalesce(c.closer_original_id, CASE WHEN e.papel='closer' THEN e.id END) closer_original_id,
 coalesce(c.analista_original_id, CASE WHEN e.papel='analista' THEN e.id END) analista_original_id,
 ec.nome closer_original, ea.nome analista_original,
 EXISTS(SELECT 1 FROM credito_revisitas r WHERE r.encerrado_em IS NULL AND (o.id=ANY(r.os_ids) OR r.cliente_chave=coalesce(cr_private.cpf(o.cpf),'os:'||o.id))) aberta,
 (SELECT max(created_at) FROM credito_revisitas r WHERE o.id=ANY(r.os_ids)) ultima_revisita
 FROM harvey_credito_os o
 LEFT JOIN LATERAL(SELECT min(ocorrido_em) em FROM harvey_credito_eventos WHERE harvey_os_id=o.harvey_os_id AND acao='Status alterado para: Contrato assinado — concluído') a ON true
 LEFT JOIN credito_revisita_os_complemento c ON c.id=o.id LEFT JOIN credito_revisita_parceiros pa ON pa.id=c.parceiro_id
 LEFT JOIN credito_revisita_equipe e ON lower(trim(o.responsavel_nome))=ANY(SELECT lower(trim(x)) FROM unnest(e.nomes_harvey) x)
 LEFT JOIN credito_revisita_equipe ec ON ec.id=coalesce(c.closer_original_id,CASE WHEN e.papel='closer' THEN e.id END)
 LEFT JOIN credito_revisita_equipe ea ON ea.id=coalesce(c.analista_original_id,CASE WHEN e.papel='analista' THEN e.id END)
 WHERE o.status='contrato_assinado'
 ) t WHERE assinatura IS NOT NULL AND CASE WHEN _mais THEN assinatura<(_hoje-make_interval(months=>_max))::date ELSE assinatura BETWEEN (_hoje-make_interval(months=>_max))::date AND (_hoje-make_interval(months=>_min))::date END;
 RETURN r;
END $$;
CREATE FUNCTION cr_private.destino(_closer uuid,_analista uuid,_cargas jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE d credito_revisita_duplas; motivo text;
BEGIN
 IF cr_private.ativo(_closer) AND cr_private.ativo(_analista) THEN
 SELECT * INTO d FROM credito_revisita_duplas WHERE ativa AND closer_id=_closer AND analista_id=_analista ORDER BY ordem,id LIMIT 1;
 IF d.id IS NOT NULL THEN motivo:='heranca'; END IF;
 END IF;
 IF d.id IS NULL AND (cr_private.ativo(_closer) OR cr_private.ativo(_analista)) THEN
 SELECT * INTO d FROM credito_revisita_duplas WHERE ativa AND cr_private.ativo(closer_id) AND cr_private.ativo(analista_id) AND (closer_id=_closer AND cr_private.ativo(_closer) OR analista_id=_analista AND cr_private.ativo(_analista)) ORDER BY ordem,id LIMIT 1;
 IF d.id IS NOT NULL THEN motivo:='heranca_parcial'; END IF;
 END IF;
 IF d.id IS NULL THEN
 SELECT * INTO d FROM credito_revisita_duplas x WHERE ativa AND cr_private.ativo(closer_id) AND cr_private.ativo(analista_id)
 ORDER BY (SELECT count(*) FROM credito_revisitas r WHERE r.dupla_id=x.id AND r.encerrado_em IS NULL)+coalesce((_cargas->>x.id::text)::int,0),ordem,id LIMIT 1;
 motivo:='redistribuicao';
 END IF;
 IF d.id IS NULL THEN RAISE EXCEPTION 'Não há dupla ativa disponível'; END IF;
 RETURN jsonb_build_object('dupla_id',d.id,'motivo',motivo,'closer',(SELECT nome FROM credito_revisita_equipe WHERE id=d.closer_id),'analista',(SELECT nome FROM credito_revisita_equipe WHERE id=d.analista_id));
END $$;
CREATE FUNCTION cr_private.enviar(_p jsonb,_gravar boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE item record; os jsonb; dest jsonb; cargas jsonb:='{}'; saida jsonb:='[]'; r_id uuid; ch text; override uuid;
BEGIN
 IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
 PERFORM pg_advisory_xact_lock(91812611);
 FOR item IN SELECT value->>'cliente_chave' chave, jsonb_agg(value ORDER BY value->>'assinatura' DESC) linhas FROM jsonb_array_elements(cr_private.elegiveis(coalesce((_p->>'min')::int,6),coalesce((_p->>'max')::int,12),coalesce((_p->>'mais')::boolean,false))) WHERE value->>'id' IN (SELECT jsonb_array_elements_text(_p->'ids')) GROUP BY 1 ORDER BY 1 LOOP
 os:=item.linhas->0; ch:=item.chave;
 IF EXISTS(SELECT 1 FROM credito_revisitas WHERE cliente_chave=ch AND encerrado_em IS NULL) THEN RAISE EXCEPTION 'Cliente já tem revisita aberta'; END IF;
 dest:=cr_private.destino((os->>'closer_original_id')::uuid,(os->>'analista_original_id')::uuid,cargas);
 override:=(_p->'destinos'->>ch)::uuid;
 IF override IS NOT NULL THEN
 IF NOT EXISTS(SELECT 1 FROM credito_revisita_duplas WHERE id=override AND ativa AND cr_private.ativo(closer_id) AND cr_private.ativo(analista_id)) THEN RAISE EXCEPTION 'Dupla inválida'; END IF;
 dest:=jsonb_build_object('dupla_id',override,'motivo','coordenacao','closer',(SELECT e.nome FROM credito_revisita_duplas d JOIN credito_revisita_equipe e ON e.id=d.closer_id WHERE d.id=override),'analista',(SELECT e.nome FROM credito_revisita_duplas d JOIN credito_revisita_equipe e ON e.id=d.analista_id WHERE d.id=override));
 END IF;
 cargas:=jsonb_set(cargas,ARRAY[dest->>'dupla_id'],to_jsonb(coalesce((cargas->>(dest->>'dupla_id'))::int,0)+1));
 IF _gravar THEN
 INSERT INTO credito_revisitas(cliente_chave,cpf,nome,os_ids,os_original,dupla_id,par_original,motivo,enviado_por)
 VALUES(ch,os->>'cpf',os->>'nome',ARRAY(SELECT (v->>'id')::uuid FROM jsonb_array_elements(item.linhas) v),item.linhas,(dest->>'dupla_id')::uuid,jsonb_build_object('closer',os->>'closer_original','analista',os->>'analista_original','responsavel_harvey',os->>'responsavel_nome'),dest->>'motivo',auth.uid()) RETURNING id INTO r_id;
 INSERT INTO credito_revisita_interacoes(revisita_id,texto,autor_id,tipo) VALUES(r_id,'Enviada para revisita — '||(dest->>'motivo'),auth.uid(),'envio');
 END IF;
 saida:=saida||jsonb_build_array(dest||jsonb_build_object('id',r_id,'nome',os->>'nome','cliente_chave',ch,'os',item.linhas));
 END LOOP;
 IF jsonb_array_length(saida)=0 THEN RAISE EXCEPTION 'Selecione OSs elegíveis'; END IF;
 RETURN saida;
END $$;
CREATE FUNCTION cr_private.vincular(_id uuid,_os uuid,_auto boolean DEFAULT false) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r credito_revisitas; o harvey_credito_os;
BEGIN
 SELECT * INTO r FROM credito_revisitas WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR (NOT _auto AND NOT cr_private.acesso(r.dupla_id)) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 SELECT * INTO o FROM harvey_credito_os WHERE id=_os;
 IF o.id IS NULL OR o.id=ANY(r.os_ids) OR o.criado_em_harvey<=r.created_at OR o.criado_em_harvey IS NULL OR r.encerrado_em IS NOT NULL OR (r.cpf IS NOT NULL AND cr_private.cpf(o.cpf) IS DISTINCT FROM r.cpf) THEN RAISE EXCEPTION 'OS incompatível ou anterior à revisita'; END IF;
 IF EXISTS(SELECT 1 FROM credito_revisitas WHERE nova_os_id=_os) THEN RAISE EXCEPTION 'OS já vinculada'; END IF;
 UPDATE credito_revisitas SET nova_os_id=_os,valor_gerado=o.valor_solicitado,status='nova_os',encerrado_em=now() WHERE id=_id;
 INSERT INTO credito_revisita_interacoes(revisita_id,texto,autor_id,tipo) VALUES(_id,'Nova OS aberta: '||o.numero_os,CASE WHEN _auto THEN NULL ELSE auth.uid() END,'nova_os');
END $$;
CREATE FUNCTION cr_private.os_nova() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r uuid;
BEGIN
 SELECT id INTO r FROM credito_revisitas WHERE encerrado_em IS NULL AND cpf=cr_private.cpf(NEW.cpf) AND created_at<NEW.criado_em_harvey ORDER BY created_at DESC LIMIT 1;
 IF r IS NOT NULL THEN PERFORM cr_private.vincular(r,NEW.id,true); END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Vínculo de revisita não concluído'; RETURN NEW;
END $$;
CREATE TRIGGER credito_revisita_nova_os AFTER INSERT ON harvey_credito_os FOR EACH ROW EXECUTE FUNCTION cr_private.os_nova();
CREATE FUNCTION cr_private.api(_acao text,_p jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE res jsonb; r credito_revisitas; st text; t text; o record;
BEGIN
 IF NOT cr_private.acesso() THEN RAISE EXCEPTION 'Acesso negado à revisita'; END IF;
 IF _acao='contexto' THEN
 RETURN jsonb_build_object('gestao',cr_private.gestao(),'duplas',(SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') FROM (SELECT d.*,c.nome closer,a.nome analista FROM credito_revisita_duplas d JOIN credito_revisita_equipe c ON c.id=d.closer_id JOIN credito_revisita_equipe a ON a.id=d.analista_id WHERE cr_private.gestao() OR cr_private.acesso(d.id)) x),'equipe',CASE WHEN cr_private.gestao() THEN (SELECT jsonb_agg(to_jsonb(e)) FROM credito_revisita_equipe e) ELSE '[]'::jsonb END,'parceiros',CASE WHEN cr_private.gestao() THEN (SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]') FROM credito_revisita_parceiros p) ELSE '[]'::jsonb END);
 ELSIF _acao='elegiveis' THEN RETURN cr_private.elegiveis(coalesce((_p->>'min')::int,6),coalesce((_p->>'max')::int,12),coalesce((_p->>'mais')::boolean,false));
 ELSIF _acao IN ('previa','enviar') THEN RETURN cr_private.enviar(_p,_acao='enviar');
 ELSIF _acao='lista' THEN
 RETURN (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]') FROM (SELECT rr.*,c.nome closer,a.nome analista FROM credito_revisitas rr JOIN credito_revisita_duplas d ON d.id=rr.dupla_id JOIN credito_revisita_equipe c ON c.id=d.closer_id JOIN credito_revisita_equipe a ON a.id=d.analista_id WHERE cr_private.acesso(rr.dupla_id)) x);
 ELSIF _acao='salvar_equipe' THEN
 IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
 IF nullif(trim(_p->>'nome'),'') IS NULL THEN RAISE EXCEPTION 'Informe o nome'; END IF;
 INSERT INTO credito_revisita_equipe(id,nome,user_id,papel,nomes_harvey,ativo) VALUES(coalesce((_p->>'id')::uuid,gen_random_uuid()),trim(_p->>'nome'),nullif(_p->>'user_id','')::uuid,_p->>'papel',ARRAY(SELECT jsonb_array_elements_text(coalesce(_p->'nomes_harvey','[]'))),coalesce((_p->>'ativo')::boolean,true)) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,user_id=excluded.user_id,papel=excluded.papel,nomes_harvey=excluded.nomes_harvey,ativo=excluded.ativo RETURNING to_jsonb(credito_revisita_equipe.*) INTO res; RETURN res;
 ELSIF _acao='salvar_dupla' THEN
 IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
 IF NOT EXISTS(SELECT 1 FROM credito_revisita_equipe WHERE id=(_p->>'closer_id')::uuid AND papel='closer') OR NOT EXISTS(SELECT 1 FROM credito_revisita_equipe WHERE id=(_p->>'analista_id')::uuid AND papel='analista') THEN RAISE EXCEPTION 'Papéis da dupla inválidos'; END IF;
 INSERT INTO credito_revisita_duplas(id,closer_id,analista_id,ordem,ativa) VALUES(coalesce((_p->>'id')::uuid,gen_random_uuid()),(_p->>'closer_id')::uuid,(_p->>'analista_id')::uuid,coalesce((_p->>'ordem')::int,0),coalesce((_p->>'ativa')::boolean,true)) ON CONFLICT(id) DO UPDATE SET closer_id=excluded.closer_id,analista_id=excluded.analista_id,ordem=excluded.ordem,ativa=excluded.ativa RETURNING to_jsonb(credito_revisita_duplas.*) INTO res; RETURN res;
 ELSIF _acao='salvar_parceiro' THEN
 IF NOT cr_private.gestao() OR nullif(trim(_p->>'nome'),'') IS NULL THEN RAISE EXCEPTION 'Apenas gestão; nome obrigatório'; END IF;
 INSERT INTO credito_revisita_parceiros(id,nome,contato,user_id) VALUES(coalesce((_p->>'id')::uuid,gen_random_uuid()),trim(_p->>'nome'),_p->>'contato',nullif(_p->>'user_id','')::uuid) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,contato=excluded.contato,user_id=excluded.user_id RETURNING to_jsonb(credito_revisita_parceiros.*) INTO res; RETURN res;
 ELSIF _acao='complemento' THEN
 IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
 INSERT INTO credito_revisita_os_complemento(id,banco,parceiro_id,closer_original_id,analista_original_id,assinatura_corrigida) VALUES((_p->>'id')::uuid,_p->>'banco',nullif(_p->>'parceiro_id','')::uuid,nullif(_p->>'closer_original_id','')::uuid,nullif(_p->>'analista_original_id','')::uuid,nullif(_p->>'assinatura_corrigida','')::date) ON CONFLICT(id) DO UPDATE SET banco=excluded.banco,parceiro_id=excluded.parceiro_id,closer_original_id=excluded.closer_original_id,analista_original_id=excluded.analista_original_id,assinatura_corrigida=excluded.assinatura_corrigida RETURNING to_jsonb(credito_revisita_os_complemento.*) INTO res; RETURN res;
 END IF;
 SELECT * INTO r FROM credito_revisitas WHERE id=(_p->>'id')::uuid FOR UPDATE;
 IF r.id IS NULL OR NOT cr_private.acesso(r.dupla_id) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF _acao='detalhe' THEN RETURN jsonb_build_object('revisita',to_jsonb(r),'interacoes',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created_at),'[]') FROM (SELECT i.*,p.full_name autor FROM credito_revisita_interacoes i LEFT JOIN profiles p ON p.id=i.autor_id WHERE i.revisita_id=r.id) x));
 ELSIF _acao='selo' THEN
 SELECT * INTO o FROM harvey_credito_os WHERE id=r.os_ids[1];
 RETURN hc_private.cliente_selo(ARRAY[o.contact_id],ARRAY[lower(trim(o.email))],ARRAY[right(regexp_replace(coalesce(o.telefone,''),'\D','','g'),9)]);
 ELSIF _acao='vincular' THEN PERFORM cr_private.vincular(r.id,(_p->>'os_id')::uuid); RETURN 'true';
 ELSIF _acao='repassar' THEN
 IF NOT cr_private.gestao() OR r.encerrado_em IS NOT NULL OR NOT EXISTS(SELECT 1 FROM credito_revisita_duplas WHERE id=(_p->>'dupla_id')::uuid AND ativa AND cr_private.ativo(closer_id) AND cr_private.ativo(analista_id)) THEN RAISE EXCEPTION 'Repasse inválido'; END IF;
 UPDATE credito_revisitas SET dupla_id=(_p->>'dupla_id')::uuid WHERE id=r.id;
 INSERT INTO credito_revisita_interacoes(revisita_id,texto,autor_id,tipo) VALUES(r.id,'Repassada pela gestão para dupla '||(_p->>'dupla_id'),auth.uid(),'repasse'); RETURN 'true';
 ELSIF _acao='interagir' THEN
 st:=coalesce(nullif(_p->>'status',''),r.status); t:=trim(coalesce(_p->>'texto',''));
 IF r.encerrado_em IS NOT NULL THEN RAISE EXCEPTION 'Revisita encerrada'; END IF;
 IF st='nova_os' THEN RAISE EXCEPTION 'Vincule a nova OS para concluir'; END IF;
 IF length(t)<3 THEN RAISE EXCEPTION 'Registre a interação'; END IF;
 UPDATE credito_revisitas SET status=st,oportunidade=coalesce(_p->>'oportunidade',r.oportunidade),proximo_contato=nullif(_p->>'proximo_contato','')::timestamptz,encerrado_em=CASE WHEN st IN ('sem_interesse','sem_retorno') THEN now() END WHERE id=r.id;
 INSERT INTO credito_revisita_interacoes(revisita_id,texto,autor_id,tipo) VALUES(r.id,t||' — '||st,auth.uid(),'interacao'); RETURN 'true';
 END IF;
 RAISE EXCEPTION 'Ação inválida';
END $$;
CREATE FUNCTION public.credito_revisita(_acao text,_p jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$ SELECT cr_private.api(_acao,_p) $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA cr_private FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION cr_private.api(text,jsonb), cr_private.acesso(uuid), cr_private.gestao() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.credito_revisita(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.credito_revisita(text,jsonb) TO authenticated,service_role;
