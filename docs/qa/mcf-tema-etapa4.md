# Repaginação MCF — Etapa 4 (varredura por área) — QA

Draft only; nothing published. Front-end only (no supabase/, data hooks, guards, routes or App.tsx). Dark logged-in theme only;
light theme, public and TV screens keep the legacy look (stage 5 handles light).

## What changed
- `src/styles/tema-mcf.css` (stage 4 block):
  - charts: one palette from the theme colours (`--chart-*`, `--g-*`, `--success`/`--warning`), axis/grid/tooltip/legend/cursor
    colours for dark, labels not clipped, phone height 220–340px;
  - fixed neutral classes (gray/slate/zinc/neutral backgrounds, text, borders) resolve to theme tokens; status dots, text on coloured
    chips, `bg-white`, brand/product hex colours and user-picked colours are untouched;
  - identity: grid cards take theme colours in turn, small card titles and KPI labels as eyebrow, icon squares as circles,
    stat-card header icons as circles, tabular KPI figures, `mcf-kpi` tile, CRM section nav as pills, `mcf-moldura` frame;
  - org chart canvas (react-flow) no longer falls back to light tokens inside the dark theme.
- `src/components/ui/card.tsx`: inert `ui-card-cab` / `ui-card-tit` classes.
- `src/lib/graficosMcf.ts`: `corGrafico(nome, legado)` → `var(--g-nome, legado)`; used by Desempenho Closers and the Investigation charts.
- `src/pages/CRM.tsx`, `src/pages/crm/BUCRMLayout.tsx`: inert nav classes. `src/pages/FluxoPosVenda.tsx`: frame div around the iframe
  (iframe attributes and content unchanged).
- Hand-made KPI boxes opted in with `mcf-kpi`: Pós-Venda dashboard, Não Comprou report, Saúde do grupo.
- Robustness (render only): RH Colaboradores / employee drawer tolerate an unknown status; BI Comercial shows an empty message
  instead of a permanent skeleton when there is no data.

## Evidence (simulated session, fictitious rows — no real login/data)
See the closing numbers in the chat summary of this stage; captures before/after at 375/768/1440 are in the delivered zip.
