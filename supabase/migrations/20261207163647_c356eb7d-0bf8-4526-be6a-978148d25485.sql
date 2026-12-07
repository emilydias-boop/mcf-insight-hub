CREATE TABLE public.presenca_aviso_isentos (
  user_id uuid PRIMARY KEY,
  motivo text,
  criado_em timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.presenca_aviso_isentos TO authenticated;
GRANT ALL ON public.presenca_aviso_isentos TO service_role;

ALTER TABLE public.presenca_aviso_isentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "presenca_aviso_isentos le a propria linha"
  ON public.presenca_aviso_isentos FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "presenca_aviso_isentos admin gerencia"
  ON public.presenca_aviso_isentos FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

COMMENT ON TABLE public.presenca_aviso_isentos IS 'Usuários que não veem a barra de aviso "Confirme a presença do dia". Só visual: não altera presença, confirmações, relatórios nem notificações.';

INSERT INTO public.presenca_aviso_isentos (user_id, motivo)
VALUES ('a15cb111-8831-4146-892a-d61ca674628a', 'Pedido do próprio usuário em 07/12/2026: não exibir a barra de aviso de presença.');