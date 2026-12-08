# Pagamentos Consórcio

- Grouped Newcon boletos: consorcio_boleto_itens = installments a boleto pays (card_id/installment_id keep the first); written only by registrar-boleto-newcon, no messaging; settling is a manual confirmed bulk update.
- Cobrança urgency is read-only: consorcio_cobranca_urgentes holds the 7-day/parcela-12 defaults; *_fila_urgencia/_quadro_urgencia copy fila/quadro filters, so change both together.
- Boletos do mês: read-only invoker RPCs.
- "Faltam até a 12ª" (Regularizado): read-only consorcio_cobranca_faltam_ate_12 over quadro_base; chips re-apply the board filters client-side (filtrarFaltam), CSV export only, never wired to any sending path.
