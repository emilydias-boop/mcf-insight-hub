# Painel do CEO — redesenho por BU (levantamento e plano)

Nada foi alterado. Implementar só depois que a repaginação for aprovada e juntada ao main. O "Painel do Gestor" pedido é o Painel do CEO existente, que será evoluído.

## 1. Painel do CEO hoje

- Rota /ceo, src/pages/diretoria/PainelCEO.tsx. Acesso só admin, confirmado em três camadas: menu, rota e a própria leitura ceo_painel() no banco.
- Sem filtros: mostra sempre o mês corrente até hoje, comparado aos mesmos dias do mês anterior, e uma série de 6 meses.
- Fonte única: resumo gravado em ceo_painel_snapshots por rotina (de hora em hora o mês atual; 06:30 a série). Cada recálculo leva de 6 a 10 s, por isso não serve para filtro ao vivo. Metas em ceo_metas (9 metas).
- Conteúdo: "O que pede atenção agora" e 7 seções: 1 Dinheiro, 2 Vendas, 3 A máquina se paga?, 4 Topo do funil e mídia, 5 Unidades de negócio, 6 Time, 7 Riscos e confiabilidade.

### Mantido, aproveitado e substituído

| Parte atual | Destino |
|---|---|
| Alertas, 1 Dinheiro, 3 A máquina se paga, 7 Riscos | Mantidos como estão na aba Resumo (visão da empresa, não de uma BU) |
| 2 Vendas e 4 Topo do funil e mídia | Mantidos no Resumo; os mesmos números (parcerias, contratos, mídia Meta, leads) alimentam a aba Incorporador com filtro e drill down |
| 5 Unidades de negócio (Consórcio, War Room, Pós-venda) | Substituída pelas abas Consórcio e Pós-Venda; no Resumo fica um card por BU que leva à aba. War Room continua só no Resumo |
| 6 Time | Mantida no Resumo; os rankings por pessoa das abas a complementam |
| ceo_painel_snapshots, ceo_metas e as duas rotinas | Aproveitados sem mudança; metas viram linha de referência nos cards das abas |
| Foto diária de selos de crédito | Aproveitada na aba Crédito |

### Como migrar sem perder nada

- Opção 1 (recomendada): aba "Resumo" como primeira aba, com a tela atual inteira e intacta (mesmo resumo horário, sem filtro), e as abas Incorporador 50K, Consórcio, Pós-Venda e Crédito ao lado, com filtros, turnos e drill down. Nada que a Diretoria usa some, e os números do Resumo servem de conferência das abas.
- Opção 2: desmontar as 7 seções e espalhar pelas abas. Perde a leitura única da empresa (dinheiro, riscos) e obriga a recalcular ao vivo o que hoje leva 6–10 s. Não recomendo.
- Filtros valem só nas abas por BU; o Resumo deixa claro que é "mês até hoje".

## 2. Regras gerais

- Filtros de dia, mês, ano e intervalo na URL, comuns a todos os cards; clicar em card, turno ou pessoa filtra os demais.
- Turnos (America/Sao_Paulo): Manhã 06:00–11:59, Tarde 12:00–17:59, Noite 18:00–23:59. 00:00–05:59 aparece como "Madrugada" para o total fechar.
- Timestamp que define o turno de cada evento:

| Evento | Incorporador / Consórcio / Crédito (agenda) | Pós-Venda |
|---|---|---|
| Agendada | meeting_slot_attendees.booked_at (ato de agendar) | pos_venda_reunioes.created_at |
| Realizada / No-show | meeting_slots.scheduled_at (hora da reunião) | pos_venda_reunioes.inicio |
| Reagendamento | attendee_movement_logs.created_at | deal_activities (pos_venda_reuniao_reagendada).created_at |
| Venda | contrato: contract_paid_at; consórcio: consorcio_proposals.aceite_at | viabilidade concluída: hora da mudança de etapa |

- Drill down: card → ranking por pessoa → registros (negócio, Visão 360 ou OS).

## 3. Incorporador 50K

