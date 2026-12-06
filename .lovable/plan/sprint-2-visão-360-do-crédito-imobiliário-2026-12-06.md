# Sprint 2 — Visão 360 do Crédito Imobiliário

## Parte A — Resolver as 61 pendências

Situação confirmada hoje: 36 "sem contato no CRM" e 25 "vários contatos".

Resultado da regra 1 (vínculo automático quando só um candidato tem negócio no Pós-Venda com o mesmo CPF): **resolve 0 das 25**.
- 17 têm mais de um candidato com negócio Pós-Venda e o mesmo CPF (cadastros duplicados dentro do próprio Pós-Venda).
- 8 não têm nenhum candidato com negócio Pós-Venda com esse CPF.

A regra será implementada mesmo assim (vale para avisos futuros) e as 61 serão resolvidas pela tela:
1. Regra automática `cpf_pos_venda` no casamento, aplicada antes de criar pendência de "vários contatos".
2. "Vários contatos": cartão por candidato com nome, e-mail, telefone, negócios (pipeline e etapa), data de criação, e botão "Vincular a este contato".
3. "Sem contato no CRM": botão "Vincular a um contato" (busca por nome, e-mail, telefone ou CPF) e "Criar contato a partir do HARVEY" (só o contato, sem negócio).
4. Toda vinculação manual grava quem fez e quando, preenche o contato em todas as OS/pré-análises/aportes do mesmo cliente HARVEY e resolve a pendência.
5. Motivo em linguagem simples:
   - "Esse CPF e e-mail não existem em nenhum contato do CRM."
   - "N contatos do CRM têm esse mesmo CPF/e-mail — escolha qual é o cliente."
6. Sugestão opcional na tela: quando os candidatos parecem o mesmo cliente duplicado, indicar isso (sem unificar cadastros automaticamente).

## Parte B — Pré-análises e aportes da holding

- Tabelas novas `harvey_preanalises` (upsert por id) e `harvey_holding_aportes` (upsert por id, sem sobrescrever com atualização mais antiga), com contato, CPF, cliente HARVEY e campos do formato enviado.
- Mesmo casamento CPF → harvey_cliente_id → e-mail (+ regra Pós-Venda), pendência se não casar.
- Leitura: admin, manager, coordenador e BU Crédito; escrita só pelo servidor.
- A função de recebimento passa a tratar `credito.preanalise.v1` e `holding.aporte.v1` (hoje "adiado"); reprocessar os 314 + 50 já guardados, marcando-os ok/pendente. Nada é apagado.

## Parte C — Visão 360 do cliente

### Hoje vs o que falta
| Parte | Hoje | Falta |
|---|---|---|
| Cabeçalho | Iniciais, nome, telefone, e-mail, "Primeiro contato", SDR, Closer, Gerente de Relacionamento, selo Pós-Venda | Selo de perfil, cidade, "Desde" (1ª compra), ID Cliente, Analista de crédito, botões Editar/Ações |
| Indicadores | Valor investido, Produtos ativos, Tempo, Pendências, Adimplência | Saúde do Relacionamento 0–100 com minigráfico; "x de y adquiridos" |
| Abas | Visão 360°, Produtos, Financeiro, Histórico | Interações, Documentos, Oportunidades, Crédito |
| Visão 360° | 2 colunas: linha do tempo + patrimônio; últimas interações | Layout em 3 colunas, Índice de Relacionamento, Carteira de Produtos, Resumo Financeiro, Adimplência em medidor, Upsell |
| Histórico | Filtro por área e tipo | Eventos de OS, status, troca de responsável, pré-análise, aporte |

### Alterações
1. Tema escuro com verde-limão e âmbar/vermelho aplicado só a esta página e à tela Crédito 360.
2. Cabeçalho completo; analista = responsável atual da OS mais recente.
3. Índice de Relacionamento: fatores tempo 20%, valor 25%, produtos 20%, engajamento 20%, adimplência 15%; pesos em uma tabela de configuração editável por admin; nota A+ a D. Fator sem dado é marcado "sem dado" e o peso é redistribuído (mostrado na tabela).
4. Carteira de Produtos: entrada (A001/A003/A009), compras posteriores, The Club, cartas de consórcio, Sócio Investidor Holding, Solar, Crédito Imobiliário, Pré-análise — com selos de status.
5. Linha do Tempo horizontal com marcos e gráfico de patrimônio por mês (passa a incluir aportes).
6. Resumo Financeiro, medidor de Adimplência e Upsell com "Criar oportunidade" pelo encaminhamento que já existe.
7. Aba Crédito: faixa de rastreabilidade reversa (Analista ← Gerente ← Onboarding f3–f8 ← Compra de entrada), cada OS com linha do tempo completa (status, de → para com motivo, autor) e pré-análises.
8. Abas Interações, Documentos e Oportunidades listando o que já existe no CRM para o contato.
9. `cliente_360` e `cliente_timeline` ganham os blocos/eventos novos (sem mudar os campos atuais).
10. Nova tela "Crédito 360" no menu da BU Crédito: clientes com OS ou pré-análise; colunas nome, produto de entrada, gerente, analista, status da OS mais recente, valor, data; filtros por analista, status, produto de entrada e gerente; clique abre a Visão 360 na aba Crédito.
11. Acesso: mantém quem já entra e inclui a BU Crédito na Visão 360 e na Crédito 360.

### O que vai aparecer "sem dado" (a confirmar no primeiro passo)
- Foto do cliente e cidade (sem fonte confirmada no contato).
- Selo de perfil, se nenhuma regra de perfil for definida — proposta: derivar da nota do índice (A+ = "Cliente Premium").
- The Club e Solar, se não houver produto identificável nas compras do cliente.
- Documentos, quando o cliente não tiver arquivos no CRM/consórcio.
- Minigráfico da saúde: só com histórico calculado a partir desta sprint (sem retroagir valores inventados).

## Testes com clientes reais
- Daniel Ferreira da Silva (OS-01518), Joab Cavalcante da Rosa (OS-01091), Fernando Gomes Costa (OS-01157, contrato assinado): abrir a Visão 360 e a aba Crédito, conferir OS, analista, eventos e marcos contra as tabelas.
- Pendências: vincular manualmente uma de cada tipo e criar um contato a partir do HARVEY; conferir autor, data e OS atualizadas.
- Reprocesso das 364 adiadas: contagens por status antes e depois.
- Testes de banco e do cálculo do índice (pesos e notas).
- Navegador: Crédito 360 com filtros e acesso por usuário da BU Crédito.

## Fora do escopo
Jornada pública, consulta por CPF e webhooks existentes não mudam. Nada será publicado.

## Detalhes técnicos
- Lógica nova em `hc_private`; vínculo manual via RPCs com checagem de admin/manager/coordenador, gravando `vinculado_por`/`vinculado_em`.
- Configuração dos pesos em `cliente_indice_pesos` (leitura autenticada, escrita admin).
- Página dividida em componentes por aba em `src/components/cliente360/`; Crédito 360 em `src/pages/Credito360.tsx`.
