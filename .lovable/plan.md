# Painel do Gestor (Diretoria) — levantamento e plano

Somente leitura até aqui: nada foi alterado. Implementação só depois da repaginação, já no visual do Cliente 360.

## 1. Tela atual

Não existe hoje nenhuma aba chamada "Painel do Gestor" (o único texto igual é da Academia, /academia/equipe, sem relação). O que existe de parecido:

| Tela | Rota | Arquivo | Quem acessa | O que tem |
|---|---|---|---|---|
| Aba "Painel" do Crédito 360 | /credito/360?aba=painel | src/pages/Credito360.tsx, src/components/cliente360/CreditoPainel.tsx | CRM ou BU Crédito | Funil de crédito, por gerente e por analista (RPC credito_painel) |
| Painel do CEO | /ceo | src/pages/diretoria/PainelCEO.tsx | só admin | Snapshot horário (ceo_painel), sem filtro de dia, turno ou drill down |
| Visão Diária | /diretoria/visao-diaria | src/pages/diretoria/VisaoDiaria.tsx | admin, manager, coordenador | Funil por BU em intervalo (visao_diaria_bus) |

Proposta: tela nova /diretoria/painel-gestor, com abas Incorporador 50K, Consórcio, Pós-Venda e Crédito Imobiliário, sem mexer nas três acima. Se "Painel do Gestor" era a aba Painel do Crédito 360, ela passa a ser a aba Crédito da tela nova (decisão 1).

## 2. Regras gerais

- Filtros: dia, mês, ano e intervalo, na URL; todos os cards leem o mesmo filtro. Clicar num card, turno ou pessoa vira filtro dos demais.
- Turnos (America/Sao_Paulo): Manhã 06:00–11:59, Tarde 12:00–17:59, Noite 18:00–23:59. Eventos 00:00–05:59 aparecem como "Madrugada/fora de turno" para o total fechar (decisão 2).
- Timestamp que define o turno de cada evento:

| Evento | Incorporador / Consórcio / Crédito (agenda) | Pós-Venda |
|---|---|---|
| Agendada | meeting_slot_attendees.booked_at (ato de agendar) | pos_venda_reunioes.created_at |
| Realizada / No-show | meeting_slots.scheduled_at (hora da reunião) | pos_venda_reunioes.inicio |
| Reagendamento | attendee_movement_logs.created_at | deal_activities (pos_venda_reuniao_reagendada).created_at |
| Venda | contrato: contract_paid_at; consórcio: consorcio_proposals.aceite_at | viabilidade concluída: hora da mudança de etapa |

- Drill down em 3 níveis: card → ranking por pessoa → lista de registros, cada linha abrindo o negócio, a Visão 360 ou a OS.

## 3. Incorporador 50K

| Métrica | Fonte e data do filtro | Situação |
|---|---|---|
| Leads que entraram na pipeline | crm_deals.created_at nas origens da BU (bu_origin_mapping) | Existe. Definir se conta recompra/replicados (decisão 3) |
| Investimento em ads | ads_insights_daily.spend por date; BU por ads_account_bu + ads_campaign_bu_regras (função ads_bu_do_gasto) | Existe: Meta, de 01/12/2025 a hoje, 5 contas Incorporador e 1 Consórcio. Só Meta; Google Ads não é sincronizado |
| Contratos vendidos menos reembolsos | A000 em hubla_transactions (sale_date) + contract_paid_at / refunded_at do participante | Existe. Reembolso pode ser contado pela data do reembolso ou abatendo da venda original (decisão 4) |
| Venda total dos produtos | hubla_transactions por código no início do nome, sale_date, abatendo sale_status = refunded | Existe; usar a mesma regra de bruto/líquido do faturamento atual |
| Agendada, realizada, no-show, contrato (por turno) | meeting_slot_attendees + meeting_slots (R1), BU pelo closer | Confiável: desde setembro, 0 linhas sem booked_at e 1 sem booked_by |
| Reagendamento | attendee_movement_logs (same_day_reschedule 2.058, no_show_reschedule 192) e is_reschedule | Existe. "Transferência de closer" (453) não entra como reagendamento |
| Rankings | booked_by (quem agendou), closer do slot (quem vendeu), moved_by (quem reagendou) | Existe; seguir a hierarquia de atribuição de SDR já registrada |

