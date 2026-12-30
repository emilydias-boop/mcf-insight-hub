# Envios do Pós-venda que viraram Reunião 1 (por gerente e por mês)

## Objetivo
Uma função nova, só de leitura, que mostra por gerente de relacionamento e por mês quantos clientes enviados pelo Pós-venda ao Consórcio ou ao Crédito tiveram a Reunião 1 realizada na BU de destino, com o percentual e o total do time.

## O que será criado
Uma única migração, com duas funções novas e nada mais:

- `pv_private.envios_reuniao_r1(p_ini date, p_fim date)`: faz a conta (SELECT puro, `STABLE`).
- `public.pos_venda_envios_reuniao_r1(p_ini date, p_fim date)`: porta de entrada chamada pela tela ou por consulta, que apenas repassa para a função acima. É o mesmo desenho já usado em `pos_venda_encaminhar_bu`.

Nenhuma tabela, função, gatilho, automação, webhook ou dado existente é alterado. Não há tela nova neste pedido.

## Regras da conta
1. Envio: linha de `deal_activities` com `activity_type = 'encaminhamento_bu'` e `metadata.bu` igual a `consorcio` ou `credito`. O gerente é o `user_id`; o negócio de destino é `metadata.deal_destino_id`.
2. Crédito, envios antigos: somam-se os eventos `encaminhado_bu` de `crm_cliente_timeline` cujo destino é um funil do Crédito (mesmo critério de `ceo_private.ev_bu_pos_venda`). O gerente é o `actor_id` e o destino é `deal_destino_id`. Não há contagem em dobro: o botão atual grava o evento `encaminhamento_bu`, e o antigo gravava `encaminhado_bu`.
3. Mês: o da data do envio, no fuso de São Paulo. O período vai de 00:00 de `p_ini` até o fim do dia de `p_fim`, também em São Paulo.
4. Virou reunião: o negócio de destino tem participante em Reunião 1 (`meeting_slots.meeting_type = 'r1'`) com closer da mesma BU do envio, status do participante `completed`, `contract_paid` ou `refunded`, sem ser parceiro (`is_partner`), e agendada depois do envio.
5. Percentual: realizadas ÷ envios, com uma casa decimal; vazio quando não há envios.

## Resultado devolvido
Uma linha por mês e por gerente, mais uma linha "Total do time" por mês:

```text
mes | gerente_id | gerente_nome | envios_consorcio | realizadas_consorcio
    | envios_credito | realizadas_credito | envios | realizadas | percentual
```

## Quem vê o quê
- Admin, manager e coordenador: todas as linhas e o total do time.
- Gerente de relacionamento: só a própria linha, sem o total do time.
- Qualquer outro perfil ou sem login: recusado ("Sem permissão").

## Decisões que tomei e preciso que você confirme
1. **Cliente repetido.** Há envios repetidos do mesmo cliente pelo mesmo gerente (ex.: William, 68 envios para 59 clientes). Como o pedido fala em "quantos clientes", conto cada cliente uma vez por gerente, mês e BU. Se preferir contar cada clique de envio, mudo.
2. **"Marcada depois do envio".** Uso a data em que o agendamento foi criado. Pela data da reunião, a Kalyanne teria 34 realizadas em vez de 31 (3 reuniões já estavam agendadas quando ela enviou). Diga qual das duas vale.
3. **Quem aparece como gerente.** Aparece quem fez o envio, mesmo sem o papel de gerente de relacionamento. Hoje isso inclui o Thobson (admin), com 13 envios ao Consórcio. Posso deixar só quem tem o papel, se preferir.

## O que os dados mostram hoje (conferido no banco)
- Envios pelo botão atual: Consórcio 89 em nov/2026 e 103 em dez/2026; Crédito 2 em nov/2026. Todos têm gerente e negócio de destino preenchidos.
- Envios antigos ao Crédito (`encaminhado_bu`): 30, de 13/10 a 29/12/2026.
- Existem 6 envios antigos para o funil "PIPE LINE - INSIDE SALES", que não é do Consórcio nem do Crédito: ficam fora, conforme a sua regra.
- O Crédito tem 1 closer e nenhuma Reunião 1 realizada desde novembro, então o percentual do Crédito sai 0% por enquanto.
- O status "realizada" fica no participante da reunião, não no horário: 107 participantes `completed` estão em horários ainda `scheduled`. Por isso a conta lê o status do participante.

## Detalhes técnicos
- `pv_private.envios_reuniao_r1`: `LANGUAGE sql`/`plpgsql`, `STABLE`, `SECURITY DEFINER`, `SET search_path = public`. Precisa ser definer porque o gerente não lê as agendas das outras BUs. A checagem de papel usa `has_role(auth.uid(), ...)` dentro da função; para gerente, filtra `gerente_id = auth.uid()`.
- `public.pos_venda_envios_reuniao_r1`: `SECURITY INVOKER`, só chama a privada.
- Permissões: `REVOKE ALL ... FROM PUBLIC, anon`; `GRANT EXECUTE ... TO authenticated, service_role` nas duas.
- Destino comparado por `meeting_slot_attendees.deal_id`; closer por `closers.bu`; funis do Crédito por `ceo_private.origens_bu('credito')` (só leitura).
- Nome do gerente vem de `profiles.full_name`.
- Uma regra em AGENTS.md registrando que essa medição é derivada na leitura, sem tabela nem rotina.

## Conferência depois de criar
- Rodar a função para 01/11/2026 a 31/12/2026 como admin e comparar com as contagens acima.
- Rodar simulando um gerente de relacionamento e confirmar que só a linha dele volta.
- Rodar simulando um perfil sem acesso e confirmar a recusa.
- Mandar a saída das três rodadas.
