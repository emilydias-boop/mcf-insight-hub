# Repaginação MCF — Etapa 5 (tema claro, limpeza, conferência final) — QA

Draft only; nothing published. Front-end only (no supabase/, data hooks, guards, routes or App.tsx).

## What changed
- `src/styles/tema-mcf.css`
  - shared rules moved from `.tema-mcf.dark` to `.tema-mcf:is(.dark, .light)` (same specificity; dark output unchanged);
  - light token block: cool light ground, solid lime kept for fills, theme hues deepened for text (AA), chart palette, org-chart hues,
    `--t-sobre` (text over a solid theme fill); the menu keeps the navy ground in both themes;
  - light-only contrast remaps: lime as text, status shades (200–700 → 800), solid status fills with white text, destructive and
    faded muted text, chart marks drawn in solid lime. Dark islands (menu, Academia, TV-style panels on black) are excluded;
  - the stage-2 font scale now applies to both themes (11/13/15px desktop, 16/17/18px phone).
- `src/components/cliente360/c360.css`: no local copy of surface tokens, theme colours, navy literal or shadow literal; all read from
  the global theme. `ui360.tsx` (Tela360) and `src/pages/Credito360.tsx` no longer force `dark`, so both follow the chosen theme
  (Crédito 360 in the dark theme moves from the legacy warm black to the navy identity).
- `src/pages/bu-credito/PainelComercialCredito.tsx`: message when the query returns nothing (was filters only).
- `src/components/crm/ScriptPilotosSection.tsx`: tolerates a pilot without a participant list (render only).

## Findings on the stage-4 leftovers
- Meu RH: simulation only (the mock returned several employee rows for a single-row lookup). With one row the page renders.
- Painel Comercial do Crédito: the mock returned nothing; with a fictitious result the page renders in full. Empty message added.
- Script de Vendas: crash came from a null participant list in the mock; the real function always returns a list. Guard added.

## Evidence (simulated session, fictitious rows — no real login/data)
- 117 internal routes × 360/375/768/1440/1920px × dark and light, Pequena: 0 page-level horizontal scroll, 0 text below 12px on phones,
  0 page errors.
- Média and Grande: 24 main routes × 375/1440px × both themes: same result; roots 13/15px (desktop) and 17/18px (phone).
- Dark before/after stage 5 at 375 and 1440px: only the three screens whose fixtures changed differ.
- Cliente 360 detail (8 tabs, 375 and 1440px) before/after the c360.css clean-up in dark: identical or at most 1/255 colour level.
- Automated contrast sample in light: 333 → 5–9 low-contrast text nodes at 1440px (decorative bullets, user-picked closer colours,
  the black TV-style goal panel).
- Dialog, select (option clicked) and menu inside the viewport at 375 and 1440px in both themes; Christmas lights present on desktop.
- Public and TV: 32 of 33 captures identical; the other differs in the anti-aliasing of one text line.
- 43 test files pass; build OK.
