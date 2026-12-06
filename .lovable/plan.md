# Sprint 4 — Pré-análise, ecossistema e gabarito

Regra permanente: nada muda no funcionamento atual. Jornada pública, consulta por CPF e webhooks ficam como estão. Só migrações aditivas. Nada publicado.

## 1. Contagens: MCF Gestão x HARVEY (lidas agora)

| Item | HARVEY | MCF Gestão | Situação |
|---|---|---|---|
| Pré-análises, linhas | 315 | 315 (303 ok + 12 pendentes) | bate |
| Pré-análises não simuladas | 307 | 307 | bate |
| Clientes com pré-análise | 150 | 150 | bate |
| Linhas casadas com contato | — | 303 (141 contatos) | 12 sem contato = pendências |
| Clientes com pré-análise e sem OS | 68 | 68 pela chave HARVEY; 59 contatos | 9 sem contato ou contatos unidos |
| Soma valor_aprovado | não informado | R$ 730.249.000 (R$ 713.142.000 sem simulações) | pedir a soma ao HARVEY |
| Pré-análises vencidas hoje | — | 24 | informativo |
| Aportes, linhas / clientes | 50 / 48 | 50 / 48 | bate |
| Soma aportes | R$ 805.150 | R$ 805.150 | bate |
| válido | 41 | 41 · R$ 635.100 | bate |
| pendente_assinatura | 7 | 7 · R$ 70.000 (1 sem contato) | bate |
| assinado_pendente_pagamento | 2 | 2 · R$ 100.050 (1 sem contato) | bate |
| Aportes casados | — | 48 (46 contatos) | 2 = pendências |

Não há perda de dados. As diferenças só aparecem no vínculo com o contato.

## 2. Pendências (12 pré-análises + 2 aportes)

- Aportes: "Teste RT" (e-mail de teste) → explicar e marcar como ignorada (teste). "Grimaldo de Oliveira Melo Neto" (funcionário, 2 contatos) → vincular manualmente no monitor.
- Pré-análises com vários contatos (5 linhas): Andson Ferreira Costa (2), Daniel de Almeida Ortiz, Emerson Vilanova Domanski (3 candidatos), Bruno Mesel Oliveira. Aplicar a regra que já existe para OS ("cpf_pos_venda": só um candidato com negócio no Pós-Venda e o mesmo CPF). Os casos restantes ficam com o botão "Vincular a este contato".
- Pré-análises sem contato (7 linhas): Nathaly Keity (2) e Stephany Martins são analistas internas (testes) → marcar como ignorada (teste). Edson Campos Queiroga (2), Daniele Oliveira Michetti e Guilherme Dias não têm contato no CRM → "Criar contato a partir do HARVEY" ou deixar aberta, a critério do gestor.
- Novo status "ignorada" com motivo e autor, sem apagar nada.

## 3. Visão 360: o que já existe e o que falta

Já existe:
- Aba Crédito: pré-análise com faixa, score, valor aprovado, parcela máxima, taxa, prazo, validade e o aviso "vencida".
- Aba Produtos: cartas de imóvel/veículo, canceladas marcadas como CANCELADA, e aportes com valor, data e data de pagamento.
- Dica com todas as compras.

Falta:
- Aporte: mostrar tipo e status (válido / pendente de assinatura / pendente de pagamento). Hoje os aportes pendentes entram no "Valor total investido" e no selo; passam a contar só os "válidos". Os outros aparecem como "em andamento".
- Pré-análise: mostrar se é simulação e excluir as simulações da contagem.
- Bloco "Produtos após a entrada": lista cronológica sem a compra de entrada, com código, data e fonte.
- Cartas canceladas também na aba Crédito/Ecossistema (hoje só na aba Produtos).

Ponto para você decidir: tirar os aportes pendentes do selo A+ muda o selo de poucos clientes. Vou mostrar quantos antes de aplicar.

## 4. Tela Crédito 360

credito_360_lista já traz os clientes que só têm pré-análise (68). Falta:
- Filtro "Só pré-análise" (sem OS).
- Coluna com validade e faixa da última pré-análise.
- Contador no topo.
Mudança só na tela. A função continua igual.