Códigos de produto encontrados nas vendas (nome → quantidade):
- Na sua lista e existentes: A001 (2.143, mais as variações "A001 -#B" 16 e "A001 Oportunidade" 3), A003 (372), A005 "MCF P2" (1.070), A006 "Renovação Parceiro" (1.268), A009 (1.603, mais "A009 - Renovação Parceiro" 13), R001 (46), R005 (6), R009 (14).
- Na sua lista e sem nenhuma venda: R003.
- Fora da sua lista e existentes: A002 Incorporador Básico (51, última em fev/2026), A004 Anticrise Básico (204) e "A004 Incorporador Start" (1), A007 Imersão Sócios (14), A008 The Club (69), R013 Renovação Growth (3). Decisão 5: entram?
- Atenção: "R005 - Anticrise Completo" tem o nome do A003, não do A005. Parece ser a recorrência do A003 cadastrada com outro número.
- O cadastro de produtos (product_configurations) não tem A005, A006 nem os R00x; a tela usaria uma lista própria de códigos.

## 4. Consórcio

| Métrica | Fonte e data do filtro | Situação |
|---|---|---|
| Total vendido em cartas | consortium_cards.valor_credito por data_contratacao, sem canceladas/revertidas | Existe. data_contratacao é só data: turno vem de consorcio_proposals.aceite_at |
| Clientes que compraram carta | distintos por CPF/CNPJ em consortium_cards | Existe |
| Encaminhamentos Pós-Venda → Consórcio | deal_activities tipo encaminhamento_bu (bu = consorcio), com user_id = GR e negócio de destino | Existe desde 09/11/2026: 114 encaminhamentos, 89 clientes |
| Vendido por esse caminho | propostas aceitas no negócio de destino | Existe: hoje 16 aceitas, R$ 15,53 mi. Só enxerga venda registrada como proposta no negócio encaminhado |
| Adimplentes x inadimplentes | parcelas do cliente vencidas e não pagas (mesma regra da fila de cobrança) | Existe, mas é foto de hoje, não histórico. Para "como estava no mês X" seria preciso foto diária nova (decisão 6) |
| Operacional por turno | mesma agenda R1 do Incorporador, closers da BU Consórcio; venda = proposta aceita | Existe |
| Quem mais agendou: SDR x Pós-Venda | booked_by; negócio com data_source = pos_venda_encaminhamento ou atividade de encaminhamento → mostra o GR | Existe |

## 5. Pós-Venda

| Métrica | Fonte | Situação |
|---|---|---|
| Vendas Incorporador x Novos licenciados | vendas A00x/R00x (hubla_transactions) x entradas (deal_activities pos_venda_entrada, crm_cliente_timeline entrada_venda/nova_compra) | Existe. Cliente que já tinha card só ganha "nova compra" e não volta para a etapa: o comparativo mostra 3 colunas (entrou na etapa, já era cliente, não entrou). Há 13 falhas de entrada registradas |
| Saldo da fila | crm_deals na etapa Novos licenciados, idade por stage_moved_at | Existe: hoje 7 na etapa, o mais antigo desde 19/11. Backlog (1.169) fica separado |
| SLA 120h | início: entrada na etapa; fim: primeira nota de contato ou primeira reunião agendada | Calculável sem dado novo |
| Operacional por turno | pos_venda_reunioes (agendada 155, realizada 372, no-show 58, cancelada 67) | Existe |
| Reagendamento | atividade pos_venda_reuniao_reagendada (40) | Existe |
| Viabilidade concluída e encaminhamento a Crédito | mudança para a etapa Viabilidade Concluída; encaminhamento_bu (bu = credito) | Existe, mas só 2 encaminhamentos a Crédito registrados: hoje o card ficaria quase vazio (decisão 7) |

Como contar as 120h, exemplo venda quinta 15h:

| Opção | Início | Vence | Compra de sábado 10h vence |
|---|---|---|---|
| A. Horas corridas desde a entrada na etapa | quinta 15h | terça 15h | quinta 10h |
| B. Horas úteis (seg–sex, 24h por dia) desde a entrada | quinta 15h | quinta seguinte 15h | segunda da outra semana 00h |
| C. Corridas desde a venda | igual à A quando a entrada é automática | | |

Recomendo B: Karen começa segunda e termina terça, então A venceria justo no fim normal do trabalho e geraria alerta toda semana. Alertas: amarelo com 24h restantes, vermelho vencido. A tela mostra as duas contagens lado a lado até você escolher (decisão 8).

## 6. Crédito Imobiliário

| Métrica | Fonte | Situação |
|---|---|---|
| Clientes que entraram na pipeline | crm_deals.created_at na origem de Crédito (163 desde 02/10) ou harvey_credito_os.criado_em_harvey | Existe; escolher qual é "entrar" (decisão 9) |
| Crédito solicitado + OSs | harvey_credito_os.valor_solicitado, status, responsável; filtro por criado_em_harvey | Existe (1.319 OS) |
| Operacional | agenda da BU Crédito | Quase sem dado: 3 reuniões desde setembro. As reuniões de crédito acontecem no HARVEY ou no Pós-Venda |
| OS por prioridade com SLA 72h | status atual + evento "Status alterado para: …" (harvey_credito_eventos.ocorrido_em) | Parcial, ver abaixo |

