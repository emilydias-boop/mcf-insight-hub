
CREATE SCHEMA IF NOT EXISTS sc_private;
REVOKE ALL ON SCHEMA sc_private FROM public, anon;
GRANT USAGE ON SCHEMA sc_private TO authenticated, service_role;

CREATE SEQUENCE IF NOT EXISTS public.sala_crise_protocolo_seq;

CREATE TABLE public.sala_crise_tipos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL UNIQUE,
  sla_delegacao_horas integer NOT NULL DEFAULT 24 CHECK (sla_delegacao_horas BETWEEN 1 AND 720),
  sla_solucao_horas integer NOT NULL DEFAULT 72 CHECK (sla_solucao_horas BETWEEN 1 AND 2160),
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sala_crise_tipos TO authenticated;
GRANT ALL ON public.sala_crise_tipos TO service_role;
ALTER TABLE public.sala_crise_tipos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuários logados leem tipos" ON public.sala_crise_tipos FOR SELECT TO authenticated USING (true);
INSERT INTO public.sala_crise_tipos (nome, ordem) VALUES
 ('Atendimento',10),('Financeiro / cobrança',20),('Produto / entrega',30),('Promessa comercial',40),('Crédito / consórcio',50),('Outro',90);

CREATE TABLE public.sala_crise_casos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text NOT NULL UNIQUE,
  contact_id uuid,
  candidatos jsonb,
  cpf text, nome text NOT NULL, telefone text, email text,
  bu text, produto text,
  tipo_id uuid REFERENCES public.sala_crise_tipos(id),
  gravidade text NOT NULL DEFAULT 'media' CHECK (gravidade IN ('baixa','media','alta','critica')),
  descricao text NOT NULL,
  canal text NOT NULL DEFAULT 'interno' CHECK (canal IN ('link_publico','interno','whatsapp','telefone','email','reuniao','outro')),
  autor_id uuid,
  status text NOT NULL DEFAULT 'novo' CHECK (status IN ('novo','delegado','em_tratativa','aguardando_cliente','resolvido','encerrado','reaberto','mesclado')),
  moderador_id uuid, responsavel_id uuid, responsavel_bu text,
  delegado_em timestamptz,
  sla_delegacao_horas integer NOT NULL DEFAULT 24,
  sla_solucao_horas integer NOT NULL DEFAULT 72,
  prazo_delegacao timestamptz NOT NULL,
  prazo_solucao timestamptz NOT NULL,
  sla_pausado_segundos integer NOT NULL DEFAULT 0,
  pausado_desde timestamptz,
  resolvido_em timestamptz, encerrado_em timestamptz,
  causa_raiz text, causa_raiz_detalhe text, solucao text,
  satisfeito text CHECK (satisfeito IN ('sim','nao','sem_retorno')),
  desfecho text CHECK (desfecho IN ('retido','perdido','indefinido')),
  mesclado_em_id uuid REFERENCES public.sala_crise_casos(id),
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sala_crise_casos_status_idx ON public.sala_crise_casos(status, created_at DESC);
CREATE INDEX sala_crise_casos_contact_idx ON public.sala_crise_casos(contact_id);
CREATE INDEX sala_crise_casos_resp_idx ON public.sala_crise_casos(responsavel_id);
CREATE INDEX sala_crise_casos_autor_idx ON public.sala_crise_casos(autor_id);
CREATE INDEX sala_crise_casos_cpf_idx ON public.sala_crise_casos(cpf);

CREATE TABLE public.sala_crise_interacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id uuid NOT NULL REFERENCES public.sala_crise_casos(id),
  tipo text NOT NULL CHECK (tipo IN ('nota','contato','acao')),
  texto text NOT NULL,
  autor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.sala_crise_interacoes(caso_id, created_at);

CREATE TABLE public.sala_crise_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id uuid NOT NULL REFERENCES public.sala_crise_casos(id),
  evento text NOT NULL,
  de text, para text, detalhe jsonb,
  autor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.sala_crise_eventos(caso_id, created_at);

CREATE TABLE public.sala_crise_anexos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id uuid NOT NULL REFERENCES public.sala_crise_casos(id),
  interacao_id uuid REFERENCES public.sala_crise_interacoes(id),
  path text NOT NULL, nome text NOT NULL, tamanho bigint,
  autor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.sala_crise_anexos(caso_id);

CREATE TABLE public.sala_crise_envios_publicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cpf text NOT NULL, ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.sala_crise_envios_publicos(cpf, created_at);
CREATE INDEX ON public.sala_crise_envios_publicos(ip_hash, created_at);

GRANT SELECT ON public.sala_crise_casos, public.sala_crise_interacoes, public.sala_crise_eventos, public.sala_crise_anexos TO authenticated;
GRANT ALL ON public.sala_crise_casos, public.sala_crise_interacoes, public.sala_crise_eventos, public.sala_crise_anexos, public.sala_crise_envios_publicos TO service_role;
GRANT USAGE ON SEQUENCE public.sala_crise_protocolo_seq TO service_role;
ALTER TABLE public.sala_crise_casos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sala_crise_interacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sala_crise_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sala_crise_anexos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sala_crise_envios_publicos ENABLE ROW LEVEL SECURITY;

