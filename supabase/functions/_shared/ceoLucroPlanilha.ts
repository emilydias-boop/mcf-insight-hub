// Leitura da aba "Resultado Mensal" (planilha A010 – Métricas) para o Lucro Operacional do Painel do CEO.
// Módulo puro (sem Deno nem navegador): a edge function usa para ler e os testes do app usam para conferir.
// As colunas são achadas PELO NOME do cabeçalho da linha 1, nunca pela letra.

export const COLUNAS = {
  data_inicio: "Data de Início",
  data_fim: "Data Fim",
  lucro_operacional: "Lucro Operacional",
  custo_ads: "Custo Ads (MAKE)",
  faturado_a010: "Faturado Curso A010",
  faturamento_clint: "Faturamento Clint",
  faturamento_total_50k: "Faturamento Total 50k",
  custo_total_50k: "Custo Total 50k",
  roi: "ROI",
  cir: "CIR",
} as const;

export type CampoNumerico = Exclude<keyof typeof COLUNAS, "data_inicio" | "data_fim">;
export type LinhaLucro = { mes: string; data_inicio: string; data_fim: string } & Record<CampoNumerico, number | null>;

const CAMPOS_NUMERICOS: CampoNumerico[] = [
  "lucro_operacional", "custo_ads", "faturado_a010", "faturamento_clint", "faturamento_total_50k", "custo_total_50k", "roi", "cir",
];

const normaliza = (s: unknown) =>
  String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

const iso = (a: number, m: number, d: number): string | null => {
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (a < 2000 || a > 2100) return null;
  return dt.toISOString().slice(0, 10);
};

/** Data da planilha: número serial (dias desde 30/12/1899), dd/mm/aaaa ou aaaa-mm-dd. Qualquer outra coisa é inválida. */
export function paraData(v: unknown): string | null {
  if (typeof v === "number" && isFinite(v)) {
    if (v < 20000 || v > 80000) return null;
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86_400_000);
    return iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  const s = String(v ?? "").trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return iso(Number(m[3]), Number(m[2]), Number(m[1]));
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return iso(Number(m[1]), Number(m[2]), Number(m[3]));
  return null;
}

/** Número da planilha: número puro ou texto pt-BR ("R$ 1.234,56", "-R$ 1.234,56", "(1.234,56)", "12,5%"). Vazio ou ilegível vira null. */
export function paraNumero(v: unknown): number | null {
  if (typeof v === "number") return isFinite(v) ? v : null;
  let s = String(v ?? "").trim();
  if (!s) return null;
  const pct = s.includes("%");
  const negativo = /^\(.*\)$/.test(s) || /[-−–]/.test(s.replace(/[\d.,]+.*$/, "")) || /^[-−–]/.test(s);
  s = s.replace(/[^\d.,]/g, "");
  if (!s || !/\d/.test(s)) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if ((s.match(/\./g) ?? []).length > 1 || /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  if (!isFinite(n)) return null;
  const r = negativo ? -n : n;
  return pct ? r / 100 : r;
}

export type LeituraLucro = { linhas: LinhaLucro[]; ignoradas: number; duplicados: string[] };

/**
 * Converte os valores brutos da aba em linhas mensais.
 * Só entram linhas com "Data de Início" e "Data Fim" válidas (os blocos auxiliares abaixo da tabela ficam de fora).
 * Lança erro com o nome das colunas que faltarem no cabeçalho.
 */
export function lerResultadoMensal(valores: unknown[][]): LeituraLucro {
  const cabecalho = (valores?.[0] ?? []).map(normaliza);
  const indice = {} as Record<keyof typeof COLUNAS, number>;
  const faltam: string[] = [];
  for (const [campo, nome] of Object.entries(COLUNAS) as [keyof typeof COLUNAS, string][]) {
    const i = cabecalho.indexOf(normaliza(nome));
    if (i < 0) faltam.push(nome); else indice[campo] = i;
  }
  if (faltam.length) throw new Error(`Colunas não encontradas no cabeçalho: ${faltam.join(", ")}`);

  const porMes = new Map<string, LinhaLucro>();
  const duplicados: string[] = [];
  let ignoradas = 0;
  for (const linha of (valores ?? []).slice(1)) {
    if (!Array.isArray(linha)) continue;
    const ini = paraData(linha[indice.data_inicio]);
    const fim = paraData(linha[indice.data_fim]);
    if (!ini || !fim || fim < ini) {
      if (linha.some((c) => c !== "" && c != null)) ignoradas++;
      continue;
    }
    const mes = ini.slice(0, 7);
    if (porMes.has(mes)) { duplicados.push(mes); continue; }
    const item = { mes, data_inicio: ini, data_fim: fim } as LinhaLucro;
    for (const campo of CAMPOS_NUMERICOS) item[campo] = paraNumero(linha[indice[campo]]);
    porMes.set(mes, item);
  }
  return { linhas: [...porMes.values()].sort((a, b) => a.mes.localeCompare(b.mes)), ignoradas, duplicados };
}
