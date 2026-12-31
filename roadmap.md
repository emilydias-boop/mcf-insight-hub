# Roadmap — Izabela Freitas (analista de RH)

- [x] Dados registrados: analista de RH, fixo R$ 4.000,00, e-mail izabela.freitas@minhacasafinanciada.com, admissão 16/12/2026
- [x] Respostas do Thobson: admissão 16/12/2026; exclusividade = telas **e** dados
- [x] Conferir o que o perfil RH lê hoje no banco (telas e dados)
- [x] Criar colaboradora no RH; contrato e jornada vazios por não terem sido informados
- [x] Preparar bloqueios individuais no menu e ResourceGuard e leitura de seis tabelas; não equivale ainda a isolamento completo
- [ ] Isolamento completo: ainda exige revisar RPCs com privilégios elevados, demais tabelas e acesso direto a telas sem ResourceGuard
- [ ] Criar conta e vincular bloqueios: depende de sessão administrativa autorizada; não liberar antes do isolamento completo
- [x] Compilação da plataforma OK; teste de bloqueio das seis tabelas passou em PostgreSQL isolado
- [ ] Conferir com a conta criada: depende da criação segura da conta
- [x] NÃO publicar

# Roadmap — 26/12/2026 (Thobson)

- [x] Remover o tema de Natal do app (front apenas)
- [x] DESIGN.md na raiz; Cliente 360 › Consulta no novo design, preso a data-ds="mcf"
- [x] Busca mais rápida: nova RPC c360_buscar_agrupado_v2 (antiga mantida), debounce, cancelamento, cache, prefetch
- [x] Painel do CEO: rótulo da aba "Lucro Operacional" → "Business Health" (valor/URL/conteúdo iguais)
- [x] Linha do tempo do cliente (cliente_timeline) corrigida na própria função (mesma assinatura); teste em src/lib/cliente360Timeline.test.ts
- [x] NÃO publicar

# Roadmap — 27/12/2026 (Thobson) — Design System MCF em todo o app

- [x] Etapa 1 (base): tokens globais, menu Frost/Graphite, componentes base, cartões neutros, letra padrão 15px, densidade global
- [x] Etapa 2 (padrões comuns + áreas de formulário)
- [x] Etapa 3 (CRM e relacionamento): Kanban, gaveta, agendas R1/R2, Pós-Venda, Crédito 360, Sala de crise, Agenda MCF
- [x] Etapa 4 (Consórcio e Financeiro): cotas, Adicionar Carta, consultas, pagamentos, cobrança, A Receber, Esteira, Fechamentos
- [x] Etapa 5 (Academia, painéis e acabamento): Academia, painéis, paleta única dos gráficos, limpeza e auditoria
- [ ] Publicar: aguarda a confirmação do Thobson depois do teste logado
- [x] NÃO publicar
- [x] Design System etapa 2 (padrões comuns + áreas de formulário): tabelas em cartões no celular (30 tabelas), janelas, painéis laterais, formulários, estados vazio/erro; linha de 1px do Cliente 360 corrigida

# Roadmap — 28/12/2026 (Thobson) — Menu lateral

- [x] Nova ordem do menu; Centro de Controle (nova aba, só admin); Agenda MCF só admin; Cliente 360 acima das BUs
- [x] Conferido com admin e não-admin simulados, dois temas, recolhido e 390px; teste em src/components/layout/menuOrdem.test.ts
- [x] NÃO publicar

# Ano Novo 2027 — Thobson
- [x] Abertura por sessão, fogos leves na sidebar e encerramento automático
- [x] Testes de data/sessão e visual claro/escuro, 1280/390, reduzido, pular e recarga (sessão simulada; conta real não disponível)
- [x] NÃO publicar
- [x] Refinar cidade e recuperar composição ilustrada do Natal sem reativar o tema
- [x] Conferir ilustração em claro/escuro, 1280/390 e repetir testes dos controles (sessão simulada)

- [x] Ano Novo: retirados elementos natalinos e animados trem/carros/avião; temas, 1280/390, reduzido e controles conferidos em sessão simulada
- [x] Ano Novo: cena refeita como ilustração vetorial (veículos detalhados, fundo opaco, enquadramento por tela); conferido claro/escuro, 1280/390, reduzido e controles; não publicado

