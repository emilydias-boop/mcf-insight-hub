# Design System MCF em todo o app (só planejamento)

Objetivo: levar a aparência do Cliente 360 › Consulta (DESIGN.md: Frost claro / Graphite escuro, acento lima, Outfit + Geist Mono, raio 20px, rótulos mono) para toda a área logada. Só visual e de interação. Nada é publicado sem a confirmação do Thobson.

## 1) Inventário e risco

Números medidos no código hoje: 175 páginas, 201 rotas, 54 componentes base, 403 arquivos com cartão, 259 com janela (pop-up), 40 com painel lateral, 197 com tabela, 96 com abas, 27 com gráfico, 10 com quadro de arrastar.

| Área | Tamanho | O que pesa | Risco |
|---|---|---|---|
| Shell: menu lateral, topo, avisos, banner de presença | 4 componentes + base | aparece em todas as telas | Alto (alcance) |
| Componentes base (botão, cartão, campo, tabela, abas, janela, selo, menu) | 54 | herdados por tudo | Alto (alcance) |
| CRM das BUs (Incorporador, Consórcio, Pós-Venda, Crédito, War Room), agendas R1/R2 | 42 páginas, 222 componentes | 5 quadros Kanban, 89 janelas, 1.537 cores fixas | Muito alto |
| Consórcio (cotas, pagamentos, cobrança, loteria) | 107 componentes | 30 tabelas, 57 janelas, 538 cores fixas | Alto |
| Financeiro / A Receber / Esteira / Receita | 43 componentes | 14 tabelas grandes, cartões no celular, 355 cores fixas | Alto |
| SDR, Closer, Fechamentos, Premiações | ~95 componentes | 20+ tabelas, gráficos, 660 cores fixas | Médio-alto |
| Relatórios, Painel do CEO, Chairman, Diretoria, Home | ~70 componentes | gráficos, tabelas, 263 cores fixas | Médio |
| RH, Meu RH, Governança, Check-in, Patrimônio | ~90 componentes | formulários e janelas | Médio |
| Admin, Usuários, Configurações, Automações, Playbook | ~50 componentes | formulários, 1 quadro | Médio-baixo |
| Marketing, BU Solar, BU Marketing | ~20 componentes | tabelas | Baixo |
| Sala de crise, Crédito 360, Agenda MCF | já usam a base visual do Cliente 360 (versão antiga) | poucos ajustes | Baixo |
| Cliente 360 › Consulta | pronto | precisa ficar idêntico | Baixo (regressão) |
| Academia | 12 páginas | identidade escura própria será substituída | Médio |
| Login (/auth), Jornada, consulta por CPF, /reclamacao, Termo de assinatura, BI público, TV | fora do layout logado | não recebem o tema hoje | Fora |

## 2) Estratégia técnica

Situação atual confirmada no código:
- O tema logado (`tema-mcf.css`) só vale enquanto o layout logado está montado: a classe `tema-mcf` entra no `<html>` pelo MainLayout e sai ao sair dele. Telas públicas, TV e login nunca a recebem.
- Os componentes base já carregam classes inertes (`ui-card`, `ui-btn`, `ui-input`, `ui-tab`, `ui-dialog`, `ui-th`…) e o tema os estiliza com especificidade zero (`:where(.tema-mcf)`), então a classe da própria tela sempre vence.
- Os tokens do Design System vivem só em `.c360[data-ds="mcf"]` (ds-mcf.css), com um mapa para as variáveis do app (`--background`, `--card`, `--primary`…).
- A raiz logada usa letra 11/13/15px (Pequena/Média/Grande); o Cliente 360 compensa e fica em 16px.
- Outfit e Geist Mono já são carregadas; o `index.html` carrega outras cinco famílias.

