-- Carteira de cobrança do Consórcio por CLIENTE: um cliente nunca fica com dois cobradores.
-- Só grava em consorcio_cobranca_responsavel; não envia mensagem, webhook nem evento externo.
CREATE SCHEMA IF NOT EXISTS consorcio_cobranca_private;
GRANT USAGE ON SCHEMA consorcio_cobranca_private TO authenticated, service_role;

-- Chave do cliente: CPF/CNPJ só dígitos; sem documento, nome sem acento em minúsculas; sem nome, a própria cota.
CREATE OR REPLACE FUNCTION consorcio_cobranca_private.cliente_chave(p_id uuid, p_tipo_pessoa text, p_razao_social text, p_nome text, p_cpf text, p_cnpj text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE WHEN x.doc <> '' THEN 'd:' || x.doc
              WHEN x.nome = '' OR x.nome = 'sem nome' THEN 'c:' || p_id::text
              ELSE 'n:' || x.nome END
  FROM (SELECT regexp_replace(coalesce(nullif(p_cpf,''), nullif(p_cnpj,''), ''), '\D', '', 'g') doc,
               lower(trim(translate(coalesce(CASE WHEN p_tipo_pessoa='pj' THEN coalesce(p_razao_social,p_nome) ELSE p_nome END, ''),
                 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc'))) nome) x
$$;

-- Cotas que acompanham uma cota: ela mesma e as ativas/contempladas/descontempladas do mesmo cliente.
CREATE OR REPLACE FUNCTION consorcio_cobranca_private.cotas_do_cliente(p_card_id uuid)
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT c.id
  FROM public.consortium_cards a
  JOIN public.consortium_cards c ON c.id = a.id OR (c.status IN ('ativo','contemplado','descontemplado')
    AND consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj)
      = consorcio_cobranca_private.cliente_chave(a.id,a.tipo_pessoa,a.razao_social,a.nome_completo,a.cpf,a.cnpj))
  WHERE a.id = p_card_id
$$;

CREATE OR REPLACE FUNCTION consorcio_cobranca_private.cliente_cotas(p_card_id uuid)
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')) THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT count(*)::integer FROM consorcio_cobranca_private.cotas_do_cliente(p_card_id));
END $$;

-- Atribui o cobrador a todas as cotas do cliente de uma vez (uma transação).
CREATE OR REPLACE FUNCTION consorcio_cobranca_private.atribuir_cliente(p_card_id uuid, p_responsavel_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE total integer;
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')) THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;
  IF p_responsavel_id IS NULL OR NOT public.has_role(p_responsavel_id,'cobranca_consorcio') THEN
    RAISE EXCEPTION 'Selecione um cobrador Consórcio';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.consortium_cards WHERE id = p_card_id) THEN
    RAISE EXCEPTION 'Cota não encontrada';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('consorcio_cobranca_atribuir_cliente', 0));
  SELECT count(*)::integer INTO total FROM consorcio_cobranca_private.cotas_do_cliente(p_card_id);
  PERFORM set_config('consorcio_cobranca.atribuicao_cliente', '1', true);
  INSERT INTO public.consorcio_cobranca_responsavel AS t (card_id, responsavel_id, atribuido_por)
  SELECT id, p_responsavel_id, auth.uid() FROM consorcio_cobranca_private.cotas_do_cliente(p_card_id) id
  ON CONFLICT (card_id) DO UPDATE SET responsavel_id = EXCLUDED.responsavel_id, atribuido_por = EXCLUDED.atribuido_por
  WHERE t.responsavel_id IS DISTINCT FROM EXCLUDED.responsavel_id;
  PERFORM set_config('consorcio_cobranca.atribuicao_cliente', '', true);
  RETURN total;
END $$;

-- Gravação direta numa cota só: recusa se o cliente já tem outra cota com cobrador diferente.
CREATE OR REPLACE FUNCTION consorcio_cobranca_private.responsavel_cliente_unico()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE outro text;
BEGIN
  IF coalesce(current_setting('consorcio_cobranca.atribuicao_cliente', true), '') = '1' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.card_id = OLD.card_id AND NEW.responsavel_id IS NOT DISTINCT FROM OLD.responsavel_id THEN RETURN NEW; END IF;
  SELECT coalesce(nullif(trim(p.full_name),''),'Sem nome') INTO outro
  FROM public.consortium_cards a
  JOIN public.consortium_cards c ON c.id <> a.id AND c.status IN ('ativo','contemplado','descontemplado')
    AND consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj)
      = consorcio_cobranca_private.cliente_chave(a.id,a.tipo_pessoa,a.razao_social,a.nome_completo,a.cpf,a.cnpj)
  JOIN public.consorcio_cobranca_responsavel r ON r.card_id = c.id AND r.responsavel_id IS DISTINCT FROM NEW.responsavel_id
  LEFT JOIN public.profiles p ON p.id = r.responsavel_id
  WHERE a.id = NEW.card_id AND a.status IN ('ativo','contemplado','descontemplado')
  LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'Cliente já está na carteira de %. Atribua pelo cliente.', outro USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS cobranca_responsavel_cliente_unico ON public.consorcio_cobranca_responsavel;
CREATE TRIGGER cobranca_responsavel_cliente_unico BEFORE INSERT OR UPDATE ON public.consorcio_cobranca_responsavel
FOR EACH ROW EXECUTE FUNCTION consorcio_cobranca_private.responsavel_cliente_unico();

-- Entradas públicas (executam como quem chama; a checagem de papel fica nas funções privadas).
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_cliente_cotas(p_card_id uuid)
RETURNS integer LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT consorcio_cobranca_private.cliente_cotas(p_card_id) $$;
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_atribuir_cliente(p_card_id uuid, p_responsavel_id uuid)
RETURNS integer LANGUAGE sql SET search_path TO 'public' AS $$ SELECT consorcio_cobranca_private.atribuir_cliente(p_card_id, p_responsavel_id) $$;

REVOKE ALL ON FUNCTION consorcio_cobranca_private.cliente_chave(uuid,text,text,text,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.cotas_do_cliente(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.responsavel_cliente_unico() FROM PUBLIC;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.cliente_cotas(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION consorcio_cobranca_private.atribuir_cliente(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION consorcio_cobranca_private.cliente_cotas(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION consorcio_cobranca_private.atribuir_cliente(uuid,uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_cliente_cotas(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consorcio_cobranca_atribuir_cliente(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_cliente_cotas(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consorcio_cobranca_atribuir_cliente(uuid,uuid) TO authenticated, service_role;