| Métrica | Fonte e data do filtro | Situação |
|---|---|---|
| Leads que entraram na pipeline | crm_deals.created_at nas origens da BU (bu_origin_mapping) | Existe. Só entradas novas |
| Investimento em ads | ads_insights_daily.spend por date; BU por ads_account_bu + ads_campaign_bu_regras (função ads_bu_do_gasto) | Existe: Meta, de 01/12/2025 a hoje, 5 contas Incorporador e 1 Consórcio. Só Meta; Google Ads não é sincronizado |
| Contratos vendidos menos reembolsos | A000 em hubla_transactions (sale_date) + contract_paid_at / refunded_at do participante | Existe. |
| Venda total dos produtos | hubla_transactions por código no início do nome, sale_date, abatendo sale_status = refunded | Existe; mesma regra do faturamento atual |
| Agendada, realizada, no-show, contrato (por turno) | meeting_slot_attendees + meeting_slots (R1), BU pelo closer | Confiável: desde setembro, 0 linhas sem booked_at e 1 sem booked_by |
| Reagendamento | attendee_movement_logs (same_day_reschedule 2.058, no_show_reschedule 192) e is_reschedule | Existe. Troca de closer (453) não conta |
| Rankings | booked_by (agendou), closer do slot (vendeu), moved_by (reagendou) | Existe |

Códigos de produto encontrados nas vendas (nome → quantidade):
- Na sua lista e existentes: A001 (2.143, mais as variações "A001 -#B" 16 e "A001 Oportunidade" 3), A003 (372), A005 "MCF P2" (1.070), A006 "Renovação Parceiro" (1.268), A009 (1.603, mais "A009 - Renovação Parceiro" 13), R001 (46), R005 (6), R009 (14).
- Sem nenhuma venda até hoje: R003 (fica na lista).
- Fora da sua lista e existentes: A002 Incorporador Básico (51, última em fev/2026), A004 Anticrise Básico (204) e "A004 Incorporador Start" (1), A007 Imersão Sócios (14), A008 The Club (69), R013 Renovação Growth (3). 
- O cadastro de produtos não tem A005, A006 nem os R00x; a tela usaria lista própria de códigos.

## 4. Consórcio

| Métrica | Fonte e data do filtro | Situação |
|---|---|---|
| Total vendido em cartas | consortium_cards.valor_credito por data_contratacao, sem canceladas/revertidas | Existe. data_contratacao é só data: turno vem de consorcio_proposals.aceite_at |
| Clientes que compraram carta | distintos por CPF/CNPJ em consortium_cards | Existe |
| Encaminhamentos Pós-Venda → Consórcio | deal_activities tipo encaminhamento_bu (bu = consorcio), com user_id = GR e negócio de destino | Existe desde 09/11/2026: 114 encaminhamentos, 89 clientes |
| Vendido por esse caminho | propostas aceitas no negócio de destino | Existe: hoje 16 aceitas, R$ 15,53 mi. |
| Adimplentes x inadimplentes | parcelas do cliente vencidas e não pagas (mesma regra da fila de cobrança) | Existe, mas é foto de hoje, não histórico. Para "como estava no mês X" seria preciso foto diária nova |
| Operacional por turno | mesma agenda R1 do Incorporador, closers da BU Consórcio; venda = proposta aceita | Existe |
| Quem mais agendou: SDR x Pós-Venda | booked_by; negócio com data_source = pos_venda_encaminhamento ou atividade de encaminhamento → mostra o GR | Existe |

## 5. Pós-Venda

| Métrica | Fonte | Situação |
|---|---|---|
| Vendas Incorporador x Novos licenciados | vendas A00x/R00x (hubla_transactions) x entradas (deal_activities pos_venda_entrada, crm_cliente_timeline entrada_venda/nova_compra) | Existe. Quem já tinha card só ganha "nova compra" e não volta à etapa: comparativo em 3 colunas (entrou, já era cliente, não entrou). Há 13 falhas de entrada registradas |
| Saldo da fila | crm_deals na etapa Novos licenciados, idade por stage_moved_at | Existe: hoje 7 na etapa, o mais antigo desde 19/11. Backlog (1.169) fica separado |
| SLA 120h | início: entrada na etapa; fim: primeira nota de contato ou primeira reunião agendada | Calculável sem dado novo |
| Operacional por turno | pos_venda_reunioes (agendada 155, realizada 372, no-show 58, cancelada 67) | Existe |
| Reagendamento | atividade pos_venda_reuniao_reagendada (40) | Existe |
| Viabilidade concluída e encaminhamento a Crédito | mudança para a etapa Viabilidade Concluída; encaminhamento_bu (bu = credito) | Existe, mas só 2 encaminhamentos a Crédito registrados |

Como contar as 120h, exemplo venda quinta 15h:

| Opção | Início | Vence | Compra de sábado 10h vence |
|---|---|---|---|
| B (escolhida). Horas úteis seg–sex desde a entrada | quinta 15h | quinta seguinte 15h | segunda da outra semana 00h |

Alertas: amarelo com 24h restantes, vermelho vencido.

## 6. Crédito Imobiliário

