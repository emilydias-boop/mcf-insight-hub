# Painel do CEO — auditoria dos números (31/12/2026)

Conferência feita em 31/12/2026, 12h37 (São Paulo). Dezembro ainda estava em andamento: os números de dezembro mudam ao longo do dia.
Nada foi alterado nos dados, nas regras de entrada, nos webhooks ou nos cartões. Só mudou a forma como o painel lê e calcula.

## 1. Causas encontradas

1. **A Hubla envia dois registros para cada compra** (a compra e um aviso "newsale"). O Pós-Venda registra os dois. O indicador "Renovações" contava registros, não clientes.
2. **"Renovações" só enxergava o que foi registrado depois de 31/12** (a regra nova). Renovação anexada a um cartão existente antes disso ficava de fora. Por isso os períodos não eram medidos do mesmo jeito.
3. **"Entrou em Novos licenciados: 50" × "Entradas: 112"**: na maioria das vendas novas, quem cria o cartão é o registro repetido. A compra de verdade chegava depois e era lida como "Já era cliente" ou "Não entrou".
4. **"84 vendas com falha na entrada"**: 81 eram o registro repetido tentando criar um cartão que o outro registro tinha acabado de criar. Só 3 vendas ficaram de fato sem cartão ativo.
5. **"Sem gerente" na Fila de Renovações**: são cartões novos, criados pela regra aprovada (item 5: sem gerente identificável fica sem dono, fora do rodízio). Eram 17 quando você olhou e 33 na conferência; todos criados em 31/12. Destes, 30 têm compra anterior de parceria e cartão em outra unidade, mas nenhum cartão no Pós-Venda nem gerente identificado.
6. **Semana**: no banco, as sete semanas (início de segunda a domingo) bateram com a contagem direta. Na tela havia dois defeitos: ao trocar o período, os números do período anterior continuavam visíveis sob o rótulo novo até a consulta terminar; e a tela abria com início na quinta antes de ler o dia salvo (sábado). Além disso, as renovações da semana estavam subcontadas pelo item 2.

## 2. Respostas às quatro perguntas

| Pergunta | Resposta |
|---|---|
| Renovações 236 × 6, fila 101, "Renovação: 101" | Eram três unidades diferentes: 236 = registros de renovação (com repetidos); 101 na fila = cartões na etapa Renovação naquele momento; 101 no card de vendas = compras ligadas a um registro de renovação. Agora: **304 clientes renovaram** em dezembro (316 contando cliente por dia), **310 compras de renovação**, e a fila mostra quem está na etapa agora (127 na conferência). |
| Novembro com 6 é real? | Sim. Pela regra única, novembro tem **6 clientes** (7 compras). Dezembro concentra a campanha de renovação. O percentual deixou de aparecer (seria +4.967%); a tela mostra só a diferença. |
| Entradas 112 × "Entrou: 50" | Agora **113 cartões criados** × **112 compras que criaram cartão**. A diferença de 1 é uma venda paga em novembro e registrada em dezembro. |
| 17 sem gerente e 84 falhas | Ver causas 4 e 5. |

## 3. Definição de cada indicador

Todas as datas são lidas pelo dia em São Paulo (America/Sao_Paulo). "Respeita turno" = o número do card muda com o filtro de turno, pela hora do evento.
Período anterior: a mesma leitura é chamada duas vezes, com as mesmas regras. Dia = 7 dias antes; Semana = mesmos dias da semana anterior; Mês = mesmos dias do mês anterior; Trimestre, Semestre e Ano = mesmo número de dias; Intervalo = mesmo número de dias imediatamente antes.

