// Totais da listagem de reembolsos do A Receber. Pedido "Aguardando aprovação" (status 'solicitado') ainda não é reembolso:
// fica contado à parte e nunca entra em "A reembolsar", "Reembolsados", "Cancelados" nem na exportação.
export interface ReembolsoParaTotal { status: string; valor: number | string | null }
export interface TotaisReembolsos {
  pendenteValor: number; pendenteQtd: number; pagoValor: number; pagoQtd: number; canceladoValor: number; canceladoQtd: number;
  solicitadoValor: number; solicitadoQtd: number;
}

/** Reembolso que já passou pelo Financeiro (a pagar, pago ou cancelado). Pedido aguardando aprovação não é. */
export const reembolsoLancado = (r: { status: string }) => r.status !== 'solicitado';

export function totaisReembolsos(lista: ReembolsoParaTotal[]): TotaisReembolsos {
  const t: TotaisReembolsos = { pendenteValor: 0, pendenteQtd: 0, pagoValor: 0, pagoQtd: 0, canceladoValor: 0, canceladoQtd: 0, solicitadoValor: 0, solicitadoQtd: 0 };
  for (const r of lista) {
    const v = Number(r.valor || 0);
    if (r.status === 'pendente') { t.pendenteValor += v; t.pendenteQtd += 1; }
    else if (r.status === 'pago') { t.pagoValor += v; t.pagoQtd += 1; }
    else if (r.status === 'cancelado') { t.canceladoValor += v; t.canceladoQtd += 1; }
    else if (r.status === 'solicitado') { t.solicitadoValor += v; t.solicitadoQtd += 1; }
  }
  return t;
}

/** Pedidos aguardando aprovação primeiro, mantendo a ordem original dentro de cada grupo. */
export function pedidosPrimeiro<T extends { status: string }>(lista: T[]): T[] {
  return [...lista.filter((r) => r.status === 'solicitado'), ...lista.filter((r) => r.status !== 'solicitado')];
}
