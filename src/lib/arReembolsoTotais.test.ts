// Rode com: bun src/lib/arReembolsoTotais.test.ts
import { strict as assert } from 'node:assert';
import { pedidosPrimeiro, reembolsoLancado, totaisReembolsos } from './arReembolsoTotais';

const lista = [
  { id: 'a', status: 'pendente', valor: 1000 }, { id: 'b', status: 'pago', valor: '500.50' }, { id: 'c', status: 'cancelado', valor: 200 },
  { id: 'd', status: 'solicitado', valor: 9000 }, { id: 'e', status: 'solicitado', valor: 1 }, { id: 'f', status: 'pendente', valor: null },
];
const t = totaisReembolsos(lista);
// Pedido aguardando aprovação fica só no próprio contador: não soma em "A reembolsar", "Reembolsados" nem "Cancelados".
assert.deepEqual(t, { pendenteValor: 1000, pendenteQtd: 2, pagoValor: 500.5, pagoQtd: 1, canceladoValor: 200, canceladoQtd: 1, solicitadoValor: 9001, solicitadoQtd: 2 });
assert.deepEqual(totaisReembolsos(lista.filter((r) => r.status !== 'solicitado')), { ...t, solicitadoValor: 0, solicitadoQtd: 0 });
// A exportação leva só o que já foi lançado pelo Financeiro.
assert.deepEqual(lista.filter(reembolsoLancado).map((r) => r.id), ['a', 'b', 'c', 'f']);
// Na listagem, os pedidos vêm primeiro e a ordem dos demais não muda.
assert.deepEqual(pedidosPrimeiro(lista).map((r) => r.id), ['d', 'e', 'a', 'b', 'c', 'f']);
console.log('ok — totais de reembolsos ignoram pedidos aguardando aprovação');
