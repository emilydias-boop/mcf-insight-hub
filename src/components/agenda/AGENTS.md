# Agenda MCF
- Events are read and written only through the agenda_* wrappers over agenda_private (role checks live there); the tables grant no direct writes, so the screens never insert/update agenda_eventos or agenda_evento_participantes.
- The pasted Google Calendar button is treated as text: extrairLinkGoogleAgenda (src/lib/agendaEventos.ts) keeps only the validated TEMPLATE URL and the database re-validates it; pasted HTML is never rendered and links open only after linkHttpsValido/linkGoogleAgendaValido.
- The public page /evento/:slug reads only agenda_evento_publico (title, time, links, status, organizer name); never add participants, e-mails or the internal description to it.
- Notices and reminders reuse the alertas bell with metadata.url; reminders are created on read by agenda_lembretes_verificar (deduped per person, event, window and start time), so there is no cron job for this module.
- All times are shown and entered in America/Sao_Paulo through the helpers in src/lib/agendaEventos.ts.
