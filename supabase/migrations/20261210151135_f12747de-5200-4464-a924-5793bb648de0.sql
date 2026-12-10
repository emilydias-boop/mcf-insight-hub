-- Agenda de Eventos MCF: eventos publicados para clientes, diretoria e equipe.
-- Leitura e escrita só pelas funções de agenda_private (com wrappers públicos); nenhuma tabela aceita gravação direta do app.
CREATE SCHEMA IF NOT EXISTS agenda_private;
REVOKE ALL ON SCHEMA agenda_private FROM PUBLIC;
GRANT USAGE ON SCHEMA agenda_private TO anon, authenticated, service_role;

CREATE TABLE public.agenda_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL CHECK (char_length(btrim(titulo)) BETWEEN 3 AND 200),
  descricao text,
  tipo text NOT NULL DEFAULT 'outro' CHECK (tipo IN ('cliente','diretoria','equipe','outro')),
  bu text,
  inicio timestamptz NOT NULL,
  fim timestamptz NOT NULL,
  fuso text NOT NULL DEFAULT 'America/Sao_Paulo',
  link_reuniao text,
  local text,
  google_agenda_url text,
  google_event_id text,
  google_calendar_email text,
  status text NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado','remarcado','cancelado','realizado')),
  organizador_id uuid NOT NULL REFERENCES public.profiles(id),
  slug_publico text NOT NULL UNIQUE DEFAULT (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agenda_eventos_fim_depois CHECK (fim > inicio)
);
CREATE INDEX agenda_eventos_inicio_idx ON public.agenda_eventos (inicio);
CREATE INDEX agenda_eventos_organizador_idx ON public.agenda_eventos (organizador_id);

CREATE TABLE public.agenda_evento_participantes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id uuid NOT NULL REFERENCES public.agenda_eventos(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  nome text,
  email text,
  papel text NOT NULL DEFAULT 'participante' CHECK (papel IN ('organizador','participante','cliente','diretor')),
  confirmado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agenda_participante_identificado CHECK (profile_id IS NOT NULL OR (nome IS NOT NULL AND btrim(nome) <> ''))
);
CREATE INDEX agenda_participantes_evento_idx ON public.agenda_evento_participantes (evento_id);
CREATE INDEX agenda_participantes_profile_idx ON public.agenda_evento_participantes (profile_id);
CREATE UNIQUE INDEX agenda_participantes_interno_uq ON public.agenda_evento_participantes (evento_id, profile_id) WHERE profile_id IS NOT NULL;

-- Um lembrete por pessoa, evento, janela (1 dia / 1 hora) e horário marcado: remarcar gera lembretes novos, repetir a checagem não.
CREATE TABLE public.agenda_lembretes_enviados (
  evento_id uuid NOT NULL REFERENCES public.agenda_eventos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  janela text NOT NULL CHECK (janela IN ('1d','1h')),
  inicio_ref timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (evento_id, user_id, janela, inicio_ref)
);
CREATE INDEX agenda_lembretes_user_idx ON public.agenda_lembretes_enviados (user_id);

GRANT SELECT ON public.agenda_eventos, public.agenda_evento_participantes, public.agenda_lembretes_enviados TO authenticated;
GRANT ALL ON public.agenda_eventos, public.agenda_evento_participantes, public.agenda_lembretes_enviados TO service_role;
ALTER TABLE public.agenda_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_evento_participantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_lembretes_enviados ENABLE ROW LEVEL SECURITY;

