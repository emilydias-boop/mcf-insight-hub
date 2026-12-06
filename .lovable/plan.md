# Sprint 3 — Responsável do cartão filtrado pela BU da pipeline

## 1. Como o app define a BU hoje (dados reais)

Pipeline → BU: tabela `bu_origin_mapping` (por pipeline ou por grupo de pipelines).

| BU | Pipeline / grupo mapeado | Cartões |
|---|---|---|
| pos_venda | Relacionamento - Pós venda (grupo BU - PÓS VENDA) | 1.567 |
| credito | PIPELINE CRÉDITO IMOBILIÁRIO, grupos BU - CRÉDITO IMOBILIÁRIO e BU - MCF CAPITAL | 1.394 |
| incorporador | PIPELINE INSIDE SALES, PILOTO ANAMNESE / INDICAÇÃO | 31.564 |
| consorcio | Efeito Alavanca + Clube, Cobrança Consorcio, grupo BU - LEILÃO | ~11.4 mil |
| leilao | Efeito Alavanca + Clube, grupo BU - LEILÃO (os mesmos do consórcio) | ~11.4 mil |
| solar | PIPELINE MCF SOLAR (grupo BU - War Room) | 1.597 |

Pipelines sem BU: 562 (a maioria listas antigas da Clint sem cartões). As que têm cartões: 00 - GERENTES DE RELACIONAMENTO (3.335), PIPELINE - INSIDE SALES - VIVER DE ALUGUEL (2.475), PIPE LINE - INSIDE SALES (36), Abandono de carrinho (13), Twilio – Teste (2) e 7 pipelines com 1 cartão (01 - MCF PROJETOS, 02/04/09 - MCF Crédito, etc.).
"Efeito Alavanca + Clube" e "BU - LEILÃO" pertencem a duas BUs (consorcio e leilao); nesse caso entram as pessoas das duas.

Funcionário → BU: `profiles.squad` (lista; uma pessoa pode estar em várias BUs). Ativos por BU (contando quem está em várias):
incorporador 28 · consorcio 18 · pos_venda 8 · credito 7 · solar 4 · marketing 3 · outro 2 · comercial 1 · projetos 1 · leilao 1 · a010/inside sales produto 1.
Sem BU: 12 ativos (10 sem squad, com papéis admin/manager/sdr/viewer, e 2 com squad vazio, admin/financeiro).

Pós-Venda hoje: donos de cartão são William Rangel (439), Rebeca (415), Kalyanne (370), Vitor (302), Karen (39) e Raquel Peclat (1, BU Crédito). Os 4 primeiros estão em `pos_venda_gerente_contato`; a Karen não está.
Crédito (squad credito): Fabio Motta (coordenador), Raquel Peclat, João Pedro, Matheus William, Karen, Fabio Damião (admin).

## 2. Onde se escolhe ou troca o responsável

| Lugar | Hoje | Recebe filtro? |
|---|---|---|
| Trocar responsável no cartão (OwnerChangeDialog) | todos os SDR/Closer ativos — por isso GRs nem aparecem | Sim |
| Novo negócio / editar (DealFormDialog) | SDR/Closer | Sim |
| Transferência em massa (BulkTransferDialog) | lista geral | Sim |
| Distribuir entre SDRs em massa (BulkDistributeSdrsDialog) | perfis | Sim |
| Mover de pipeline em massa (BulkMovePipelineDialog) | perfis | Sim, pela BU da pipeline de destino |
| Importar negócios (ImportarNegocios) | perfis | Sim, pela pipeline escolhida |
| Duplicar para Inside (DuplicateToInsideDialog) | sdr/closer/admin/manager | Sim, BU Incorporador |
| Filtro "responsável" do quadro (DealFilters) | só filtro, não troca | Não |
| Configuração da roleta (LeadDistributionConfig) | SDR/Closer | Sim, pela pipeline configurada |
| Distribuição automática Pós-Venda (pos_venda_distribuicao), webhooks, Importar HARVEY, harvey-gerente-sync, crm-externo-encaminhamento, pos-venda-anamnese, Hubla/Kiwify/MCFPay | servidor | Não mexo |

## 3. Regras de borda

