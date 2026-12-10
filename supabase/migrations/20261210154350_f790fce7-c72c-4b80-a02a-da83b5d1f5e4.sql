-- Inserção de dados: card do Pós-venda para JOAO FRANCISCO PEREIRA DE SOUZA pelo mesmo caminho do cadastro automático
-- (mesmo procedimento usado para JONNATHAN SOUSA DE OLIVEIRA em 23/11). Não altera código, telas nem cards de outros funis.
DO $$
DECLARE
  v_origin uuid := 'b05a0000-0000-4000-8000-000000000002';
  r1 jsonb; r2 jsonb; v uuid;
BEGIN
  -- Trava: se já existir card dele no Pós-venda (e-mail informado, e-mail das compras, telefone ou nome), não cria nada.
  IF EXISTS (
    SELECT 1 FROM public.crm_deals d JOIN public.crm_contacts c ON c.id = d.contact_id
     WHERE d.origin_id = v_origin
       AND (lower(trim(c.email)) IN ('jfpsouzaesouza18@hotmail.com','alpes_engenharia_ltda@hotmail.com')
         OR right(regexp_replace(coalesce(c.phone,''),'\D','','g'),8) = '91870264'
         OR upper(translate(c.name,'ãÃáÁâÂéÉêÊíÍóÓõÕôÔúÚçÇ','aAaAaAeEeEiIoOoOoOuUcC')) LIKE 'JOAO FRANCISCO PEREIRA DE SOUZA%')
  ) THEN
    RAISE EXCEPTION 'Já existe card no Pós-venda para este cliente; nada foi criado.';
  END IF;

  -- Compras que o cadastro automático considera (A004 e A005), uma vez cada, pelas transações originais da Hubla.
  r1 := public.pos_venda_registrar_cliente('jfpsouzaesouza18@hotmail.com','+5592991870264','JOAO FRANCISCO PEREIRA DE SOUZA',
    'A004','A004 - MCF Plano Anticrise Básico',500,'2025-12-12 20:09:09.39+00','hubla','2d96fbb4-c0d8-4c4b-8ddc-c95a66db059b');
  IF coalesce(r1->>'acao','') <> 'criado' THEN RAISE EXCEPTION 'Resultado inesperado ao criar o card: %', r1; END IF;
  v := (r1->>'deal_id')::uuid;

  r2 := public.pos_venda_registrar_cliente('jfpsouzaesouza18@hotmail.com','+5592991870264','JOAO FRANCISCO PEREIRA DE SOUZA',
    'A005','A005 - MCF P2',5000,'2025-12-15 17:24:03.101+00','hubla','96eec752-a9de-4b49-b2dc-a224792ce179');
  IF (r2->>'deal_id')::uuid IS DISTINCT FROM v OR coalesce(r2->>'acao','') <> 'compra_adicionada' THEN
    RAISE EXCEPTION 'Resultado inesperado ao vincular a segunda compra: %', r2;
  END IF;

  UPDATE public.crm_deals SET name = 'JOAO FRANCISCO PEREIRA DE SOUZA',
    custom_fields = custom_fields || jsonb_build_object('whatsapp','5592991870264','comprador_email','jfpsouzaesouza18@hotmail.com','cpf','23055618220')
  WHERE id = v AND origin_id = v_origin;
  RAISE NOTICE '% | %', r1, r2;
END $$;