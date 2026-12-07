# Contas a Receber — duplicidade do "Leo LADS" e esteira vazia

Nada foi alterado. Tudo abaixo vem de leitura do banco e do código.

## 1. O que encontrei — título duplicado

| | 127226 (principal) | 904826 (duplicado) |
|---|---|---|
| Criado em | 05/09/2026 11:21 UTC | 02/10/2026 09:20 UTC |
| Origem | Hubla, `invoice.payment_succeeded`, fatura 17745188… | Hubla, `invoice.payment_succeeded`, fatura 2dc4a4de… |
| Cobrança da assinatura | 1 de 12 | 2 de 12 |
| Assinatura / ciclo Hubla | 42b70efe… / 08feef46… | a mesma / o mesmo |
| Quem criou | regra automática do banco (`created_by` vazio) | a mesma regra, no mesmo instante em que a transação entrou |
| Parcelas | 12 (2 pagas, R$ 2.788) | 0 |
| Histórico | criação, baixa da parcela 2 em 03/12, contato "Pendente de pgto!" | só o registro de criação automática |
| Reembolsos, notas, observação, cobrador, estágio, negociação | observação longa + cobradora Leticia | nenhum |

Conclusão: **não é a mesma venda importada duas vezes nem uma nova recorrência**. O 904826 é a **segunda mensalidade** (paga em 01/10) da mesma assinatura. A regra que cria títulos a partir das vendas Hubla tratou essa segunda cobrança como venda nova de 12x. Esse pagamento já está representado no 127226: a parcela 2 foi baixada manualmente em 03/12 com data de pagamento 01/10.

O que não consegui confirmar: a regra cria as 12 parcelas junto com o título, e o 904826 está sem nenhuma. Não há registro de quem as removeu (a exclusão de parcela pela tela não deixa histórico e o log de auditoria não tem nada sobre esse título).

### Por que nenhuma proteção pegou
- **Índice único**: existe só por transação Hubla. Cada mensalidade tem transação própria, então passa.
- **Trava na regra automática**: só bloqueia mesmo cliente + mesmo produto com venda a **menos de 1 hora** de distância. As duas cobranças estão a 26 dias.
- **Aba Duplicidade**: procura cadastros divergentes da mesma pessoa (nome/e-mail/telefone/CPF diferentes) e **descarta de propósito** grupos com cadastro idêntico. Os dois títulos do Leo têm dados idênticos. Além disso ela só unifica dados cadastrais e lê apenas os 3.000 títulos mais recentes (de 4.861).

### Outros clientes
Padrão exato pedido (mesmo e-mail + mesmo produto + mesmo valor, um título com parcelas e outro sem): **5 clientes, 6 títulos vazios**.
- Mesma assinatura cobrada de novo (igual ao Leo): Leo LADS (R001), Wesley Ribeiro de Sousa (R001), Nelson Alves de Oliveira (A001, 2 vazios — um deles tem 2 edições de baixa no histórico).
- Duas notificações da mesma venda: Luiza Scacca (A009, criadas com 0,3 s de diferença) e Amanda Kamila Pepino (A001, um mês depois).
- Nenhum dos 6 vazios tem reembolso, cobrador, estágio, observação ou negociação.

Achado maior, fora do padrão pedido: **61 assinaturas Hubla têm mais de um título (150 títulos excedentes; 57 assinaturas com título ainda em aberto)**, a maioria com parcelas lançadas nos dois. Esses inflam o valor contratado e o saldo a receber, mas exigem conferência caso a caso — não proponho tratá-los automaticamente.

## 2. O que encontrei — esteira vazia

A esteira carrega só os **500 títulos com venda mais recente** (hoje, vendas a partir de 05/10/2026) e depois filtra dentro deles. O 127226 é de 05/09/2026 e está na posição 683, então nunca é carregado.

- O campo "Buscar cliente" filtra apenas dentro desses 500, no navegador.
- A barra global de busca não está ligada à esteira (a aba não recebe o texto).
- Não é filtro de período (vem vazio), nem estágio, nem maiúsculas/acentos ("leo lads" casaria).
- Efeito geral: dos **558 títulos com parcela em atraso, só 64 aparecem** na esteira.
- Segundo limite escondido: esses 500 títulos têm 1.380 parcelas em aberto, e a consulta devolve no máximo 1.000.

Na aba "Cobranças Regulares" ele aparece porque ali a busca é feita no banco antes do limite.

## 3. Correção proposta

