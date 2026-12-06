import { strict as assert } from 'node:assert';
import { calcularIndice, scoreFator, PESOS_PADRAO } from './indiceRelacionamento';

const base = { temHolding: false, temConsorcio: false, adimplencia: 100, meses: 24, harveyAtivo: true };
// pesos padrão 40/25/20/15
{ const r = calcularIndice(PESOS_PADRAO, { ...base, temHolding: true, temConsorcio: true });
  assert.equal(r.total, 100);
  assert.deepEqual(r.fatores.map((f) => f.pesoEfetivo), [40, 25, 20, 15]); }
// investimentos: 0 sem nada, 70 com um, 100 com os dois
assert.equal(scoreFator('investimentos', base), 0);
assert.equal(scoreFator('investimentos', { ...base, temHolding: true }), 70);
assert.equal(scoreFator('investimentos', { ...base, temConsorcio: true }), 70);
// tempo linear até 24 meses
assert.equal(scoreFator('tempo', { ...base, meses: 12 }), 50);
assert.equal(scoreFator('tempo', { ...base, meses: 36 }), 100);
// cadastro HARVEY 100/0
assert.equal(scoreFator('harvey', { ...base, harveyAtivo: false }), 0);
// sem parcelas: adimplência sem dado e peso redistribuído (70*40 + 50*20 + 100*15) / 75 = 71
{ const r = calcularIndice(PESOS_PADRAO, { ...base, temHolding: true, adimplencia: null, meses: 12 });
  assert.equal(r.fatores.find((f) => f.fator === 'adimplencia')!.pesoEfetivo, 0);
  assert.equal(r.total, 71); }
// sem nenhum dado não inventa
assert.equal(calcularIndice(PESOS_PADRAO, { temHolding: null, temConsorcio: null, adimplencia: null, meses: null, harveyAtivo: null }).total, null);
console.log('indiceRelacionamento ok');
