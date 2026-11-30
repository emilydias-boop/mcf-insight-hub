# Card de Pós-venda para terceiro autorizado pelo titular (via HARVEY)

## Objetivo
Permitir que uma pessoa que não é a compradora (ex.: Marcelo, marido da titular) tenha seu próprio card no Pós-venda, ligado à compra do titular, para ser agendada no CRM. O vínculo vem do HARVEY sempre que lá for criado um acesso de terceiro autorizado pelo titular.

## Como vai funcionar
```text
HARVEY (cria vínculo titular -> terceiro)
   │  envia aviso com chave secreta
   ▼
App MCF: confere a chave
   ├─ acha a compra do titular pelo CPF (A001 etc., paga, sem reembolso)
   ├─ se não achar: guarda como "pendente" com o motivo, não cria nada
   └─ se achar: procura card do terceiro no Pós-venda (e-mail / telefone)
        ├─ já existe: só liga o card à compra do titular
        └─ não existe: cria card na etapa "Novos licenciados", ligado à compra
   ▼
Registro do vínculo + linha na linha do tempo do cliente
```
- Nada envia mensagem ao cliente nem dispara automação.
- A compra do titular não é alterada; o card do titular (se existir) continua igual.
- O card do terceiro mostra "Acesso autorizado por titular" e o produto do titular.
- Se o HARVEY mandar o mesmo vínculo de novo, nada é duplicado.
- Se o titular revogar no HARVEY, o vínculo fica marcado como revogado (o card não é apagado).

## Caso do Marcelo (agora)
Depois de pronto, faço o primeiro vínculo manualmente com o mesmo caminho: titular = CPF da esposa, compra A001 paga em 26/11/2026 (Hubla); terceiro = Marcelo (dados já cadastrados no CRM). O card dele entra em "Novos licenciados", pronto para agendar Viabilidade 1. Quando o HARVEY estiver configurado, o vínculo dele lá apenas confirma o já criado.

## Texto para você colar no HARVEY
> Crie uma integração de saída "Vínculo de terceiro autorizado". Sempre que um titular autorizar acesso a um terceiro (e também quando revogar), envie um POST em JSON para a URL que a MCF vai fornecer, com o cabeçalho `x-harvey-secret` contendo a chave combinada. Corpo:
> `{ "evento": "vinculo_criado" | "vinculo_revogado", "vinculo_id": "<id único no HARVEY>", "criado_em": "<data ISO>", "titular": { "cpf": "<só números>", "email": "<e-mail>", "nome": "<nome>" }, "terceiro": { "nome": "<nome>", "cpf": "<só números>", "email": "<e-mail>", "telefone": "<DDD+número>" }, "consentimento": { "aceito_em": "<data ISO>", "comprovante": "<link ou id do aceite>" } }`
> Reenvie em caso de erro (a MCF ignora repetidos pelo `vinculo_id`). Gere uma chave forte e guarde-a para informar à MCF.

Eu te passo a URL; a chave você gera no formulário seguro do app e cola a mesma no HARVEY.

## Detalhes técnicos
- Tabela nova `pos_venda_vinculos_terceiros` (vinculo_harvey_id único, titular_cpf, transacao_titular_id, terceiro_contact_id, deal_id, status ativo/pendente/revogado, motivo, consentimento jsonb, payload jsonb, datas). RLS: leitura admin/manager/gerentes Pós-venda; escrita só service role. GRANTs explícitos.
- Função de borda `harvey-vinculo-terceiro`: valida `x-harvey-secret` (secret `HARVEY_VINCULO_SECRET`, pedido via formulário com Gerar), valida corpo com Zod, chama RPC privada `pv_private.registrar_vinculo_terceiro` (wrapper público só para service role).
- A RPC reaproveita a dedup existente (lower(email) + sufixo de 9 dígitos do telefone + primeiro nome) e a criação de card do `pos_venda_registrar_cliente`, sem mexer na ingestão de vendas nem nos outros BUs; registra em `crm_cliente_timeline`.
- Não chama HARVEY de volta e não altera `hubla_transactions`.
- Teste: chamadas à função com chave errada (401), titular sem compra (pendente), repetido (sem duplicar), válido (card criado).
- Regra nova no AGENTS.md sobre vínculos de terceiros.
