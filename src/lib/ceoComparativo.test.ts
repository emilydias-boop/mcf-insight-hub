import { strict as assert } from "node:assert";
const describe = (_: string, f: () => void) => f();
const it = (nome: string, f: () => void) => { f(); console.log("OK:", nome); };
import { comparacao, variacao } from "./ceoComparativo";

const HOJE = "2026-12-09"; // quarta-feira
const f = (ini: string, fim: string, dias: number) => ({ ini, fim, dias });

describe("comparação período atual x anterior do Painel do CEO", () => {
  it("dia compara com o mesmo dia da semana anterior", () => {
    const c = comparacao("dia", HOJE);
    assert.deepEqual(c.atual, f(HOJE, HOJE, 1));
    assert.deepEqual(c.anterior, f("2026-12-02", "2026-12-02", 1));
  });
  it("mês até hoje x mesmos dias do mês anterior", () => {
    const c = comparacao("mes", HOJE);
    assert.deepEqual(c.atual, f("2026-12-01", HOJE, 9));
    assert.deepEqual(c.anterior, f("2026-11-01", "2026-11-09", 9));
    assert.equal(c.desigual, false);
  });
  it("janeiro compara com dezembro do ano anterior", () => {
    assert.deepEqual(comparacao("mes", "2026-01-15").anterior, f("2025-12-01", "2025-12-15", 15));
  });
  it("mês com mais dias que o anterior avisa que os períodos são desiguais", () => {
    const c = comparacao("mes", "2026-03-31");
    assert.deepEqual(c.anterior, f("2026-02-01", "2026-02-28", 28));
    assert.equal(c.desigual, true);
  });
  it("ano até hoje x mesmo período do ano anterior", () => {
    const c = comparacao("ano", HOJE);
    assert.deepEqual(c.atual, f("2026-01-01", HOJE, 343));
    assert.deepEqual(c.anterior, f("2025-01-01", "2025-12-09", 343));
  });
  it("trimestre até hoje x mesmo número de dias do trimestre anterior", () => {
    const c = comparacao("trimestre", HOJE);
    assert.deepEqual(c.atual, f("2026-10-01", HOJE, 70));
    assert.deepEqual(c.anterior, f("2026-07-01", "2026-09-08", 70));
  });
  it("primeiro trimestre compara com o último do ano anterior", () => {
    const c = comparacao("trimestre", "2026-02-10");
    assert.deepEqual(c.anterior, f("2025-10-01", "2025-11-10", 41));
    assert.equal(c.atual.dias, 41);
  });
  it("semestre até hoje x mesmo número de dias do semestre anterior", () => {
    const c = comparacao("semestre", HOJE);
    assert.equal(c.atual.ini, "2026-07-01");
    assert.equal(c.anterior.ini, "2026-01-01");
    assert.equal(c.anterior.dias, c.atual.dias);
    assert.equal(c.desigual, false);
  });
  it("intervalo compara com os mesmos dias imediatamente antes", () => {
    const c = comparacao("intervalo", "2026-12-07", { ini: "2026-12-01", fim: "2026-12-07" });
    assert.deepEqual(c.atual, f("2026-12-01", "2026-12-07", 7));
    assert.deepEqual(c.anterior, f("2026-11-24", "2026-11-30", 7));
  });
});

describe("variação com e sem base de comparação", () => {
  const ant = f("2026-11-01", "2026-11-09", 9);
  it("calcula variação absoluta e percentual", () => {
    assert.deepEqual(variacao(150, 100, "2025-01-01", ant), { estado: "ok", abs: 50, pct: 50, parcial: false });
    assert.equal(variacao(80, 100, undefined, ant).pct, -20);
  });
  it("dado que começou depois do período anterior fica sem base, não zero", () => {
    // adimplência só existe desde 08/12/2026
    assert.equal(variacao(1200, 0, "2026-12-08", ant).estado, "sem_base");
    assert.equal(variacao(1200, 0, "2026-12-08", ant).pct, null);
    // anúncios só desde 01/12/2025: ano de 2025 inteiro não serve de base antes disso
    assert.equal(variacao(500000, 0, "2025-12-01", f("2025-01-01", "2025-11-30", 334)).estado, "sem_base");
  });
  it("indicador que nunca teve dado fica sem base", () => {
    assert.equal(variacao(0, 0, null, ant).estado, "sem_base");
    assert.equal(variacao(10, null, "2025-01-01", ant).estado, "sem_base");
  });
  it("dado que começou no meio do período anterior é marcado como base parcial", () => {
    const v = variacao(100, 40, "2026-11-05", ant);
    assert.equal(v.estado, "ok");
    assert.equal(v.parcial, true);
  });
  it("anterior zerado com base mostra só a diferença absoluta", () => {
    assert.deepEqual(variacao(7, 0, "2025-01-01", ant), { estado: "anterior_zero", abs: 7, pct: null, parcial: false });
  });
});

