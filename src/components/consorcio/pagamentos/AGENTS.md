# Pagamentos Consórcio

- Grouped Newcon boletos: consorcio_boleto_itens = installments a boleto pays (card_id/installment_id keep the first); written only by registrar-boleto-newcon, no messaging; settling is a manual confirmed bulk update.
- Cobrança urgency is read-only: consorcio_cobranca_urgentes holds the 7-day/parcela-12 defaults; *_fila_urgencia/_quadro_urgencia copy fila/quadro filters, so change both together.
- Boletos do mês: read-only invoker RPCs.
- "Faltam até a 12ª" (Regularizado): read-only consorcio_cobranca_faltam_ate_12 over quadro_base; chips re-apply the board filters client-side (filtrarFaltam), CSV export only, never wired to any sending path.
- Carteira tab: read-only consorcio_cobranca_carteira (ativo/contemplado/descontemplado; collectors get only their own rows server-side, admin/manager all); filters/columns are client-side in src/lib/consorcioCobrancaCarteira.ts, CSV reuses csvFaltam, never wired to assignment writes or any sending path.
- Consórcio collector assignment is per client: write only via consorcio_cobranca_atribuir_cliente (moves every active-universe quota of the client key); a row trigger rejects splitting a client, so bulk loads must assign whole clients.
