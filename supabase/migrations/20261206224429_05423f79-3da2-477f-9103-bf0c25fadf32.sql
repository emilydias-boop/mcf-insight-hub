ALTER TABLE public.harvey_sync_pendencias DROP CONSTRAINT harvey_sync_pendencias_status_check;
ALTER TABLE public.harvey_sync_pendencias ADD CONSTRAINT harvey_sync_pendencias_status_check CHECK (status = ANY (ARRAY['aberta','resolvida','ignorada']));
ALTER TABLE public.harvey_sync_pendencias
  ADD COLUMN IF NOT EXISTS motivo_ignorada text,
  ADD COLUMN IF NOT EXISTS ignorada_por uuid,
  ADD COLUMN IF NOT EXISTS ignorada_em timestamptz,
  ADD COLUMN IF NOT EXISTS motivo_sugerido text GENERATED ALWAYS AS (
    CASE
      WHEN lower(coalesce(email,'')) LIKE '%@minhacasafinanciada.com' THEN 'Parece cadastro interno (e-mail de funcionário). Confirmar se é teste antes de ignorar.'
      WHEN lower(coalesce(nome,'')||' '||coalesce(email,'')) ~ '(teste|^rt\.| rt\.)' THEN 'Parece aviso de teste do HARVEY. Pode ser ignorado.'
      WHEN motivo = 'multiplos_candidatos' THEN 'Mais de um contato com os mesmos dados. Escolha o contato certo.'
      ELSE 'Cliente sem contato no CRM. Vincule a um contato existente ou crie a partir do HARVEY.'
    END) STORED;

CREATE OR REPLACE FUNCTION hc_private.pendencia_ignorar(_id uuid, _motivo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT hc_private.pode_gerir() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF nullif(trim(coalesce(_motivo,'')),'') IS NULL THEN RAISE EXCEPTION 'Informe o motivo'; END IF;
  UPDATE harvey_sync_pendencias SET status='ignorada', motivo_ignorada=trim(_motivo), ignorada_por=auth.uid(), ignorada_em=now()
   WHERE id=_id AND status='aberta';
  IF NOT FOUND THEN RAISE EXCEPTION 'Pendência não está aberta'; END IF;
END $$;
REVOKE ALL ON FUNCTION hc_private.pendencia_ignorar(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION hc_private.pendencia_ignorar(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.harvey_pendencia_ignorar(_id uuid, _motivo text)
RETURNS void LANGUAGE sql SET search_path TO 'public' AS $$ SELECT hc_private.pendencia_ignorar(_id,_motivo) $$;
REVOKE ALL ON FUNCTION public.harvey_pendencia_ignorar(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.harvey_pendencia_ignorar(uuid,text) TO authenticated;

CREATE TABLE public.bkp_selo_aporte_valido_20261206 (contact_id uuid PRIMARY KEY, nome text, selo_antes text, selo_depois text);
GRANT SELECT ON public.bkp_selo_aporte_valido_20261206 TO authenticated;
GRANT ALL ON public.bkp_selo_aporte_valido_20261206 TO service_role;
ALTER TABLE public.bkp_selo_aporte_valido_20261206 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin le conferencia selo" ON public.bkp_selo_aporte_valido_20261206 FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

INSERT INTO public.bkp_selo_aporte_valido_20261206(contact_id, nome, selo_antes)
SELECT DISTINCT ON (a.contact_id) a.contact_id, a.nome_cliente,
  hc_private.cliente_selo(i.contact_ids,i.emails,i.phones)->>'selo'
FROM harvey_holding_aportes a CROSS JOIN LATERAL _c360_ident(a.contact_id) i WHERE a.contact_id IS NOT NULL;

DO $$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('hc_private.cliente_selo(uuid[],text[],text[],jsonb)'::regprocedure);
  IF position('lower(coalesce(a.status,''''))<>''cancelado''' in d) = 0 THEN RAISE EXCEPTION 'trecho do aporte não encontrado no selo'; END IF;
  d := replace(d, 'lower(coalesce(a.status,''''))<>''cancelado''', 'lower(coalesce(a.status,''''))=''valido''');
  EXECUTE d;
END $$;

UPDATE public.bkp_selo_aporte_valido_20261206 b SET selo_depois =
  (SELECT hc_private.cliente_selo(i.contact_ids,i.emails,i.phones)->>'selo' FROM _c360_ident(b.contact_id) i);