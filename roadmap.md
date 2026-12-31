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
- [x] Ano Novo: término antecipado para 31/12/2026 23:59 (São Paulo) — FIM_ANO_NOVO e teste de data ajustados; ?anonovo=1 segue o mesmo prazo; não publicado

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
- [x] Decisões do Thobson: Radar incluído como renovação; sem gerente → Karen (atuais e futuras).
- [x] Idempotência/limpeza Hubla aplicada em 31/12/2026 16:33–16:45 UTC com ok do Thobson (ver bloco abaixo).
- [ ] Três vendas sem cartão ativo: fora desta correção, aguardam autorização específica.
- [ ] Contagem independente de contratos, no-show, reagendamento, adimplência e ranking
- [x] NÃO publicar


# Decisões do Thobson — 31/12/2026 15:54 UTC
- [x] Incluir Radar de Leilões + Renovação 2026 em vendas e produtos finais como A006/renovação; conferir painel × banco.
- [x] Renovação sem gerente identificável: Karen Nazario como dona, etapa Renovação, fora do rodízio (atuais e futuras).
- [x] Backup completo + rollback testado antes da correção das renovações atuais sem gerente.
- [x] Preparar idempotência da entrada Hubla + limpeza de histórico repetido, com backup/rollback, testes e contagem; NÃO aplicar essa parte.
- [x] Não publicar o front.

- [x] Karen: 33 atribuídos, 0 mudanças em etapa/etiquetas/compras/último atendimento; backup lote karen_sem_gerente_20261231_1554; rollback ensaiado com 0 diferenças de negócio.
- [x] Radar: 14 compras/R$ 38.216,04 na fonte atual; mesmos registros nos dois indicadores; 253 comparações sem divergência e 9 casos locais.
- [x] Preparação Hubla: 387 itens/361 cartões; 313 eventos e 50 atividades projetados; 12 grupos de testes locais passaram. Nenhuma limpeza aplicada.

# Hubla — aplicação autorizada pelo Thobson — 31/12/2026 16:33 UTC
- [x] Ensaio no banco real em transação desfeita: 390 itens/364 cartões, 319 eventos, 53 atividades = plano (387/361/313/50) + 3 compras repetidas que chegaram depois da contagem; 0 diferenças após desfazer.
- [x] Cópia de segurança: lote hubla_limpeza_20261231_1640 (364 cartões, 364 contatos, 1.859 eventos, 3.467 atividades, regra anterior).
- [x] Regra de entrada idempotente aplicada (aviso newsale ignorado, uma compra por vez por cliente); teste desfeito dentro da própria migração.
- [x] Limpeza executada: 390 compras repetidas em 364 cartões, 319 eventos (264 nova_compra + 55 renovacao), 53 atividades; 0 compras reais perdidas; 182 entradas preservadas.
- [x] Fora da limpeza: 135 avisos ainda nos cartões (132 sem a compra real correspondente no mesmo cartão por data + 3 ambíguos).
- [x] Painel × banco antes e depois: 253 comparações, 0 divergências, valores idênticos.
- [x] Desfazer ensaiado contra a cópia real (com volta da regra): 0 diferenças em cartões, eventos e atividades.
- [ ] 135 avisos que ficaram: decisão do Thobson sobre tratar ou manter.
- [x] NÃO publicar o front; nenhuma edge function alterada.

# Renovação não é produto final — Thobson — 31/12/2026 16:56 UTC
- [x] Levantamento: A006/renovação entrava em Produtos finais (Incorporador), Vendas do Incorporador (Pós-Venda), Ranking SDR/Closer e linha Parceria do Resumo; funil "parcerias" do Resumo e Business Health não tinham renovação.
- [x] Inclusão do Radar + Renovação desfeita; regra única produto_final_codigo aplicada no banco (vale no publicado).
- [x] "Compras de renovação" virou indicador próprio do Pós-Venda; grupo Renovação saiu do card de vendas.
- [x] Conferência painel × banco: 253 comparações, 0 divergências; teste da regra (16 casos) passou.
- [x] Ranking 2026: 453 renovações deixaram de contar (231 atribuídas, 693 pontos).
- [x] Rótulos, card novo e linha de renovação do Resumo só no preview. NÃO publicar.
- [x] "A009 - Renovação Parceiro MCF": Thobson confirmou que A009 é produto final; código decide antes do nome, então voltou a produtos finais e saiu das compras de renovação.

# Código antes do nome no Painel do CEO — Thobson — 31/12/2026 17:23 UTC
- [x] A009 e demais códigos finais prevalecem sobre "renova" no nome; A006 continua renovação; nome só decide sem código.
- [x] Só leitura do painel: classificação, Resumo e conferência; dados, entrada, distribuição e webhooks intactos.
- [x] Novembro: Vendas/Produtos finais 153 → 154; valor R$ 903.871,35 → R$ 904.684,48; Compras de renovação 8 → 7.
- [x] Conferência painel × banco: 253 comparações, 0 divergências; teste local da precedência passou.
- [x] Ranking 2026: 9 compras A009 voltam ao total de produtos (1.919 → 1.928); atribuídos 1.707 e pontos 7.440 não mudam.
- [x] NÃO publicar o front.
