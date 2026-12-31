import { strict as assert } from "node:assert";
const describe = (_: string, f: () => void) => f();
const it = (nome: string, f: () => void) => { f(); console.log("OK:", nome); };
const expect = (atual: unknown) => ({
  toBe: (esperado: unknown) => assert.equal(atual, esperado),
  toMatchObject: (esperado: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(esperado)) assert.deepEqual((atual as Record<string, unknown>)[k], v);
  },
});
import { MAX_DIAS_PERIODO, diasEntre, hojeSaoPaulo, periodoDaUrl } from "./ceoPainel";

const url = (s: string) => new URLSearchParams(s);
const HOJE = "2026-12-08";

describe("período do Painel do CEO na URL", () => {
  it("sem filtro, as abas por unidade abrem no mês corrente", () => {
    expect(periodoDaUrl(url(""), HOJE)).toMatchObject({ tipo: "mes", ini: "2026-12-01", fim: "2026-12-31" });
  });
  it("sem filtro, o ranking abre no ano corrente", () => {
    expect(periodoDaUrl(url(""), HOJE, "ano")).toMatchObject({ tipo: "ano", ini: "2026-01-01", fim: "2026-12-31" });
  });
  it("dia, mês e ano escolhidos viram o intervalo exato", () => {
    expect(periodoDaUrl(url("p=dia&d=2026-11-05"), HOJE)).toMatchObject({ ini: "2026-11-05", fim: "2026-11-05" });
    expect(periodoDaUrl(url("p=mes&m=2026-02"), HOJE)).toMatchObject({ ini: "2026-02-01", fim: "2026-02-28" });
    expect(periodoDaUrl(url("p=ano&a=2025"), HOJE)).toMatchObject({ ini: "2025-01-01", fim: "2025-12-31" });
  });
  it("intervalo invertido é corrigido e limitado a 400 dias", () => {
    expect(periodoDaUrl(url("p=intervalo&de=2026-12-01&ate=2026-10-01"), HOJE)).toMatchObject({ ini: "2026-10-01", fim: "2026-12-01" });
    const longo = periodoDaUrl(url("p=intervalo&de=2025-01-01&ate=2026-12-01"), HOJE);
    expect(diasEntre(longo.ini, longo.fim)).toBe(MAX_DIAS_PERIODO);
  });
  it("valor inválido na URL cai no padrão em vez de quebrar a tela", () => {
    expect(periodoDaUrl(url("p=xyz&m=2026-13"), HOJE)).toMatchObject({ tipo: "mes", ini: "2026-12-01" });
    expect(periodoDaUrl(url("p=dia&d=ontem"), HOJE)).toMatchObject({ ini: HOJE, fim: HOJE });
  });
  it("o dia de hoje segue o horário de São Paulo", () => {
    expect(hojeSaoPaulo(new Date("2026-12-09T02:30:00Z"))).toBe("2026-12-08");
    expect(hojeSaoPaulo(new Date("2026-12-09T03:00:00Z"))).toBe("2026-12-09");
  });
});

import { explicaSemana, numeroDoDia, paramsDoPeriodo, rotuloSemana, semanaDe } from "./ceoPainel";

