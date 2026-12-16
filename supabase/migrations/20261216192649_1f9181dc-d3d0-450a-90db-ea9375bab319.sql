CREATE POLICY "Sem acesso direto; leitura pelas funcoes da Sala de crise" ON public.sala_crise_metricas
  FOR ALL TO authenticated, anon USING (false) WITH CHECK (false);