- [x] Ano Novo: fogos maiores da sidebar com contraste AA; abertura 10s e revelação MCF CAPITAL; temas, 1280/390, aberto/recolhido e controles conferidos em sessão simulada; não publicado

- [x] Ano Novo: tempos medidos antes/depois (1x e CPU 4x), linha do tempo de 10s em relógio único (explosão + MCF CAPITAL aos 6,2s por 3s, véu opaco até 9,4s), reabertura ?anonovo=1 só admin; temas, 1280/390, reduzido e controles conferidos em sessão simulada; não publicado

## /auth — 28/12/2026
- [x] Formulário no DESIGN.md sem alterar autenticação
- [x] Composição fictícia Cliente 360, Kanban e agenda
- [x] Conferir 1280/1920/390, temas, movimento reduzido, contraste AA (mínimo 4,8:1) e login/recuperação simulados; capturas entregues
- [x] Não publicar

# Roadmap — 28/12/2026 (Grimaldo Neto) — leitura

- [x] Colar o JSON completo de relatorio_diario_operacoes('2026-12-27'); somente leitura, sem alterar nada e sem publicar

## 30/12/2026 (Grimaldo Neto) — leitura
- [ ] Plano da função de envios do Pós-venda que viraram R1: aguardando aprovação
- [x] Cruzar origem de anúncio das entradas A010 (set–nov/2026) com o comercial; somente SELECT

# Roadmap — 31/12/2026 (Thobson) — Renovações no Pós-Venda

- [x] Regra de entrada, etapa "Renovação", etiquetas, backup, correção e rollback escritos em .lovable/renovacao-pos-venda/ (NÃO aplicados)
- [x] Teste dos 6 cenários + correção + rollback em transação desfeita (passou; rollback devolveu tudo idêntico)
- [x] Lista dos 80 cartões entregue ao Thobson
- [x] Respostas do Thobson: 50 renovações seguem com a Karen; cartão em atendimento fica onde está; Guilherme × Mauro não unidos; Amanda fora
- [x] Regra de entrada e etapa "Renovação" aplicadas no banco; 6 cenários conferidos em transação desfeita
- [x] Backup (lote renovacao_20261231) + correção executados: 80 cartões, 55 em Renovação (50 Karen), 6 unidos, 1 troca de dono; desfazer testado com 0 diferenças
- [x] Painel do CEO: indicador "Renovações", fila de Renovações por gerente e grupo "Renovação" no comparativo (funções de leitura no banco; telas só no preview)
- [x] NÃO publicar

# Roadmap — 31/12/2026 (Thobson) — Painel do CEO recolhível
- [x] Filas de Novos licenciados e Renovações, encaminhamentos ao Consórcio, OS do Crédito, rankings, detalhes e lista de vendas recolhidos por padrão
- [x] Cabeçalho com resumo, botão Expandir/Recolher, chevron e aria-expanded; conteúdo montado ao abrir
- [x] Build automático OK; sessão logada não disponível para conferência visual nesta rodada
- [x] NÃO publicar

# Roadmap — 31/12/2026 (Thobson) — Auditoria do Painel do CEO

- [x] Pós-Venda: causas das divergências (registro repetido da Hubla, regra só pós-31/12, falhas, sem gerente)
- [x] Leitura corrigida: clientes que renovaram, compras de renovação, cartões criados, falhas sem cartão
- [x] Comparação: percentual só quando justo; base parcial / sem base
- [x] Semana: sete dias de início conferidos no banco e em teste; tela não mostra números do filtro anterior
- [x] Conferência painel × banco (205 comparações, todas conferem) nas quatro abas; resultado em .lovable/ceo-auditoria
- [ ] Conferir na tela logada: depende de sessão de admin, indisponível neste projeto
- [ ] Decisões do Thobson: renovações sem gerente; registro repetido da Hubla no Pós-Venda; 3 vendas sem cartão; "Radar de Leilões + Renovação 2026" como produto final
- [ ] Contagem independente de contratos, no-show, reagendamento, adimplência e ranking
- [x] NÃO publicar

