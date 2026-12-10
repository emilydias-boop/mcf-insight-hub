# CEO tabs
- Use only ceo_bu_* and ceo_ranking* invoker APIs over admin-guarded ceo_private; Resumo keeps ceo_painel unchanged, because existing reporting must remain intact.
- Shared event reads provide aggregate and paginated drill-down for future BU screens; no browser-wide fact scans, because annual datasets are large.
- Adimplência history starts at its own daily snapshot; current SLA blocks are explicitly current, because no historical state should be invented.
- Period comparison strip calls ceo_bu_resumo once per period and ceo_bu_bases for first-data dates; each indicator keeps its own scale and missing history shows "sem base", because mixed units and absent data must not read as zero.
- Week period is front-end date math only (semanaDe in src/lib/ceoPainel.ts): always 7 running days from the start day in ceo_config (admin-only) or ?semana_inicio=, current week capped at today, because RPCs take plain ini/fim and must not learn a week rule.
- Pós-Venda → Consórcio metrics (enc_consorcio, carta_encaminhada, carta_sem_vinculo) come from ceo_private.ev_pv_consorcio, unioned in ceo_private.eventos only for pos_venda; ceo_bu_pv_consorcio aggregates those same events, so cards, drill-down and GR ranking cannot diverge and ev_bu_* stay untouched.