| Aba | Indicador | O que conta (unidade) | Data usada | Turno | Comparação com o anterior |
|---|---|---|---|---|---|
| Pós-Venda | Vendas do Incorporador 50K (compras pagas) | Compras pagas, 1ª parcela, produtos finais | Data do pagamento | Sim | Mesma regra; base desde o início das vendas |
| Pós-Venda | — grupo Compra de renovação | Compras do produto A006 (ou junto com A006) | Data do pagamento | Sim | Mesma regra |
| Pós-Venda | — grupo Criou cartão em Novos licenciados | Compras que criaram cartão | Data do pagamento | Sim | Mesma regra |
| Pós-Venda | Cartões criados em Novos licenciados | Cartões | Criação do cartão | Sim | Base desde 08/10/2026 |
| Pós-Venda | Clientes que renovaram | Clientes distintos com compra A006 | Registro da compra no Pós-Venda | Sim | Mesma regra; base desde 08/10/2026 |
| Pós-Venda | Fila de Novos licenciados / Fila de Renovações (agora) | Cartões na etapa neste momento | Não usa período | Não | Não tem |
| Pós-Venda | Viabilidade Concluída | Mudanças para a etapa | Data da mudança | Sim | Mesma regra |
| Pós-Venda | Encaminhados a Crédito | Encaminhamentos pelo botão | Data do encaminhamento | Sim | Mesma regra |
| Pós-Venda | Encaminhamentos para o Consórcio | Encaminhamentos (e clientes distintos) | Data do encaminhamento | Sim | Mesma regra |
| Pós-Venda | Cartas fechadas a partir de encaminhamento | Cartas e valor das propostas aceitas depois do encaminhamento | Data do aceite | Sim; sem hora vira "Sem horário" | Mesma regra |
| Todas | Reuniões no período | Reuniões, todas as situações, inclusive futuras | Data da reunião | Sim | Compara o período inteiro |
| Todas | Agendamentos feitos | Reuniões marcadas | Dia em que foi marcada | Sim | Mesma regra |
| Todas | Reunião realizada / No-show | Reuniões com esse desfecho | Data da reunião | Sim | Mesma regra |
| Incorporador | Leads novos na pipeline | Negócios criados (sem quem já estava na base e sem replicados) | Criação do negócio | Sim | Mesma regra |
| Incorporador | Contratos vendidos | Contratos pagos sem os reembolsados | Data do pagamento do contrato | Sim | Mesma regra |
| Incorporador | Produtos finais vendidos | Valor líquido da 1ª parcela (e nº de compras) | Data do pagamento | Sim | Mesma regra |
| Incorporador | Investimento em anúncios | Gasto bruto da Meta | Dia do gasto | Não | Base desde o primeiro dia sincronizado |
| Consórcio | Total vendido em cartas / Clientes | Cartas contratadas, sem canceladas e revertidas; clientes por CPF/CNPJ | Data de contratação | Só cartas com hora de aceite | Mesma regra |
| Consórcio | Consórcio vendido | Propostas aceitas e valor | Data do aceite | Sim; sem hora vira "Sem horário" | Mesma regra |
| Consórcio | Encaminhamentos Pós-Venda → Consórcio | Encaminhamentos | Data do encaminhamento | Sim | Mesma regra |
| Consórcio | Adimplentes × inadimplentes | Clientes com cota ativa, situação de hoje | Não usa período | Não | Foto diária, só a partir da implantação |
| Crédito | Clientes que entraram / OS abertas / Crédito solicitado | OS abertas no HARVEY, clientes distintos e valor | Abertura da OS | Sim | Mesma regra |
| Crédito | OS por prioridade | OS nos três status, agora | Não usa período | Não | Não tem |

## 4. Antes × depois × contagem direta (Pós-Venda)

| Caso | Indicador | Antes | Depois | Contagem direta |
|---|---|---|---|---|
| Dezembro | Renovações → Clientes que renovaram | 240 registros | 304 clientes | 304 |
| Dezembro | Compras de renovação (card de vendas) | 104 | 310 | 310 |
| Dezembro | Compras que criaram cartão em Novos licenciados | 51 | 112 | 113 cartões criados |
| Dezembro | Já era cliente (nova compra) | 250 | 43 | — |
| Dezembro | Não entrou | 61 | 1 | — |
| Dezembro | Falhas na entrada | 84 | 3 sem cartão (81 repetidos) | 84 registros de falha |
| Novembro | Clientes que renovaram | 6 | 6 | 6 |
| Semana sáb 19–25/12 | Clientes que renovaram | 14 | 80 | 80 |
| Semana seg 21–27/12 | Clientes que renovaram | 27 | 103 | 103 |
| Semana qui 17–23/12 | Clientes que renovaram | 3 | 37 | 37 |
| Intervalo 20/11–10/12 | Clientes que renovaram | 2 | 6 | 6 |
| Dia 30/12 | Clientes que renovaram | 28 | 66 | 66 |

