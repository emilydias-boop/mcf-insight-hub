# DESIGN.md — Design System MCF (Frost / Graphite + Lima)

> Fonte da verdade visual e de interação para os apps da MCF Capital.
> Inspirado no kit "Mullion" (DIXI / @ignat.designer). Já aplicado no Centro de Controle MCF.
> Leia este arquivo inteiro antes de criar ou alterar qualquer tela.

> **Neste repositório (MCF Gestão):** documento de referência. Hoje o sistema está aplicado somente na tela
> Cliente 360 › Consulta, preso ao atributo `data-ds="mcf"` (arquivo `src/components/cliente360/ds-mcf.css`).
> As demais telas seguem a identidade atual do app.

---

## 0. Regras para o agente (Lovable, Claude Code, Cursor)

1. Esta é uma camada **visual e de interação**. Não altere regras de negócio, dados, rotas, autenticação, papéis, políticas (RLS), funções nem migrações, a menos que o pedido diga isso explicitamente.
2. Nunca rode DELETE/UPDATE no banco para "preparar" telas. Dados de exemplo só em rascunho e só com autorização.
3. Use **somente** os tokens e componentes deste sistema. Nenhuma cor, espaço, raio, sombra ou duração "solta" no código.
4. Toda tela nova existe nos **dois temas** (claro e escuro) e nas **duas densidades** antes de ser considerada pronta.
5. Todo estado precisa existir: vazio, carregando, erro, sucesso, sem permissão, 404.
6. Tudo que anima respeita `prefers-reduced-motion` (estado final direto).
7. Contraste WCAG AA em tudo. Status nunca só por cor.
8. Implementação leve: CSS transitions + Web Animations API + View Transitions API. **Proibido** adicionar framer-motion, GSAP, lottie ou similares só para animar.
9. Stack de referência: React + TypeScript + Tailwind v4 + shadcn/ui, com tokens em CSS variables.

---

## 1. Princípios (em ordem de prioridade)

1. **Clareza antes de beleza.** Cada tela responde em 3 segundos: o que está acontecendo, o que precisa de mim, o que faço agora.
2. **Um produto, não peças.** Mesmas regras, dados e pessoas em todas as telas.
3. **Monocromia com um acento.** Neutros fazem 90% da interface. O lima aparece só onde há ação, destaque ou "é com você".
4. **O dado é o herói.** Números grandes, sempre com comparação e contexto.
5. **Movimento com propósito.** Toda animação explica algo: de onde veio, para onde foi, o que mudou.
6. **Todo estado existe.**
7. **Tokens são a fonte da verdade.**
8. **Legível por humanos e por IA.**

---

## 2. Os 5 traços que identificam o sistema

1. **Fundo neutro frio, quase monocromático.** Cinza frio no claro, grafite no escuro. Nunca branco puro como fundo de página.
2. **Um único acento neon lima**, usado SÓ no que pede ação ou destaque: chip "Esperando você", item atual/selecionado em gráficos, etapa concluída, badge de pendências, anel de foco. **Nunca lima como cor de texto sobre fundo claro.** Lima como fundo leva texto quase preto.
3. **Cartões com raio grande (20px)** e sombras suaves em camadas no claro; no escuro, sombra vira borda sutil (branco 8–10%) + leve brilho interno.
4. **Números-herói gigantes** (56–72px, peso 500, tracking apertado, `tabular-nums`) com **rótulos pequenos em fonte mono** (11–12px, caixa alta, letter-spacing 0.06em, cor muted).
5. **Microcópia humana e específica em português**: "Esperando você", "Precisa de você", "Lento · 3,1×", "Ocioso há 14 min", "Nada foi perdido. Tente de novo." Botões com verbos ("Aprovar", "Mover lead"), nunca "OK".

---

## 3. Tokens

### 3.1 Cor — tema claro "Frost" e escuro "Graphite"

Cole no CSS global (Tailwind v4: `src/styles.css` ou `src/index.css`). Mapeie para as variáveis do shadcn (`--background`, `--card`, `--primary` etc.) no bloco `@theme inline` que o projeto já tiver.

