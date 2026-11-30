CREATE TABLE public.pos_venda_vinculos_terceiros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vinculo_harvey_id text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pendente',
  motivo text,
  titular_cpf text NOT NULL,
  transacao_titular_id uuid,
  terceiro_nome text,
  terceiro_cpf text,
  terceiro_email text,
  terceiro_telefone text,
  terceiro_contact_id uuid,
  deal_id uuid,
  consentimento jsonb NOT NULL DEFAULT '{}'::jsonb,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  origem text NOT NULL DEFAULT 'harvey',
  revogado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pos_venda_vinculos_terceiros TO authenticated;
GRANT ALL ON public.pos_venda_vinculos_terceiros TO service_role;
ALTER TABLE public.pos_venda_vinculos_terceiros ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gestao le vinculos de terceiros" ON public.pos_venda_vinculos_terceiros
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));

CREATE SCHEMA IF NOT EXISTS pv_private;

CREATE OR REPLACE FUNCTION pv_private.registrar_vinculo_terceiro(p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id text := nullif(trim(p->>'vinculo_id'),'');
  v_evento text := coalesce(p->>'evento','vinculo_criado');
  v_cpf text := regexp_replace(coalesce(p#>>'{titular,cpf}',''),'\D','','g');
  v_t jsonb := coalesce(p->'terceiro','{}'::jsonb);
  v_row pos_venda_vinculos_terceiros;
  v_tx record; v_res jsonb; v_deal uuid; v_contact uuid;
BEGIN
  IF v_id IS NULL OR length(v_cpf) <> 11 THEN
    RETURN jsonb_build_object('ok',false,'motivo','dados_invalidos');
  END IF;
  SELECT * INTO v_row FROM pos_venda_vinculos_terceiros WHERE vinculo_harvey_id = v_id;

  IF v_evento = 'vinculo_revogado' THEN
    IF v_row.id IS NULL THEN RETURN jsonb_build_object('ok',false,'motivo','vinculo_nao_encontrado'); END IF;
    UPDATE pos_venda_vinculos_terceiros SET status='revogado', revogado_em=now(), updated_at=now(), payload=p WHERE id=v_row.id;
    IF v_row.deal_id IS NOT NULL THEN
      INSERT INTO crm_cliente_timeline (contact_id, deal_id, evento, metadata)
      VALUES (v_row.terceiro_contact_id, v_row.deal_id, 'vinculo_terceiro_revogado', jsonb_build_object('vinculo_id',v_id));
    END IF;
    RETURN jsonb_build_object('ok',true,'acao','revogado','deal_id',v_row.deal_id);
  END IF;

  IF v_row.id IS NOT NULL AND v_row.status = 'ativo' THEN
    RETURN jsonb_build_object('ok',true,'acao','ja_registrado','deal_id',v_row.deal_id);
  END IF;

  SELECT h.id, h.product_name, h.product_price, h.sale_date, h.source INTO v_tx
    FROM hubla_transactions h
   WHERE regexp_replace(coalesce(h.customer_document,''),'\D','','g') = v_cpf
     AND h.sale_status = 'completed'
     AND h.product_name ~* '^(A00[1-9]|R00[19])'
     AND h.product_name !~* 'renova'
   ORDER BY h.sale_date LIMIT 1;

  IF v_tx.id IS NULL THEN
    INSERT INTO pos_venda_vinculos_terceiros (vinculo_harvey_id,status,motivo,titular_cpf,terceiro_nome,terceiro_cpf,terceiro_email,terceiro_telefone,consentimento,payload)
    VALUES (v_id,'pendente','titular_sem_compra',v_cpf,v_t->>'nome',v_t->>'cpf',v_t->>'email',v_t->>'telefone',coalesce(p->'consentimento','{}'),p)
    ON CONFLICT (vinculo_harvey_id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now();
    RETURN jsonb_build_object('ok',false,'motivo','titular_sem_compra');
  END IF;

  v_res := pos_venda_registrar_cliente(v_t->>'email', v_t->>'telefone', v_t->>'nome',
    substring(v_tx.product_name from '^([A-Z]\d{3})'), v_tx.product_name, v_tx.product_price,
    v_tx.sale_date, 'vinculo_terceiro', v_tx.id::text);
  IF NOT coalesce((v_res->>'ok')::boolean,false) THEN
    INSERT INTO pos_venda_vinculos_terceiros (vinculo_harvey_id,status,motivo,titular_cpf,transacao_titular_id,terceiro_nome,terceiro_cpf,terceiro_email,terceiro_telefone,consentimento,payload)
    VALUES (v_id,'pendente',coalesce(v_res->>'motivo','erro_card'),v_cpf,v_tx.id,v_t->>'nome',v_t->>'cpf',v_t->>'email',v_t->>'telefone',coalesce(p->'consentimento','{}'),p)
    ON CONFLICT (vinculo_harvey_id) DO UPDATE SET motivo=EXCLUDED.motivo, payload=EXCLUDED.payload, updated_at=now();
    RETURN v_res;
  END IF;
  v_deal := (v_res->>'deal_id')::uuid;
  SELECT contact_id INTO v_contact FROM crm_deals WHERE id = v_deal;

  UPDATE crm_deals SET custom_fields = coalesce(custom_fields,'{}'::jsonb) || jsonb_build_object(
    'acesso_autorizado_por_titular', true, 'titular_transacao_id', v_tx.id, 'vinculo_terceiro_id', v_id)
   WHERE id = v_deal;

  INSERT INTO pos_venda_vinculos_terceiros (vinculo_harvey_id,status,titular_cpf,transacao_titular_id,terceiro_nome,terceiro_cpf,terceiro_email,terceiro_telefone,terceiro_contact_id,deal_id,consentimento,payload,origem)
  VALUES (v_id,'ativo',v_cpf,v_tx.id,v_t->>'nome',v_t->>'cpf',v_t->>'email',v_t->>'telefone',v_contact,v_deal,coalesce(p->'consentimento','{}'),p,coalesce(p->>'origem','harvey'))
  ON CONFLICT (vinculo_harvey_id) DO UPDATE SET status='ativo', motivo=NULL, transacao_titular_id=EXCLUDED.transacao_titular_id,
    terceiro_contact_id=EXCLUDED.terceiro_contact_id, deal_id=EXCLUDED.deal_id, payload=EXCLUDED.payload, updated_at=now();

  INSERT INTO crm_cliente_timeline (contact_id, deal_id, evento, metadata)
  VALUES (v_contact, v_deal, 'vinculo_terceiro_autorizado', jsonb_build_object('vinculo_id',v_id,'transacao_titular',v_tx.id,'produto',v_tx.product_name));

  RETURN jsonb_build_object('ok',true,'acao',v_res->>'acao','deal_id',v_deal);
END $$;

REVOKE ALL ON FUNCTION pv_private.registrar_vinculo_terceiro(jsonb) FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA pv_private TO service_role;
GRANT EXECUTE ON FUNCTION pv_private.registrar_vinculo_terceiro(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.pos_venda_registrar_vinculo_terceiro(p jsonb)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  SELECT pv_private.registrar_vinculo_terceiro(p);
$$;
REVOKE ALL ON FUNCTION public.pos_venda_registrar_vinculo_terceiro(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pos_venda_registrar_vinculo_terceiro(jsonb) TO service_role;