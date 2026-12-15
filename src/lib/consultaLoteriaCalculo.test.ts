// Execute com: bun src/lib/consultaLoteriaCalculo.test.ts — dados simulados; nada toca o banco.
import { strict as a } from 'node:assert';
import type { ConsorcioCard } from '@/types/consorcio';
import { calcularNumeroAplicado, calcularRecomendacoesPorFaixa, type FaixaInput } from './contemplacao';
import {
  calcularConsultaLoteria,
  mascararPeriodo,
  periodoValido,
  vagasDoHistorico,
} from './consultaLoteriaCalculo';
import { linhasResultadoLoteria } from './consultaLoteriaResultado';

const faixas: FaixaInput[] = [
  { tipo_produto: 'imovel', distancia_min: 0, distancia_max: 50, percentual_lance: 25 },
  { tipo_produto: 'imovel', distancia_min: 51, distancia_max: 100, percentual_lance: 50 },
  { tipo_produto: 'imovel', distancia_min: 101, distancia_max: null, percentual_lance: null },
];

const card = (grupo: string, cota: string, extra: Partial<ConsorcioCard> = {}) =>
  ({ id: `${grupo}-${cota}`, grupo, cota, valor_credito: 100000, motivo_contemplacao: null, ...extra }) as unknown as ConsorcioCard;

// Grupo A: cotas até 500 → 02414 cai em 414. Grupo B: cotas até 3000 → 2414.
const grupoA = [card('7001', '400'), card('7001', '414'), card('7001', '430'), card('7001', '500'), card('7001', '120', { motivo_contemplacao: 'sorteio' } as any)];
const grupoB = [card('7272', '929'), card('7272', '2414'), card('7272', '2400'), card('7272', '2543'), card('7272', '3000'), card('7272', '2380')];
const historico = {
  '7001': [{ qtd_contemplados: 1 }, { qtd_contemplados: 1 }],
  '7272': [{ qtd_contemplados: 3 }, { qtd_contemplados: 4 }, { qtd_contemplados: 3 }],
};
const NUMERO = '02414';

/** Como a tela calculava antes desta correção. */
function calculoAntigo(cards: ConsorcioCard[], hist: { qtd_contemplados: number }[]) {
  let maxCota = 0;
  for (const c of cards) {
    const n = parseInt(c.cota.replace(/\D/g, ''), 10);
    if (!isNaN(n) && n > maxCota) maxCota = n;
  }
  if (maxCota === 0) maxCota = 9999;
  const fallback = calcularNumeroAplicado(NUMERO, maxCota);
  const { vagas } = vagasDoHistorico(hist, 2);
  return { fallback, vagas, recs: calcularRecomendacoesPorFaixa(cards, fallback.numeroAplicado, 'imovel', faixas, vagas) };
}

{ // período da consulta
  { // aplica a máscara enquanto digita
    a.equal(mascararPeriodo('102026'), '10/2026');
    a.equal(mascararPeriodo('1'), '1');
    a.equal(mascararPeriodo('10'), '10');
    a.equal(mascararPeriodo('102'), '10/2');
    a.equal(mascararPeriodo('10/2026999'), '10/2026');
    a.equal(mascararPeriodo('ab1x0-20y26'), '10/2026');
  }

  { // aceita só MM/AAAA com mês 01–12 e ano 20AA
    for (const ok of ['01/2026', '10/2026', '12/2099', '09/2000']) a.equal(periodoValido(ok), true);
    for (const ruim of ['', '20/10', '13/2026', '00/2026', '10/1999', '10/2126', '1/2026', '10/26', '10-2026', '2026-10', '10/2026 '])
      a.equal(periodoValido(ruim), false);
  }
}

{ // cálculo por grupo
  { // um grupo sozinho dá o mesmo resultado de antes
    for (const [g, cards] of [['7001', grupoA], ['7272', grupoB]] as const) {
      const antes = calculoAntigo(cards, historico[g]);
      const agora = calcularConsultaLoteria(cards, [g], NUMERO, 'imovel', faixas, historico);
      a.deepEqual(agora.resultados, antes.recs);
      a.equal(agora.porGrupo.length, 1);
      a.deepEqual(agora.porGrupo[0].fallback, antes.fallback);
      a.equal(agora.porGrupo[0].vagas, antes.vagas);
    }
  }

  { // dois grupos juntos dão o mesmo que cada um separado
    const juntos = calcularConsultaLoteria([...grupoB, ...grupoA], ['7272', '7001'], NUMERO, 'imovel', faixas, historico);
    const soA = calcularConsultaLoteria(grupoA, ['7001'], NUMERO, 'imovel', faixas, historico);
    const soB = calcularConsultaLoteria(grupoB, ['7272'], NUMERO, 'imovel', faixas, historico);

    a.deepEqual(juntos.porGrupo.map((g) => g.grupo), ['7001', '7272']);
    a.deepEqual(juntos.porGrupo[0], soA.porGrupo[0]);
    a.deepEqual(juntos.porGrupo[1], soB.porGrupo[0]);
    a.deepEqual(juntos.resultados, [...soA.resultados, ...soB.resultados]);

    // Cada grupo com o próprio número aplicado e as próprias vagas.
    a.equal(juntos.porGrupo[0].fallback.numeroAplicado, 414);
    a.equal(juntos.porGrupo[0].vagas, 1);
    a.equal(juntos.porGrupo[1].fallback.numeroAplicado, 2414);
    a.equal(juntos.porGrupo[1].vagas, 3);

    // As linhas gravadas por cota são as do próprio grupo.
    a.deepEqual(linhasResultadoLoteria(juntos.porGrupo[0].recs, '7001', 'imovel'), linhasResultadoLoteria(soA.resultados, '7001', 'imovel'));
    a.deepEqual(linhasResultadoLoteria(juntos.porGrupo[1].recs, '7272', 'imovel'), linhasResultadoLoteria(soB.resultados, '7272', 'imovel'));
  }

  { // o cálculo antigo com os grupos misturados era diferente (o defeito corrigido)
    const misturado = calculoAntigo([...grupoA, ...grupoB], historico['7001']);
    const juntos = calcularConsultaLoteria([...grupoA, ...grupoB], ['7001', '7272'], NUMERO, 'imovel', faixas, historico);
    const cota414 = (rs: typeof juntos.resultados) => rs.find((r) => r.card.id === '7001-414')!;
    a.equal(cota414(misturado.recs).distancia, 2000);
    const c414 = cota414(juntos.resultados);
    a.deepEqual([c414.distancia, c414.posicao, c414.vagas, c414.chanceLabel], [0, 1, 1, 'Sorteio']);
    const c2400 = juntos.resultados.find((r) => r.card.id === '7272-2400')!;
    a.deepEqual([c2400.posicao, c2400.vagas], [2, 3]);
  }
}

console.log('consultaLoteriaCalculo: ok');
