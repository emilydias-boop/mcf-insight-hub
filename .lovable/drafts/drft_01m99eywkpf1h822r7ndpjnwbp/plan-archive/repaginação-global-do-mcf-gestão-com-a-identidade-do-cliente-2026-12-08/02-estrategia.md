## 2. Estratégia em camadas

### (a) Tema global, isolado da área pública
- Nova folha `src/styles/tema-mcf.css` com a paleta do Cliente 360 (azul-marinho, lima, bordas azuladas), raio maior, as 7 cores temáticas (lima, esmeralda, âmbar, roxo, azul, vermelho, neutro) e as classes de eyebrow, ícone em círculo, pill, card temático — promovidas de `c360.css` para uso geral.
- Tudo preso a uma classe (`tema-mcf`) que o `MainLayout` coloca na raiz da página ao montar e retira ao desmontar. Assim as janelas flutuantes (que nascem fora do layout) também recebem o tema, e as 11 telas públicas/TV nunca recebem.
- Tema claro: versão clara equivalente (fundo claro frio, mesmo lima e mesmas cores temáticas). Ver decisão 1.
- `c360.css` continua valendo no Cliente 360; ao final ele passa a herdar do tema global e o código duplicado é removido.

### (b) Tipografia
- Risco mais alto do projeto: aumentar a fonte raiz mexe em todo espaçamento e largura do app.
- Proposta: manter as três opções de Aparência e subir a escala (Pequena 8→11px, Média 10→13px, Grande 12→15px de base — valores a calibrar por captura), em vez de ampliar tela a tela como o Cliente 360 faz. Mínimo de 12px em qualquer texto no celular.
- Entra como etapa própria, com capturas antes/depois, porque é onde mais coisas podem estourar. Ver decisão 2.

### (c) Layout, sidebar e cabeçalho
- Fundo com o gradiente discreto do Cliente 360, cabeçalho de 56px com alvos de 44px, sidebar com item ativo em pill lima e rótulos de grupo em eyebrow.
- Os três pontos de ligação do Natal não são tocados; só mudam cores via tema. Verificação específica: luzes, neve, gorro e easter egg continuam visíveis e clicáveis.
- Área de conteúdo sem rolagem lateral: o conteúdo rola só na vertical; o que for largo rola dentro do próprio bloco.

### (d) Componentes base
| Componente | Mudança |
|---|---|
| Card | borda/gradiente temático, raio 16px, variante por tema (padrão neutro) |
| Tabs | pill lima no ativo, rolagem horizontal com encaixe quando não couber |
| Button / Input / Select (gatilho) | altura mínima 44px no celular, raio 12px |
| Badge | estilo pill com as cores temáticas |
| Table | cabeçalho em caixa alta, linhas de 44px, rolagem horizontal própria no contêiner; modo cartão opcional por tela |
| Dialog / AlertDialog | largura máxima `100vw − 2rem`, altura máxima ~90% da tela, corpo rolável, cabeçalho e rodapé fixos |
| Sheet | largura máxima 100% da tela, rolagem interna, área segura do iOS |
| Popover / Select / DropdownMenu / Tooltip | margem de colisão de 8px, altura máxima pela tela disponível, rolagem interna |
| Camadas | escala única: sidebar < cabeçalho < sheet/dialog < popover/select/menu < aviso, para que listas abram por cima de diálogos e da sidebar |
| Avisos | cores do tema, sem cobrir botões de ação no celular |

### (e) Ajustes por tela
Só onde a base não resolver: cores fixas (os 101 + 58 arquivos, começando pelos mais usados), tabelas largas que merecem modo cartão no celular, medidas fixas em pixels que cortem conteúdo, e gráficos (paleta única derivada das cores temáticas, eixos e dicas legíveis nos dois temas).

## 3. Responsividade e usabilidade (critério de aceite por tela)
- 360, 375, 768, 1024, 1440 e 1920px: nenhuma informação cortada, sem rolagem lateral da página.
- Tabelas largas: rolagem própria ou cartões abaixo de 768px.
- Toda janela flutuante cabe na tela, rola por dentro, abre por cima da sidebar e de outros diálogos, e é clicável no celular.
- Botões e alvos de toque ≥ 44px no celular; texto ≥ 12px.
- `prefers-reduced-motion` respeitado em qualquer animação nova.

## 4. Riscos e como ficam contidos
| Risco | Contenção |
|---|---|
| Telas públicas (`/reclamacao`, `/termo`, sala de check-in, login) | o tema só existe enquanto o layout logado está montado; captura antes/depois para provar que não mudaram |
| Telas de TV e BI público | mesma isolação; ficam fora do escopo |
| Modo TV aberto de dentro da área logada (prévia de campanha, Meta de Cobrança) | verificação dedicada; se herdar o tema e piorar, recebe exceção explícita |
| Gráficos com cores fixas | tratados na camada (e), tela a tela; não mudam na etapa 1 |
| Tema claro | versão clara junto com a escura, ou adiado (decisão 1) |
| Aumento de fonte quebrar grades densas (Kanban, agendas, fechamentos) | etapa separada e calibrada por captura; reversível em um ponto só |
| Fluxo Pós-Venda (iframe isolado) | conteúdo interno não é tocado; só a moldura |
| Natal | pontos de ligação intactos + verificação visual |
| Telas operacionais críticas (discador, softphone, agenda, pagamentos) | só aparência; nenhum manipulador, consulta ou permissão alterado; conferência por diff |