Como promover:
1. **Tokens globais.** Mover o bloco de tokens (Frost, Graphite, lima, status com versão "tinta", raios, elevação, espaço, movimento, densidade) de `.c360[data-ds="mcf"]` para `html.tema-mcf` (claro) e `html.tema-mcf.dark` (escuro). Mesmo tempo de vida de hoje: nada chega às telas públicas.
2. **Tema atual.** `tema-mcf.css` continua sendo o único arquivo do tema logado. Os blocos de cor azul-marinho são substituídos pelos valores Frost/Graphite; as regras das etapas 1 a 5 (tabelas, cartões no celular, janelas, camadas) permanecem, porque leem as variáveis. Por decisão do Thobson em 27/12/2026, as cores temáticas dos cartões (lima, esmeralda, âmbar, roxo, azul) passam a neutro em todo o app, e só as de status (ok, atenção, erro) mantêm cor, sempre com texto ou ícone junto. O menu lateral deixa o azul-marinho e passa a Frost no tema claro e Graphite no escuro, como no Cliente 360 (decisão do Thobson em 27/12/2026).
3. **Componentes base.** Botão, cartão, campo, tabela, abas, janela, painel lateral, selo, menu suspenso, dica e aviso recebem raio, borda fina, elevação, altura de controle e foco pelo CSS das classes `ui-*`. Os arquivos dos componentes quase não mudam, então não há renderização extra.
4. **Especificidade.** Regras novas no mesmo padrão já usado: `:where(.tema-mcf)` para aparência e `.tema-mcf:is(.dark,.light)` só onde hoje já é assim. Nenhum `!important` novo. `ds-mcf.css` passa a conter apenas o que é próprio da tela Cliente 360; `data-ds="mcf"` fica como marcador.
5. **Cores fixas nas telas** (4.446 usos em 399 arquivos): não reescrever arquivo a arquivo. Os cinzas já são remapeados pelo tema; nos cartões, só as cores de status ficam, com ajuste central de contraste. Identificações de produto e BU ficam neutras, por texto ou ícone. Reescrita manual só onde a conferência mostrar falha de leitura.
6. **Gráficos.** Paleta única pela camada que já existe (`graficosMcf.ts`, variáveis `--g-*`), sem trocar a biblioteca.
7. **Modo compacto.** Vira preferência do app inteiro: atributo `data-density` no `<html>`, a mesma chave que o Cliente 360 já grava no navegador (sem banco), seletor ao lado do tamanho de letra. Muda só altura de linha, altura de controle, respiro e espaçamento, por token.
8. **Tamanho de letra.** Por decisão do Thobson em 27/12/2026, todos passam a 15px como padrão, o tamanho de corpo do DESIGN.md. Pequena/Média/Grande permanece disponível e cada pessoa pode trocar depois; a preferência salva é ajustada para 15px uma única vez na nova versão, sem banco, e as trocas posteriores continuam valendo.
9. **Desempenho.** Zero biblioteca nova e zero JavaScript novo por tela. Fontes uma vez só; remover do `index.html` as famílias que nenhuma tela usar mais, depois de conferir as públicas. Sombras e desfoques apenas em camadas já existentes; movimento só em `transform`/`opacity`, desligado com movimento reduzido. Medir tamanho do CSS e do pacote antes e depois de cada etapa.

## 3) Etapas

Conferência em todas: não há sessão logada de teste, então uso montagens isoladas com dados fictícios e capturas em claro/escuro × confortável/compacta × 1280px/390px; contagem automática de botões, campos, links e abas antes/depois (têm de ser iguais); verificação de rolagem lateral em 390px; contraste AA; comparação de capturas das telas públicas, TV e login (têm de ficar idênticas). Em cada etapa o Thobson confere logado no preview antes de publicar.

