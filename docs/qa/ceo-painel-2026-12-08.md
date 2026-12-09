# Painel do CEO — abas e Ranking

Não publicado. Resumo preservado como aceito no main; acesso só admin.

## O que está disponível

- Abas Incorporador 50K, Consórcio, Pós-Venda e Crédito Imobiliário: dia/mês/ano/intervalo na URL, turnos São Paulo, Visão Geral, operação, detalhe por pessoa e registros paginados.
- Filtro cruzado de pessoa inclui quem participou do evento (agendador/closer/SDR registrado), não somente o autor principal. A mídia não tem pessoa/turno; adimplência e filas de SLA de agora são explicitamente globais/atuais, não falsos históricos.
- Pós-Venda: fila Novos licenciados com 120h úteis seg–sex (24h por dia útil; não é expediente de 8h), alerta a 24h, primeiro contato/agendamento encerra o SLA; Backlog separado.
- Crédito: OS aberta no HARVEY, crédito solicitado, status, prazo 72h corridas, entrada estimada explícita, detalhe no banco com 25 registros por página.
- Ranking: padrão 2026, contratos A000 e produtos finais; pesos padrão 1/3 admin-only, reembolso na venda original, agendador e closer antes da venda, histórico de squad no agendamento, meses considerados, média/mês, tempo menor, pódio e vendas paginadas.
- Meses parciais contam um mês. Sem RH, intervalo de trabalho é estimado pela primeira/última reunião, explicitado na tela. Sem atribuição fica fora do pódio e visível com detalhe.

## Conferência com dados reais

Fontes alteram durante a operação: contagens abaixo são da leitura de 08/12 e não valores congelados.

### 01–08/12: mesma transação de leitura

| Indicador | Aba | Visão Diária | Resumo | Motivo da diferença |
|---|---:|---:|---:|---|
| Incorporador: contratos sem estorno, via R1 | 63 | 63 | 65 bruto − 3 estornados = 62 | Resumo é snapshot horário; aba e Visão Diária são atuais |
| Incorporador: contratos sem R1 | 5 | 5 | 5 | População igual; em empate de transação no mesmo instante, nova leitura escolhe menor ID |
| Incorporador: realizadas | 172 | 172 | 172 (seção no-show); 170 na seção vendas | Resumo utiliza fontes distintas em suas seções; mantido |
| Incorporador: no-show | 90 | 90 | 88 | Snapshot horário |
| Incorporador: agendamentos | 225 | 272 | 283 linhas de agenda | Aba conta primeira marcação sem `is_reschedule`; VD deduplica agendador/negócio/dia e admite 2ª marcação/exceção; Resumo usa linhas |
| Incorporador: reagendamentos | 62 | 39 | — | Aba conta ações `same_day_reschedule`/`no_show_reschedule`; VD usa 2ª marcação deduplicada |
| Incorporador: leads | 490 | 263 | Fonte de funil | Aba é entrada nova na pipeline; VD A010 + anamnese, não mesmo universo |
| Incorporador: produtos finais | 50 / R$269.148,40 | Não exibe | 40 parcerias / R$246.859,56 | Lista de produtos e primeiras parcelas vs parceiros distintos/eventos de funil |
| Consórcio: propostas aceitas | 10 / R$5.850.000 | 10 / R$5.850.000 | 10 / R$5.850.000 | Reconciliou |
| Consórcio: cartas contratadas | 9 / R$1.100.000 | 38 cartas | 38 de propostas; 9 cotas abertas | Contratação de cota e aceite de proposta são eventos diferentes |
| Consórcio: realizadas/no-show | 49 / 30 | 49 / 30 | 49 atendidos | Reconciliou |
| Consórcio: agendadas/reagendadas | 84 / 4 | 87 / 8 | — | Marcação inicial vs marcações deduplicadas e ações vs 2ª marcação |
| Pós-Venda: realizadas/no-show | 52 / 13 | Não existe nessa leitura | 52 / 13 | Reconciliou |

Consórcio encaminhado em dezembro: 30 encaminhamentos; 6 aceites / R$3,14 mi. Os aceites são filtrados pela data da venda; encaminhamentos pela data do encaminhamento, não uma coorte.

### Ano 2026