-- ===== Helpers de acesso =====
CREATE OR REPLACE FUNCTION sc_private.eh_mod(u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  RETURN u IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=u AND r.role::text IN ('admin','moderador_sala_crise'));
END $$;
CREATE OR REPLACE FUNCTION sc_private.eh_admin(u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN RETURN u IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=u AND r.role::text='admin'); END $$;
CREATE OR REPLACE FUNCTION sc_private.eh_gestor(u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN RETURN u IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=u AND r.role::text IN ('admin','manager','coordenador')); END $$;
CREATE OR REPLACE FUNCTION sc_private.pode_ver(c uuid, u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r record;
BEGIN
  IF u IS NULL OR c IS NULL THEN RETURN false; END IF;
  IF sc_private.eh_mod(u) OR sc_private.eh_gestor(u) THEN RETURN true; END IF;
  SELECT responsavel_id, responsavel_bu INTO r FROM sala_crise_casos WHERE id=c;
  IF NOT FOUND THEN RETURN false; END IF;
  RETURN r.responsavel_id=u OR (r.responsavel_bu IS NOT NULL AND EXISTS (SELECT 1 FROM profiles p WHERE p.id=u AND r.responsavel_bu = ANY(coalesce(p.squad,'{}'))));
END $$;
CREATE OR REPLACE FUNCTION sc_private.pode_tratar(c uuid, u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN IF u IS NULL OR c IS NULL THEN RETURN false; END IF; RETURN sc_private.eh_mod(u) OR EXISTS (SELECT 1 FROM sala_crise_casos WHERE id=c AND responsavel_id=u); END $$;
CREATE OR REPLACE FUNCTION sc_private.eh_autor(c uuid, u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN IF u IS NULL OR c IS NULL THEN RETURN false; END IF; RETURN EXISTS (SELECT 1 FROM sala_crise_casos WHERE id=c AND autor_id=u); END $$;
CREATE OR REPLACE FUNCTION sc_private.uuid_seguro(t text) RETURNS uuid LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
BEGIN
  IF t IS NULL OR t !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN RETURN NULL; END IF;
  RETURN t::uuid;
EXCEPTION WHEN OTHERS THEN RETURN NULL;
END $$;
GRANT EXECUTE ON FUNCTION sc_private.uuid_seguro(text) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION sc_private.cpf_valido(c text) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE d text := regexp_replace(coalesce(c,''),'\D','','g'); s int; i int; dv int;
BEGIN
  IF length(d)<>11 OR d ~ '^(\d)\1{10}$' THEN RETURN false; END IF;
  s:=0; FOR i IN 1..9 LOOP s:=s+substr(d,i,1)::int*(11-i); END LOOP; dv:=(s*10)%11; IF dv=10 THEN dv:=0; END IF;
  IF dv<>substr(d,10,1)::int THEN RETURN false; END IF;
  s:=0; FOR i IN 1..10 LOOP s:=s+substr(d,i,1)::int*(12-i); END LOOP; dv:=(s*10)%11; IF dv=10 THEN dv:=0; END IF;
  RETURN dv=substr(d,11,1)::int;
END $$;
GRANT EXECUTE ON FUNCTION sc_private.eh_mod(uuid), sc_private.eh_admin(uuid), sc_private.eh_gestor(uuid), sc_private.pode_ver(uuid,uuid), sc_private.pode_tratar(uuid,uuid), sc_private.eh_autor(uuid,uuid), sc_private.cpf_valido(text) TO authenticated, service_role;

-- ===== RLS =====
CREATE POLICY "Ver caso: autor, responsável, BU, moderação e gestão" ON public.sala_crise_casos FOR SELECT TO authenticated
  USING (autor_id = auth.uid() OR sc_private.pode_ver(id, auth.uid()));
CREATE POLICY "Ver interações: quem vê o detalhe" ON public.sala_crise_interacoes FOR SELECT TO authenticated USING (sc_private.pode_ver(caso_id, auth.uid()));
CREATE POLICY "Ver anexos: quem vê o detalhe" ON public.sala_crise_anexos FOR SELECT TO authenticated USING (sc_private.pode_ver(caso_id, auth.uid()));
CREATE POLICY "Ver auditoria: moderação" ON public.sala_crise_eventos FOR SELECT TO authenticated USING (sc_private.eh_mod(auth.uid()) OR sc_private.pode_ver(caso_id, auth.uid()));

-- Imutabilidade de interações e eventos
CREATE OR REPLACE FUNCTION sc_private.tg_imutavel() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Registro imutável da Sala de crise'; END $$;
CREATE TRIGGER sala_crise_eventos_imutavel BEFORE UPDATE OR DELETE ON public.sala_crise_eventos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_imutavel();
CREATE TRIGGER sala_crise_interacoes_imutavel BEFORE UPDATE OR DELETE ON public.sala_crise_interacoes FOR EACH ROW EXECUTE FUNCTION sc_private.tg_imutavel();
CREATE TRIGGER sala_crise_casos_sem_delete BEFORE DELETE ON public.sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_imutavel();

-- Histórico automático
CREATE OR REPLACE FUNCTION sc_private.tg_historico() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,para,detalhe,autor_id) VALUES (NEW.id,'aberto',NEW.status,jsonb_build_object('canal',NEW.canal,'protocolo',NEW.protocolo),NEW.autor_id);
    RETURN NEW;
  END IF;
  NEW.updated_at := now();
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,de,para,autor_id) VALUES (NEW.id,'status',OLD.status,NEW.status,auth.uid());
  END IF;
  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id OR NEW.responsavel_bu IS DISTINCT FROM OLD.responsavel_bu THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,de,para,detalhe,autor_id) VALUES (NEW.id,'delegacao',
      (SELECT full_name FROM profiles WHERE id=OLD.responsavel_id),(SELECT full_name FROM profiles WHERE id=NEW.responsavel_id),
      jsonb_build_object('bu_de',OLD.responsavel_bu,'bu_para',NEW.responsavel_bu),auth.uid());
  END IF;
  IF NEW.contact_id IS DISTINCT FROM OLD.contact_id THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,de,para,autor_id) VALUES (NEW.id,'vinculo',OLD.contact_id::text,NEW.contact_id::text,auth.uid());
  END IF;
  IF NEW.mesclado_em_id IS DISTINCT FROM OLD.mesclado_em_id THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,para,autor_id) VALUES (NEW.id,'mesclado',(SELECT protocolo FROM sala_crise_casos WHERE id=NEW.mesclado_em_id),auth.uid());
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER sala_crise_casos_hist_ins AFTER INSERT ON public.sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_historico();
CREATE TRIGGER sala_crise_casos_hist_upd BEFORE UPDATE ON public.sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_historico();