```css
:root {
  /* ---------- Acento (troque só aqui para rebrand) ---------- */
  --accent-lime: oklch(0.93 0.22 128);
  --accent-lime-strong: oklch(0.72 0.19 130);   /* pontos/anel de foco no claro (contraste) */
  --accent-lime-soft: color-mix(in oklab, var(--accent-lime) 18%, var(--card));
  --accent-lime-foreground: oklch(0.18 0.04 130);

  /* ---------- Frost (claro) ---------- */
  --background: oklch(0.955 0.004 250);
  --card: oklch(0.985 0.002 250);
  --card-elevated: oklch(1 0 0);
  --popover: oklch(1 0 0);
  --foreground: oklch(0.17 0.006 260);
  --card-foreground: var(--foreground);
  --popover-foreground: var(--foreground);
  --muted: oklch(0.935 0.004 250);
  --muted-foreground: oklch(0.52 0.01 255);
  --border: oklch(0.91 0.005 250);
  --input: oklch(0.91 0.005 250);
  --ring: var(--accent-lime-strong);

  /* Botão primário = preto no claro */
  --primary: var(--foreground);
  --primary-foreground: oklch(0.985 0.002 250);
  --secondary: var(--muted);
  --secondary-foreground: var(--foreground);
  --accent: oklch(0.94 0.004 250);
  --accent-foreground: var(--foreground);

  /* Status (fixos, não mudam com o acento) */
  --status-success: oklch(0.62 0.16 150);
  --status-warning: oklch(0.72 0.15 75);
  --status-error: oklch(0.62 0.21 27);
  --status-info: oklch(0.6 0.13 240);
  --status-neutral: oklch(0.6 0.01 255);
  --destructive: var(--status-error);
  --destructive-foreground: oklch(0.99 0 0);

  /* Gráficos: monocromáticos; lima = atual/selecionado; vermelho = problema */
  --chart-1: var(--foreground);
  --chart-2: oklch(0.45 0.008 255);
  --chart-3: oklch(0.62 0.008 255);
  --chart-4: oklch(0.78 0.006 255);
  --chart-5: oklch(0.88 0.004 255);
  --chart-highlight: var(--accent-lime);
  --chart-alert: var(--status-error);

  /* Sidebar */
  --sidebar: var(--background);
  --sidebar-foreground: var(--foreground);
  --sidebar-accent: var(--card-elevated);
  --sidebar-accent-foreground: var(--foreground);
  --sidebar-border: var(--border);
  --sidebar-primary: var(--accent-lime);
  --sidebar-primary-foreground: var(--accent-lime-foreground);
  --sidebar-ring: var(--ring);
}

.dark {
  /* ---------- Graphite (escuro) ---------- */
  --accent-lime-strong: var(--accent-lime);
  --background: oklch(0.13 0.004 260);
  --card: oklch(0.17 0.005 260);
  --card-elevated: oklch(0.20 0.006 260);
  --popover: oklch(0.20 0.006 260);
  --foreground: oklch(0.96 0.003 260);
  --muted: oklch(0.22 0.006 260);
  --muted-foreground: oklch(0.68 0.01 255);
  --border: oklch(1 0 0 / 9%);
  --input: oklch(1 0 0 / 12%);

  /* Botão primário = branco no escuro */
  --primary: var(--foreground);
  --primary-foreground: oklch(0.15 0.005 260);
  --accent: oklch(0.24 0.008 260);

  --status-error: oklch(0.66 0.21 27);
  --chart-2: oklch(0.78 0.006 255);
  --chart-3: oklch(0.6 0.008 255);
  --chart-4: oklch(0.45 0.008 255);
  --chart-5: oklch(0.32 0.006 255);
}
```

**Presets de acento** (trocar `--accent-lime` e `--accent-lime-foreground`):

| Preset | `--accent-lime` | `--accent-lime-foreground` |
| --- | --- | --- |
| Lima (padrão MCF) | `oklch(0.93 0.22 128)` | `oklch(0.18 0.04 130)` |
| Menta | `oklch(0.88 0.13 170)` | `oklch(0.2 0.04 170)` |
| Âmbar | `oklch(0.84 0.16 75)` | `oklch(0.22 0.05 70)` |
| Pervinca | `oklch(0.78 0.11 275)` | `oklch(0.18 0.05 275)` |

### 3.2 Tipografia

