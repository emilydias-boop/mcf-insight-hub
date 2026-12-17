-- Aviso de cliente já existente nos cadastros manuais (CRM e carta de consórcio).
-- Leitura: mesma identidade da Visão 360 (e-mail ou 9 dígitos do telefone), ignorando mesclados e arquivados.
-- Roda com as permissões de quem consulta (as políticas de crm_contacts continuam valendo).
CREATE OR REPLACE FUNCTION public.crm_contato_existente(_email text DEFAULT NULL, _phone text DEFAULT NULL, _ignorar uuid DEFAULT NULL)
 RETURNS TABLE(id uuid, name text, email text, phone text, coincide text, cadastros integer)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
  WITH p AS (SELECT nullif(lower(trim(coalesce(_email,''))),'') e,
                    right(regexp_replace(coalesce(_phone,''),'\D','','g'),9) t),
  m AS (
    SELECT c.id, true pe, false pt FROM crm_contacts c, p
     WHERE p.e IS NOT NULL AND lower(trim(c.email)) = p.e
       AND c.merged_into_contact_id IS NULL AND NOT coalesce(c.is_archived,false)
    UNION ALL
    SELECT c.id, false, true FROM crm_contacts c, p
     WHERE length(p.t) = 9 AND right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = p.t
       AND c.merged_into_contact_id IS NULL AND NOT coalesce(c.is_archived,false)),
  g AS (SELECT m.id, bool_or(m.pe) pe, bool_or(m.pt) pt FROM m
         WHERE _ignorar IS NULL OR m.id <> _ignorar GROUP BY m.id)
  SELECT c.id, c.name, c.email, c.phone,
         CASE WHEN g.pe AND g.pt THEN 'ambos' WHEN g.pe THEN 'email' ELSE 'telefone' END,
         (count(*) OVER ())::int
    FROM g JOIN crm_contacts c ON c.id = g.id
   ORDER BY EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id = c.id
                      AND d.origin_id = 'b05a0000-0000-4000-8000-000000000002') DESC,  -- principal: quem está no Pós-Venda
            c.created_at, c.id
   LIMIT 5
$function$;

-- "Criar mesmo assim": cria o contato mesmo havendo outro com o mesmo e-mail/telefone, só quando a
-- coincidência é real, e deixa registrado no próprio cadastro novo quem confirmou e com qual cliente coincidia.
CREATE OR REPLACE FUNCTION public.crm_contato_criar_confirmado(
  _name text, _email text, _phone text, _existente uuid,
  _origin_id uuid DEFAULT NULL, _organization_name text DEFAULT NULL, _notes text DEFAULT NULL, _custom_fields jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE novo uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF length(trim(coalesce(_name,''))) < 2 THEN RAISE EXCEPTION 'Informe o nome do contato'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.crm_contato_existente(_email, _phone) x WHERE x.id = _existente) THEN
    RAISE EXCEPTION 'A confirmação não corresponde a um cliente existente com este e-mail ou telefone';
  END IF;
  PERFORM set_config('crm.contato_duplicado_confirmado', '1', true);
  INSERT INTO crm_contacts(clint_id, name, email, phone, origin_id, organization_name, notes, custom_fields)
  VALUES ('local-' || (extract(epoch FROM clock_timestamp())*1000)::bigint || '-' || substr(md5(random()::text),1,6),
          trim(_name), nullif(trim(coalesce(_email,'')),''), nullif(trim(coalesce(_phone,'')),''),
          _origin_id, nullif(trim(coalesce(_organization_name,'')),''), nullif(trim(coalesce(_notes,'')),''),
          coalesce(_custom_fields,'{}'::jsonb) || jsonb_build_object('duplicado_confirmado',
            jsonb_build_object('por', auth.uid(), 'em', now(), 'contato_existente', _existente)))
  RETURNING id INTO novo;
  PERFORM set_config('crm.contato_duplicado_confirmado', '', true);
  RETURN novo;
END $function$;

REVOKE ALL ON FUNCTION public.crm_contato_existente(text, text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.crm_contato_criar_confirmado(text, text, text, uuid, uuid, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crm_contato_existente(text, text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.crm_contato_criar_confirmado(text, text, text, uuid, uuid, text, text, jsonb) TO authenticated;

-- Trava de duplicados na criação: idêntica à atual, só passa a respeitar o sinal da confirmação acima.
CREATE OR REPLACE FUNCTION public.prevent_duplicate_crm_contact()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_email_norm  text;
  v_phone9      text;
  v_existing_id uuid;
BEGIN
  -- Cadastro manual confirmado ("Criar mesmo assim"): só public.crm_contato_criar_confirmado liga este sinal, dentro da própria transação.
  IF current_setting('crm.contato_duplicado_confirmado', true) = '1' THEN
    RETURN NEW;
  END IF;

  -- Só atua em contato ativo
  IF coalesce(NEW.is_archived, false) = true OR NEW.merged_into_contact_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  v_email_norm := nullif(lower(btrim(NEW.email)), '');
  v_phone9     := right(regexp_replace(coalesce(NEW.phone, ''), '\D', '', 'g'), 9);
  IF length(v_phone9) < 9 THEN v_phone9 := NULL; END IF;

  -- Serializa inserts concorrentes da mesma chave (email e telefone)
  IF v_email_norm IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('crm_contact_email:' || v_email_norm, 0));
  END IF;
  IF v_phone9 IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('crm_contact_phone:' || v_phone9, 0));
  END IF;

  -- Após o lock, verifica se já existe ativo
  IF v_email_norm IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.crm_contacts
    WHERE lower(btrim(email)) = v_email_norm
      AND coalesce(is_archived, false) = false
      AND merged_into_contact_id IS NULL
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_existing_id IS NOT NULL THEN
      RAISE EXCEPTION 'duplicate_contact:email:%:%', v_email_norm, v_existing_id
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  IF v_phone9 IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.crm_contacts
    WHERE right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 9) = v_phone9
      AND coalesce(is_archived, false) = false
      AND merged_into_contact_id IS NULL
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_existing_id IS NOT NULL THEN
      RAISE EXCEPTION 'duplicate_contact:phone:%:%', v_phone9, v_existing_id
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;