-- ===== Abertura =====
CREATE OR REPLACE FUNCTION sc_private.abrir(p jsonb, _autor uuid, _ip_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_cpf text := nullif(regexp_replace(coalesce(p->>'cpf',''),'\D','','g'),'');
  v_contact uuid := nullif(p->>'contact_id','')::uuid; v_cands jsonb; v_tipo record; v_id uuid; v_prot text; v_canal text;
BEGIN
  IF coalesce(trim(p->>'nome'),'')='' OR coalesce(trim(p->>'descricao'),'')='' THEN RAISE EXCEPTION 'Informe nome e descrição'; END IF;
  IF length(p->>'descricao') > 5000 THEN RAISE EXCEPTION 'Descrição muito longa'; END IF;
  IF v_cpf IS NOT NULL AND NOT sc_private.cpf_valido(v_cpf) THEN RAISE EXCEPTION 'CPF inválido'; END IF;
  SELECT * INTO v_tipo FROM sala_crise_tipos WHERE id = nullif(p->>'tipo_id','')::uuid AND ativo;
  IF NOT FOUND THEN SELECT * INTO v_tipo FROM sala_crise_tipos WHERE nome='Outro'; END IF;
  IF v_contact IS NOT NULL AND NOT EXISTS (SELECT 1 FROM crm_contacts WHERE id=v_contact) THEN v_contact := NULL; END IF;
  IF v_contact IS NULL AND v_cpf IS NOT NULL THEN
    SELECT jsonb_agg(DISTINCT coalesce(c.merged_into_contact_id, c.id)) INTO v_cands
      FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id
     WHERE regexp_replace(coalesce(d.cpf,''),'\D','','g')=v_cpf;
    IF jsonb_array_length(coalesce(v_cands,'[]'))=1 THEN v_contact := (v_cands->>0)::uuid; v_cands := NULL; END IF;
  END IF;
  v_canal := CASE WHEN _autor IS NULL THEN 'link_publico' ELSE coalesce(nullif(p->>'canal',''),'interno') END;
  IF _autor IS NOT NULL AND v_canal='link_publico' THEN v_canal := 'interno'; END IF;
  v_prot := 'SC-'||to_char(now() AT TIME ZONE 'America/Sao_Paulo','YYYY')||'-'||lpad(nextval('sala_crise_protocolo_seq')::text,6,'0');
  INSERT INTO sala_crise_casos(protocolo,contact_id,candidatos,cpf,nome,telefone,email,bu,produto,tipo_id,gravidade,descricao,canal,autor_id,
     sla_delegacao_horas,sla_solucao_horas,prazo_delegacao,prazo_solucao,ip_hash)
  VALUES (v_prot,v_contact,v_cands,v_cpf,left(trim(p->>'nome'),200),left(nullif(trim(p->>'telefone'),''),40),left(nullif(lower(trim(p->>'email')),''),200),
     left(nullif(p->>'bu',''),60),left(nullif(p->>'produto',''),120),v_tipo.id,
     CASE WHEN p->>'gravidade' IN ('baixa','media','alta','critica') THEN p->>'gravidade' ELSE 'media' END,
     trim(p->>'descricao'),v_canal,_autor,v_tipo.sla_delegacao_horas,v_tipo.sla_solucao_horas,
     now()+make_interval(hours=>v_tipo.sla_delegacao_horas), now()+make_interval(hours=>v_tipo.sla_solucao_horas), _ip_hash)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('id',v_id,'protocolo',v_prot,'vinculado',v_contact IS NOT NULL);
END $$;

CREATE OR REPLACE FUNCTION sc_private.abrir_interno(p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (public.c360_usuario_ativo() OR sc_private.eh_admin(auth.uid())) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN sc_private.abrir(p, auth.uid(), NULL);
END $$;
GRANT EXECUTE ON FUNCTION sc_private.abrir_interno(jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.sala_crise_abrir(p jsonb) RETURNS jsonb LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.abrir_interno(p) $$;
GRANT EXECUTE ON FUNCTION public.sala_crise_abrir(jsonb) TO authenticated;

-- Só a função pública (service role) chama
CREATE OR REPLACE FUNCTION public.sala_crise_abrir_publico(p jsonb, _ip_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_cpf text := regexp_replace(coalesce(p->>'cpf',''),'\D','','g'); r jsonb;
BEGIN
  IF NOT sc_private.cpf_valido(v_cpf) THEN RAISE EXCEPTION 'CPF inválido'; END IF;
  IF coalesce(trim(p->>'telefone'),'')='' AND coalesce(trim(p->>'email'),'')='' THEN RAISE EXCEPTION 'Informe telefone ou e-mail'; END IF;
  IF (SELECT count(*) FROM sala_crise_envios_publicos WHERE cpf=v_cpf AND created_at > now()-interval '24 hours') >= 3 THEN RAISE EXCEPTION 'limite: Limite de envios para este CPF atingido. Tente amanhã.'; END IF;
  IF _ip_hash IS NOT NULL AND (SELECT count(*) FROM sala_crise_envios_publicos WHERE ip_hash=_ip_hash AND created_at > now()-interval '1 hour') >= 10 THEN RAISE EXCEPTION 'limite: Muitos envios a partir desta conexão. Tente mais tarde.'; END IF;
  INSERT INTO sala_crise_envios_publicos(cpf, ip_hash) VALUES (v_cpf, _ip_hash);
  r := sc_private.abrir(p - 'contact_id' - 'canal', NULL, _ip_hash);
  RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.sala_crise_abrir_publico(jsonb,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sala_crise_abrir_publico(jsonb,text) TO service_role;

CREATE OR REPLACE FUNCTION public.sala_crise_anexo_publico(_caso uuid, _path text, _nome text, _tamanho bigint) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN INSERT INTO sala_crise_anexos(caso_id,path,nome,tamanho) VALUES (_caso,_path,left(_nome,200),_tamanho); END $$;
REVOKE ALL ON FUNCTION public.sala_crise_anexo_publico(uuid,text,text,bigint) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sala_crise_anexo_publico(uuid,text,text,bigint) TO service_role;

-- ===== Moderação =====
CREATE OR REPLACE FUNCTION sc_private.delegar(_caso uuid, _resp uuid, _bu text, _motivo text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c record;
BEGIN
  IF NOT sc_private.eh_mod(auth.uid()) THEN RAISE EXCEPTION 'Só moderadores delegam'; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id=_caso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF c.status IN ('encerrado','mesclado') THEN RAISE EXCEPTION 'Caso encerrado ou mesclado'; END IF;
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id=_resp) THEN RAISE EXCEPTION 'Responsável inválido'; END IF;
  IF c.delegado_em IS NOT NULL AND coalesce(trim(_motivo),'')='' THEN RAISE EXCEPTION 'Informe o motivo da redelegação'; END IF;
  UPDATE sala_crise_casos SET responsavel_id=_resp, responsavel_bu=nullif(_bu,''), moderador_id=auth.uid(),
     delegado_em=coalesce(delegado_em,now()), status=CASE WHEN status IN ('novo') THEN 'delegado' ELSE status END WHERE id=_caso;
  IF coalesce(trim(_motivo),'')<>'' THEN
    INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,'nota','Redelegação: '||trim(_motivo),auth.uid());
  END IF;
END $$;
CREATE OR REPLACE FUNCTION sc_private.vincular(_caso uuid, _contact uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT sc_private.eh_mod(auth.uid()) THEN RAISE EXCEPTION 'Só moderadores vinculam'; END IF;
  IF NOT EXISTS (SELECT 1 FROM crm_contacts WHERE id=_contact) THEN RAISE EXCEPTION 'Contato não encontrado'; END IF;
  UPDATE sala_crise_casos SET contact_id=_contact, candidatos=NULL WHERE id=_caso;
END $$;
CREATE OR REPLACE FUNCTION sc_private.mesclar(_caso uuid, _principal uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT sc_private.eh_mod(auth.uid()) THEN RAISE EXCEPTION 'Só moderadores mesclam'; END IF;
  IF _caso=_principal THEN RAISE EXCEPTION 'Escolha outro caso'; END IF;
  IF NOT EXISTS (SELECT 1 FROM sala_crise_casos WHERE id=_principal AND status<>'mesclado') THEN RAISE EXCEPTION 'Caso principal inválido'; END IF;
  UPDATE sala_crise_casos SET mesclado_em_id=_principal, status='mesclado' WHERE id=_caso AND status<>'mesclado';
  INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) SELECT _principal,'nota','Caso '||protocolo||' mesclado neste.',auth.uid() FROM sala_crise_casos WHERE id=_caso;
END $$;

-- ===== Tratativa =====
CREATE OR REPLACE FUNCTION sc_private.mudar_status(_caso uuid, _status text, p jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c record; u uuid := auth.uid(); v_pausa int; v_mod boolean := sc_private.eh_mod(auth.uid());
BEGIN
  SELECT * INTO c FROM sala_crise_casos WHERE id=_caso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF _status IN ('em_tratativa','aguardando_cliente','resolvido') THEN
    IF NOT sc_private.pode_tratar(_caso,u) THEN RAISE EXCEPTION 'Só o responsável ou a moderação tratam o caso'; END IF;
    IF c.status NOT IN ('delegado','em_tratativa','aguardando_cliente','reaberto') THEN RAISE EXCEPTION 'O caso precisa estar delegado'; END IF;
  ELSIF _status='encerrado' THEN
    IF NOT v_mod THEN RAISE EXCEPTION 'Só a moderação encerra'; END IF;
    IF c.status<>'resolvido' THEN RAISE EXCEPTION 'Só casos resolvidos podem ser encerrados'; END IF;
  ELSIF _status='reaberto' THEN
    IF NOT v_mod THEN RAISE EXCEPTION 'Só a moderação reabre'; END IF;
    IF c.status NOT IN ('resolvido','encerrado') THEN RAISE EXCEPTION 'Só casos resolvidos ou encerrados podem ser reabertos'; END IF;
  ELSE RAISE EXCEPTION 'Status inválido'; END IF;
  IF _status='resolvido' AND (coalesce(trim(p->>'causa_raiz'),'')='' OR coalesce(trim(p->>'solucao'),'')='' OR coalesce(p->>'satisfeito','') NOT IN ('sim','nao','sem_retorno') OR coalesce(p->>'desfecho','') NOT IN ('retido','perdido','indefinido')) THEN
    RAISE EXCEPTION 'Para resolver, informe causa raiz, solução, satisfação e desfecho';
  END IF;
  v_pausa := c.sla_pausado_segundos;
  IF c.status='aguardando_cliente' AND _status<>'aguardando_cliente' AND c.pausado_desde IS NOT NULL THEN
    v_pausa := v_pausa + extract(epoch FROM now()-c.pausado_desde)::int;
  END IF;
  UPDATE sala_crise_casos SET
    status=_status,
    sla_pausado_segundos=v_pausa,
    pausado_desde=CASE WHEN _status='aguardando_cliente' THEN coalesce(CASE WHEN c.status='aguardando_cliente' THEN c.pausado_desde END, now()) ELSE NULL END,
    prazo_solucao=created_at+make_interval(hours=>sla_solucao_horas)+make_interval(secs=>v_pausa),
    resolvido_em=CASE WHEN _status='resolvido' THEN now() WHEN _status='reaberto' THEN NULL ELSE resolvido_em END,
    encerrado_em=CASE WHEN _status='encerrado' THEN now() WHEN _status='reaberto' THEN NULL ELSE encerrado_em END,
    causa_raiz=CASE WHEN _status='resolvido' THEN left(trim(p->>'causa_raiz'),120) ELSE causa_raiz END,
    causa_raiz_detalhe=CASE WHEN _status='resolvido' THEN left(nullif(trim(p->>'causa_raiz_detalhe'),''),2000) ELSE causa_raiz_detalhe END,
    solucao=CASE WHEN _status='resolvido' THEN left(trim(p->>'solucao'),4000) ELSE solucao END,
    satisfeito=CASE WHEN _status='resolvido' THEN p->>'satisfeito' ELSE satisfeito END,
    desfecho=CASE WHEN _status='resolvido' THEN p->>'desfecho' ELSE desfecho END
  WHERE id=_caso;
  IF coalesce(trim(p->>'nota'),'')<>'' THEN
    INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,'nota',left(trim(p->>'nota'),4000),u);
  END IF;
END $$;
CREATE OR REPLACE FUNCTION sc_private.interagir(_caso uuid, _tipo text, _texto text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid;
BEGIN
  IF NOT sc_private.pode_tratar(_caso, auth.uid()) THEN RAISE EXCEPTION 'Só o responsável ou a moderação registram interações'; END IF;
  IF coalesce(trim(_texto),'')='' THEN RAISE EXCEPTION 'Escreva a interação'; END IF;
  INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,_tipo,left(trim(_texto),4000),auth.uid()) RETURNING id INTO v;
  RETURN v;
END $$;
CREATE OR REPLACE FUNCTION sc_private.anexar(_caso uuid, _interacao uuid, _path text, _nome text, _tamanho bigint) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT (sc_private.pode_tratar(_caso, auth.uid()) OR sc_private.eh_autor(_caso, auth.uid())) THEN RAISE EXCEPTION 'Sem permissão para anexar'; END IF;
  IF split_part(_path,'/',1) <> _caso::text THEN RAISE EXCEPTION 'Caminho inválido'; END IF;
  INSERT INTO sala_crise_anexos(caso_id,interacao_id,path,nome,tamanho,autor_id) VALUES (_caso,_interacao,_path,left(_nome,200),_tamanho,auth.uid());
END $$;

-- ===== Configuração (admin) =====
CREATE OR REPLACE FUNCTION sc_private.salvar_tipo(_id uuid, _nome text, _sla_del int, _sla_sol int, _ativo boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid;
BEGIN
  IF NOT sc_private.eh_admin(auth.uid()) THEN RAISE EXCEPTION 'Só admin edita SLAs'; END IF;
  IF _id IS NULL THEN
    INSERT INTO sala_crise_tipos(nome,sla_delegacao_horas,sla_solucao_horas,ativo) VALUES (trim(_nome),_sla_del,_sla_sol,coalesce(_ativo,true)) RETURNING id INTO v;
  ELSE
    UPDATE sala_crise_tipos SET nome=trim(_nome), sla_delegacao_horas=_sla_del, sla_solucao_horas=_sla_sol, ativo=coalesce(_ativo,true), updated_at=now() WHERE id=_id RETURNING id INTO v;
  END IF;
  BEGIN
    INSERT INTO audit_logs(user_id, action, table_name, record_id, new_data)
      VALUES (auth.uid(),'sala_crise_tipo','sala_crise_tipos',v::text,jsonb_build_object('nome',_nome,'sla_delegacao_horas',_sla_del,'sla_solucao_horas',_sla_sol,'ativo',_ativo));
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN v;
END $$;
CREATE OR REPLACE FUNCTION sc_private.set_moderador(_user uuid, _ativo boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT sc_private.eh_admin(auth.uid()) THEN RAISE EXCEPTION 'Só admin atribui moderadores'; END IF;
  IF _ativo THEN
    INSERT INTO user_roles(user_id, role) VALUES (_user, 'moderador_sala_crise'::app_role) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM user_roles WHERE user_id=_user AND role::text='moderador_sala_crise';
  END IF;
END $$;

-- ===== Leituras =====
CREATE OR REPLACE FUNCTION sc_private.caso_json(c sala_crise_casos, u uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,'status',c.status,'gravidade',c.gravidade,'bu',c.bu,'produto',c.produto,
    'tipo',(SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id),'tipo_id',c.tipo_id,'canal',c.canal,'nome',c.nome,'contact_id',c.contact_id,
    'cliente',(SELECT name FROM crm_contacts WHERE id=c.contact_id),'sem_vinculo',c.contact_id IS NULL,
    'responsavel_id',c.responsavel_id,'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
    'autor',(SELECT full_name FROM profiles WHERE id=c.autor_id),'created_at',c.created_at,'delegado_em',c.delegado_em,
    'prazo_delegacao',c.prazo_delegacao,'prazo_solucao',c.prazo_solucao,'pausado_desde',c.pausado_desde,'sla_pausado_segundos',c.sla_pausado_segundos,
    'sla_delegacao_horas',c.sla_delegacao_horas,'sla_solucao_horas',c.sla_solucao_horas,
    'resolvido_em',c.resolvido_em,'encerrado_em',c.encerrado_em,'mesclado_em',(SELECT protocolo FROM sala_crise_casos WHERE id=c.mesclado_em_id),
    'pode_ver',sc_private.pode_ver(c.id,u),'pode_tratar',sc_private.pode_tratar(c.id,u))
$$;
CREATE OR REPLACE FUNCTION sc_private.lista(_escopo text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid := auth.uid();
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF _escopo='fila' THEN
    IF NOT (sc_private.eh_mod(u) OR sc_private.eh_gestor(u)) THEN RAISE EXCEPTION 'Só moderação e gestão veem a fila'; END IF;
    RETURN coalesce((SELECT jsonb_agg(sc_private.caso_json(c,u) ORDER BY c.created_at DESC) FROM (SELECT * FROM sala_crise_casos ORDER BY created_at DESC LIMIT 500) c),'[]');
  END IF;
  RETURN coalesce((SELECT jsonb_agg(sc_private.caso_json(c,u) ORDER BY c.created_at DESC) FROM sala_crise_casos c
     WHERE c.autor_id=u OR c.responsavel_id=u OR (c.responsavel_bu IS NOT NULL AND EXISTS (SELECT 1 FROM profiles p WHERE p.id=u AND c.responsavel_bu=ANY(coalesce(p.squad,'{}'))))),'[]');
END $$;
CREATE OR REPLACE FUNCTION sc_private.caso(_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid := auth.uid(); c sala_crise_casos; j jsonb;
BEGIN
  SELECT * INTO c FROM sala_crise_casos WHERE id=_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF NOT sc_private.pode_ver(_id,u) THEN
    IF c.autor_id=u THEN RETURN sc_private.caso_json(c,u) || jsonb_build_object('limitado',true); END IF;
    RAISE EXCEPTION 'sem_permissao: Você não tem acesso ao detalhe deste caso.';
  END IF;
  j := sc_private.caso_json(c,u) || jsonb_build_object('limitado',false,'descricao',c.descricao,'cpf',c.cpf,'telefone',c.telefone,'email',c.email,
    'candidatos',(SELECT jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'email',x.email)) FROM crm_contacts x WHERE x.id IN (SELECT (jsonb_array_elements_text(coalesce(c.candidatos,'[]')))::uuid)),
    'causa_raiz',c.causa_raiz,'causa_raiz_detalhe',c.causa_raiz_detalhe,'solucao',c.solucao,'satisfeito',c.satisfeito,'desfecho',c.desfecho,
    'eh_mod',sc_private.eh_mod(u),
    'interacoes',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'tipo',i.tipo,'texto',i.texto,'autor',(SELECT full_name FROM profiles WHERE id=i.autor_id),'created_at',i.created_at) ORDER BY i.created_at) FROM sala_crise_interacoes i WHERE i.caso_id=_id),'[]'),
    'eventos',coalesce((SELECT jsonb_agg(jsonb_build_object('evento',e.evento,'de',e.de,'para',e.para,'detalhe',e.detalhe,'autor',coalesce((SELECT full_name FROM profiles WHERE id=e.autor_id), CASE WHEN e.autor_id IS NULL THEN 'Cliente (link público) / sistema' END),'created_at',e.created_at) ORDER BY e.created_at) FROM sala_crise_eventos e WHERE e.caso_id=_id),'[]'),
    'anexos',coalesce((SELECT jsonb_agg(jsonb_build_object('id',a.id,'path',a.path,'nome',a.nome,'tamanho',a.tamanho,'created_at',a.created_at) ORDER BY a.created_at) FROM sala_crise_anexos a WHERE a.caso_id=_id),'[]'));
  RETURN j;
END $$;
CREATE OR REPLACE FUNCTION sc_private.indicadores(_de date, _ate date) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid := auth.uid();
BEGIN
  IF NOT (sc_private.eh_mod(u) OR sc_private.eh_gestor(u)) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN (WITH b AS (SELECT c.*, (SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id) tipo FROM sala_crise_casos c
            WHERE c.status<>'mesclado' AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate)
  SELECT jsonb_build_object(
    'total',(SELECT count(*) FROM b),
    'resolvidos',(SELECT count(*) FROM b WHERE resolvido_em IS NOT NULL),
    'taxa_resolucao',(SELECT round(100.0*count(*) FILTER (WHERE resolvido_em IS NOT NULL)/nullif(count(*),0),1) FROM b),
    'horas_media_delegar',(SELECT round(avg(extract(epoch FROM delegado_em-created_at)/3600)::numeric,1) FROM b WHERE delegado_em IS NOT NULL),
    'horas_media_resolver',(SELECT round(avg((extract(epoch FROM resolvido_em-created_at)-sla_pausado_segundos)/3600)::numeric,1) FROM b WHERE resolvido_em IS NOT NULL),
    'pct_sla_delegacao',(SELECT round(100.0*count(*) FILTER (WHERE delegado_em<=prazo_delegacao)/nullif(count(*),0),1) FROM b WHERE delegado_em IS NOT NULL OR now()>prazo_delegacao),
    'pct_sla_solucao',(SELECT round(100.0*count(*) FILTER (WHERE resolvido_em<=prazo_solucao)/nullif(count(*),0),1) FROM b WHERE resolvido_em IS NOT NULL OR (now()>prazo_solucao AND pausado_desde IS NULL)),
    'por_bu',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT coalesce(bu,'sem BU') k,count(*) n FROM b GROUP BY 1) x),
    'por_tipo',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT coalesce(tipo,'sem tipo') k,count(*) n FROM b GROUP BY 1) x),
    'por_gravidade',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT gravidade k,count(*) n FROM b GROUP BY 1) x),
    'por_desfecho',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT desfecho k,count(*) n FROM b WHERE desfecho IS NOT NULL GROUP BY 1) x),
    'reincidentes',(SELECT count(*) FROM (SELECT coalesce(c.contact_id::text,c.cpf) k FROM sala_crise_casos c WHERE c.status<>'mesclado' AND c.created_at > now()-interval '90 days' AND coalesce(c.contact_id::text,c.cpf) IS NOT NULL GROUP BY 1 HAVING count(*)>=2) r)
  ) FROM (SELECT 1) z);
