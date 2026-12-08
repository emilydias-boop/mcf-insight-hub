# CEO tabs
- Use only ceo_bu_* and ceo_ranking* invoker APIs over admin-guarded ceo_private; Resumo keeps ceo_painel unchanged, because existing reporting must remain intact.
- Shared event reads provide aggregate and paginated drill-down for future BU screens; no browser-wide fact scans, because annual datasets are large.
- Adimplência history starts at its own daily snapshot; current SLA blocks are explicitly current, because no historical state should be invented.
