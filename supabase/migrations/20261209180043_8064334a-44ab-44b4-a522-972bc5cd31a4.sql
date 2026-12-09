-- Gravações diretas entram na mesma fila da atribuição por cliente antes de conferir conflito,
-- para que duas gravações simultâneas não dividam o cliente.
CREATE OR REPLACE FUNCTION consorcio_cobranca_private.responsavel_cliente_unico()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE outro text;
BEGIN
  IF coalesce(current_setting('consorcio_cobranca.atribuicao_cliente', true), '') = '1' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.card_id = OLD.card_id AND NEW.responsavel_id IS NOT DISTINCT FROM OLD.responsavel_id THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('consorcio_cobranca_atribuir_cliente', 0));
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
REVOKE ALL ON FUNCTION consorcio_cobranca_private.responsavel_cliente_unico() FROM PUBLIC;