Os demais indicadores não mudaram de valor; a tabela completa está abaixo.

## 5. Resultado completo da conferência (205 comparações, todas conferem)


### Pós-Venda

| Caso | Indicador | Painel | Contagem direta | Confere |
|---|---|---|---|---|
| nov | Agendamentos feitos (data em que foi marcada) | 350 | 350 | sim |
| nov | Cartões criados em Novos licenciados | 108 | 108 | sim |
| nov | Clientes que renovaram | 6 | 6 | sim |
| nov | Compras de renovação (A006) | 7 | 7 | sim |
| nov | Encaminhamentos ao Consórcio | 89 | 89 | sim |
| nov | No-show | 31 | 31 | sim |
| nov | Renovações (cliente por dia) | 7 | 7 | sim |
| nov | Reunião realizada | 204 | 204 | sim |
| nov | Reuniões no período (data da reunião) | 281 | 281 | sim |
| nov | Vendas do Incorporador 50K | 161 | 161 | sim |
| nov | Viabilidade Concluída | 2 | 2 | sim |
| intervalo 20/11-10/12 | Agendamentos feitos (data em que foi marcada) | 280 | 280 | sim |
| intervalo 20/11-10/12 | Cartões criados em Novos licenciados | 84 | 84 | sim |
| intervalo 20/11-10/12 | Clientes que renovaram | 6 | 6 | sim |
| intervalo 20/11-10/12 | Compras de renovação (A006) | 7 | 7 | sim |
| intervalo 20/11-10/12 | Encaminhamentos ao Consórcio | 73 | 73 | sim |
| intervalo 20/11-10/12 | No-show | 51 | 51 | sim |
| intervalo 20/11-10/12 | Renovações (cliente por dia) | 6 | 6 | sim |
| intervalo 20/11-10/12 | Reunião realizada | 146 | 146 | sim |
| intervalo 20/11-10/12 | Reuniões no período (data da reunião) | 237 | 237 | sim |
| intervalo 20/11-10/12 | Vendas do Incorporador 50K | 123 | 123 | sim |
| intervalo 20/11-10/12 | Viabilidade Concluída | 1 | 1 | sim |
| dez | Agendamentos feitos (data em que foi marcada) | 391 | 391 | sim |
| dez | Cartões criados em Novos licenciados | 113 | 113 | sim |
| dez | Clientes que renovaram | 304 | 304 | sim |
| dez | Compras de renovação (A006) | 310 | 310 | sim |
| dez | Encaminhamentos ao Consórcio | 107 | 107 | sim |
| dez | No-show | 97 | 97 | sim |
| dez | Renovações (cliente por dia) | 316 | 316 | sim |
| dez | Reunião realizada | 202 | 202 | sim |
| dez | Reuniões no período (data da reunião) | 365 | 365 | sim |
| dez | Vendas do Incorporador 50K | 466 | 466 | sim |
| dez | Viabilidade Concluída | 11 | 11 | sim |
| sem_ter 15-21/12 | Agendamentos feitos (data em que foi marcada) | 97 | 97 | sim |
| sem_ter 15-21/12 | Cartões criados em Novos licenciados | 18 | 18 | sim |
| sem_ter 15-21/12 | Clientes que renovaram | 10 | 10 | sim |
| sem_ter 15-21/12 | Compras de renovação (A006) | 2 | 2 | sim |
| sem_ter 15-21/12 | Encaminhamentos ao Consórcio | 29 | 29 | sim |
| sem_ter 15-21/12 | No-show | 25 | 25 | sim |
| sem_ter 15-21/12 | Renovações (cliente por dia) | 10 | 10 | sim |
| sem_ter 15-21/12 | Reunião realizada | 60 | 60 | sim |
| sem_ter 15-21/12 | Reuniões no período (data da reunião) | 106 | 106 | sim |
| sem_ter 15-21/12 | Vendas do Incorporador 50K | 28 | 28 | sim |
| sem_ter 15-21/12 | Viabilidade Concluída | 2 | 2 | sim |
| sem_qui 17-23/12 | Agendamentos feitos (data em que foi marcada) | 78 | 78 | sim |
| sem_qui 17-23/12 | Cartões criados em Novos licenciados | 25 | 25 | sim |
| sem_qui 17-23/12 | Clientes que renovaram | 37 | 37 | sim |
| sem_qui 17-23/12 | Compras de renovação (A006) | 31 | 31 | sim |
| sem_qui 17-23/12 | Encaminhamentos ao Consórcio | 29 | 29 | sim |
| sem_qui 17-23/12 | No-show | 29 | 29 | sim |
| sem_qui 17-23/12 | Renovações (cliente por dia) | 37 | 37 | sim |
| sem_qui 17-23/12 | Reunião realizada | 55 | 55 | sim |
| sem_qui 17-23/12 | Reuniões no período (data da reunião) | 100 | 100 | sim |
| sem_qui 17-23/12 | Vendas do Incorporador 50K | 69 | 69 | sim |
| sem_qui 17-23/12 | Viabilidade Concluída | 3 | 3 | sim |
| sem_sex 18-24/12 | Agendamentos feitos (data em que foi marcada) | 58 | 58 | sim |
| sem_sex 18-24/12 | Cartões criados em Novos licenciados | 20 | 20 | sim |
| sem_sex 18-24/12 | Clientes que renovaram | 75 | 75 | sim |
| sem_sex 18-24/12 | Compras de renovação (A006) | 70 | 70 | sim |
| sem_sex 18-24/12 | Encaminhamentos ao Consórcio | 24 | 24 | sim |
| sem_sex 18-24/12 | No-show | 27 | 27 | sim |
| sem_sex 18-24/12 | Renovações (cliente por dia) | 75 | 75 | sim |
| sem_sex 18-24/12 | Reunião realizada | 40 | 40 | sim |
| sem_sex 18-24/12 | Reuniões no período (data da reunião) | 78 | 78 | sim |
| sem_sex 18-24/12 | Vendas do Incorporador 50K | 103 | 103 | sim |
| sem_sex 18-24/12 | Viabilidade Concluída | 3 | 3 | sim |
| sem_sab 19-25/12 | Agendamentos feitos (data em que foi marcada) | 41 | 41 | sim |
| sem_sab 19-25/12 | Cartões criados em Novos licenciados | 16 | 16 | sim |
| sem_sab 19-25/12 | Clientes que renovaram | 80 | 80 | sim |
| sem_sab 19-25/12 | Compras de renovação (A006) | 77 | 77 | sim |
| sem_sab 19-25/12 | Encaminhamentos ao Consórcio | 16 | 16 | sim |
| sem_sab 19-25/12 | No-show | 21 | 21 | sim |
| sem_sab 19-25/12 | Renovações (cliente por dia) | 80 | 80 | sim |
| sem_sab 19-25/12 | Reunião realizada | 26 | 26 | sim |
| sem_sab 19-25/12 | Reuniões no período (data da reunião) | 57 | 57 | sim |
| sem_sab 19-25/12 | Vendas do Incorporador 50K | 104 | 104 | sim |
| sem_sab 19-25/12 | Viabilidade Concluída | 2 | 2 | sim |
| sem_dom 20-26/12 | Agendamentos feitos (data em que foi marcada) | 41 | 41 | sim |
| sem_dom 20-26/12 | Cartões criados em Novos licenciados | 16 | 16 | sim |
| sem_dom 20-26/12 | Clientes que renovaram | 93 | 93 | sim |
| sem_dom 20-26/12 | Compras de renovação (A006) | 91 | 91 | sim |
| sem_dom 20-26/12 | Encaminhamentos ao Consórcio | 16 | 16 | sim |
| sem_dom 20-26/12 | No-show | 21 | 21 | sim |
| sem_dom 20-26/12 | Renovações (cliente por dia) | 93 | 93 | sim |
| sem_dom 20-26/12 | Reunião realizada | 26 | 26 | sim |
| sem_dom 20-26/12 | Reuniões no período (data da reunião) | 58 | 58 | sim |
| sem_dom 20-26/12 | Vendas do Incorporador 50K | 118 | 118 | sim |
| sem_dom 20-26/12 | Viabilidade Concluída | 2 | 2 | sim |
| sem_seg 21-27/12 | Agendamentos feitos (data em que foi marcada) | 41 | 41 | sim |
| sem_seg 21-27/12 | Cartões criados em Novos licenciados | 16 | 16 | sim |
| sem_seg 21-27/12 | Clientes que renovaram | 103 | 103 | sim |
| sem_seg 21-27/12 | Compras de renovação (A006) | 100 | 100 | sim |
| sem_seg 21-27/12 | Encaminhamentos ao Consórcio | 16 | 16 | sim |
| sem_seg 21-27/12 | No-show | 21 | 21 | sim |
| sem_seg 21-27/12 | Renovações (cliente por dia) | 104 | 104 | sim |
| sem_seg 21-27/12 | Reunião realizada | 26 | 26 | sim |
| sem_seg 21-27/12 | Reuniões no período (data da reunião) | 58 | 58 | sim |
| sem_seg 21-27/12 | Vendas do Incorporador 50K | 128 | 128 | sim |
| sem_seg 21-27/12 | Viabilidade Concluída | 2 | 2 | sim |
| sem_qua 23-29/12 | Agendamentos feitos (data em que foi marcada) | 52 | 52 | sim |
| sem_qua 23-29/12 | Cartões criados em Novos licenciados | 14 | 14 | sim |
| sem_qua 23-29/12 | Clientes que renovaram | 140 | 140 | sim |
| sem_qua 23-29/12 | Compras de renovação (A006) | 146 | 146 | sim |
| sem_qua 23-29/12 | Encaminhamentos ao Consórcio | 17 | 17 | sim |
| sem_qua 23-29/12 | No-show | 16 | 16 | sim |
| sem_qua 23-29/12 | Renovações (cliente por dia) | 141 | 141 | sim |
| sem_qua 23-29/12 | Reunião realizada | 30 | 30 | sim |
| sem_qua 23-29/12 | Reuniões no período (data da reunião) | 53 | 53 | sim |
| sem_qua 23-29/12 | Vendas do Incorporador 50K | 171 | 171 | sim |
| sem_qua 23-29/12 | Viabilidade Concluída | 7 | 7 | sim |
| dia 30/12 | Agendamentos feitos (data em que foi marcada) | 12 | 12 | sim |
| dia 30/12 | Cartões criados em Novos licenciados | 10 | 10 | sim |
| dia 30/12 | Clientes que renovaram | 66 | 66 | sim |
| dia 30/12 | Compras de renovação (A006) | 61 | 61 | sim |
| dia 30/12 | Encaminhamentos ao Consórcio | 6 | 6 | sim |
| dia 30/12 | No-show | 6 | 6 | sim |
| dia 30/12 | Renovações (cliente por dia) | 66 | 66 | sim |
| dia 30/12 | Reunião realizada | 7 | 7 | sim |
| dia 30/12 | Reuniões no período (data da reunião) | 16 | 16 | sim |
| dia 30/12 | Vendas do Incorporador 50K | 75 | 75 | sim |
| dia 30/12 | Viabilidade Concluída | 1 | 1 | sim |

