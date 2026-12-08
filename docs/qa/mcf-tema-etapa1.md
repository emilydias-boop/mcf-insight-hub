# MCF — etapa 1 visual (draft, não publicado)

## Escopo
Novo `src/styles/tema-mcf.css` importado depois do tema existente em `src/main.tsx`.
`MainLayout` liga/desliga `tema-mcf` no documento e recebe marcações do fundo/cabeçalho/menu.
Os componentes base receberam apenas classes inertes fora desse escopo: Card, Tabs, Button,
Badge, Input, Dialog, AlertDialog, Sheet, Popover, Select, DropdownMenu, Tooltip, Sonner e Toast.
AppSidebar e todo Natal permanecem sem alteração. A sidebar usa os atributos já existentes.
Tema claro mantém cores e raios existentes; fonte raiz não muda (8px na opção pequena).

## Checks
- 43 arquivos de testes existentes executados com bun, sequencialmente: todos passaram.
- Build de produção passou (aviso existente sobre pacotes grandes).
- Typecheck automático: build OK após alterações.
- Montagem isolada usando os componentes reais, sem dados/rede/sessão: 375, 768, 1440px.
- Conferidos: ausência de overflow da montagem; alvos móveis >=44px;
  diálogo longo rolável, select no diálogo, popover clicável sobre diálogo,
  sheet com select, dropdown longo, alertdialog, aviso e tooltip.
- Natal: luzes/sidebar mobile; easter egg acionado por três cliques em desktop.
- Tema claro: cores, borda, raio e tamanho de fonte do Card idênticos com/sem o tema.
- /auth, /reclamacao e /tv: capturas antes/depois e estilos do controle comparados, idênticos;
  nenhuma delas recebe tema-mcf.
- Diff: sem supabase, hooks, guards, App.tsx, AppSidebar, Natal ou componentes de TV alterados.
- Montagem temporária removida; capturas/scripts apenas em /tmp/browser/mcf-stage1.

## Limitações
Não houve sessão logada. Não conferidas telas operacionais reais nem todos os formulários
públicos/TV com dados/tokens reais; isolamento dos restantes verificado pelo escopo no código.
Não há garantia de ausência de overflow em todas as 169 páginas nesta etapa.
Diálogos com larguras próprias, organização de rodapé/cabeçalho e tabelas/gráficos específicos
continuam para as etapas de varredura; aqui o conteúdo rola sem reestruturar formulários.
Fonte maior só etapa 2; tabelas só etapa 3; versão clara nova só etapa 5.
