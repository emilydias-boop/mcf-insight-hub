REVOKE ALL ON public.consorcio_cobranca_contatos FROM anon,authenticated;
GRANT SELECT,INSERT ON public.consorcio_cobranca_contatos TO authenticated;
REVOKE ALL ON public.consorcio_cobranca_responsavel FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.consorcio_cobranca_responsavel TO authenticated;
REVOKE ALL ON public.consorcio_cobranca_cotas FROM anon;
GRANT SELECT ON public.consorcio_cobranca_cotas TO authenticated;
GRANT ALL ON public.consorcio_cobranca_contatos,public.consorcio_cobranca_responsavel TO service_role;