### 3.1 Marcar duplicado de forma reversível (sem apagar)
- Migration aditiva em `ar_titulos`: campos novos e opcionais para "duplicado de qual título", quando, por quem, motivo e status anterior.
- Duas ações protegidas pela permissão atual de gestão do A Receber:
  - **Marcar como duplicado**: passa o título para "Cancelado" (status que já existe e que as abas de cobrança, metas e saldos já ignoram), guarda o vínculo com o principal e grava histórico nos dois títulos. Recusa se o título tiver parcela paga ou reembolso — esses casos pedem conferência manual.
  - **Desfazer**: devolve o status anterior, limpa o vínculo e grava histórico.
- Nenhum DELETE em título, parcela, histórico ou reembolso.

### 3.2 Tela
- Aba Duplicidade ganha a seção "Títulos repetidos da mesma venda": lista candidatos (mesma assinatura Hubla, ou mesmo e-mail + produto + valor com um título sem parcelas), mostra os dois lado a lado e oferece Marcar / Desfazer.
- Na listagem, título marcado mostra o selo "Duplicado de 127226".

### 3.3 Dados
- Leo LADS: marcar 904826 como duplicado de 127226 usando a ação acima.
- Os outros 4 clientes do padrão exato ficam listados na nova seção para decisão de vocês; nada em lote.
- Os 150 excedentes aparecem na mesma seção, só para revisão.

### 3.4 Evitar novos casos — precisa da sua decisão
A origem é a regra do banco que cria título quando uma venda Hubla entra. Não é webhook nem função de integração, mas é acionada por elas. Proposta: acrescentar uma única condição — se a transação é a cobrança 2 em diante de uma assinatura que já tem título, não criar outro. Nada muda para primeiras cobranças, Kiwify, MCFPay ou qualquer outro fluxo. Se preferir não tocar nessa regra agora, os novos casos continuarão surgindo e serão tratados pela seção 3.2.

### 3.5 Esteira
- Trocar a carga "500 títulos mais recentes" por: buscar todas as parcelas em aberto (paginado, sem o teto de 1.000) e depois os títulos delas, em blocos.
- Ligar a barra global à esteira e fazer "Buscar cliente" aceitar nome, e-mail, CPF/CNPJ e número do título, ignorando acentos e maiúsculas.
- Regras de coluna (no mês / em atraso / judicial), arrastar, baixa e registro de contato ficam como estão.

### 3.6 Verificação
- Marcar/desfazer exercitados no banco **dentro de transação com ROLLBACK**, conferindo status, vínculo e histórico antes e depois.
- Teste automático para a regra de busca e distribuição em colunas da esteira, e para a recusa de marcar título com parcela paga.
- Conferência na tela: Leo aparece em "Em atraso" na esteira; em Cobranças Regulares resta um título ativo.

## Detalhes técnicos
- Títulos: 127226 = `ddfdcc83-0a06-4a5b-a478-dca99a44ae6c` (hubla tx `b1339f56…`); 904826 = `6b5cdf2a-96fe-4fa5-b871-5574a6d41f62` (hubla tx `a272482d…`, `installment_number` 2). Ambos com `smartInstallment.cycleId` `08feef46-3c15-4957-b0f2-1bf47efcfb6c`.
- Origem: trigger `trg_hubla_to_ar` → `ar_create_from_hubla()`; ramo R001/R009 não consulta `installment_number` nem ciclo. Guarda proposta (3.4): retornar cedo quando `installment_number > 1` e existir título do mesmo `cycleId` (fallback: mesmo e-mail + product_code com cobrança anterior do mesmo `subscriptionId`).
- Colunas novas: `duplicado_de_titulo_id uuid references ar_titulos(id)`, `duplicado_em`, `duplicado_por`, `duplicado_motivo`, `status_antes_duplicado`. RPCs `ar_marcar_duplicado` / `ar_desfazer_duplicado` (checam `can_manage_ar`), RPC de leitura `ar_titulos_repetidos` (invoker, respeita RLS).
- Esteira: `KanbanCobranca.tsx` usa `useArTitulos({status:'todos'})` com `.limit(500)` em `useAReceber.ts`; novo hook dedicado, sem alterar `useArTitulos` (usado pela listagem). Lógica de busca/colunas extraída para `src/lib` para teste.
- Não tocados: funções de webhook (Hubla/Kiwify/MCFPay), Jornada pública, consulta por CPF, distribuição automática.
