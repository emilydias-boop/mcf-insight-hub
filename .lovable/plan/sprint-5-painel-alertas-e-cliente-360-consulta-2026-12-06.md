# Sprint 5 — Painel, alertas e "Cliente 360 - Consulta"

Regra permanente: nada muda no funcionamento atual. Jornada pública, consulta por CPF, webhooks e distribuição automática ficam como estão. Só migrações aditivas. Nada publicado.

## 1. O que já existe e será reaproveitado
- Dados: harvey_credito_os/eventos, harvey_preanalises, harvey_holding_aportes, harvey_cliente_cadastro, gerente_historico (280 linhas), cliente_gerente_onboarding (fases f3–f8, gerente "desde", 1º contato), cliente_selo e índice (pesos em cliente_indice_pesos), cliente_cartas (cartas e canceladas), renovacao_oportunidades_lista (tela Oportunidades de Renovação).
- Telas: Visão 360 (/clientes/:id/360), Crédito 360 (/credito/360, guard de CRM ou BU Crédito), monitor de integração (só admin), Renovações (/financeiro/renovacoes).
- Não existe hoje uma tabela "gerente_primeiro_contato". O 1º contato é calculado na leitura, dentro de cliente_gerente_onboarding. O painel vai reaproveitar esse cálculo, sem criar dados novos.

## 2. Painel (aba "Painel" dentro de Crédito 360). Números reais de hoje
Funil reverso, por cliente:

| Etapa | Hoje | Observação |
|---|---|---|
| Compra de entrada A001/A003/A009 | calculado na execução, por período | mesma regra da dica (primeira compra sem reembolso) |
| Cartão no Pós-Venda / onboarding f3–f8 | 1.527 cartões ativos com gerente | fases pela jornada calculada |
| Gerente atribuído com data confiável | ~227–280 | antes de 12/11 fica "sem dado" |
| 1º contato do gerente | só os cartões com registro (~162 confiáveis) | os demais ficam "sem dado", nunca zero |
| Pré-análise (sem simulação) | 141 clientes | — |
| OS aberta | 679 clientes | — |
| OS aprovada ou contrato assinado | 119 clientes | — |
| Contrato assinado | 10 clientes | — |
| Aporte válido na holding | 40 clientes | — |
| Carta de consórcio ativa | 434 imóvel + 166 veículo | — |

Por analista (OS / aprovadas+contrato / rejeitadas+desistência):
- Stephany 399 / 13 / 35
- Juliana 229 / 22 / 16
- Vinicius 199 / 83 / 26
- Marceline 181 / 7 / 109
- sem analista 166 / 2 / 1
- Nathaly 69 / 1 / 1
- Felippe 35 / 3 / 3
- demais abaixo de 15 OS

Também por analista: taxa de aprovação, tempo médio entre status (pelos eventos de histórico) e total de trocas. O tempo entre status fica "sem dado" quando a OS não tem eventos.

Por gerente de contas:
- clientes;
- tempo médio até o 1º contato, só com base em datas confiáveis, com o tamanho da amostra ao lado ("n = …");
- % com pré-análise, % com OS e % com investimento.

Selo: 42 A+ / 597 A / 72 B / 830 C / 170 D (classificação da Sprint 3, em 1.711 contatos), mais o índice médio. Vou recalcular na execução.

Filtros: período (pela data da compra de entrada), produto de entrada, gerente e analista. Cada número tem uma dica explicando a fonte e o que está "sem dado".

## 3. Alertas (só lista na tela, nenhum envio)
Cada alerta tem link para a Visão 360 e mostra o responsável. Quantidades de hoje:

| Alerta | Regra proposta | Hoje |
|---|---|---|
| Cadastro HARVEY vence em até 30 dias | data_fim ativa ≤ 30 dias; link para Renovações | 18 |
| Cadastro expirado ou inativo | situação calculada | 209 expirados + 5 inativos |
| Pré-análise vencida ou vencendo em 15 dias, sem OS | sem simulação | 27 clientes (42 pré-análises); 2 já vencidas |
| OS parada no mesmo status | X por status (abaixo), contado do último evento | ver abaixo |
| Pós-Venda sem 1º contato do gerente | X = 3 dias úteis, só cartões com "gerente desde" confiável | a medir; hoje 1.329 dos 1.527 não têm atividade do dono, quase todos da carteira antiga (sem histórico). Por isso o alerta só considera atribuições a partir de 12/11. |
| Aporte em andamento | aguardando assinatura ou pagamento há mais de 7 dias | 9 (todos com mais de 15 dias) |
| Carta cancelada | oportunidade de reativação | 139 cartas (134 imóvel, 5 veículo) |

X proposto para OS parada, com as quantidades de hoje paradas há mais de 7 / 15 / 30 dias:
- ficha_pendente: 7 dias. Hoje 209 / 206 / 198.
- documentos_pendentes: 7 dias. Hoje 427 / 411 / 371.
- revisao_solicitada: 5 dias. Hoje 42 / 37 / 30.
- em_analise: 10 dias. Hoje 149 / 136 / 109.
- docs_aprovados: 10 dias. Hoje 105 / 99 / 90.
- aprovado (sem contrato): 15 dias. Hoje 120 / 120 / 118.
- Status finais (contrato_assinado, rejeitado, desistencia) não geram alerta.

Os números são altos porque a carga inicial trouxe OS antigas. Proposta: a lista já abre com o filtro "parada há até 90 dias" e um contador separado para as mais antigas. Os X ficam numa tabela editável por admin.