### Incorporador 50K

| Caso | Indicador | Painel | Contagem direta | Confere |
|---|---|---|---|---|
| nov | Negócios criados (novos + já na base + replicados) | 1617 | 1617 | sim |
| nov | Produtos finais vendidos | 161 | 161 | sim |
| nov | Produtos finais vendidos (valor líquido) | 909160.31 | 909160.31 | sim |
| nov | Reuniões no período (data da reunião) | 986 | 986 | sim |
| intervalo 20/11-10/12 | Negócios criados (novos + já na base + replicados) | 1118 | 1118 | sim |
| intervalo 20/11-10/12 | Produtos finais vendidos | 123 | 123 | sim |
| intervalo 20/11-10/12 | Produtos finais vendidos (valor líquido) | 723762.19 | 723762.19 | sim |
| intervalo 20/11-10/12 | Reuniões no período (data da reunião) | 605 | 605 | sim |
| dez | Negócios criados (novos + já na base + replicados) | 1440 | 1440 | sim |
| dez | Produtos finais vendidos | 466 | 466 | sim |
| dez | Produtos finais vendidos (valor líquido) | 1108048.19 | 1108048.19 | sim |
| dez | Reuniões no período (data da reunião) | 633 | 633 | sim |
| sem_qui 17-23/12 | Negócios criados (novos + já na base + replicados) | 207 | 207 | sim |
| sem_qui 17-23/12 | Produtos finais vendidos | 69 | 69 | sim |
| sem_qui 17-23/12 | Produtos finais vendidos (valor líquido) | 246177.98 | 246177.98 | sim |
| sem_qui 17-23/12 | Reuniões no período (data da reunião) | 135 | 135 | sim |
| sem_sab 19-25/12 | Negócios criados (novos + já na base + replicados) | 224 | 224 | sim |
| sem_sab 19-25/12 | Produtos finais vendidos | 104 | 104 | sim |
| sem_sab 19-25/12 | Produtos finais vendidos (valor líquido) | 183574.33 | 183574.33 | sim |
| sem_sab 19-25/12 | Reuniões no período (data da reunião) | 79 | 79 | sim |
| sem_seg 21-27/12 | Negócios criados (novos + já na base + replicados) | 323 | 323 | sim |
| sem_seg 21-27/12 | Produtos finais vendidos | 128 | 128 | sim |
| sem_seg 21-27/12 | Produtos finais vendidos (valor líquido) | 204688.09 | 204688.09 | sim |
| sem_seg 21-27/12 | Reuniões no período (data da reunião) | 73 | 73 | sim |
| dia 30/12 | Negócios criados (novos + já na base + replicados) | 54 | 54 | sim |
| dia 30/12 | Produtos finais vendidos | 75 | 75 | sim |
| dia 30/12 | Produtos finais vendidos (valor líquido) | 120467.72 | 120467.72 | sim |
| dia 30/12 | Reuniões no período (data da reunião) | 0 | 0 | sim |