## 5. Gabarito (30 clientes), conferido agora

Gerente, última OS, total de OS, status e analista batem com os dados gravados, exceto:

| Cliente | Não bate | Motivo provável |
|---|---|---|
| Eduardo Batista | status docs_aprovados (gab. rejeitado); analista Vinicius (gab. Stephany) | outra OS, ou evento recente não recebido; conferir a data |
| Hudson de Almeida Guimarães | status documentos_pendentes e analista Stephany (gab. docs_aprovados / Juliana) | idem; último evento 10/09 |
| Alexandre Justo | status documentos_pendentes (gab. desistencia) | último evento 20/07; HARVEY pode não ter enviado a mudança |
| Leonardo Melo | desistencia / Marceline (gab. em_analise / Vinicius) | mudança posterior ao gabarito? |
| Magno Silva Colares | analista vazio (gab. Nathaly) | responsável não veio na OS |
| Tiago Emanoel Souza Olivera | sem contato no CRM pelo nome | buscar por CPF/e-mail; pode ter outro nome cadastrado |
| Bruno Bastos | OS presa a um contato diferente do contato com o mesmo nome | possível contato duplicado |
| Joab | gerente Vitor | troca feita no teste da Sprint 3 (esperado) |

Trocas de responsável: o número na OS mais recente não bate com o gabarito (ex.: Daniel 0 x 6, Hudson 0 x 3). O gabarito parece somar todas as OS do cliente, ou as mudanças de responsável registradas no histórico. Na execução, vou recalcular nas duas formas e mostrar qual delas bate.
Produto de entrada: será conferido na execução, com a mesma regra da dica, para os 30 clientes.
Entrega: tabela completa "bate / não bate / motivo", com a data do último evento recebido de cada OS.

## 6. Como testar sem gravar dados reais

- Comparações só com consultas de leitura.
- Regra cpf_pos_venda e status "ignorada": testes isolados que desfazem tudo no final, como nas sprints anteriores.
- Aplicação real nas pendências só depois do seu OK, uma por uma, com auditoria.
- Telas: conferidas no navegador. Build e verificação de tipos rodam a cada mudança.

## Detalhes técnicos

- Migração aditiva: status 'ignorada' + motivo_ignorada em harvey_sync_pendencias; RPC guarded hc_private.pendencia_ignorar; reaproveitar o auto-vínculo cpf_pos_venda para tipo_registro preanalise/aporte.
- hc_private.cliente_360_extra: acrescentar tipo/status de aporte, simulado e produtos_pos_entrada (nova chave JSON; as chaves existentes ficam iguais).
- cliente_selo/índice: investimento por aporte só com status 'valido' (depende da sua decisão).
- Credito360.tsx: filtro "Só pré-análise" no cliente, com numero_os nulo e tem_preanalise.

## Ajustes aprovados (versão final)

1. Gabarito: OS-01432, OS-01431, OS-00886, OS-01384 e OS-01959 ficam marcadas como "gabarito corrigido (HARVEY confirma o MCF Gestão)". "Trocas" = total de transferências de todas as OS do cliente. A Visão 360 mostra esse total e o número de cada OS. Conferir se o Daniel tem as 4 OS (OS-01564 como a mais recente) e explicar se faltar alguma. Investigar a fundo só Tiago Emanoel, Bruno Bastos e o produto de entrada dos 30.
2. Investimento: só aportes "valido" contam. Os pendentes aparecem como "em andamento". Aplicar e informar, com os nomes, os clientes que mudarem de selo.
3. Simulações: rótulo "simulação" e fora das contagens.
4. Pendências: criar o status "ignorada", com motivo e autor, sem apagar nada. Aplicar a regra automática cpf_pos_venda a pré-análises e aportes. Nenhum outro vínculo ou "ignorada" automático: os casos de teste e os manuais ficam abertos, com o motivo sugerido no monitor.
5. Crédito 360: filtro "Só pré-análise", colunas de validade e faixa e contador.
6. Produtos após a entrada e cartas canceladas no ecossistema.
Relatório final: tabela completa do gabarito, mudanças de selo e o que foi testado e o que não foi.
