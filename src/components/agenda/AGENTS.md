# Agenda MCF (Google Agenda incorporado)
- /agenda only embeds Google Calendar in an iframe built by urlEmbedGoogleAgenda (src/lib/agendaGoogle.ts) from the active rows of agenda_google_calendarios; the app stores no events, sends no reminders and has no public event page, because the owner replaced the earlier event module with this.
- The calendar list is read by active users and written only by admins through RLS on the table; e-mails are validated in the lib and by a table constraint so a row can never change the iframe's destination.
- The iframe stays outside the Cliente 360 zoom layer, otherwise Google's page renders doubled.