### Consórcio

| Caso | Indicador | Painel | Contagem direta | Confere |
|---|---|---|---|---|
| nov | Cartas contratadas | 50 | 50 | sim |
| nov | Encaminhamentos do Pós-Venda | 89 | 89 | sim |
| nov | Propostas aceitas | 41 | 41 | sim |
| nov | Reuniões no período (data da reunião) | 331 | 331 | sim |
| nov | Total vendido em cartas | 6640000.00 | 6640000.00 | sim |
| intervalo 20/11-10/12 | Cartas contratadas | 31 | 31 | sim |
| intervalo 20/11-10/12 | Encaminhamentos do Pós-Venda | 73 | 73 | sim |
| intervalo 20/11-10/12 | Propostas aceitas | 29 | 29 | sim |
| intervalo 20/11-10/12 | Reuniões no período (data da reunião) | 201 | 201 | sim |
| intervalo 20/11-10/12 | Total vendido em cartas | 4180000.00 | 4180000.00 | sim |
| dez | Cartas contratadas | 56 | 56 | sim |
| dez | Encaminhamentos do Pós-Venda | 107 | 107 | sim |
| dez | Propostas aceitas | 49 | 49 | sim |
| dez | Reuniões no período (data da reunião) | 313 | 313 | sim |
| dez | Total vendido em cartas | 6860000.00 | 6860000.00 | sim |
| sem_qui 17-23/12 | Cartas contratadas | 42 | 42 | sim |
| sem_qui 17-23/12 | Encaminhamentos do Pós-Venda | 29 | 29 | sim |
| sem_qui 17-23/12 | Propostas aceitas | 19 | 19 | sim |
| sem_qui 17-23/12 | Reuniões no período (data da reunião) | 88 | 88 | sim |
| sem_qui 17-23/12 | Total vendido em cartas | 5160000.00 | 5160000.00 | sim |
| sem_sab 19-25/12 | Cartas contratadas | 47 | 47 | sim |
| sem_sab 19-25/12 | Encaminhamentos do Pós-Venda | 16 | 16 | sim |
| sem_sab 19-25/12 | Propostas aceitas | 12 | 12 | sim |
| sem_sab 19-25/12 | Reuniões no período (data da reunião) | 55 | 55 | sim |
| sem_sab 19-25/12 | Total vendido em cartas | 5760000.00 | 5760000.00 | sim |
| sem_seg 21-27/12 | Cartas contratadas | 47 | 47 | sim |
| sem_seg 21-27/12 | Encaminhamentos do Pós-Venda | 16 | 16 | sim |
| sem_seg 21-27/12 | Propostas aceitas | 12 | 12 | sim |
| sem_seg 21-27/12 | Reuniões no período (data da reunião) | 48 | 48 | sim |
| sem_seg 21-27/12 | Total vendido em cartas | 5760000.00 | 5760000.00 | sim |
| dia 30/12 | Cartas contratadas | 0 | 0 | sim |
| dia 30/12 | Encaminhamentos do Pós-Venda | 6 | 6 | sim |
| dia 30/12 | Propostas aceitas | 1 | 1 | sim |
| dia 30/12 | Reuniões no período (data da reunião) | 10 | 10 | sim |
| dia 30/12 | Total vendido em cartas | 0 | 0.00 | sim |

