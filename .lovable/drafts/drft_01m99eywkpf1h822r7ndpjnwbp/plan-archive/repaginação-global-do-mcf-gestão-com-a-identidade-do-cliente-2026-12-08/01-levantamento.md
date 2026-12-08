# Repaginação global do MCF GESTÃO com a identidade do Cliente 360

Somente visual, dentro deste draft. Nenhuma migration, RPC, edge function, webhook, rota, regra, permissão ou dado muda. Nada é publicado.

## 1. Levantamento (lido no código nesta sessão)

### Rotas e páginas
192 caminhos declarados, 169 arquivos de página. Tudo que é logado passa por um único layout (`MainLayout` + `AppSidebar`).

| Área | Rotas (aprox.) | Observação |
|---|---|---|
| Admin / Configurações / Usuários | 25 | maior grupo, muitas tabelas |
| CRM compartilhado (Visão geral, Contatos, Negócios, Agenda, Discador, Agenda R2, R2 Carrinho) | 30 | as mesmas telas são reutilizadas por Incorporador, Consórcio, Pós-Venda e Crédito |
| Consórcio (inclui Pagamentos e Cobrança) | 12 | |
| Pós-Venda | 9 | o Fluxo roda em iframe isolado |
| RH / Governança / Meu RH | 12 | |
| Academia | 8 | layout próprio dentro do layout principal |
| Financeiro / A Receber / Receita / Transações | 12 | |
| Check-in / Atendimento | 5 | |
| Fechamento, premiações, relatórios, desempenho | 12 | |
| Chairman, CEO, Diretoria, Dashboard, Home | 5 | muitos gráficos |
| Crédito, Cliente 360, Sala de crise | 7 | Cliente 360 já está no visual novo |
| Marketing, Solar, Patrimônio, demais | ~20 | |
| Fora do layout (públicas e TV) | 11 | `/auth`, `/reset-password`, `/reclamacao`, `/termo/:token`, `/checkin/sala/:token`, 3 de `/bi/*`, 3 de `/tv/*` |

A Jornada pública e a consulta por CPF não têm tela neste app (não encontrei rota delas); como nada de backend muda, ficam intactas.

### Componentes compartilhados (arquivos que os usam)
Button 195, Card 160, Badge 120, Input 101, Select 76, Dialog 68, Table 67, Tabs 40, Tooltip 31, Popover 20, AlertDialog 17, Sheet 16, DropdownMenu 5; avisos (toast) em 423 arquivos. São 54 componentes base em `src/components/ui`.

Ou seja: tema + layout + cerca de 14 componentes base alcançam praticamente todas as telas logadas.

### Pontos de atenção encontrados
- **Letras reduzidas**: a fonte raiz do app é 50% (8px) por padrão, com opções Pequena/Média/Grande em Aparência (50% / 62,5% / 75%). O Cliente 360 contorna isso ampliando só a própria tela. Há 2.055 medidas fixas em pixels em 446 arquivos, que não acompanham a fonte raiz.
- **Tema claro existe** e é escolhido pelo usuário em Aparência.
- **Janelas**: Dialog, AlertDialog, Sheet e Popover base não têm altura máxima nem rolagem interna; nenhum componente flutuante define margem de colisão com a borda da tela.
- **Camadas**: todos os flutuantes usam o mesmo nível (50), avisos 100, sidebar 10–20.
- **Cores fixas**: 364 usos de cinza/branco/preto diretos em 101 arquivos e 276 cores em hexadecimal em 58 arquivos (boa parte em gráficos e TV). Essas não mudam sozinhas com o tema.
- **Gráficos**: 26 arquivos usam recharts.
- **Tabelas**: 221 arquivos com tabela; 91 já têm rolagem horizontal própria.
- **Natal**: a decoração se liga em 2 pontos do `AppSidebar` e 1 do `MainLayout`, e pendura uma classe na sidebar.