describe("comparação por semana configurável", () => {
  it("semana atual até hoje x os mesmos dias da semana anterior (início na quinta)", () => {
    const c = comparacao("semana", "2026-12-12", undefined, 4); // sábado
    assert.deepEqual(c.atual, f("2026-12-10", "2026-12-12", 3));
    assert.deepEqual(c.anterior, f("2026-12-03", "2026-12-05", 3));
    assert.equal(c.desigual, false);
  });
  it("semana cheia compara 7 dias com 7 dias", () => {
    const c = comparacao("semana", "2026-12-09", undefined, 4); // quarta
    assert.deepEqual(c.atual, f("2026-12-03", "2026-12-09", 7));
    assert.deepEqual(c.anterior, f("2026-11-26", "2026-12-02", 7));
  });
  it("virada de ano e outro dia de início", () => {
    assert.deepEqual(comparacao("semana", "2027-01-02", undefined, 4).atual, f("2026-12-31", "2027-01-02", 3));
    assert.deepEqual(comparacao("semana", "2027-01-02", undefined, 4).anterior, f("2026-12-24", "2026-12-26", 3));
    assert.deepEqual(comparacao("semana", "2026-12-09", undefined, 1).atual, f("2026-12-07", "2026-12-09", 3));
  });
});

describe("período que termina depois de hoje (14 a 20/12, hoje = 14/12)", () => {
  const filtro = { ini: "2026-12-14", fim: "2026-12-20" };
  it("o que já aconteceu é comparado até hoje: 1 dia x o dia anterior", () => {
    const c = comparacao("intervalo", "2026-12-14", filtro);
    assert.deepEqual(c.atual, f("2026-12-14", "2026-12-14", 1));
    assert.deepEqual(c.anterior, f("2026-12-13", "2026-12-13", 1));
  });
  it("reuniões pela data da reunião comparam o período inteiro: 7 dias x os 7 anteriores", () => {
    const c = comparacao("intervalo", filtro.fim, filtro);
    assert.deepEqual(c.atual, f("2026-12-14", "2026-12-20", 7));
    assert.deepEqual(c.anterior, f("2026-12-07", "2026-12-13", 7));
    assert.equal(c.desigual, false);
  });
});

import { mostraPercentual, variacao as varia } from "./ceoComparativo";

describe("percentual só quando a comparação é justa — auditoria de 31/12/2026", () => {
  const nov = f("2026-11-01", "2026-11-30", 30);
  it("mesma regra nos dois períodos e base completa: mostra percentual", () => {
    const v = varia(113, 108, "2026-10-08", nov);
    assert.equal(v.estado, "ok");
    assert.equal(mostraPercentual(v), true);
  });
  it("304 clientes x 6: sem percentual (seria +4.967%), só a diferença", () => {
    const v = varia(304, 6, "2026-10-08", nov);
    assert.equal(v.abs, 298);
    assert.equal(mostraPercentual(v), false);
  });
  it("base que começa no meio do período anterior: base parcial, sem percentual", () => {
    const v = varia(50, 10, "2026-11-15", nov);
    assert.equal(v.parcial, true);
    assert.equal(mostraPercentual(v), false);
  });
  it("dado que só existe depois do período anterior: sem base, nunca zero", () => {
    assert.equal(varia(50, 0, "2026-12-01", nov).estado, "sem_base");
    assert.equal(mostraPercentual(varia(50, 0, "2026-12-01", nov)), false);
  });
  it("semana com início em cada dia compara 7 dias com os 7 anteriores", () => {
    for (let d = 0; d < 7; d++) {
      const c = comparacao("semana", "2026-12-23", undefined, d);
      assert.equal(new Date(c.atual.ini + "T12:00:00Z").getUTCDay(), d);
      assert.equal(c.atual.dias, c.anterior.dias);
      assert.equal(c.desigual, false);
      assert.equal(diasAte(c.anterior.ini, c.atual.ini), 7);
    }
  });
});
function diasAte(a: string, b: string) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86_400_000); }