- Incorporador: 2.225 contratos via R1 sem estorno + 312 sem R1; 359 reembolsados à parte. Produtos finais: 1.933 primeiras parcelas pagas / R$12.004.589,51; reembolsadas 107 / R$865.492,59 à parte; 147 parcelas seguintes / R$170.905,55.
- Consórcio: 1.191 cartas contratadas / R$187,18 mi / 460 clientes; 250 propostas aceitas / R$114,795 mi. 119 encaminhamentos, 16 vendas encaminhadas / R$9,41 mi.
- Pós-Venda: 246 entradas, 19 movimentos de Viabilidade Concluída (18 negócios), 25 encaminhamentos registrados para Crédito (24 negócios). Não são a mesma contagem nem o mesmo instante. 13 falhas de entrada existentes, apenas leitura.
- Crédito: 1.323 OS / 705 clientes / R$860,445 mi; 3 agendamentos e 1 realizada na agenda da BU. Não se inventou atividade a partir das OS.
- Foto adimplência 08/12: 609 clientes, 201 inadimplentes (408 adimplentes), 1.491 cotas, 457 inadimplentes, R$597.238 em atraso. Histórico começa em 08/12; rotina diária 06:20 SP (1 execução/dia).

### Ranking 2026

| Papel / BU | Contratos | Produtos | Pontos |
|---|---:|---:|---:|
| Closers Incorporador | 2.225 | 1.592 | 7.001 |
| Closers Consórcio | 26 | 42 | 152 |
| SDRs Incorporador | 2.110 | 1.516 | 6.658 |
| SDRs Consórcio | 23 | 38 | 137 |
| SDRs Crédito | 15 | 12 | 51 |
| SDRs sem BU histórica | 103 | 68 | 307 |
| Sem atribuição (cada papel) | 312 | 299 | 1.209 |

Top3 Incorporador, pela média:
- Closers: Thayna 168,20 pts/mês (841/5); Julio 167,83 (2.014/12); Leticia Faustino C 130,50 (522/4).
- SDRs: Caroline Aparecida Corrêa 107,75 (1.293/12); Millena Mikelly 87,63 (701/8); Julia Caroline 79,75 (957/12).

A soma das BUs por papel reconcilia 2.251 contratos via reunião + 312 sem R1 e 1.933 produtos finais. Contratos A000 em reuniões de Consórcio pontuam nessa BU, mas não são cartas. SDR pode ter BU histórica diferente do closer: não forçar igualdade. Reembolsos saem da venda original; `ceo_painel` usa snapshots/coortes e o Ranking mede pontos, não caixa.

## Desempenho (banco, sem latência de rede)

Última medição anual com filtro de pessoa compartilhado: Incorporador 3,887s; Consórcio 2,445s; Pós-Venda 0,599s; Crédito 0,164s. Ranking 4,013s.

A régua original de contratos sem R1 levou ~18s; cópia nova agrupada ~0,670s, mesma população/data (312 clientes). Houve 39 empates de IDs no mesmo instante na régua original sem desempate; menor ID estabiliza a nova leitura.

Como Incorporador, Consórcio e Ranking excedem 2s, recomendo uma próxima etapa de resumo diário por BU/pessoa/turno/produto + detalhe paginado nas fontes. Para ranking, conservar fatos por venda/data original e aplicar os pesos em leitura; reembolso precisa invalidar o dia original. Não criei resumo diário adicional sem decidir atualização/custo/frescor. Apenas a foto diária de adimplência solicitada foi criada.

## Testes e limites

- Testes de período locais em `src/lib/ceoPainel.test.ts`; todos os 40 arquivos `src/lib/*.test.ts` passaram, um por vez com Bun. Compilação de produção (`bun run build`) passou em 36,71s e typecheck automático final OK; aviso de bundle >500 kB preexistente.
- Ensaios reais somente em ROLLBACK: turnos nas fronteiras, 120h úteis/fim de semana, produtos/R013, reembolso, filtro cruzado, paginação, 72h, pesos/média e RLS admin vs não-admin. Script mantido em `supabase/tests/ceo_painel_rollback.sql`.
- Navegador isolado (sem sessão real): quatro abas, detalhe, pessoa/turno na URL, dia/intervalo, Ranking 2026/top3/vendas, OS estimada/paginação; desktop 1280×1800 e celular 390px sem transbordamento da página. Dados de tela do ensaio eram simulados, não vendas reais.
- Não houve sessão logada de Thobson nem confirmação visual de vendas reais pessoa a pessoa; leituras reais foram exercitadas no banco, inclusive como authenticated/admin.
- HARVEY: data definitiva de entrada por status ainda depende do projeto HARVEY. Dos 169 em análise, 161 têm entrada estimada; revisão 44 (1 estimada); enviados ao banco 107 (0 estimadas). Estimativa não é prova de SLA descumprido.
- Não se fez backfill histórico de adimplência, mudanças em integração, Jornada, CPF, distribuição, ceo_painel/ceo_painel_snapshots/ceo_metas ou suas rotinas.
- Linter das migrations: nenhum achado novo após ajustes de search_path. 682 avisos preexistentes permanecem fora deste pedido; incluem funções definer expostas, busca mutável, RLS sem política e proteção de senhas desativada.