END $$;
CREATE OR REPLACE FUNCTION sc_private.usuarios() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT sc_private.eh_mod(auth.uid()) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'nome',coalesce(p.full_name,p.email),'email',p.email,'squad',p.squad,
     'moderador',EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=p.id AND r.role::text='moderador_sala_crise'),
     'admin',EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=p.id AND r.role::text='admin')) ORDER BY coalesce(p.full_name,p.email))
   FROM profiles p WHERE coalesce(p.access_status,'ativo') NOT IN ('bloqueado','inativo','desativado')),'[]');
END $$;
CREATE OR REPLACE FUNCTION sc_private.meu_papel() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object('moderador',sc_private.eh_mod(auth.uid()),'admin',sc_private.eh_admin(auth.uid()),'gestor',sc_private.eh_gestor(auth.uid()))
$$;
CREATE OR REPLACE FUNCTION sc_private.c360(_contact_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_ids uuid[]; u uuid := auth.uid();
BEGIN
  SELECT i.contact_ids INTO v_ids FROM _c360_ident(_contact_id) i;
  IF v_ids IS NULL OR NOT public.c360_pode_ler(v_ids) THEN RAISE EXCEPTION 'sem_permissao: Você não tem acesso a este cliente.'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'protocolo',c.protocolo,'status',c.status,'gravidade',c.gravidade,'bu',c.bu,
      'tipo',(SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id),'created_at',c.created_at,'resolvido_em',c.resolvido_em,'encerrado_em',c.encerrado_em,
      'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'pode_ver',sc_private.pode_ver(c.id,u)) ORDER BY c.created_at DESC)
    FROM sala_crise_casos c WHERE c.contact_id=ANY(v_ids)),'[]');
