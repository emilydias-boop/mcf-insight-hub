# Repaginação MCF — Etapa 2 (tipografia) — QA

Draft only; nothing published. Front-end only (no supabase/, data hooks, guards, routes or App.tsx).

## Scale (dark theme, logged-in area only — follows `.tema-mcf`)
| Option  | ≥768px root | <768px root | before |
|---------|-------------|-------------|--------|
| Pequena | 11px        | 16px        | 8px    |
| Média   | 13px        | 17px        | 10px   |
| Grande  | 15px        | 18px        | 12px   |

Phone: fixed-size utilities below 12px, inline sizes and chart labels are lifted to 12px.
Light theme keeps the legacy root until stage 5. Cliente 360 zoom = 16 / current root (heading measured 32px desktop / 24px phone in all three options).

## Evidence (stubbed session, empty data — no real login)
- Public/TV (/auth, /reset-password, /reclamacao, /termo/:token, /checkin/sala/:token, /bi/consorcio, /bi/incorporador, /bi/tv, /tv, /tv/incorporador, /tv/consorcio) at 375/768/1440: pixel-identical before/after, root unchanged, no `tema-mcf`.
- 13 main screens captured before/after at 375/768/1440.
- Sweep of 145 internal routes at 360, 768, 1440 and 1920: no page or content-area lateral scroll; no text under 12px at 360.
- Sidebar (expanded + phone drawer), Natal lights/hat/easter egg, sheet + select, dialog + select, Appearance switch: inside viewport and clickable at 375/768/1440.
- 43 test files pass; build OK.

## Not seen
- Any screen with real data or a real logged-in user (kanban cards, table rows, agendas, charts with series).
- /bu-incorporador/bi-comercial, /credito/painel-comercial, /diretoria/visao-diaria, /rh/estrutura (crash with empty stub data), routes with parameters.
- Média/Grande across all routes (only Appearance, Cliente 360 and CRM Negócios), light theme.
