-- Rollback do módulo "Agenda de Eventos MCF" (nenhum evento chegou a ser publicado) e criação da lista de agendas do Google exibidas em /agenda.
DROP FUNCTION IF EXISTS public.agenda_meu_papel();
DROP FUNCTION IF EXISTS public.agenda_eventos_lista();
DROP FUNCTION IF EXISTS public.agenda_evento_salvar(uuid, jsonb, jsonb);
DROP FUNCTION IF EXISTS public.agenda_evento_definir_status(uuid, text);
DROP FUNCTION IF EXISTS public.agenda_evento_confirmar_presenca(uuid);
DROP FUNCTION IF EXISTS public.agenda_buscar_usuarios(text);
DROP FUNCTION IF EXISTS public.agenda_lembretes_verificar();
DROP FUNCTION IF EXISTS public.agenda_evento_publico(text);
DROP TABLE IF EXISTS public.agenda_lembretes_enviados;
DROP TABLE IF EXISTS public.agenda_evento_participantes;
DROP TABLE IF EXISTS public.agenda_eventos;
DROP SCHEMA IF EXISTS agenda_private CASCADE;

-- Agendas do Google mostradas no calendário incorporado. Só a lista fica no banco; os eventos continuam no Google.
CREATE TABLE public.agenda_google_calendarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_agenda text NOT NULL CHECK (email_agenda = lower(btrim(email_agenda)) AND char_length(email_agenda) <= 254 AND email_agenda ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$'),
  rotulo text NOT NULL CHECK (char_length(btrim(rotulo)) BETWEEN 1 AND 80),
  cor text NOT NULL DEFAULT '#7CB342' CHECK (cor ~ '^#[0-9A-Fa-f]{6}$'),
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agenda_google_calendarios_email_uq UNIQUE (email_agenda)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agenda_google_calendarios TO authenticated;
GRANT ALL ON public.agenda_google_calendarios TO service_role;
ALTER TABLE public.agenda_google_calendarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Agenda Google: usuarios ativos leem" ON public.agenda_google_calendarios FOR SELECT TO authenticated
  USING ((SELECT public.c360_usuario_ativo()));
CREATE POLICY "Agenda Google: admin inclui" ON public.agenda_google_calendarios FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role(auth.uid(), 'admin'::public.app_role)));
CREATE POLICY "Agenda Google: admin altera" ON public.agenda_google_calendarios FOR UPDATE TO authenticated
  USING ((SELECT public.has_role(auth.uid(), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role(auth.uid(), 'admin'::public.app_role)));
CREATE POLICY "Agenda Google: admin remove" ON public.agenda_google_calendarios FOR DELETE TO authenticated
  USING ((SELECT public.has_role(auth.uid(), 'admin'::public.app_role)));

CREATE FUNCTION public.agenda_google_calendarios_atualizado() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.agenda_google_calendarios_atualizado() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER agenda_google_calendarios_atualizado BEFORE UPDATE ON public.agenda_google_calendarios
  FOR EACH ROW EXECUTE FUNCTION public.agenda_google_calendarios_atualizado();

INSERT INTO public.agenda_google_calendarios (email_agenda, rotulo, cor, ativo, ordem)
VALUES ('thobson.motta@minhacasafinanciada.com', 'Thobson Motta', '#7CB342', true, 0);