## Arquivos principais

`src/pages/diretoria/PainelCEO.tsx`; `src/components/ceo/{AbaBU,AbaRanking,CeoFiltros,CeoBlocos}.tsx`; `src/hooks/useCeoBu.ts`; `src/lib/ceoPainel.ts` e teste; `supabase/tests/ceo_painel_rollback.sql`; migrations aditivas deste pedido (08/12 a partir de 20:33); tipos gerados automaticamente. Leituras reutilizáveis: `ceo_bu_resumo`, `ceo_bu_ranking`, `ceo_bu_registros`, `ceo_ranking`, `ceo_ranking_vendas`, `ceo_pos_venda_fila`, `ceo_credito_sla_resumo`, `ceo_credito_sla_registros`; núcleo em `ceo_private`. Tabelas novas: `ceo_ranking_pesos` e `ceo_consorcio_adimplencia_diaria`.

## Acréscimo de 09/12/2026 — período atual x anterior

- Faixa em largura total abaixo da Visão Geral de cada aba de BU (`src/components/ceo/CeoComparativo.tsx`, regras em `src/lib/ceoComparativo.ts`). Cada indicador tem a própria escala (duas barras: anterior e atual), com variação % e absoluta; R$ e quantidades não dividem eixo.
- Opções: Dia (mesmo dia da semana anterior, 7 dias antes), Mês, Trimestre, Semestre, Ano e, com filtro de intervalo, Intervalo (mesmos dias imediatamente antes). Sempre "até a data" de referência (fim do filtro, nunca depois de hoje) e mesmo número de dias corridos; quando o calendário impede (31/03 x fevereiro, ano bissexto) a tela avisa.
- Dados: `ceo_bu_resumo` chamado para os dois períodos (com turno e pessoa) e a leitura nova `ceo_bu_bases` (primeiro dia com dado por indicador; só admin; migrations de 09/12). "Sem base de comparação" quando o dado começou depois do período anterior; "base parcial" quando começou no meio dele. Anúncios e adimplência não mudam com turno ou pessoa.
- Bases em 09/12: anúncios 01/12/2025; leads Incorporador 13/08/2025; vendas 07/07/2024; cartas 03/04/2025; propostas aceitas 19/08/2026; encaminhamentos 09/11/2026 (Consórcio) e 13/10/2026 (Pós-Venda); adimplência 08/12/2026; Pós-Venda 08/10/2026; OS do HARVEY 20/12/2025.
- Conferência (ROLLBACK, admin real), 01–09/12 x 01–09/11: Incorporador leads 501 x 531, anúncios R$ 109.029 x R$ 90.569, contratos 63 x 43, produtos R$ 269.148 x R$ 231.433; Consórcio cartas R$ 1,10 mi x R$ 1,00 mi, propostas R$ 5,85 mi x R$ 3,06 mi, encaminhamentos 30 x 14 (base parcial), adimplência sem base; Pós-Venda vendas 50 x 33, entradas 40 x 24; Crédito OS 38 x 38, crédito R$ 31,4 mi x R$ 47,3 mi.
- Tempo das duas leituras em sequência (o navegador faz em paralelo): mês — Incorporador 1,6 s, Consórcio 2,3 s, Pós-Venda 0,1 s, Crédito 0,04 s; ano — Incorporador 4,7 s, Consórcio 3,0 s, Pós-Venda 0,8 s, Crédito 0,2 s. Vale a mesma recomendação de resumo diário já registrada.
- Testes locais: 47 arquivos (42 em `src/lib`, 5 em `src/components`), um por vez com Bun. Os "43" de 08/12 eram 38 + 5; os "40" eram só `src/lib` depois de dois testes novos. Nenhum arquivo foi removido ou renomeado.
- Tela conferida em navegador isolado com os números do ensaio (sem sessão real): quatro abas, temas claro e escuro, 1280 px e 390 px (faixa rola na horizontal, página não transborda), dica com os dois valores e clique abrindo o detalhe.