Correspondência dos três status:
- Ajuste necessário nos documentos = revisao_solicitada: 44 OS, 30 com hora de entrada.
- Em análise pela MCF = em_analise: 168 OS, só 7 com evento de mudança; 157 sem.
- Enviado ao banco para análise = docs_aprovados: 107 OS, 101 com hora de entrada.

Quando não há evento, a entrada seria estimada pelo evento "Enviado para análise" do cliente ou por atualizado_em_harvey, marcada na tela como "estimada". Primeiro passo da implementação: validar esse substituto numa amostra. A correção definitiva depende do HARVEY enviar a data de entrada no status (decisão 10).

## 7. Definições hoje

| BU | No-show | Reagendamento |
|---|---|---|
| Incorporador / Consórcio / Crédito | participante com status no_show (SDR passa por evidência; teto por negócio conforme regra vigente) | registro em attendee_movement_logs do tipo same_day_reschedule ou no_show_reschedule; participante novo nasce com is_reschedule |
| Pós-Venda | pos_venda_reunioes.status = no_show | atividade pos_venda_reuniao_reagendada no negócio |

## 8. Permissões

Não existe papel "Diretoria". Proposta: rota e RPCs só para admin, como o Painel do CEO, com checagem dentro do banco (decisão 11: incluir manager?).

## 9. Desempenho

- Uma RPC agregada por BU (painel_gestor_incorporador, _consorcio, _pos_venda, _credito) recebendo início, fim, turno e pessoa, devolvendo os números prontos.
- Uma RPC de detalhe paginada (50 linhas) por card para o drill down.
- Nada de puxar linhas no navegador. Medir cada RPC antes de liberar; se alguma passar de ~2 s em período anual, usar resumo diário gravado por rotina, como o Painel do CEO.

## 10. Etapas de implementação

1. Validar com consultas (sem gravar) os pontos marcados como parciais: entrada em status de OS e regra de adimplência.
2. Migration aditiva: RPCs de leitura só para admin; nenhuma tabela existente alterada.
3. Tela nova com filtros, turnos e abas, no visual do Cliente 360.
4. Drill down por pessoa e por registro.
5. SLA da fila do Pós-Venda e SLA das OS, com selos de vencimento.
6. Testes das regras (turno, SLA 120h nas duas contagens, abatimento de reembolso) e conferência dos números contra Visão Diária e Painel do CEO.

## 11. Decisões suas

1. Tela nova /diretoria/painel-gestor ou substituir a aba Painel do Crédito 360?
2. Horários dos turnos e tratamento da madrugada.
3. Leads: contar recompra e negócios replicados?
4. Reembolso: pela data do reembolso ou abatendo da venda original?
5. Entram A002, A004, A007, A008 e R013? R003 não existe; R005 é a recorrência do A003?
6. Adimplência: foto de hoje basta ou quer histórico (foto diária nova)?
7. Encaminhamento a Crédito: contar só o botão Encaminhar ou também toda Viabilidade Concluída?
8. SLA 120h: opção A, B ou C.
9. "Entrou na pipeline de Crédito": negócio no CRM ou OS aberta no HARVEY?
10. Pedir ao HARVEY a data de entrada em cada status da OS?
11. Acesso: só admin ou também manager?

## 12. Restrições mantidas

Migrations só aditivas; nada em webhooks ou funções de integração, Jornada pública, consulta por CPF ou distribuição automática; testes só com ROLLBACK; sem publicar.

## Detalhes técnicos

- BU da reunião: closers.bu via meeting_slots.closer_id; SDR conforme sdr_squad_history na data.
- Pós-Venda: origem b05a0000-0000-4000-8000-000000000002; Novos licenciados …0001-…-000000000000; Viabilidade Concluída …000000000003.
- Encaminhamento: deal_activities.metadata {bu, deal_destino_id, cartao_criado}; destino com data_source = pos_venda_encaminhamento e replicated_from_deal_id.
- Ads: ads_bu_do_gasto(account, campaign, name, date) já resolve a BU do gasto.
- RPCs: SECURITY INVOKER em public com núcleo em esquema privado, REVOKE de PUBLIC/anon, checagem has_role admin.
- Não verificado nesta rodada: conferência venda a venda do comparativo Incorporador x Novos licenciados e tempo de resposta das consultas em período anual.
