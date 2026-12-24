// Teste em script simples (bun src/lib/ceoLucroOperacional.test.ts), como os demais testes de src/lib.
import { strict as assert } from "node:assert";
import { lerResultadoMensal, paraData, paraNumero } from "../../supabase/functions/_shared/ceoLucroPlanilha";
import { analisar } from "./ceoLucroOperacional";

// Lucro Operacional mês a mês como veio da planilha (exportação de 18/12/2026).
const LUCRO: Record<string, number> = {
  "2024-06": 583490.12, "2024-07": 894840.8, "2024-08": 947439.26, "2024-09": 985325.64, "2024-10": 1587467.04, "2024-11": 1628954.98, "2024-12": 820029.24,
  "2025-01": 533829.85, "2025-02": 515004.24, "2025-03": 555375.02, "2025-04": 745906.18, "2025-05": 816966.88, "2025-06": 777853.59,
  "2025-07": 906267.68, "2025-08": 678235.64, "2025-09": 574329.2, "2025-10": 650504.54, "2025-11": 497482.66, "2025-12": 405653.4,
  "2026-01": 717571.5425, "2026-02": 544070.09125, "2026-03": 424498.27875, "2026-04": 310435.83375, "2026-05": 208477.12375, "2026-06": 528141.0475,
  "2026-07": 629118.04625, "2026-08": 606440.165, "2026-09": 546200.3775, "2026-10": 877426.9975, "2026-11": 706478.6175, "2026-12": 556830.54875,
};
const fimDoMes = (mes: string) => { const [a, m] = mes.split("-").map(Number); return `${mes}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, "0")}`; };
const br = (iso: string) => iso.split("-").reverse().join("/");
const CAB = ["Data de Início", "Data Fim", "Custo Ads (MAKE)", "Faturado Curso A010", "Outra coluna", "Faturamento Clint", "Faturamento Total 50k", "Custo Total 50k", "Lucro Operacional", "ROI", "CIR"];
const planilha = (): unknown[][] => [
  CAB,
  ...Object.entries(LUCRO).map(([mes, lucro]) => [br(`${mes}-01`), br(fimDoMes(mes)), 100, 10, "x", 50, lucro + 200, 200, lucro, 3.2, 0.1]),
  [], ["", "", "", "", "", 1893679.4], ["", "Diferença Ano Passado", 277149.63],
];
const base = () => analisar(lerResultadoMensal(planilha()).linhas, "2026-12-24")!;

const perto = (v: number | null | undefined, esperado: number, tol = 0.01) =>
  assert.ok(v != null && Math.abs(v - esperado) <= tol, `esperado ${esperado}, veio ${v}`);

// --- leitura da aba Resultado Mensal ---
{ // acha as colunas pelo nome e ignora os blocos auxiliares abaixo da tabela
  const r = lerResultadoMensal(planilha());
  assert.equal(r.linhas.length, 31);
  assert.deepEqual(
    { mes: r.linhas[0].mes, ini: r.linhas[0].data_inicio, fim: r.linhas[0].data_fim, lucro: r.linhas[0].lucro_operacional, ads: r.linhas[0].custo_ads, clint: r.linhas[0].faturamento_clint },
    { mes: "2024-06", ini: "2024-06-01", fim: "2024-06-30", lucro: 583490.12, ads: 100, clint: 50 });
  assert.equal(r.ignoradas, 2);
}
{ // continua lendo certo se as colunas mudarem de lugar
  const p = planilha().map((l) => [...l].reverse());
  perto(lerResultadoMensal(p).linhas.find((l) => l.mes === "2026-10")?.lucro_operacional, 877427, 0.01);
}
{ // avisa qual coluna falta
  assert.throws(() => lerResultadoMensal([["Data de Início", "Data Fim"]]), /Lucro Operacional/);
}
{ // converte texto pt-BR e datas em número serial
  assert.equal(paraNumero("R$ 1.234,56"), 1234.56);
  assert.equal(paraNumero("-R$ 1.234,56"), -1234.56);
  perto(paraNumero("12,5%"), 0.125, 1e-12);
  assert.equal(paraNumero(""), null);
  assert.equal(paraNumero("abc"), null);
  assert.equal(paraNumero(877426.9975), 877426.9975);
  assert.equal(paraData(45444), "2024-06-01");
  assert.equal(paraData("01/06/2024"), "2024-06-01");
  assert.equal(paraData("Diferença Ano Passado"), null);
  assert.equal(paraData(277149.63), null);
}

// --- contas do Lucro Operacional ---
{ // bate com os valores de referência
  const a = base();
  const ano = (n: number) => a.totaisPorAno.find((t) => t.ano === n)!;
  perto(ano(2024).total, 7447547.08);
  assert.equal(ano(2024).meses, 7);
  perto(ano(2025).total, 7657408.88);
  perto(a.acumulado.atual, 6098858.13);
  perto(a.acumulado.anterior, 7251755.48);
  perto(a.acumulado.variacao! * 100, -15.9, 0.05);
  perto(a.meses.find((x) => x.mes === "2026-10")!.lucro_operacional, 877427.0);
  perto(a.meses.find((x) => x.mes === "2026-05")!.lucro_operacional, 208477.12);
}
{ // trata o mês corrente como parcial e o deixa fora das comparações
  const a = base();
  assert.equal(a.anoAtual, 2026);
  assert.equal(a.parcial?.mes, "2026-12");
  assert.equal(a.ultimoFechado?.mes, "2026-11");
  assert.equal(a.rotuloAcumulado, "jan–nov");
  assert.equal(a.mesAMes.length, 11);
  assert.equal(a.melhor?.mes, "2026-10");
  assert.equal(a.pior?.mes, "2026-05");
  perto(a.doisUltimos.atual, 877426.9975 + 706478.6175);
  perto(a.doisUltimos.anterior, 650504.54 + 497482.66);
}
{ // só compara janelas completas em cada ano
  const a = base();
  const j = (id: string) => a.janelas.find((x) => x.id === id)!;
  assert.deepEqual(j("jun").linhas.map((l) => l.ano), [2026, 2025, 2024]);
  assert.deepEqual(j("jan").linhas.map((l) => l.ano), [2026, 2025]); // 2024 começa em junho
  assert.deepEqual(j("dois").linhas.map((l) => l.ano), [2026, 2025, 2024]);
  assert.equal(j("jun").linhas[2].variacao, null); // 2024 não tem ano anterior na base
  perto(j("jan").linhas[0].variacao! * 100, -15.9, 0.05);
}
{ // não inventa comparação sem base
  const so = analisar(lerResultadoMensal(planilha()).linhas.filter((l) => l.mes >= "2026-01"), "2026-12-24")!;
  assert.equal(so.acumulado.anterior, null);
  assert.equal(so.acumulado.variacao, null);
  assert.equal(analisar([], "2026-12-24"), null);
}
console.log("ceoLucroOperacional: ok");
