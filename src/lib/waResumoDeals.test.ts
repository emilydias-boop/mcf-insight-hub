// Selos do WhatsApp no kanban: tempo curto, faixa de cor e lotes. Rode com: bun src/lib/waResumoDeals.test.ts
import { strict as assert } from 'node:assert';
import { tempoCurto, faixaAguardando, dividirEmLotes, idsEstaveis, dataHoraSP, horaSP, rotuloNovas, WA_RESUMO_LOTE } from './waResumoDeals';

const agora = new Date('2026-12-09T18:00:00Z').getTime();
const ha = (ms: number) => new Date(agora - ms).toISOString();
const MIN = 60_000, H = 60 * MIN, D = 24 * H;

// Tempo curto
assert.equal(tempoCurto(ha(20_000), agora), '<1min');
assert.equal(tempoCurto(ha(12 * MIN + 59_000), agora), '12min');
assert.equal(tempoCurto(ha(59 * MIN), agora), '59min');
assert.equal(tempoCurto(ha(60 * MIN), agora), '1h');
assert.equal(tempoCurto(ha(3 * H + 40 * MIN), agora), '3h');
assert.equal(tempoCurto(ha(23 * H + 59 * MIN), agora), '23h');
assert.equal(tempoCurto(ha(2 * D + 5 * H), agora), '2d');
assert.equal(tempoCurto(ha(-5 * MIN), agora), '<1min', 'relógio adiantado não vira tempo negativo');
assert.equal(tempoCurto(null, agora), null);
assert.equal(tempoCurto('lixo', agora), null);

// Faixa de cor: verde < 15 min, amarelo 15 min–2 h, vermelho > 2 h
assert.equal(faixaAguardando(ha(0), agora), 'verde');
assert.equal(faixaAguardando(ha(15 * MIN - 1), agora), 'verde');
assert.equal(faixaAguardando(ha(15 * MIN), agora), 'amarelo');
assert.equal(faixaAguardando(ha(2 * H), agora), 'amarelo');
assert.equal(faixaAguardando(ha(2 * H + 1), agora), 'vermelho');
assert.equal(faixaAguardando(ha(3 * D), agora), 'vermelho');
assert.equal(faixaAguardando(null, agora), null);

// Lotes de 500
assert.equal(WA_RESUMO_LOTE, 500);
const ids = Array.from({ length: 1201 }, (_, i) => `id-${i}`);
const lotes = dividirEmLotes(ids);
assert.deepEqual(lotes.map(l => l.length), [500, 500, 201]);
assert.deepEqual(lotes.flat(), ids, 'nenhum id perdido nem repetido');
assert.deepEqual(dividirEmLotes(ids.slice(0, 500)).map(l => l.length), [500], 'exatamente 500 cabe em um lote');
assert.deepEqual(dividirEmLotes(ids.slice(0, 501)).map(l => l.length), [500, 1]);
assert.deepEqual(dividirEmLotes([]), []);

// Chave estável
assert.deepEqual(idsEstaveis(['B', 'a', null, ' b ', undefined, 'a']), ['a', 'b']);
assert.deepEqual(idsEstaveis(['c', 'a', 'b']), idsEstaveis(['b', 'c', 'a']));

// Fuso de São Paulo (UTC-3)
assert.equal(dataHoraSP('2026-12-10T01:05:00Z'), '09/12 22:05');
assert.equal(horaSP('2026-12-09T03:00:00Z'), '00:00');
assert.equal(dataHoraSP(null), null);

assert.equal(rotuloNovas(1), '1 nova');
assert.equal(rotuloNovas(3), '3 novas');
assert.equal(rotuloNovas(2, true), '2 novas?');
console.log('ok — selos do WhatsApp no kanban');
