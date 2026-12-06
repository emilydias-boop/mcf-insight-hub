import { strict as assert } from 'node:assert';
import { calcularIndice, notaIndice, PESOS_PADRAO } from './indiceRelacionamento';

// pesos padrão 20/25/20/20/15
{ const r = calcularIndice(PESOS_PADRAO, { meses: 24, investido: 200000, produtos: 4, interacoes90d: 10, adimplencia: 100 });
  assert.equal(r.total, 100);
  assert.deepEqual(r.fatores.map((f) => f.pesoEfetivo), [20, 25, 20, 20, 15]); }
// fator sem dado não conta e o peso é redistribuído
{ const r = calcularIndice(PESOS_PADRAO, { meses: 0, investido: 200000, produtos: 4, interacoes90d: 10, adimplencia: null });
  assert.equal(r.fatores.find((f) => f.fator === 'adimplencia')!.pesoEfetivo, 0);
  assert.equal(r.total, 76); }
// sem nenhum dado não inventa nota
assert.equal(calcularIndice(PESOS_PADRAO, { meses: null, investido: null, produtos: null, interacoes90d: null, adimplencia: null }).total, null);
// faixas A+ a D
assert.deepEqual([95, 85, 70, 55, 10].map(notaIndice), ['A+', 'A', 'B', 'C', 'D']);
console.log('indiceRelacionamento ok');