| Etapa | O que muda | Risco | Esforço |
|---|---|---|---|
| 1. Base | Tokens globais, fontes, componentes base, menu lateral, topo, densidade global. Cliente 360 passa a herdar e precisa ficar idêntico (comparação de capturas). O app inteiro muda de cor e forma de uma vez. | Alto | 28% |
| 2. Padrões comuns + áreas de formulário | Tabelas, cartões de tabela no celular, janelas, painéis laterais, formulários, estados vazio/carregando/erro. Aplicação em Admin, Usuários, Configurações, RH, Meu RH, Governança, Check-in, Patrimônio, Automações, Playbook. | Médio | 19% |
| 3. CRM e relacionamento | CRM das BUs, Kanban, gaveta do negócio, agendas R1/R2, Pós-Venda, Crédito 360, Sala de crise, War Room, Agenda MCF. O menu de seções em blocos permanece. | Muito alto | 24% |
| 4. Consórcio e Financeiro | Cotas, pagamentos, cobrança, loteria, A Receber, Esteira, Receita, Fechamentos, Premiações. | Alto | 14% |
| 5. Academia, painéis e acabamento | Academia: as 12 páginas entram no novo visual e deixam a identidade escura própria. Painel do CEO, Chairman, Diretoria, Relatórios, SDR/Closer, Marketing, Home; paleta dos gráficos; limpeza das regras antigas sem uso; auditoria final de contraste e de 390px. | Médio | 15% |

A etapa 1 já deixa o app coerente (cores, fontes, raios). As seguintes são acabamento por área e cada uma pode ser publicada sozinha. Os pesos foram recalculados com a Academia incluída.

## 4) O que recomendo deixar de fora ou adaptar

- **Telas públicas, TV e BI público:** ficam como estão (regra sua e decisão anterior).
- **Login (/auth):** está fora do layout logado; fica como está nesta rodada.
- **Academia:** entra no novo visual por decisão do Thobson em 27/12/2026; a identidade escura própria é substituída, com conteúdo e funcionalidades preservados.
- **Conteúdo do Fluxo do Pós-Venda e da Agenda MCF (Google):** são conteúdos embutidos; só a moldura muda.
- **Telefone Sonax e telas de fluxograma:** aparência interna mantida, para não afetar uso.
- **Cores nos cartões:** apenas status (ok, atenção, erro) mantêm cor; produto e BU ficam neutros, identificados por texto ou ícone. A paleta dos gráficos é tratada separadamente.
- **Menu de seções do CRM em blocos:** mantém o formato (a barra de pílulas foi rejeitada).
- **As 5 telas sem acesso pelo menu:** herdam a base, sem trabalho dedicado.
- **Tamanhos de letra fixos nas telas (1.395 usos):** não reescrever; o mínimo de 12px no celular já é garantido.
- **Contadores animados, transições de página e virtualização geral:** fora, para não arriscar desempenho.
- **E-mails, PDFs e documentos gerados:** não fazem parte.

## 5) Decisões registradas

1. **Menu lateral — decidido:** segue o novo visual; claro no tema claro e grafite no escuro, como no Cliente 360. Não permanece azul-marinho.
2. **Cartões coloridos — decidido:** viram neutros em todo o app, como no Cliente 360; apenas as cores de status (ok, atenção, erro) permanecem.
3. **Academia — decidido:** entra no novo visual; a identidade escura própria é substituída.
4. **Tamanho de letra — decidido:** todos passam a 15px como padrão; cada pessoa pode trocar depois.

As quatro decisões estão respondidas. A implementação continua aguardando o "pode seguir" do Thobson, e nenhuma etapa é publicada sem confirmação.

## Detalhes técnicos

- Arquivos da etapa 1: `src/styles/tema-mcf.css`, `src/components/cliente360/ds-mcf.css`, `src/components/layout/*`, `src/components/ui/*` (só classes), `src/contexts/AppearanceContext.tsx` (densidade), `index.html` (fontes), `src/styles/AGENTS.md`, `src/components/cliente360/AGENTS.md`.
- Sem migrações, sem funções, sem rotas, sem permissões em nenhuma etapa.
- Testes existentes do Cliente 360 (busca, linha do tempo, carteira) rodam a cada etapa; não são criados testes de aparência.
- Reversão: cada etapa é um conjunto de commits isolado; a etapa 1 pode ser desfeita restaurando dois arquivos de estilo.