- **Interface e títulos:** `Outfit` (Google Fonts, pesos 400/500/600).
- **Rótulos, breadcrumbs, horários, durações, IDs, códigos, cabeçalhos de tabela:** `Geist Mono` (400/500).
- Números sempre com `font-variant-numeric: tabular-nums` em KPIs e tabelas.
- Títulos com hierarquia em duas cores (preto + cinza) em vez de aumentar tamanho.

| Estilo | Tamanho / altura | Peso | Uso |
| --- | --- | --- | --- |
| `display-hero` | 64–72 / 1.0, tracking -0.03em | 500 | KPI-herói |
| `display` | 48 / 1.05, tracking -0.02em | 500 | KPI secundário |
| `h1` | 32–36 / 1.15, tracking -0.02em | 500 | Título de página |
| `h2` | 22–24 / 1.25 | 500 | Título de seção/cartão |
| `h3` | 17–18 / 1.3 | 500 | Subtítulo |
| `body` | 15 / 1.5 | 400 | Texto padrão |
| `body-sm` | 13–14 / 1.45 | 400 | Texto secundário, células |
| `label-mono` | 11–12 / 1.2, caixa alta, +0.06em | 500 | Rótulos, breadcrumb, cabeçalho de tabela |
| `caption` | 12 / 1.4 | 400 | Notas, legendas |

```css
@theme inline {
  --font-sans: "Outfit", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Outfit", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, monospace;
}
@utility label-mono {
  font-family: var(--font-mono);
  font-size: 11px; line-height: 1.2; font-weight: 500;
  letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--color-muted-foreground);
}
@utility tabular { font-variant-numeric: tabular-nums; }
```

Mínimos: corpo 14px no desktop; campos 16px no mobile (evita zoom no iOS).

### 3.3 Espaço, raio, elevação, densidade

```css
:root {
  /* Espaço — base 4 */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px; --space-16: 64px;

  /* Raios */
  --radius: 0.75rem;          /* base shadcn */
  --radius-chip: 6px;
  --radius-control: 10px;     /* inputs, selects */
  --radius-card: 20px;
  --radius-panel: 28px;
  --radius-pill: 9999px;      /* botões, tags, segmentos */

  /* Elevação — claro: sombras macias em camadas */
  --elev-0: none;
  --elev-1: 0 1px 0 0 oklch(0 0 0 / 4%), 0 1px 2px -1px oklch(0 0 0 / 10%);
  --elev-2: 0 8px 24px -12px oklch(0 0 0 / 18%), 0 2px 4px -2px oklch(0 0 0 / 8%);
  --elev-3: 0 24px 48px -20px oklch(0 0 0 / 28%), 0 4px 8px -2px oklch(0 0 0 / 10%);

  /* Densidade */
  --row-height: 48px;
  --control-height: 40px;
  --cell-padding-x: 16px;
}
.dark {
  /* Escuro: borda + brilho interno em vez de sombra preta */
  --elev-1: inset 0 0 0 1px oklch(1 0 0 / 8%);
  --elev-2: inset 0 0 0 1px oklch(1 0 0 / 10%), inset 0 1px 0 0 oklch(1 0 0 / 6%);
  --elev-3: inset 0 0 0 1px oklch(1 0 0 / 12%), inset 0 1px 0 0 oklch(1 0 0 / 8%), 0 24px 48px -20px oklch(0 0 0 / 60%);
}
[data-density="compact"] {
  --row-height: 40px;
  --control-height: 34px;
  --cell-padding-x: 12px;
}
```

- Hover de cartão sobe 1 nível de elevação.
- Densidade é atributo `data-density` no `<html>`, com toggle em Configuração e preferência em `localStorage` (leitura/escrita em `try/catch`).
- Grid desktop: rail de ícones + sidebar + conteúdo fluido (referência 1440px). Mobile (390px): rail/sidebar viram tab bar inferior.

### 3.4 Ícones

Um só set de traço (Lucide), tamanhos 16 / 20 / 24, cor herdada do texto.

### 3.5 Movimento