| Métrica | Fonte | Situação |
|---|---|---|
| Clientes que entraram na pipeline | crm_deals.created_at na origem de Crédito (163 desde 02/10) → decidido: harvey_credito_os.criado_em_harvey | Existe |
| Crédito solicitado + OSs | harvey_credito_os.valor_solicitado, status, responsável; filtro por criado_em_harvey | Existe (1.319 OS) |
| Operacional | agenda da BU Crédito | Quase sem dado: 3 reuniões desde setembro |
| OS por prioridade com SLA 72h | status atual + evento "Status alterado para: …" (harvey_credito_eventos.ocorrido_em) | Parcial, ver abaixo |

Correspondência dos três status:
- Ajuste necessário nos documentos = revisao_solicitada: 44 OS, 25 com hora de entrada.
- Em análise pela MCF = em_analise: 168 OS, só 7 com evento de mudança; 157 sem.
- Enviado ao banco para análise = docs_aprovados: 107 OS, 101 com hora de entrada.

Quando não há evento, a entrada seria estimada pelo evento "Enviado para análise" do cliente ou por atualizado_em_harvey, marcada na tela como "estimada". Definitivo só se o HARVEY enviar essa data.

## 7. Definições hoje

- Agenda (Incorporador, Consórcio, Crédito): no-show = participante com status no_show; reagendamento = registro same_day_reschedule ou no_show_reschedule em attendee_movement_logs.
- Pós-Venda: no-show = pos_venda_reunioes.status no_show; reagendamento = atividade pos_venda_reuniao_reagendada.

## 8. Permissões

Não existe papel "Diretoria": rota e RPCs só para admin, com checagem no banco.

## 9. Desempenho

Uma leitura agregada nova por BU (início, fim, turno, pessoa) e uma de detalhe paginada (50 linhas) por card; nada calculado no navegador. O resumo horário atual segue servindo só a aba Resumo. Se alguma leitura nova passar de ~2 s em período anual, gravar resumo diário por rotina.

## 10. Etapas de implementação

Restrições: migrations só aditivas; ceo_painel e suas rotinas sem alteração; nada em webhooks ou funções de integração, Jornada pública, consulta por CPF ou distribuição automática; testes só com ROLLBACK; sem publicar.

1. Validar por consulta os pontos parciais (entrada em status de OS, regra de adimplência).
2. Mover a tela atual, sem mudar conteúdo, para a aba Resumo dentro de /ceo.
3. Migration aditiva com as leituras por BU, só admin, e a foto diária de adimplência.
4. Abas por BU com filtros e turnos; depois drill down por pessoa e registro.
5. SLAs do Pós-Venda e das OS, com selos de vencimento.
6. Trocar a seção 5 do Resumo pelos cards que levam às abas.
7. Testes das regras (turno, SLA, reembolso) e conferência das abas contra o Resumo e a Visão Diária.

## 11. Decisões registradas (Thobson, 08/12/2026)

1. Evoluir o Painel do CEO existente (/ceo) com abas por BU; aba Resumo preserva a tela atual (recomendação, a confirmar).
2. Turnos: Manhã 06–11:59, Tarde 12–17:59, Noite 18–23:59, Madrugada 00–05:59 (America/Sao_Paulo).
3. Leads: só entradas novas; recompra e replicados contados à parte no drill down.
4. Reembolso abatido pela data da venda original.
5. Produtos: A001 (+ variações), A002, A003, A004 (+ "A004 Incorporador Start"), A005, A006, A007, A008, A009 (+ variação), R001, R003, R005 (recorrência do A003), R009. R013 não entra.
6. Adimplência: situação atual + foto diária a partir da implementação.
7. Pós-Venda → Crédito: contar toda Viabilidade Concluída; à parte, quantas usaram o botão Encaminhar.
8. SLA 120h: opção B (horas úteis seg–sex desde a entrada na etapa); amarelo com 24h restantes, vermelho vencido.
9. Entrada em Crédito = OS aberta no HARVEY (criado_em_harvey).
10. SLA 72h das OS: hora estimada, marcada "estimada", quando faltar evento; pedido da data de entrada por status fica para outra etapa, no projeto HARVEY.
11. Acesso só admin, checado no banco.

## Detalhes técnicos

- BU da reunião: closers.bu via meeting_slots.closer_id; SDR conforme sdr_squad_history na data.
- RPCs: SECURITY INVOKER em public com núcleo em esquema privado, REVOKE de PUBLIC/anon, checagem has_role admin.
- Não verificado: comparativo venda a venda Incorporador x Novos licenciados e tempo das consultas em período anual.
