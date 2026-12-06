ALTER FUNCTION sc_private.tg_imutavel() SET search_path = public;
CREATE POLICY "Sem acesso direto (só service role)" ON public.sala_crise_envios_publicos FOR SELECT TO authenticated USING (false);
CREATE INDEX IF NOT EXISTS sala_crise_anexos_interacao_idx ON public.sala_crise_anexos(interacao_id);
CREATE INDEX IF NOT EXISTS sala_crise_casos_mesclado_idx ON public.sala_crise_casos(mesclado_em_id);
CREATE INDEX IF NOT EXISTS sala_crise_casos_tipo_idx ON public.sala_crise_casos(tipo_id);