END $$;

GRANT EXECUTE ON FUNCTION sc_private.delegar(uuid,uuid,text,text), sc_private.vincular(uuid,uuid), sc_private.mesclar(uuid,uuid),
  sc_private.mudar_status(uuid,text,jsonb), sc_private.interagir(uuid,text,text), sc_private.anexar(uuid,uuid,text,text,bigint),
  sc_private.salvar_tipo(uuid,text,int,int,boolean), sc_private.set_moderador(uuid,boolean), sc_private.lista(text), sc_private.caso(uuid),
  sc_private.indicadores(date,date), sc_private.usuarios(), sc_private.meu_papel(), sc_private.c360(uuid), sc_private.caso_json(public.sala_crise_casos,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.sala_crise_delegar(_caso uuid, _resp uuid, _bu text, _motivo text DEFAULT NULL) RETURNS void LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.delegar(_caso,_resp,_bu,_motivo) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_vincular(_caso uuid, _contact uuid) RETURNS void LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.vincular(_caso,_contact) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_mesclar(_caso uuid, _principal uuid) RETURNS void LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.mesclar(_caso,_principal) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_mudar_status(_caso uuid, _status text, p jsonb DEFAULT '{}') RETURNS void LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.mudar_status(_caso,_status,p) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_interagir(_caso uuid, _tipo text, _texto text) RETURNS uuid LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.interagir(_caso,_tipo,_texto) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_anexar(_caso uuid, _interacao uuid, _path text, _nome text, _tamanho bigint) RETURNS void LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.anexar(_caso,_interacao,_path,_nome,_tamanho) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_salvar_tipo(_id uuid, _nome text, _sla_del int, _sla_sol int, _ativo boolean) RETURNS uuid LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.salvar_tipo(_id,_nome,_sla_del,_sla_sol,_ativo) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_set_moderador(_user uuid, _ativo boolean) RETURNS void LANGUAGE sql SET search_path=public AS $$ SELECT sc_private.set_moderador(_user,_ativo) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_lista(_escopo text) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT sc_private.lista(_escopo) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_caso(_id uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT sc_private.caso(_id) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_indicadores(_de date, _ate date) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT sc_private.indicadores(_de,_ate) $$;
CREATE OR REPLACE FUNCTION public.sala_crise_usuarios() RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT sc_private.usuarios() $$;
CREATE OR REPLACE FUNCTION public.sala_crise_meu_papel() RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT sc_private.meu_papel() $$;
CREATE OR REPLACE FUNCTION public.c360_sala_crise(_contact_id uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT sc_private.c360(_contact_id) $$;
REVOKE ALL ON FUNCTION public.sala_crise_delegar(uuid,uuid,text,text), public.sala_crise_vincular(uuid,uuid), public.sala_crise_mesclar(uuid,uuid),
  public.sala_crise_mudar_status(uuid,text,jsonb), public.sala_crise_interagir(uuid,text,text), public.sala_crise_anexar(uuid,uuid,text,text,bigint),
  public.sala_crise_salvar_tipo(uuid,text,int,int,boolean), public.sala_crise_set_moderador(uuid,boolean), public.sala_crise_lista(text), public.sala_crise_caso(uuid),
  public.sala_crise_indicadores(date,date), public.sala_crise_usuarios(), public.sala_crise_meu_papel(), public.c360_sala_crise(uuid), public.sala_crise_abrir(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sala_crise_delegar(uuid,uuid,text,text), public.sala_crise_vincular(uuid,uuid), public.sala_crise_mesclar(uuid,uuid),
  public.sala_crise_mudar_status(uuid,text,jsonb), public.sala_crise_interagir(uuid,text,text), public.sala_crise_anexar(uuid,uuid,text,text,bigint),
  public.sala_crise_salvar_tipo(uuid,text,int,int,boolean), public.sala_crise_set_moderador(uuid,boolean), public.sala_crise_lista(text), public.sala_crise_caso(uuid),
  public.sala_crise_indicadores(date,date), public.sala_crise_usuarios(), public.sala_crise_meu_papel(), public.c360_sala_crise(uuid) TO authenticated;
REVOKE ALL ON FUNCTION sc_private.abrir(jsonb,uuid,text) FROM public, anon, authenticated;

-- ===== Storage (bucket privado sala-crise, caminho <caso_id>/arquivo) =====
CREATE POLICY "Sala de crise: anexar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (CASE WHEN bucket_id='sala-crise' THEN (sc_private.pode_tratar(sc_private.uuid_seguro((storage.foldername(name))[1]), auth.uid()) OR sc_private.eh_autor(sc_private.uuid_seguro((storage.foldername(name))[1]), auth.uid())) ELSE false END);
CREATE POLICY "Sala de crise: ler anexos" ON storage.objects FOR SELECT TO authenticated
  USING (CASE WHEN bucket_id='sala-crise' THEN sc_private.pode_ver(sc_private.uuid_seguro((storage.foldername(name))[1]), auth.uid()) ELSE false END);

-- ===== War Room no Cliente 360 (só exibição; selo e índice inalterados) =====
CREATE OR REPLACE FUNCTION hc_private.c360_war_room(_contact_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_ids uuid[]; v_em text[]; v_ph text[]; v_cpf text[];
BEGIN
  SELECT i.contact_ids,i.emails,i.phones INTO v_ids,v_em,v_ph FROM _c360_ident(_contact_id) i;
  IF v_ids IS NULL OR NOT public.c360_pode_ler(v_ids) THEN RAISE EXCEPTION 'sem_permissao: Você não tem acesso a este cliente.'; END IF;
  SELECT array_agg(DISTINCT regexp_replace(d.cpf,'\D','','g')) INTO v_cpf FROM crm_deals d WHERE d.contact_id=ANY(v_ids) AND length(regexp_replace(coalesce(d.cpf,''),'\D','','g'))=11;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',h.id,'produto',h.product_name,'oferta',h.offer_name,'data',h.sale_date,'valor',h.product_price,'liquido',h.net_value,'status',h.sale_status,'fonte',h.source) ORDER BY h.sale_date)
    FROM hubla_transactions h WHERE lower(trim(h.product_name))='war room mcf'
      AND (lower(trim(h.customer_email))=ANY(v_em) OR right(regexp_replace(coalesce(h.customer_phone,''),'\D','','g'),9)=ANY(v_ph)
           OR regexp_replace(coalesce(h.customer_document,''),'\D','','g')=ANY(coalesce(v_cpf,'{}')))),'[]');
END $$;
GRANT EXECUTE ON FUNCTION hc_private.c360_war_room(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.c360_war_room(_contact_id uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT hc_private.c360_war_room(_contact_id) $$;
REVOKE ALL ON FUNCTION public.c360_war_room(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.c360_war_room(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION hc_private.c360_compradores_sem_contato(_q text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE q text := trim(coalesce(_q,'')); dig text := regexp_replace(coalesce(_q,''),'\D','','g');
BEGIN
  IF NOT public.c360_usuario_ativo() AND NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF length(q) < 3 THEN RETURN '[]'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'nome') FROM (
    SELECT jsonb_build_object('email',lower(h.customer_email),'nome',max(h.customer_name),'telefone',max(h.customer_phone),'produto',max(h.product_name),'data',max(h.sale_date)) x
      FROM hubla_transactions h
     WHERE lower(trim(h.product_name))='war room mcf'
       AND (h.customer_name ILIKE '%'||q||'%' OR lower(h.customer_email) LIKE '%'||lower(q)||'%'
            OR (length(dig)>=8 AND right(regexp_replace(coalesce(h.customer_phone,''),'\D','','g'),9)=right(dig,9))
            OR (length(dig)=11 AND regexp_replace(coalesce(h.customer_document,''),'\D','','g')=dig))
       AND NOT EXISTS (SELECT 1 FROM crm_contacts c WHERE lower(c.email)=lower(h.customer_email)
            OR (length(right(regexp_replace(coalesce(h.customer_phone,''),'\D','','g'),9))=9 AND right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9)=right(regexp_replace(coalesce(h.customer_phone,''),'\D','','g'),9)))
     GROUP BY lower(h.customer_email) LIMIT 20) s),'[]');
END $$;
GRANT EXECUTE ON FUNCTION hc_private.c360_compradores_sem_contato(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.c360_compradores_sem_contato(_q text) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$ SELECT hc_private.c360_compradores_sem_contato(_q) $$;
REVOKE ALL ON FUNCTION public.c360_compradores_sem_contato(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.c360_compradores_sem_contato(text) TO authenticated;