### Crédito

| Caso | Indicador | Painel | Contagem direta | Confere |
|---|---|---|---|---|
| nov | Crédito solicitado | 102340500.00 | 102340500.00 | sim |
| nov | OS abertas | 123 | 123 | sim |
| nov | Reuniões no período (data da reunião) | 0 | 0 | sim |
| intervalo 20/11-10/12 | Crédito solicitado | 71561000.00 | 71561000.00 | sim |
| intervalo 20/11-10/12 | OS abertas | 91 | 91 | sim |
| intervalo 20/11-10/12 | Reuniões no período (data da reunião) | 0 | 0 | sim |
| dez | Crédito solicitado | 79395500.00 | 79395500.00 | sim |
| dez | OS abertas | 123 | 123 | sim |
| dez | Reuniões no período (data da reunião) | 0 | 0 | sim |
| sem_qui 17-23/12 | Crédito solicitado | 13873000.00 | 13873000.00 | sim |
| sem_qui 17-23/12 | OS abertas | 25 | 25 | sim |
| sem_qui 17-23/12 | Reuniões no período (data da reunião) | 0 | 0 | sim |
| sem_sab 19-25/12 | Crédito solicitado | 9413000.00 | 9413000.00 | sim |
| sem_sab 19-25/12 | OS abertas | 15 | 15 | sim |
| sem_sab 19-25/12 | Reuniões no período (data da reunião) | 0 | 0 | sim |
| sem_seg 21-27/12 | Crédito solicitado | 8773000.00 | 8773000.00 | sim |
| sem_seg 21-27/12 | OS abertas | 13 | 13 | sim |
| sem_seg 21-27/12 | Reuniões no período (data da reunião) | 0 | 0 | sim |
| dia 30/12 | Crédito solicitado | 950000.00 | 950000.00 | sim |
| dia 30/12 | OS abertas | 3 | 3 | sim |
| dia 30/12 | Reuniões no período (data da reunião) | 0 | 0 | sim |

