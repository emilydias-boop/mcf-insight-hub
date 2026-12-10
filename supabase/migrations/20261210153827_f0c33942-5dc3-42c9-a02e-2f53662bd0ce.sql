ALTER POLICY "Agenda Google: admin inclui" ON public.agenda_google_calendarios
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
ALTER POLICY "Agenda Google: admin altera" ON public.agenda_google_calendarios
  USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
ALTER POLICY "Agenda Google: admin remove" ON public.agenda_google_calendarios
  USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));