```css
:root {
  --motion-instant: 100ms;      /* hover, pressionar, checkbox */
  --motion-quick: 180ms;        /* menus, tooltips, chips, abas */
  --motion-base: 280ms;         /* modais, drawers, troca de tema */
  --motion-expressive: 600ms;   /* entrada de gráficos, contadores */
  --ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 4. Animações premium (padrões obrigatórios)

| Padrão | Como | Regra |
| --- | --- | --- |
| Gráficos que se desenham | Linhas via `stroke-dashoffset`; barras crescem da base (`scaleY` com origin bottom); pontos do halftone em onda (stagger por coluna) | **Só na primeira carga.** Atualizações só fazem transição de valor |
| Contadores nos KPIs | Número rola até o valor em 600ms ease-out, `tabular-nums` | Em atualização, anima só a diferença |
| Linha "AGORA hh:mm" | Marcador vertical nos gráficos de tempo, avança a cada minuto | Rótulo em mono, pílula escura |
| Status ao vivo | Ponto de "Ativo/Rodando" com anel que expande e some (2s, infinito) | "Ocioso"/"Na fila" sem pulso; desligado em reduced-motion |
| Transição compartilhada | View Transitions API com `view-transition-name` no cartão/avatar/nome: a linha vira o detalhe | Fallback fade + scale (0.98→1) |
| Skeletons | Exatamente o layout final (mesmas alturas, colunas, cabeçalho), shimmer sutil | Nada pode "pular" quando os dados chegam |
| Feedback otimista | Item sai da lista na hora (colapso de altura) + toast "Desfazer" por 5s | Se o servidor falhar, o item volta e mostra erro |
| Microinterações | Botão afunda 1–2px e escurece levemente ao pressionar; toggle com `--ease-spring`; chip faz pop (scale 1→1.06→1) ao mudar de estado | Segmented control e abas com indicador que desliza |

Centralize em utilitários reutilizáveis: `usePrefersReducedMotion`, `useCountUp`, `useDrawOnce`, `useOptimisticRemove`.

---

## 5. Interação para usuário avançado

- **Command palette** (`⌘K` / `Ctrl+K`, shadcn `Command`/cmdk): pular para qualquer tela, buscar registro por nome, ações (alternar tema, densidade, abrir relatórios). Mostrar "⌘K" no campo de busca da sidebar.
- **Atalhos visíveis**: menus mostram o atalho à direita em mono; botões principais mostram a tecla (`↵` confirmar/aprovar, `Esc` cancelar/recusar). Evite conflitos com o navegador (⌘E/⌘D são do browser): prefira `G + letra` para navegação, `T` tema, `D` densidade, `E` exportar. Atalhos só disparam sem input focado.
- **Ações em linha**: hover **e** foco por teclado revelam as ações da linha; menu de contexto (botão direito) com as mesmas ações; `↑/↓` navega entre linhas, `↵` abre o detalhe.
- **Arrastar para reordenar** só onde não altera dados do servidor (ordem de cartões/favoritos em `localStorage`), com alternativa por teclado (`←/→`).

---

## 6. Componentes

Todos com estados: padrão, hover, pressionado, foco, desabilitado, carregando, erro — nos dois temas e nas duas densidades.

| Família | Componentes | Detalhe obrigatório |
| --- | --- | --- |
| Ação | Botão primário (pílula preta/branca), secundário, ghost, destrutivo, **variante lima** (só "é com você"), botão de ícone | Atalho exibido dentro do botão quando houver |
| Entrada | Input, select, combobox, data/hora, OTP 6 dígitos, checkbox (+ indeterminado), radio, toggle, slider, upload | Validação enquanto digita, regra vira ✓ ao ser cumprida |
| Seleção | Segmented control (Hoje / 7 dias / 30 dias), abas com contador, filtros em chip | Indicador que desliza |
| Status | Status chip (ponto + texto), badge de contagem, chip "Esperando você" no lima | Sempre cor + forma + texto |
| Dados | Tabela (ordenação, filtro, seleção, paginação), KPI card, sparkline, barra das últimas 24 execuções | Mini-visualização dentro da linha |
| Fluxo | Stepper (Gatilho → Etapas → Revisão), timeline de atividade, log | Etapa concluída vira ✓ lima e a linha se preenche |
| Sobreposição | Modal com scrim, drawer, popover, menu de contexto, tooltip, toast com "Desfazer", command palette | Foco preso no modal, fecha com Esc |
| Navegação | Rail de ícones, sidebar com seções/pastas, breadcrumb mono, seletor de workspace, tab bar mobile | Item ativo = cartão elevado; contadores em mono; seção "Ao vivo" |
| IA | Campo de pergunta, resposta com evidências, sugestões rápidas | Toda resposta mostra de onde veio o dado |

### KPI card (anatomia)
```
[LABEL-MONO: RUNS HOJE]
340                      ← display-hero, tabular, contador animado
[+20,4%] vs. quarta passada   ← chip de variação (verde/vermelho suave) + contexto muted
61 a mais agendadas até 24:00 ← frase de contexto
```
Se o período anterior não existir, omita o chip — nunca invente comparação.

### Cabeçalho de página
`breadcrumb mono` → `título h1` → `data/hora em muted` | à direita: segmented control de período + ação principal (pílula preta).

---

## 7. Visualização de dados

| Tipo | Papel | Quando usar |
| --- | --- | --- |
| Halftone (pontos) | Assinatura | Volume de eventos ao longo do dia |
| Ridgelines | Assinatura | Ritmo de várias categorias no mesmo eixo de tempo |
| Skyline 3D | Assinatura (com moderação) | Herói de uma visão geral |
| Linha | Dia a dia | Período atual vs. anterior, falhas marcadas |
| Área + linha de alerta | Dia a dia | Métrica contra limite |
| Barras | Dia a dia | Volume por dia, hoje no lima |
| Donut + legenda | Dia a dia | Partes de um total, total no centro |
| Sparkline | Dia a dia | Tendência em tabelas e cartões |

Regras: monocromático por padrão; lima só no atual/selecionado; vermelho só em falha; anotações no próprio gráfico ("09:40 · 3,1× mais lento"); tooltip rico por hover e teclado; trocam tema/acento sozinhos pelos tokens; sempre um insight acionável abaixo com botão ("Pausar retentativas 15 min").

---

## 8. Padrões de tela

| Padrão | Mostra | Elemento-chave |
| --- | --- | --- |
| Visão geral | O que aconteceu, o que está lento, o que precisa de mim | KPI-herói + gráfico + caixa "Precisa de você" |
| Fila / inbox | O que espera ação agora | Cartões com Aprovar ↵ / Recusar Esc |
| Lista | Itens com status e histórico | Tabela com mini-gráfico e abas com contador |
| Detalhe | Um item: etapas, histórico, log | Timeline + painel lateral de propriedades |
| Criação em etapas | Novo item, passo a passo | Stepper + resumo lateral + testar antes de publicar |
| Assistente IA | Perguntas sobre os dados | Respostas com evidências e links |
| Configurações | Geral, notificações, membros, faturamento, aparência | Zona de perigo separada e confirmada |
| Acesso | Login, 2FA, recuperar/nova senha | Regras marcadas enquanto digita |

**Estados de tela:** vazio (explica + um único próximo passo), carregando (skeleton fiel), erro ("Nada foi perdido. Tente de novo."), sucesso (toast discreto + Desfazer), sem permissão / offline / 404 (sempre com caminho de volta).

**Mobile (390px):** rail vira tab bar inferior; só telas de uso rápido ganham versão própria (visão geral, aprovações, detalhe); ações no alcance do polegar; área de toque ≥ 44×44px.

---

## 9. Acessibilidade

- Contraste AA: 4,5:1 texto, 3:1 ícones, bordas de campo e elementos de gráfico.
- Lima claro nunca como texto sobre fundo claro; use `--accent-lime-strong` para pontos e anel de foco no tema claro.
- Foco visível em tudo (anel lima, 2px + offset 2px) e navegação completa por teclado.
- Gráficos com descrição textual do achado principal e tabela de dados alternativa.
- `prefers-reduced-motion` respeitado em tudo.

---

## 10. Checklist de entrega de uma tela

- [ ] Só tokens do sistema (zero valores soltos)
- [ ] Claro e escuro conferidos
- [ ] Confortável e compacto conferidos
- [ ] Vazio, carregando, erro e sucesso desenhados
- [ ] KPIs com rótulo mono, número tabular e contexto
- [ ] Lima só no que pede ação/destaque
- [ ] Animações de entrada só na primeira carga; reduced-motion ok
- [ ] Teclado: foco visível, atalhos, ↑/↓/↵ em listas
- [ ] Microcópia em português, específica, com verbos
- [ ] Mobile 390px conferido