## 4. "Cliente 360 - Consulta"
- Item de menu em todas as BUs, para qualquer usuário logado e ativo. Rota /cliente-360/consulta, com busca por nome, CPF, e-mail ou telefone, que leva à Visão 360.
- Ações que existem hoje na Visão 360 e quem poderá fazer:

| Ação | Hoje | Proposta |
|---|---|---|
| Criar oportunidade de renovação (encaminhar BU) | quem vê a tela | admin, manager, coordenador, financeiro |
| Abrir o cartão no CRM (link) | quem vê | quem já tem acesso ao CRM daquele cartão |
| Vincular, criar contato ou ignorar pendência | monitor (admin) | continua só no monitor |
| Trocar gerente / dono | no cartão do CRM, não na Visão 360 | sem mudança |
| Pesos do índice | só admin, no banco | só admin |

- Leitura aberta. _c360_pode_ver continua igual para a visão completa. Para quem não passa nele, uma nova função de leitura "resumida" devolve só os campos permitidos, sem mexer nas funções atuais.

Campos sensíveis e proposta (o usuário decide):

| Campo | Completo (gestão, Crédito, GR, dono do cartão) | Consulta (demais usuários) |
|---|---|---|
| Nome, selo, etiqueta de cadastro, gerente, analista | sim | sim |
| CPF | completo | mascarado (***.456.789-**) |
| E-mail e telefone | completos | parcialmente mascarados |
| Compras (códigos e datas) | sim | sim, sem valores |
| Valores pagos, parcelas, atrasos, adimplência | sim | não: só "em dia / com atraso" |
| Cartas de consórcio e aportes (valores) | sim | só tipo e situação, sem valores |
| OS e pré-análise (score, renda, valor aprovado, motivos, eventos) | sim | só número da OS e status; pré-análise como "tem / não tem" |
| Índice e fatores | sim | só a nota final |
| Linha do tempo de notas e atividades | sim | só os marcos (sem texto das notas) |
| Documentos | sim | não |

- Auditoria: nova tabela c360_consultas (quem, contato, quando, modo completo/resumido), gravada pela própria função de leitura. Visível só para admin.
- Crédito 360, monitor e painel continuam com os guards atuais.

## 5. Ajuda
Página /cliente-360/ajuda (link no menu e na Visão 360), com texto curto sobre o selo, o índice, cada alerta e a consulta.

## 6. Menu e rotas
- AppSidebar: "Cliente 360 - Consulta" em todas as BUs.
- Crédito 360: abas "Clientes", "Painel" e "Alertas".
- Novas rotas: /cliente-360/consulta, /cliente-360/ajuda, /credito/360?aba=painel e ?aba=alertas.
- Nenhuma rota atual muda.

## 7. Testes, sem gravar dados reais
- Funções testadas em transação desfeita, simulando os quatro perfis: admin, manager, usuário da BU Crédito e SDR de outra BU. Conferir em cada um se a resposta vem completa ou resumida, as máscaras e o registro na auditoria (desfeito no fim).
- Painel e alertas conferidos contra as consultas deste plano.
- Navegador: menu e busca com dados fictícios. Build e verificação de tipos a cada mudança.
- Confirmar que Crédito 360, monitor e Renovações recusam o usuário comum, como hoje.

## Detalhes técnicos
- Migração aditiva:
  - c360_consultas;
  - alerta_os_parada_config (status, dias);
  - RPCs invoker com núcleo em hc_private: credito_painel(filtros), credito_alertas(filtros), cliente_360_busca(q) e cliente_360_resumo(id). A busca devolve dados mascarados para quem não tem a visão completa.
- Cliente360.tsx: quando a função completa recusa o acesso, usa o resumo e esconde as abas e ações não permitidas.
- O registro de consulta é tolerante a falhas: se não gravar, a tela abre mesmo assim.

## Decisões finais do usuário (substituem os itens correspondentes acima)

1. Leitura completa para todos
- Todo usuário logado e ativo vê a Visão 360 inteira, sem máscara e sem resumo. A função "resumo" e as máscaras estão descartadas.
- A Visão 360 passa a usar uma checagem nova, c360_pode_ler: usuário ativo OU _c360_pode_ver. _c360_pode_ver fica intacta para as outras telas e funções que já a usam.
- Edição: toda ação fica escondida na tela e bloqueada no banco para quem não tem permissão.
- Continuam restritos como hoje: Crédito 360, monitor, painel e alertas.
- Auditoria: tabela c360_consultas, tolerante a falhas.

2. OS parada: como proposto. A lista mostra as OS paradas há até 90 dias, com um contador separado para as mais antigas. Os prazos por status ficam editáveis pelo admin.

3. Criar oportunidade de renovação: admin, manager, coordenador, financeiro e gerente_relacionamento. Para os demais, o botão fica escondido e o banco recusa a ação (checagem na função de criação usada pela Visão 360; o pos_venda_encaminhar_bu original não muda).

4. Pós-Venda sem 1º contato: o prazo é de 2 dias úteis após a atribuição, só para atribuições confiáveis (a partir de 12/11). Uma reunião em pos_venda_reunioes, não cancelada, conta como contato. Hoje, em 228 cartões com gerente atribuído desde 12/11:
- 114 já têm contato registrado pelo gerente: sem alerta.
- 51 têm reunião futura: aviso informativo "reunião marcada para dd/mm".
- 55 têm reunião realizada: sem alerta.
- 5 tiveram reunião no passado sem registro de realização: aparecem como pendência.
- 2 não têm contato nem reunião depois do prazo: alerta "sem 1º contato".
- 1 ainda está dentro do prazo.
Nesta prévia o prazo foi contado em dias corridos. Na execução será em dias úteis de São Paulo.
