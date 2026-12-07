-- Aditivo: excluir campanha passa a exigir admin. Leitura, criação e edição continuam pelas políticas já existentes.
CREATE POLICY "campaigns delete somente admin"
  ON public.campaigns
  AS RESTRICTIVE
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));