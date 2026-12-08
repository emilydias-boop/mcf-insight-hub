# Repaginação MCF — Etapa 3 (tabelas e modo cartão) — QA

Draft only; nothing published. Front-end only (no supabase/, data hooks, guards, routes or App.tsx).

## What changed
- `src/components/ui/table.tsx`: inert `ui-*` classes + optional props `cartoes`, `primeiraColunaFixa`, `alturaMax`.
- `src/lib/tabelaMcf.ts`: writes `data-rotulo` / `data-papel` / `data-num` on cells (presentation only; no-op outside `.tema-mcf`).
- `src/styles/tema-mcf.css` (stage 3 block, dark logged-in theme only): uppercase header, rows ≥44px, tabular numbers,
  numeric columns right-aligned, own horizontal scroll, sticky header inside height-limited scrollers, optional fixed first column,
  and phone card mode (<768px).
- Desempenho Closers: "Todos os segmentos" select grows with its text.

## Card mode (<768px)
Agenda/Resultados of A Receber are not tables (already lists/cards).
- A Receber: Cobranças Regulares, Pendências por Mês, Inadimplência Histórica, Cobrança Jurídica, Reconciliação,
  Relatórios e Notas (recebimentos), Reembolsos (2 tables), Títulos repetidos, Duplicidade, ficha do título (parcelas).
- Consórcio: Pagamentos Cliente/Empresa, Por cota, Boletos do mês, Inadimplentes/Cancelados (fila), valor recuperado
  (+ fixed first column ≥768px), cotas recuperadas, Cotas (cartas), Cotas cadastradas.
- Admin Usuários, Desempenho Closers, Renovações.
- financeiro/cobranca/* tables also opted in, but their page (/cobrancas) is not routed.
All other tables: base look + own horizontal scroll only.

## Evidence (simulated session, fictitious rows generated from the Supabase types — no real login/data)
- 19 screens × 360/375/768/1440/1920: no page or content lateral scroll; <768 every opted-in table is in card mode,
  no cell hidden, nothing outside the viewport; ≥768 rows ≥44px.
- Phone interactions on A Receber: selection tap area 44×44, batch bar "Baixar totalmente", "Selecionar todos" chip,
  actions menu inside the viewport, tap opens the client panel, dblclick handler opens the ficha; Desempenho Closers sort chips reorder.
- Sweep of 135 internal routes with fictitious data at 360 and 1440: no lateral scroll.
- Public/TV (11 routes × 375/768/1440): 30 of 33 byte-identical to before; the other 3 differ only in anti-aliasing of one
  text line, which also varies between two runs of the same code. No `tema-mcf` on any of them.
- 43 test files pass; build OK.

## Not seen
- Real data / real logged-in user. Cotas cadastradas (no rows with the fictitious data), Títulos repetidos, Duplicidade,
  cotas recuperadas dialog, Pagamentos "Empresa" and "Cancelados", /rh/colaboradores (crashes with fictitious status values).
- Média/Grande font options and the light theme (stage 5).
- A physical double click on an A Receber row opens the side panel on the first click (same on desktop); only the handler was exercised.
