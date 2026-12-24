// Contas da aba "Lucro Operacional" do Painel do CEO. Tudo é derivado da base lida da planilha:
// nenhum ano ou mês é fixo. Ano atual = maior ano da base; mês parcial = Data Fim ≥ hoje.
import type { CampoNumerico, LinhaLucro } from "../../supabase/functions/_shared/ceoLucroPlanilha";

export type { LinhaLucro };
export type MesLucro = LinhaLucro & { ano: number; m: number; parcial: boolean };
export type Par = { ano: number; m: number };
export type Comparacao = { atual: number | null; anterior: number | null; variacao: number | null };
export type LinhaJanela = { ano: number; total: number; variacao: number | null };
export type Janela = { id: "jun" | "jan" | "dois"; titulo: string; rotulo: string; linhas: LinhaJanela[] };

export const NOME_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const rotuloMes = (p: Par, comAno = true) => `${NOME_MES[p.m - 1]}${comAno ? `/${String(p.ano).slice(2)}` : ""}`;

/** Variação relativa de `a` sobre `b` (0,10 = +10%). Sem base ou base zero: null, nunca zero. */
export const variacao = (a: number | null | undefined, b: number | null | undefined) =>
  a == null || b == null || !isFinite(a) || !isFinite(b) || b === 0 ? null : (a - b) / Math.abs(b);

export function analisar(linhas: LinhaLucro[], hoje: string) {
  const meses: MesLucro[] = [...linhas].sort((a, b) => a.mes.localeCompare(b.mes))
    .map((l) => ({ ...l, ano: Number(l.mes.slice(0, 4)), m: Number(l.mes.slice(5, 7)), parcial: l.data_fim >= hoje }));
  if (!meses.length) return null;

  const porChave = new Map(meses.map((x) => [`${x.ano}-${x.m}`, x]));
  const anos = [...new Set(meses.map((x) => x.ano))].sort((a, b) => a - b);
  const anoAtual = anos[anos.length - 1];
  const anoAnterior = anoAtual - 1;
  const fechados = meses.filter((x) => !x.parcial && x.lucro_operacional != null);
  const fechadosAno = fechados.filter((x) => x.ano === anoAtual);
  const ultimoFechado = fechados[fechados.length - 1] ?? null;
  const ultimoDoAno = fechadosAno[fechadosAno.length - 1] ?? null;

  /** Soma de um campo numa lista de meses, deslocada `recuo` anos para trás. `completo` = todos os meses existem, fechados e com valor. */
  const soma = (pares: Par[], recuo: number, campo: CampoNumerico = "lucro_operacional") => {
    let total = 0, n = 0;
    for (const p of pares) {
      const x = porChave.get(`${p.ano - recuo}-${p.m}`);
      const v = x && !x.parcial ? x[campo] : null;
      if (v != null) { total += v; n++; }
    }
    return { total: n ? total : null, n, completo: pares.length > 0 && n === pares.length };
  };
  const comparar = (pares: Par[], campo: CampoNumerico = "lucro_operacional", media = false): Comparacao => {
    const a = soma(pares, 0, campo), b = soma(pares, 1, campo);
    const atual = a.completo ? (media ? a.total! / a.n : a.total) : null;
    const anterior = b.completo ? (media ? b.total! / b.n : b.total) : null;
    return { atual, anterior, variacao: variacao(atual, anterior) };
  };

  const paresAcumulado: Par[] = ultimoDoAno ? Array.from({ length: ultimoDoAno.m }, (_, i) => ({ ano: anoAtual, m: i + 1 })) : [];
  const paresJunho: Par[] = ultimoDoAno && ultimoDoAno.m >= 6 ? paresAcumulado.filter((p) => p.m >= 6) : [];
  const paresDois: Par[] = fechados.slice(-2).map((x) => ({ ano: x.ano, m: x.m }));

  const faixa = (pares: Par[]) => pares.length === 0 ? "" : pares.length === 1 || (pares[0].m === pares[pares.length - 1].m)
    ? NOME_MES[pares[0].m - 1] : `${NOME_MES[pares[0].m - 1]}–${NOME_MES[pares[pares.length - 1].m - 1]}`;

  /** Mesma janela de meses em cada ano que a tem completa; a variação só existe contra o ano imediatamente anterior. */
  const janela = (id: Janela["id"], titulo: string, pares: Par[]): Janela | null => {
    if (!pares.length) return null;
    const ref = pares[pares.length - 1].ano;
    const totais = new Map<number, number>();
    for (const ano of anos) {
      const s = soma(pares, ref - ano);
      if (s.completo) totais.set(ano, s.total!);
    }
    const linhasJ = [...totais.entries()].sort((a, b) => b[0] - a[0])
      .map(([ano, total]) => ({ ano, total, variacao: variacao(total, totais.get(ano - 1)) }));
    return linhasJ.length ? { id, titulo, rotulo: faixa(pares), linhas: linhasJ } : null;
  };
  const janelas = [
    janela("jun", "De junho até o último mês fechado", paresJunho),
    janela("jan", "De janeiro até o último mês fechado", paresAcumulado),
    janela("dois", "Dois últimos meses fechados", paresDois),
  ].filter((j): j is Janela => !!j);

  const totaisPorAno = anos.map((ano) => {
    const doAno = meses.filter((x) => x.ano === ano && x.lucro_operacional != null);
    const total = doAno.reduce((s, x) => s + (x.lucro_operacional ?? 0), 0);
    const parciais = doAno.filter((x) => x.parcial).length;
    return { ano, meses: doAno.length, parciais, primeiro: doAno[0]?.m ?? null, total, media: doAno.length ? total / doAno.length : null,
             completo: doAno.length === 12 && parciais === 0 };
  }).sort((a, b) => b.ano - a.ano);

  const mesAMes = fechadosAno.map((x) => {
    const ant = porChave.get(`${anoAnterior}-${x.m}`);
    const anterior = ant && !ant.parcial ? ant.lucro_operacional : null;
    return { m: x.m, atual: x.lucro_operacional!, anterior, variacao: variacao(x.lucro_operacional, anterior) };
  });

  const ordenados = [...fechadosAno].sort((a, b) => b.lucro_operacional! - a.lucro_operacional!);
  const maiorFechado = fechados.reduce<MesLucro | null>((r, x) => (!r || x.lucro_operacional! > r.lucro_operacional! ? x : r), null);
  const menorFechado = fechados.reduce<MesLucro | null>((r, x) => (!r || x.lucro_operacional! < r.lucro_operacional! ? x : r), null);

  return {
    meses, anos, anoAtual, anoAnterior, ultimoFechado, ultimoDoAno,
    parcial: meses.find((x) => x.parcial) ?? null,
    rotuloAcumulado: faixa(paresAcumulado), rotuloDois: paresDois.map((p) => rotuloMes(p, false)).join(" e "),
    acumulado: comparar(paresAcumulado),
    doisUltimos: comparar(paresDois),
    melhor: ordenados[0] ?? null,
    pior: ordenados.length > 1 ? ordenados[ordenados.length - 1] : null,
    maiorFechado, menorFechado,
    medias: {
      custo_ads: comparar(paresAcumulado, "custo_ads", true),
      faturado_a010: comparar(paresAcumulado, "faturado_a010", true),
      faturamento_clint: comparar(paresAcumulado, "faturamento_clint", true),
    },
    janelas, totaisPorAno, mesAMes,
  };
}
export type AnaliseLucro = NonNullable<ReturnType<typeof analisar>>;