## 5. Verificação
- Capturas em 375, 768 e 1440px (mais 360 e 1920 nas telas de tabela) de: Home, Chairman, CRM Negócios (Kanban), Agenda, Contas a Receber (listagem e esteira), Consórcio Pagamentos e Cobrança, Pós-Venda, Cliente 360, Sala de crise, Academia, RH Estrutura, Admin Usuários, Aparência.
- Para cada uma: abrir um diálogo, um select dentro do diálogo, um sheet e o menu da sidebar no celular.
- Capturas antes/depois das 11 telas públicas/TV, que devem ficar idênticas.
- Medição automática de rolagem lateral e de alvos < 44px por tela.
- Typecheck, build e os 43 arquivos de teste existentes.
- Limitação conhecida: até aqui não consegui entrar com usuário logado no preview. Para as capturas das telas internas vou precisar de uma sessão de teste; sem ela, a verificação fica restrita a montagens isoladas dos componentes, e eu digo isso claramente a cada etapa.

## 6. Etapas
| Etapa | Entrega | Tamanho |
|---|---|---|
| 1 | Tema isolado (escuro), layout/sidebar/cabeçalho, e base de Card, Tabs, Button, Badge, Dialog, Sheet, Popover, Select, menus e camadas | média |
| 2 | Tipografia maior (nova escala das 3 opções) com calibração por captura | média, maior risco |
| 3 | Table base + modo cartão nas tabelas mais usadas (A Receber, Consórcio, Admin) | média |
| 4 | Varredura por área: CRM e Agenda; Financeiro e Consórcio; Pós-Venda, Crédito, Sala de crise; RH, Academia, Admin; painéis executivos e gráficos | grande, 4–5 entregas |
| 5 | Tema claro (se aprovado), limpeza de `c360.css` duplicado, rodada final de capturas | pequena |

### O que você vê no preview ao fim da etapa 1
Todas as telas logadas já com fundo azul-marinho, sidebar e cabeçalho novos (Natal preservado), cards com borda temática, abas em pill lima, botões e campos maiores no celular, e todos os diálogos, painéis laterais e listas cabendo na tela e abrindo por cima da sidebar. Tamanho de letra, tabelas e gráficos ainda como hoje. Telas públicas e de TV idênticas.

## Decisões já tomadas (Thobson)
1. **Tema claro**: fica como está até a etapa 5. A etapa 1 só muda cores no tema escuro; as melhorias de uso (janelas dentro da tela, alvos de toque) valem nos dois temas.
2. **Tipografia**: subir a escala das três opções, como etapa 2 separada. Não entra agora.
3. **Sessão de teste**: não haverá. A verificação será por montagens isoladas dos componentes e do layout, e cada entrega dirá claramente o que não foi visto com usuário logado.

## Escopo exato da etapa 1 (a implementar após esta aprovação)
- Tema escuro isolado em `.tema-mcf`, ligado e desligado pelo `MainLayout`.
- Layout: fundo com gradiente discreto, cabeçalho de 56px com botão de menu de 44px, sidebar com item ativo em pill lima e rótulos em eyebrow. Natal intacto.
- Base: Card, Tabs, Button, Badge, Input, Dialog, AlertDialog, Sheet, Popover, Select, DropdownMenu, Tooltip, avisos e escala de camadas.
- Telas públicas e de TV idênticas.
- Typecheck, build e testes. Sem publicar.

Dois ajustes em relação ao texto acima, para reduzir risco:
- A rolagem lateral da área de conteúdo **não** é bloqueada nesta etapa: bloquear agora cortaria tabelas largas que ainda não têm rolagem própria. Isso é resolvido junto com as tabelas (etapa 3).
- A largura dos diálogos é limitada à tela no celular; diálogos com largura fixa definida pela própria tela são tratados na varredura por área (etapa 4).

## Detalhes técnicos
- Novo `src/styles/tema-mcf.css`, importado em `src/main.tsx` logo depois de `index.css` (precisa vir depois das classes utilitárias).
- `MainLayout.tsx`: efeito que coloca/retira `tema-mcf` na raiz do documento, mais três classes de marcação (área de conteúdo, cabeçalho, botão de menu). Os pontos do Natal não são tocados.
- `AppSidebar.tsx` não é alterado: item ativo e rótulos são estilizados pelos atributos que a sidebar já expõe; o fundo natalino fica em outro elemento/propriedade.
- Em `src/components/ui` (`card`, `tabs`, `button`, `badge`, `input`, `select`, `dialog`, `alert-dialog`, `sheet`, `popover`, `dropdown-menu`, `tooltip`, `sonner`): apenas uma classe de marcação em cada peça (ex.: `ui-card`, `ui-dialog`). Nenhuma propriedade ou comportamento muda; sem `.tema-mcf` na raiz essas classes não fazem nada, o que garante as telas públicas idênticas.
- Regras visuais com peso mínimo (`:where`) para que classes definidas pela própria tela continuem vencendo; exceções deliberadas: aba ativa em lima, alvos de 44px no celular e a camada dos flutuantes.
- Camadas: janelas ficam em 50 como hoje; todo flutuante (popover, select, menus, tooltip) sobe para 250, acima dos diálogos que hoje usam 100–200; avisos e o webfone continuam por cima.
- Janelas: altura máxima pela tela com rolagem interna; flutuantes limitados ao espaço disponível informado pelo próprio componente.
- Nenhuma alteração em `supabase/`, hooks de dados, guards de rota ou `App.tsx`.
