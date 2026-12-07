# Pagamentos Consórcio

- Grouped Newcon boletos: consorcio_boleto_itens = installments a boleto pays (card_id/installment_id keep the first); written only by registrar-boleto-newcon, no messaging; settling is a manual confirmed bulk update.
- Cobrança urgency is read-only: consorcio_cobranca_urgentes holds the 7-day/parcela-12 defaults; *_fila_urgencia/_quadro_urgencia copy fila/quadro filters, so change both together.
- Boletos do mês: read-only invoker RPCs.