describe("semana configurável do Painel do CEO", () => {
  const QUI = numeroDoDia("qui");
  it("semana começando na quinta vai de quinta a quarta: sempre 7 dias, nunca 8", () => {
    expect(QUI).toBe(4);
    expect(semanaDe("2026-12-09", QUI)).toMatchObject({ ini: "2026-12-03", fim: "2026-12-09" }); // quarta fecha a semana
    expect(semanaDe("2026-12-10", QUI)).toMatchObject({ ini: "2026-12-10", fim: "2026-12-16" }); // quinta já abre a seguinte
    for (const d of ["2026-12-03", "2026-12-06", "2026-12-09", "2027-02-28"]) {
      const w = semanaDe(d, QUI);
      expect(diasEntre(w.ini, w.fim) + 1).toBe(7);
      expect(new Date(w.ini + "T12:00:00Z").getUTCDay()).toBe(4);
    }
  });
  it("vira o mês e o ano sem quebrar", () => {
    expect(semanaDe("2026-12-01", QUI)).toMatchObject({ ini: "2026-11-26", fim: "2026-12-02" });
    expect(semanaDe("2027-01-03", QUI)).toMatchObject({ ini: "2026-12-31", fim: "2027-01-06" });
    expect(rotuloSemana("2026-12-31", "2027-01-06")).toBe("qui 31/12 – qua 06/01");
  });
  it("outro dia de início muda a semana (segunda a domingo, sábado a sexta)", () => {
    expect(semanaDe("2026-12-09", numeroDoDia("seg"))).toMatchObject({ ini: "2026-12-07", fim: "2026-12-13" });
    expect(semanaDe("2026-12-09", numeroDoDia("sab"))).toMatchObject({ ini: "2026-12-05", fim: "2026-12-11" });
    expect(numeroDoDia("xyz")).toBe(4);
  });
  it("na URL: semana passada inteira; semana corrente só até hoje", () => {
    expect(periodoDaUrl(url("p=semana&s=2026-12-05"), "2026-12-12", "mes", QUI))
      .toMatchObject({ tipo: "semana", ini: "2026-12-03", fim: "2026-12-09", rotulo: "qui 03/12 – qua 09/12" });
    expect(periodoDaUrl(url("p=semana"), "2026-12-12", "mes", QUI))
      .toMatchObject({ ini: "2026-12-10", fim: "2026-12-12", rotulo: "qui 10/12 – qua 16/12 (até hoje)" });
    // data futura ou inválida cai na semana de hoje; sem informar o início, vale quinta
    expect(periodoDaUrl(url("p=semana&s=2027-05-01"), "2026-12-12")).toMatchObject({ ini: "2026-12-10", fim: "2026-12-12" });
    expect(periodoDaUrl(url("p=semana&s=2026-12-09"), "2026-12-12", "mes", numeroDoDia("seg"))).toMatchObject({ ini: "2026-12-07", fim: "2026-12-12" });
  });
  it("os parâmetros da semana limpam os dos outros períodos e o rótulo explica os 7 dias", () => {
    expect(paramsDoPeriodo("semana", { s: "2026-12-03", d: "2026-12-01" })).toMatchObject({ p: "semana", s: "2026-12-03", d: null, m: null });
    expect(paramsDoPeriodo("mes", { m: "2026-12", s: "2026-12-03" })).toMatchObject({ s: null });
    expect(explicaSemana(QUI).startsWith("7 dias corridos, de quinta-feira a quarta-feira")).toBe(true);
  });
  it("fimCheio guarda o fim do período escolhido: a semana corrente corta em hoje, o intervalo futuro não", () => {
    // semana corrente (seg 14 a dom 20/12), hoje = 14/12: os indicadores vão até hoje; as reuniões, até domingo
    expect(periodoDaUrl(url("p=semana"), "2026-12-14", "mes", numeroDoDia("seg"))).toMatchObject({ ini: "2026-12-14", fim: "2026-12-14", fimCheio: "2026-12-20" });
    expect(periodoDaUrl(url("p=intervalo&de=2026-12-14&ate=2026-12-20"), "2026-12-14")).toMatchObject({ ini: "2026-12-14", fim: "2026-12-20", fimCheio: "2026-12-20" });
    expect(periodoDaUrl(url("p=semana&s=2026-12-05"), "2026-12-12", "mes", QUI)).toMatchObject({ fim: "2026-12-09", fimCheio: "2026-12-09" });
    expect(periodoDaUrl(url("p=mes&m=2026-12"), "2026-12-14")).toMatchObject({ fim: "2026-12-31", fimCheio: "2026-12-31" });
  });
});

import { DIAS_SEMANA, somaDias } from "./ceoPainel";

describe("semana com início em cada dia (seg a dom) — auditoria de 31/12/2026", () => {
  const dias = Array.from({ length: 21 }, (_, i) => somaDias("2026-12-10", i)); // 10 a 30/12
  it("qualquer dia cai em uma única semana de 7 dias que começa no dia configurado e contém o dia", () => {
    for (const d of DIAS_SEMANA) for (const ref of dias) {
      const w = semanaDe(ref, d.n);
      expect(diasEntre(w.ini, w.fim)).toBe(6);
      expect(new Date(w.ini + "T12:00:00Z").getUTCDay()).toBe(d.n);
      expect(w.ini <= ref && ref <= w.fim).toBe(true);
    }
  });
  it("semanas vizinhas não se sobrepõem nem deixam buraco, em qualquer dia de início", () => {
    for (const d of DIAS_SEMANA) {
      const w = semanaDe("2026-12-23", d.n);
      expect(semanaDe(somaDias(w.ini, -1), d.n).fim).toBe(somaDias(w.ini, -1));
      expect(semanaDe(somaDias(w.fim, 1), d.n).ini).toBe(somaDias(w.fim, 1));
    }
  });
  it("a semana que a tela monta para 23/12 em cada dia de início", () => {
    const esperado: Record<string, [string, string]> = {
      seg: ["2026-12-21", "2026-12-27"], ter: ["2026-12-22", "2026-12-28"], qua: ["2026-12-23", "2026-12-29"], qui: ["2026-12-17", "2026-12-23"],
      sex: ["2026-12-18", "2026-12-24"], sab: ["2026-12-19", "2026-12-25"], dom: ["2026-12-20", "2026-12-26"],
    };
    for (const [id, [ini, fim]] of Object.entries(esperado)) {
      expect(periodoDaUrl(url("p=semana&s=2026-12-23"), "2026-12-31", "mes", numeroDoDia(id))).toMatchObject({ ini, fim, fimCheio: fim });
    }
  });
  it("trocar o dia de início com a mesma data na URL nunca passa de hoje nem muda o tamanho da semana", () => {
    for (const d of DIAS_SEMANA) {
      const p = periodoDaUrl(url("p=semana&s=2026-12-30"), "2026-12-31", "mes", d.n);
      expect(p.fim <= "2026-12-31").toBe(true);
      expect(diasEntre(p.ini, p.fimCheio)).toBe(6);
    }
  });
});
