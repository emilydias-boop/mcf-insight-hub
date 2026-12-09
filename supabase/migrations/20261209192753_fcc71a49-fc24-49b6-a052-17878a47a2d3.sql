-- Carteira de cobrança por CLIENTE: fecha as brechas que nascem em consortium_cards
-- (documento/nome corrigido, cota reativada, cota nova). Só ajusta consorcio_cobranca_responsavel;
-- nunca altera nem bloqueia a cota, e não envia mensagem, webhook nem evento externo.

-- Carimbo do autor: igual a antes (sempre quem está logado). Só quando não há usuário logado E a gravação
-- vem do ajuste por cliente é que o autor informado (o da cota de referência) é mantido.
CREATE OR REPLACE FUNCTION public.consorcio_cobranca_validar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN
 IF TG_TABLE_NAME='consorcio_cobranca_responsavel' THEN
  IF NOT public.has_role(NEW.responsavel_id,'cobranca_consorcio') THEN RAISE EXCEPTION 'Selecione um cobrador Consórcio'; END IF;
  NEW.atribuido_por:=coalesce(auth.uid(), CASE WHEN coalesce(current_setting('consorcio_cobranca.atribuicao_cliente', true), '')='1' THEN NEW.atribuido_por END); NEW.atribuido_em:=now();
 ELSE
  IF NEW.canal NOT IN ('whatsapp','ligacao','email') OR NEW.resultado NOT IN ('sem_resposta','promessa_pagamento','negociando','recusou','numero_errado','ja_pagou_conferir') THEN RAISE EXCEPTION 'Canal ou resultado inválido'; END IF;
  IF NEW.resultado='promessa_pagamento' AND (NEW.data_promessa IS NULL OR NEW.data_promessa<(now() AT TIME ZONE 'America/Sao_Paulo')::date) THEN RAISE EXCEPTION 'Informe uma data de promessa válida'; END IF;
  IF NEW.valor_prometido<0 THEN RAISE EXCEPTION 'Valor prometido inválido'; END IF;
  IF EXISTS(SELECT 1 FROM unnest(NEW.installment_ids) x WHERE NOT EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.id=x AND i.card_id=NEW.card_id AND i.tipo='cliente' AND i.status IS DISTINCT FROM 'pago' AND i.data_pagamento IS NULL AND i.data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date)) THEN RAISE EXCEPTION 'Parcelas não pertencem aos atrasos de cliente desta cota; atualize a fila'; END IF;
  NEW.criado_por:=auth.uid(); NEW.criado_em:=now(); SELECT coalesce(p.full_name,'Funcionário') INTO NEW.criado_nome FROM public.profiles p WHERE p.id=auth.uid(); NEW.criado_nome:=coalesce(NEW.criado_nome,'Funcionário');
 END IF; RETURN NEW; END $function$;

CREATE OR REPLACE FUNCTION consorcio_cobranca_private.alinhar_cota_ao_cliente()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  chave text; qtd integer; x uuid; x_autor uuid; y uuid; y_autor uuid;
BEGIN
  IF NEW.status IS NULL OR NEW.status NOT IN ('ativo','contemplado','descontemplado') THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.cpf IS NOT DISTINCT FROM OLD.cpf AND NEW.cnpj IS NOT DISTINCT FROM OLD.cnpj
     AND NEW.nome_completo IS NOT DISTINCT FROM OLD.nome_completo AND NEW.razao_social IS NOT DISTINCT FROM OLD.razao_social
     AND NEW.tipo_pessoa IS NOT DISTINCT FROM OLD.tipo_pessoa AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NULL;
  END IF;
  BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended('consorcio_cobranca_atribuir_cliente', 0));
    chave := consorcio_cobranca_private.cliente_chave(NEW.id,NEW.tipo_pessoa,NEW.razao_social,NEW.nome_completo,NEW.cpf,NEW.cnpj);
    -- Cobradores das OUTRAS cotas do mesmo cliente que estão na carteira.
    SELECT count(DISTINCT r.responsavel_id)::integer, min(r.responsavel_id::text)::uuid INTO qtd, x
    FROM public.consortium_cards c
    JOIN public.consorcio_cobranca_responsavel r ON r.card_id = c.id
    WHERE c.id <> NEW.id AND c.status IN ('ativo','contemplado','descontemplado')
      AND consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj) = chave;
    SELECT r.responsavel_id, r.atribuido_por INTO y, y_autor FROM public.consorcio_cobranca_responsavel r WHERE r.card_id = NEW.id;

    IF qtd = 1 THEN
      -- a) O cobrador que já está com o cliente vence.
      IF y IS DISTINCT FROM x THEN
        SELECT r.atribuido_por INTO x_autor
        FROM public.consortium_cards c
        JOIN public.consorcio_cobranca_responsavel r ON r.card_id = c.id AND r.responsavel_id = x
        WHERE c.id <> NEW.id AND c.status IN ('ativo','contemplado','descontemplado')
          AND consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj) = chave
        ORDER BY r.atribuido_em DESC LIMIT 1;
        PERFORM set_config('consorcio_cobranca.atribuicao_cliente', '1', true);
        INSERT INTO public.consorcio_cobranca_responsavel AS t (card_id, responsavel_id, atribuido_por)
        VALUES (NEW.id, x, coalesce(auth.uid(), x_autor))
        ON CONFLICT (card_id) DO UPDATE SET responsavel_id = EXCLUDED.responsavel_id, atribuido_por = EXCLUDED.atribuido_por
        WHERE t.responsavel_id IS DISTINCT FROM EXCLUDED.responsavel_id;
      END IF;
    ELSIF qtd = 0 AND y IS NOT NULL THEN
      -- b) Cliente sem cobrador: o desta cota vai para as outras cotas dele que estão sem responsável.
      PERFORM set_config('consorcio_cobranca.atribuicao_cliente', '1', true);
      INSERT INTO public.consorcio_cobranca_responsavel (card_id, responsavel_id, atribuido_por)
      SELECT c.id, y, coalesce(auth.uid(), y_autor)
      FROM public.consortium_cards c
      WHERE c.id <> NEW.id AND c.status IN ('ativo','contemplado','descontemplado')
        AND consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj) = chave
      ON CONFLICT (card_id) DO NOTHING;
    END IF;
    -- c) Dois ou mais cobradores: não mexe e não bloqueia.
    PERFORM set_config('consorcio_cobranca.atribuicao_cliente', '', true);
  EXCEPTION WHEN OTHERS THEN
    -- A cota sempre grava: falha no ajuste vira só aviso.
    PERFORM set_config('consorcio_cobranca.atribuicao_cliente', '', true);
    RAISE WARNING 'consorcio_cobranca: ajuste do cobrador da cota % não aplicado: %', NEW.id, SQLERRM;
  END;
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION consorcio_cobranca_private.alinhar_cota_ao_cliente() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS consorcio_cobranca_alinhar_cota_ao_cliente ON public.consortium_cards;
CREATE TRIGGER consorcio_cobranca_alinhar_cota_ao_cliente
AFTER INSERT OR UPDATE OF cpf, cnpj, nome_completo, razao_social, tipo_pessoa, status ON public.consortium_cards
FOR EACH ROW EXECUTE FUNCTION consorcio_cobranca_private.alinhar_cota_ao_cliente();