-- ===== Permissões =====
CREATE FUNCTION agenda_private.ativo(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT u IS NOT NULL AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = u AND p.access_status = 'ativo' AND (p.blocked_until IS NULL OR p.blocked_until < now()))
$$;
CREATE FUNCTION agenda_private.eh_admin(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT u IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u AND r.role::text = 'admin')
$$;
CREATE FUNCTION agenda_private.pode_publicar(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT agenda_private.ativo(u) AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u AND r.role::text IN ('admin','manager','coordenador'))
$$;
-- Admin (inclui a diretoria) vê tudo; os demais só o que organizam ou de que participam.
CREATE FUNCTION agenda_private.pode_ver(e uuid, u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT agenda_private.ativo(u) AND (
    agenda_private.eh_admin(u)
    OR EXISTS (SELECT 1 FROM agenda_eventos x WHERE x.id = e AND x.organizador_id = u)
    OR EXISTS (SELECT 1 FROM agenda_evento_participantes p WHERE p.evento_id = e AND p.profile_id = u))
$$;
CREATE FUNCTION agenda_private.pode_editar(e uuid, u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT agenda_private.pode_publicar(u) AND (agenda_private.eh_admin(u) OR EXISTS (SELECT 1 FROM agenda_eventos x WHERE x.id = e AND x.organizador_id = u))
$$;

CREATE POLICY "Agenda: ver eventos permitidos" ON public.agenda_eventos FOR SELECT TO authenticated
  USING (agenda_private.pode_ver(id, (SELECT auth.uid())));
CREATE POLICY "Agenda: ver participantes dos eventos permitidos" ON public.agenda_evento_participantes FOR SELECT TO authenticated
  USING (agenda_private.pode_ver(evento_id, (SELECT auth.uid())));
CREATE POLICY "Agenda: ver os proprios lembretes" ON public.agenda_lembretes_enviados FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ===== Auditoria e data de atualização =====
CREATE FUNCTION agenda_private.tg_auditar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO audit_logs(action, table_name, record_id, old_data, new_data, user_id)
  VALUES (TG_OP, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
    CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END,
    auth.uid());
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE FUNCTION agenda_private.tg_atualizado() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER agenda_eventos_atualizado BEFORE UPDATE ON public.agenda_eventos FOR EACH ROW EXECUTE FUNCTION agenda_private.tg_atualizado();
CREATE TRIGGER agenda_eventos_auditar AFTER INSERT OR UPDATE OR DELETE ON public.agenda_eventos FOR EACH ROW EXECUTE FUNCTION agenda_private.tg_auditar();
CREATE TRIGGER agenda_participantes_auditar AFTER INSERT OR UPDATE OR DELETE ON public.agenda_evento_participantes FOR EACH ROW EXECUTE FUNCTION agenda_private.tg_auditar();

-- ===== Google Agenda: tmeid (base64url de "<eventId> <email>") =====
CREATE FUNCTION agenda_private.google_extrair(p_url text, OUT event_id text, OUT email text) LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v_t text; v_txt text; v_dom text;
BEGIN
  v_t := substring(p_url from '[?&]tmeid=([A-Za-z0-9_-]+)');
  IF v_t IS NULL THEN RETURN; END IF;
  v_t := translate(v_t, '-_', '+/');
  v_t := v_t || repeat('=', (4 - length(v_t) % 4) % 4);
  v_txt := convert_from(decode(v_t, 'base64'), 'UTF8');
  event_id := nullif(split_part(v_txt, ' ', 1), '');
  email := nullif(split_part(v_txt, ' ', 2), '');
  IF email IS NOT NULL THEN -- o Google abrevia os domínios mais comuns
    v_dom := split_part(email, '@', 2);
    email := split_part(email, '@', 1) || '@' || CASE v_dom
      WHEN 'm' THEN 'gmail.com' WHEN 'g' THEN 'group.calendar.google.com'
      WHEN 'i' THEN 'import.calendar.google.com' WHEN 'v' THEN 'group.v.calendar.google.com' ELSE v_dom END;
  END IF;
EXCEPTION WHEN OTHERS THEN event_id := NULL; email := NULL;
END $$;

-- ===== Avisos (sino de alertas já existente) =====
CREATE FUNCTION agenda_private.notificar(p_evento uuid, p_users uuid[], p_acao text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e record; v_quando text; v_tit text; v_tipo text := 'info'; v_u uuid;
BEGIN
  IF p_users IS NULL OR cardinality(p_users) = 0 THEN RETURN; END IF;
  SELECT x.*, o.full_name AS org_nome INTO e FROM agenda_eventos x LEFT JOIN profiles o ON o.id = x.organizador_id WHERE x.id = p_evento;
  IF NOT FOUND THEN RETURN; END IF;
  v_quando := to_char(e.inicio AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI') || ' (Brasília)';
  v_tit := CASE p_acao
    WHEN 'publicado' THEN 'Novo evento na Agenda MCF: '
    WHEN 'remarcado' THEN 'Evento remarcado: '
    WHEN 'cancelado' THEN 'Evento cancelado: '
    WHEN 'reativado' THEN 'Evento confirmado novamente: '
    WHEN 'lembrete_1d' THEN 'Lembrete — amanhã: '
    WHEN 'lembrete_1h' THEN 'Lembrete — começa em até 1 hora: '
    ELSE 'Agenda MCF: ' END || e.titulo;
  IF p_acao IN ('remarcado','cancelado','lembrete_1h') THEN v_tipo := 'aviso'; END IF;
  FOR v_u IN SELECT DISTINCT x FROM unnest(p_users) x WHERE x IS NOT NULL LOOP
    BEGIN
      INSERT INTO alertas(tipo, titulo, descricao, user_id, metadata)
      VALUES (v_tipo, left(v_tit, 200),
        CASE WHEN p_acao = 'cancelado' THEN 'Estava marcado para ' ELSE '' END || v_quando || coalesce(' · organizado por ' || e.org_nome, ''),
        v_u, jsonb_build_object('kind', 'agenda_evento', 'acao', p_acao, 'evento_id', e.id, 'url', '/agenda?evento=' || e.id));
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'agenda: aviso nao gravado (%)', SQLERRM; -- um aviso que falha nunca desfaz a publicação
    END;
  END LOOP;
END $$;

CREATE FUNCTION agenda_private.internos(p_evento uuid, p_menos uuid) RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(array_agg(DISTINCT u), '{}') FROM (
    SELECT p.profile_id AS u FROM agenda_evento_participantes p WHERE p.evento_id = p_evento AND p.profile_id IS NOT NULL
    UNION SELECT x.organizador_id FROM agenda_eventos x WHERE x.id = p_evento) s
  WHERE u IS DISTINCT FROM p_menos
$$;

-- ===== Publicar / editar =====
CREATE FUNCTION agenda_private.salvar(p_id uuid, p_dados jsonb, p_participantes jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  u uuid := auth.uid(); v_id uuid; ant agenda_eventos%ROWTYPE; g record;
  v_titulo text := btrim(coalesce(p_dados->>'titulo', ''));
  v_tipo text := coalesce(nullif(p_dados->>'tipo', ''), 'outro');
  v_inicio timestamptz; v_fim timestamptz;
  v_url text := nullif(btrim(coalesce(p_dados->>'google_agenda_url', '')), '');
  v_link text := nullif(btrim(coalesce(p_dados->>'link_reuniao', '')), '');
  v_remarcado boolean := false; v_antes uuid[] := '{}'; v_org uuid; v_novos uuid[];
  it jsonb; v_pid uuid; v_papel text; v_nome text; v_email text; v_internos uuid[] := '{}';
BEGIN
  IF NOT agenda_private.pode_publicar(u) THEN
    RAISE EXCEPTION 'Só administradores, gestores e coordenadores publicam eventos.' USING ERRCODE = '42501';
  END IF;
  IF char_length(v_titulo) NOT BETWEEN 3 AND 200 THEN RAISE EXCEPTION 'Informe o título do evento (3 a 200 caracteres).'; END IF;
  IF v_tipo NOT IN ('cliente','diretoria','equipe','outro') THEN RAISE EXCEPTION 'Tipo de evento inválido.'; END IF;
  BEGIN
    v_inicio := (p_dados->>'inicio')::timestamptz; v_fim := (p_dados->>'fim')::timestamptz;
  EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'Data ou hora inválida.'; END;
  IF v_inicio IS NULL OR v_fim IS NULL THEN RAISE EXCEPTION 'Informe o início e o fim do evento.'; END IF;
  IF v_fim <= v_inicio THEN RAISE EXCEPTION 'O fim precisa ser depois do início.'; END IF;
  IF v_url IS NOT NULL AND (length(v_url) > 2000 OR v_url !~ '^https://calendar\.google\.com/calendar/event\?action=TEMPLATE(&[^[:space:]<>"'']*)?$') THEN
    RAISE EXCEPTION 'O link do Google Agenda precisa começar com https://calendar.google.com/calendar/event?action=TEMPLATE';
  END IF;
  IF v_link IS NOT NULL AND (length(v_link) > 1000 OR v_link !~ '^https://[^[:space:]<>"'']+$') THEN
    RAISE EXCEPTION 'O link da reunião precisa começar com https://';
  END IF;
  SELECT * INTO g FROM agenda_private.google_extrair(v_url);
  IF jsonb_typeof(coalesce(p_participantes, '[]'::jsonb)) <> 'array' OR jsonb_array_length(coalesce(p_participantes, '[]'::jsonb)) > 300 THEN
    RAISE EXCEPTION 'Lista de participantes inválida.';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO agenda_eventos(titulo, descricao, tipo, bu, inicio, fim, link_reuniao, local, google_agenda_url, google_event_id, google_calendar_email, organizador_id)
    VALUES (v_titulo, nullif(btrim(coalesce(p_dados->>'descricao', '')), ''), v_tipo, nullif(btrim(coalesce(p_dados->>'bu', '')), ''), v_inicio, v_fim, v_link,
      nullif(btrim(coalesce(p_dados->>'local', '')), ''), v_url, g.event_id, g.email, u)
    RETURNING id, organizador_id INTO v_id, v_org;
  ELSE
    SELECT * INTO ant FROM agenda_eventos WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado.'; END IF;
    IF NOT agenda_private.pode_editar(p_id, u) THEN
      RAISE EXCEPTION 'Só o organizador ou um administrador altera este evento.' USING ERRCODE = '42501';
    END IF;
    v_id := p_id; v_org := ant.organizador_id;
    v_remarcado := (ant.inicio, ant.fim) IS DISTINCT FROM (v_inicio, v_fim);
    v_antes := agenda_private.internos(v_id, NULL);
    UPDATE agenda_eventos SET titulo = v_titulo, descricao = nullif(btrim(coalesce(p_dados->>'descricao', '')), ''), tipo = v_tipo,
      bu = nullif(btrim(coalesce(p_dados->>'bu', '')), ''), inicio = v_inicio, fim = v_fim, link_reuniao = v_link,
      local = nullif(btrim(coalesce(p_dados->>'local', '')), ''), google_agenda_url = v_url, google_event_id = g.event_id, google_calendar_email = g.email,
      status = CASE WHEN v_remarcado AND status IN ('agendado','remarcado') THEN 'remarcado' ELSE status END
    WHERE id = v_id;
  END IF;

  -- Participantes: externos são regravados; internos mantêm a confirmação, salvo quando o evento muda de horário.
  DELETE FROM agenda_evento_participantes WHERE evento_id = v_id AND profile_id IS NULL;
  FOR it IN SELECT * FROM jsonb_array_elements(coalesce(p_participantes, '[]'::jsonb)) LOOP
    v_pid := nullif(it->>'profile_id', '')::uuid;
    v_papel := coalesce(nullif(it->>'papel', ''), CASE WHEN v_pid IS NULL THEN 'cliente' ELSE 'participante' END);
    IF v_papel NOT IN ('participante','cliente','diretor') THEN v_papel := CASE WHEN v_pid IS NULL THEN 'cliente' ELSE 'participante' END; END IF;
    IF v_pid IS NOT NULL THEN
      IF v_pid = v_org THEN CONTINUE; END IF;
      IF NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = v_pid) THEN RAISE EXCEPTION 'Participante interno não encontrado.'; END IF;
      v_internos := v_internos || v_pid;
      INSERT INTO agenda_evento_participantes(evento_id, profile_id, papel) VALUES (v_id, v_pid, v_papel)
      ON CONFLICT (evento_id, profile_id) WHERE profile_id IS NOT NULL DO UPDATE SET papel = EXCLUDED.papel;
    ELSE
      v_nome := btrim(coalesce(it->>'nome', '')); v_email := nullif(lower(btrim(coalesce(it->>'email', ''))), '');
      IF v_nome = '' THEN RAISE EXCEPTION 'Informe o nome do participante externo.'; END IF;
      IF v_email IS NOT NULL AND v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'E-mail inválido: %', v_email; END IF;
      INSERT INTO agenda_evento_participantes(evento_id, nome, email, papel) VALUES (v_id, left(v_nome, 200), v_email, v_papel);
    END IF;
  END LOOP;
  DELETE FROM agenda_evento_participantes WHERE evento_id = v_id AND profile_id IS NOT NULL AND profile_id <> v_org AND NOT (profile_id = ANY (v_internos));
  INSERT INTO agenda_evento_participantes(evento_id, profile_id, papel) VALUES (v_id, v_org, 'organizador')
  ON CONFLICT (evento_id, profile_id) WHERE profile_id IS NOT NULL DO UPDATE SET papel = 'organizador';
  IF v_remarcado THEN UPDATE agenda_evento_participantes SET confirmado_em = NULL WHERE evento_id = v_id AND confirmado_em IS NOT NULL; END IF;

  -- Avisos: publicação a todos; remarcação a todos; em edição simples, só a quem entrou agora. Quem fez a ação não recebe.
  IF p_id IS NULL THEN
    PERFORM agenda_private.notificar(v_id, agenda_private.internos(v_id, u), 'publicado');
  ELSIF v_remarcado THEN
    PERFORM agenda_private.notificar(v_id, agenda_private.internos(v_id, u), 'remarcado');
  ELSE
    SELECT coalesce(array_agg(x), '{}') INTO v_novos FROM unnest(agenda_private.internos(v_id, u)) x WHERE NOT (x = ANY (v_antes));
    PERFORM agenda_private.notificar(v_id, v_novos, 'publicado');
  END IF;
  RETURN v_id;
END $$;

CREATE FUNCTION agenda_private.definir_status(p_id uuid, p_status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid := auth.uid(); v_antes text;
BEGIN
  IF p_status NOT IN ('agendado','remarcado','cancelado','realizado') THEN RAISE EXCEPTION 'Situação inválida.'; END IF;
  SELECT status INTO v_antes FROM agenda_eventos WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado.'; END IF;
  IF NOT agenda_private.pode_editar(p_id, u) THEN
    RAISE EXCEPTION 'Só o organizador ou um administrador altera este evento.' USING ERRCODE = '42501';
  END IF;
  IF v_antes = p_status THEN RETURN; END IF;
  UPDATE agenda_eventos SET status = p_status WHERE id = p_id;
  IF p_status = 'cancelado' THEN
    PERFORM agenda_private.notificar(p_id, agenda_private.internos(p_id, u), 'cancelado');
  ELSIF v_antes = 'cancelado' AND p_status IN ('agendado','remarcado') THEN
    PERFORM agenda_private.notificar(p_id, agenda_private.internos(p_id, u), 'reativado');
  END IF;
END $$;

CREATE FUNCTION agenda_private.confirmar_presenca(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid := auth.uid();
BEGIN
  IF NOT agenda_private.ativo(u) THEN RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501'; END IF;
  UPDATE agenda_evento_participantes SET confirmado_em = coalesce(confirmado_em, now()) WHERE evento_id = p_id AND profile_id = u;
  IF NOT FOUND THEN RAISE EXCEPTION 'Você não está entre os participantes deste evento.' USING ERRCODE = '42501'; END IF;
END $$;

-- ===== Leituras =====
CREATE FUNCTION agenda_private.meu_papel() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('publica', agenda_private.pode_publicar(auth.uid()), 'admin', agenda_private.ativo(auth.uid()) AND agenda_private.eh_admin(auth.uid()))
$$;

CREATE FUNCTION agenda_private.lista() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid := auth.uid(); v_admin boolean; v_pub boolean; r jsonb;
BEGIN
  IF NOT agenda_private.ativo(u) THEN RETURN '[]'::jsonb; END IF;
  v_admin := agenda_private.eh_admin(u); v_pub := agenda_private.pode_publicar(u);
  SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.inicio), '[]'::jsonb) INTO r FROM (
    SELECT e.id, e.titulo, e.descricao, e.tipo, e.bu, e.inicio, e.fim, e.fuso, e.link_reuniao, e.local, e.google_agenda_url, e.status,
      e.organizador_id, o.full_name AS organizador_nome, e.slug_publico, e.created_at, ed.pode AS pode_editar,
      CASE WHEN ed.pode THEN e.google_event_id END AS google_event_id,
      CASE WHEN ed.pode THEN e.google_calendar_email END AS google_calendar_email,
      (SELECT coalesce(jsonb_agg(jsonb_build_object(
          'id', p.id, 'profile_id', p.profile_id, 'nome', coalesce(pr.full_name, p.nome), 'avatar_url', pr.avatar_url,
          'email', CASE WHEN ed.pode THEN coalesce(p.email, pr.email) END, 'papel', p.papel, 'confirmado_em', p.confirmado_em, 'externo', p.profile_id IS NULL)
          ORDER BY (p.papel = 'organizador') DESC, (p.profile_id IS NULL), coalesce(pr.full_name, p.nome)), '[]'::jsonb)
        FROM agenda_evento_participantes p LEFT JOIN profiles pr ON pr.id = p.profile_id WHERE p.evento_id = e.id) AS participantes
    FROM agenda_eventos e
    LEFT JOIN profiles o ON o.id = e.organizador_id
    CROSS JOIN LATERAL (SELECT (v_pub AND (v_admin OR e.organizador_id = u)) AS pode) ed
    WHERE v_admin OR e.organizador_id = u OR EXISTS (SELECT 1 FROM agenda_evento_participantes p WHERE p.evento_id = e.id AND p.profile_id = u)
    ORDER BY e.inicio DESC LIMIT 1000) s;
  RETURN r;
END $$;

-- Página pública: só o que o cliente precisa. Sem participantes, e-mails ou descrição interna.
CREATE FUNCTION agenda_private.evento_publico(p_slug text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('titulo', e.titulo, 'inicio', e.inicio, 'fim', e.fim, 'fuso', e.fuso, 'status', e.status,
    'link_reuniao', CASE WHEN e.status <> 'cancelado' THEN e.link_reuniao END,
    'google_agenda_url', CASE WHEN e.status <> 'cancelado' THEN e.google_agenda_url END,
    'organizador_nome', o.full_name)
  FROM agenda_eventos e LEFT JOIN profiles o ON o.id = e.organizador_id
  WHERE p_slug IS NOT NULL AND length(p_slug) >= 32 AND e.slug_publico = p_slug
$$;

CREATE FUNCTION agenda_private.buscar_usuarios(p_busca text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v text := btrim(coalesce(p_busca, '')); r jsonb;
BEGIN
  IF NOT agenda_private.pode_publicar(auth.uid()) THEN RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501'; END IF;
  IF char_length(v) < 2 THEN RETURN '[]'::jsonb; END IF;
  v := '%' || replace(replace(replace(v, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.nome), '[]'::jsonb) INTO r FROM (
    SELECT p.id, p.full_name AS nome, p.email, p.avatar_url FROM profiles p
    WHERE p.access_status = 'ativo' AND (p.blocked_until IS NULL OR p.blocked_until < now()) AND p.full_name IS NOT NULL
      AND (p.full_name ILIKE v OR p.email ILIKE v)
    ORDER BY p.full_name LIMIT 20) s;
  RETURN r;
END $$;

-- Lembretes de 1 dia e 1 hora: gerados quando a própria pessoa está com o sistema aberto (sem rotina agendada), uma vez por janela.
CREATE FUNCTION agenda_private.lembretes_verificar() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid := auth.uid(); r record; n integer; v_total integer := 0;
BEGIN
  IF NOT agenda_private.ativo(u) THEN RETURN 0; END IF;
  FOR r IN
    SELECT e.id, e.inicio, CASE WHEN e.inicio <= now() + interval '1 hour' THEN '1h' ELSE '1d' END AS janela
    FROM agenda_eventos e
    WHERE e.status IN ('agendado','remarcado') AND e.inicio > now() AND e.inicio <= now() + interval '24 hours'
      AND (e.organizador_id = u OR EXISTS (SELECT 1 FROM agenda_evento_participantes p WHERE p.evento_id = e.id AND p.profile_id = u))
  LOOP
    INSERT INTO agenda_lembretes_enviados(evento_id, user_id, janela, inicio_ref) VALUES (r.id, u, r.janela, r.inicio) ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n > 0 THEN
      PERFORM agenda_private.notificar(r.id, ARRAY[u], 'lembrete_' || r.janela);
      v_total := v_total + 1;
    END IF;
  END LOOP;
  RETURN v_total;
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA agenda_private FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION agenda_private.pode_ver(uuid, uuid), agenda_private.salvar(uuid, jsonb, jsonb), agenda_private.definir_status(uuid, text),
  agenda_private.confirmar_presenca(uuid), agenda_private.meu_papel(), agenda_private.lista(), agenda_private.evento_publico(text),
  agenda_private.buscar_usuarios(text), agenda_private.lembretes_verificar() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION agenda_private.evento_publico(text) TO anon;

-- ===== Wrappers públicos (rodam como quem chama) =====
CREATE FUNCTION public.agenda_meu_papel() RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT agenda_private.meu_papel() $$;
CREATE FUNCTION public.agenda_eventos_lista() RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT agenda_private.lista() $$;
CREATE FUNCTION public.agenda_evento_salvar(p_id uuid, p_dados jsonb, p_participantes jsonb) RETURNS uuid LANGUAGE sql SET search_path = public AS $$ SELECT agenda_private.salvar(p_id, p_dados, p_participantes) $$;
CREATE FUNCTION public.agenda_evento_definir_status(p_id uuid, p_status text) RETURNS void LANGUAGE sql SET search_path = public AS $$ SELECT agenda_private.definir_status(p_id, p_status) $$;
CREATE FUNCTION public.agenda_evento_confirmar_presenca(p_id uuid) RETURNS void LANGUAGE sql SET search_path = public AS $$ SELECT agenda_private.confirmar_presenca(p_id) $$;
CREATE FUNCTION public.agenda_buscar_usuarios(p_busca text) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT agenda_private.buscar_usuarios(p_busca) $$;
CREATE FUNCTION public.agenda_lembretes_verificar() RETURNS integer LANGUAGE sql SET search_path = public AS $$ SELECT agenda_private.lembretes_verificar() $$;
CREATE FUNCTION public.agenda_evento_publico(p_slug text) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$ SELECT agenda_private.evento_publico(p_slug) $$;

REVOKE ALL ON FUNCTION public.agenda_meu_papel(), public.agenda_eventos_lista(), public.agenda_evento_salvar(uuid, jsonb, jsonb), public.agenda_evento_definir_status(uuid, text),
  public.agenda_evento_confirmar_presenca(uuid), public.agenda_buscar_usuarios(text), public.agenda_lembretes_verificar(), public.agenda_evento_publico(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.agenda_meu_papel(), public.agenda_eventos_lista(), public.agenda_evento_salvar(uuid, jsonb, jsonb), public.agenda_evento_definir_status(uuid, text),
  public.agenda_evento_confirmar_presenca(uuid), public.agenda_buscar_usuarios(text), public.agenda_lembretes_verificar(), public.agenda_evento_publico(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.agenda_evento_publico(text) TO anon;