## 6. O que mudou

- "Renovações" virou **Clientes que renovaram**: um por cliente, com a mesma regra em qualquer período.
- O card de vendas reconhece a renovação pelo produto e liga a venda nova ao cartão mesmo quando o cartão veio do registro repetido. O grupo passou a se chamar **Compra de renovação**; "Entrou em Novos licenciados" virou **Criou cartão em Novos licenciados**.
- "Entradas em Novos licenciados" virou **Cartões criados em Novos licenciados**.
- As filas dizem "cliente(s) na etapa agora" e explicam a diferença para o número do período.
- A falha na entrada mostra só a venda que ficou sem cartão.
- Na comparação, o percentual só aparece com base completa e período anterior que não seja minúsculo; nos outros casos aparece "base parcial", "sem base de comparação" ou só a diferença.
- Ao trocar período, semana ou dia de início, a tela mostra carregamento em vez dos números do filtro anterior.
- Nova conferência automática (só admin) e testes de semana para os sete dias de início.

## 7. Pendente

1. **33 renovações sem gerente** (crescendo ao longo do dia): decidir quem assume.
2. **Registro repetido da Hubla no Pós-Venda**: cada compra aparece duas vezes no histórico de compras do cartão. Corrigir exige mexer na regra de entrada e nos dados.
3. **3 vendas de dezembro sem cartão ativo**: duas de clientes cujo cartão está arquivado ou unido, uma só com o registro repetido.
4. **"Radar de Leilões + Renovação 2026"**: conta como renovação no Pós-Venda, mas não está na lista de produtos finais do painel (16 compras, R$ 44.095,86 líquidos em dezembro, fora de "Vendas do Incorporador" e de "Produtos finais"). Decidir se entra.
5. **Registros repetidos com data de pagamento em 2025**: 31 avisos da Hubla chegaram em 30 e 31/12 com o ano errado. Não afeta o painel, que usa a data do registro.
6. **Tela logada não conferida**: a sessão de teste não está disponível neste projeto. Os números foram conferidos na leitura que a tela usa.
7. Contratos, no-show, reagendamento, adimplência e ranking não ganharam contagem independente nesta rodada.


