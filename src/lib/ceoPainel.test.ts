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
