# CRM presentation
- Owner identity and BU labels use presentation-only BuOwnerText with local select styles, so wrapping never changes shared selectors or eligibility.
- Owner pickers without a pipeline retain their own pre-BU query and disable it once a pipeline is chosen, preserving legacy eligibility without mixing cached lists.
- Every CRM layout (Incorporador and BU) renders its section menu through the presentation-only CrmNavMenu; item lists, order and role filters stay in each layout, so the menus cannot drift visually.
- WhatsApp mirror (/crm/whatsapp) is read-only: message content comes only from the wa_espelho_conversa_mensagens RPC, which logs each call, so that query never auto-refetches (open, Atualizar, load older only); media URLs are fetched on click and kept in bubble state.
- Kanban WhatsApp badges read only wa_espelho_resumo_deals (timestamps/counts, ≤500 ids per call) once per board/column via useWaResumoDeals; cards never fetch, never send, and share one 60 s clock, because the unofficial WhatsApp API is read-only and the message RPC logs access.