## Atualização 31/12/2026 17:03 UTC — renovação fora dos produtos finais

Regra: A006, nomes com "renova" e Radar de Leilões + Renovação 2026 não são produto final. Conferência: 253 comparações, 0 divergências.

| Indicador | Período | Antes | Depois | Direto no banco |
|---|---|---|---|---|
| Vendas do Incorporador 50K (compras) | dez | 489 | 156 | 156 |
| Vendas do Incorporador 50K (compras) | nov | 161 | 153 | 153 |
| Produtos finais (compras) | dez | 489 | 156 | 156 |
| Produtos finais (valor) | dez | 1.151.607,68 | 925.072,49 | 925.072,49 |
| Produtos finais (compras) | nov | 161 | 153 | 153 |
| Produtos finais (valor) | nov | 909.160,31 | 903.871,35 | 903.871,35 |
| Compras de renovação | dez | 333 (grupo do card) | 334 (indicador próprio) | 334 |
| Compras de renovação | nov | 7 | 8 | 8 |
| Resumo, linha Parceria | dez | 1.126.944,68 | 944.148,05 (renovação 182.796,63 à parte) | — |
| Resumo, linha Parceria | nov | 931.998,76 | 929.571,30 (renovação 2.427,46 à parte) | — |
| Ranking 2026, produtos finais | ano | 2.371 (1.938 atribuídos) | 1.918 (1.707 atribuídos) | 0 renovações restantes |
| Ranking 2026, pontos atribuídos | ano | 8.133 | 7.440 | — |

## 6. Código antes do nome — A009 (31/12/2026 17:23 UTC)

Regra aplicada só na leitura: A006 continua renovação; qualquer outro código não vira renovação pelo nome; sem código, "renova" continua valendo. A compra `A009 - Renovação Parceiro MCF` (Kiwify, 16/11/2026, R$ 813,13) voltou a produto final.

| Indicador | Período | Antes | Depois | Contagem direta |
|---|---|---:|---:|---:|
| Vendas do Incorporador 50K (compras) | nov | 153 | 154 | 154 |
| Produtos finais vendidos (compras) | nov | 153 | 154 | 154 |
| Produtos finais vendidos (valor líquido) | nov | R$ 903.871,35 | R$ 904.684,48 | R$ 904.684,48 |
| Compras de renovação | nov | 8 | 7 | 7 |
| Vendas do Incorporador 50K (compras) | dez | 156 | 157 | 157 |
| Produtos finais vendidos (compras) | dez | 156 | 157 | 157 |
| Produtos finais vendidos (valor líquido) | dez | R$ 925.072,49 | R$ 929.919,58 | R$ 929.919,58 |
| Compras de renovação | dez | 335 | 335 | 335 |

Dezembro não teve reclassificação de A009. Entre as duas medições entrou uma venda nova `A001 - MCF INCORPORADOR COMPLETO`, R$ 4.847,09, criada às 17:24:27 UTC; ela explica +1 compra e +R$ 4.847,09. O Resumo de dezembro não mudou: parceria R$ 948.995,14 e renovação R$ 183.353,40. Em novembro, parceria R$ 929.571,30 → R$ 930.384,43 e renovação R$ 2.427,46 → R$ 1.614,33.

Ranking 2026: há 9 compras `A009 - Renovação Parceiro MCF` no ano (R$ 7.224,42). Elas voltam ao total de produtos finais: 1.919 → 1.928. Nenhuma tem SDR/Closer atribuído; a de novembro tem `r1_posterior` e está fora da atribuição. Produtos atribuídos seguem 1.707 e pontos seguem 7.440. Conferência completa: 253 comparações, 0 divergências. Teste local de classificação: todos os casos passaram.