- Pipeline sem BU (inclusive 00 - GERENTES DE RELACIONAMENTO e INSIDE SALES - VIVER DE ALUGUEL): mostra todos, como hoje.
- Pipeline com duas BUs: une as pessoas das duas.
- Dono atual de outra BU: aparece como valor atual, com aviso "fora da BU", mas não entre as opções.
- Admin: vê todos, com aviso "Você está vendo pessoas de outras BUs"; as pessoas da BU vêm primeiro.
- Pós-Venda: a lista tem os 4 gerentes de `pos_venda_gerente_contato` (William, Rebeca, Kalyanne, Vitor) e a Karen, com o rótulo "Onboarding / agendadora". Ela recebe o cliente no onboarding e depois o cartão passa para o gerente. Na Visão 360 nada muda: ela continua sem contar como gerente de contas.
- Critério da agendadora, sem nome fixo no código: perfil ativo com squad pos_venda e papel gerente_relacionamento que não está em `pos_venda_gerente_contato`. Hoje só a Karen atende a esse critério. A mesma regra vale para quem entrar nessa função no futuro.
- Crédito: pessoas com squad credito (a Karen aparece aqui, porque também é do Crédito).
- Demais BUs: pessoas ativas com aquele squad. Os SDR/Closer de hoje continuam aparecendo, desde que sejam da BU.
- Pessoas sem BU (12): só aparecem para admin ou em pipeline sem BU. Proponho dar a BU certa a elas antes no RH/Usuários.

## 4. Validação no banco

Proposta: uma validação leve que bloqueia só quando todas estas condições valem ao mesmo tempo: a troca é feita por um usuário logado na tela, sem service role; o usuário não é admin; a pipeline tem BU; o novo dono não é da BU. Webhooks, Edge Functions e a distribuição do Pós-Venda rodam pela service role ou dentro de gatilhos do servidor, então ficam de fora.

Risco: a distribuição em massa e a roleta de outras BUs são chamadas por usuários logados que não são admin (coordenador). Se a roleta tiver alguém de fora da BU, o lote falharia. Por isso o plano é:
1. Agora (aprovado): filtro só na tela, e o gatilho em modo "registrar". Ele grava cada troca fora da BU numa tabela de auditoria nova, sem bloquear.
2. Depois de uma semana sem registros inesperados, ligar o bloqueio com sua aprovação.

## 5. Testes

- Pós-Venda, cartão do Joab: a lista mostra os 4 gerentes e a Karen, com o rótulo "Onboarding / agendadora"; a rastreabilidade não a conta como gerente; trocar para outro gerente atualiza a rastreabilidade da Visão 360.
- Cartão da BU Crédito (PIPELINE CRÉDITO IMOBILIÁRIO): só o time de crédito.
- Cartão do Inside Sales (Incorporador): só a BU Incorporador; dono antigo de outra BU aparece como atual com aviso.
- Admin: vê todos, com o aviso.
- Transferência em massa e importação com uma pipeline de cada BU.
- No banco: troca pela service role (webhook) passa sem registro; troca de não admin para fora da BU fica registrada na auditoria.

## Impacto futuro ("Cliente 360 - Consulta")

Não atrapalha: o ajuste só limita a escolha de responsável, não quem lê a Visão 360. Quando todos tiverem acesso de leitura, a troca de responsável continua restrita a quem já pode editar o cartão.

## Detalhes técnicos

- Novo hook `useBuOwnerOptions(originId)`: resolve a BU por origin → group em `bu_origin_mapping`, busca perfis ativos com `squad && bus`. No Pós-Venda: gerentes = interseção com `pos_venda_gerente_contato`; agendadora = squad pos_venda + gerente_relacionamento fora dessa tabela (papel `onboarding`). Admin recebe todos com `foraDaBu=true`. Função SQL invoker `crm_bus_da_origem(origin_id)` para uma resolução única.
- Os diálogos listados no item 2 passam a usar o hook, que recebe a origin do cartão ou do destino.
- Migração aditiva: tabela `crm_owner_fora_bu_log` (deal, origem, antigo, novo, autor, quando), com RLS de leitura para gestão e grants; gatilho AFTER UPDATE OF owner_profile_id em crm_deals que nunca lança erro (EXCEPTION → ignora) e ignora a service role.
- Regra no AGENTS.md: as opções de responsável vêm de `useBuOwnerOptions`; o Pós-Venda usa `pos_venda_gerente_contato` mais a agendadora derivada por dados.
- Sem alterar a Jornada pública, a consulta por CPF nem os webhooks.
