// Comparação "período atual x período anterior" das abas por unidade do Painel do CEO.
// Só datas e variação; os números vêm de ceo_bu_resumo, chamado uma vez para cada período.
import { diasEntre, semanaDe } from "./ceoPainel";

export type TipoComp = "dia" | "semana" | "mes" | "trimestre" | "semestre" | "ano" | "intervalo";
export type Faixa = { ini: string; fim: string; dias: number };
export type Comparacao = { tipo: TipoComp; atual: Faixa; anterior: Faixa; desigual: boolean };

export const COMPARACOES: { id: TipoComp; rotulo: string; ajuda: string }[] = [
  { id: "dia", rotulo: "Dia", ajuda: "O dia x o mesmo dia da semana anterior (7 dias antes)" },
  { id: "semana", rotulo: "Semana", ajuda: "Semana até a data x os mesmos dias da semana anterior (semana de 7 dias corridos a partir do dia de início)" },
  { id: "mes", rotulo: "Mês", ajuda: "Mês até a data x os mesmos dias do mês anterior" },
  { id: "trimestre", rotulo: "Trimestre", ajuda: "Trimestre até a data x o mesmo número de dias do trimestre anterior" },
  { id: "semestre", rotulo: "Semestre", ajuda: "Semestre até a data x o mesmo número de dias do semestre anterior" },
  { id: "ano", rotulo: "Ano", ajuda: "Ano até a data x o mesmo período do ano anterior" },
  { id: "intervalo", rotulo: "Intervalo", ajuda: "Intervalo do filtro x o mesmo número de dias imediatamente antes" },
];
export const ehTipoComp = (v: string | null | undefined): v is TipoComp => COMPARACOES.some((c) => c.id === v);

const p2 = (n: number) => String(n).padStart(2, "0");
const soma = (iso: string, dias: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
const data = (ano: number, mes: number, dia: number) => `${ano}-${p2(mes)}-${p2(Math.min(dia, ultimoDia(ano, mes)))}`;
const faixa = (ini: string, fim: string): Faixa => ({ ini, fim, dias: diasEntre(ini, fim) + 1 });

/**
 * Monta os dois períodos a partir da data de referência (o fim do filtro, nunca depois de hoje).
 * O período anterior tem sempre o mesmo número de dias corridos, salvo quando o calendário não deixa
 * (ex.: 31/03 x fevereiro): aí `desigual` vem verdadeiro e a tela avisa.
 */
export function comparacao(tipo: TipoComp, ref: string, intervalo?: { ini: string; fim: string }, inicioSemana = 4): Comparacao {
  const y = Number(ref.slice(0, 4)), m = Number(ref.slice(5, 7)), d = Number(ref.slice(8, 10));
  let atual: Faixa, anterior: Faixa;
  if (tipo === "dia") {
    atual = faixa(ref, ref);
    const a = soma(ref, -7);
    anterior = faixa(a, a);
  } else if (tipo === "semana") {
    // semana atual até a data x os mesmos dias da semana anterior
    const ini = semanaDe(ref, inicioSemana).ini;
    atual = faixa(ini, ref);
    anterior = faixa(soma(ini, -7), soma(ref, -7));
  } else if (tipo === "mes") {
    const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y;
    atual = faixa(data(y, m, 1), ref);
    anterior = faixa(data(py, pm, 1), data(py, pm, d));
  } else if (tipo === "ano") {
    atual = faixa(`${y}-01-01`, ref);
    anterior = faixa(`${y - 1}-01-01`, data(y - 1, m, d));
  } else if (tipo === "trimestre" || tipo === "semestre") {
    const n = tipo === "trimestre" ? 3 : 6;
    const mi = Math.floor((m - 1) / n) * n + 1;
    const ini = data(y, mi, 1);
    const pini = mi - n < 1 ? data(y - 1, mi - n + 12, 1) : data(y, mi - n, 1);
    const limite = soma(ini, -1), alvo = soma(pini, diasEntre(ini, ref));
    atual = faixa(ini, ref);
    anterior = faixa(pini, alvo > limite ? limite : alvo);
  } else {
    const ini = intervalo && intervalo.ini <= ref ? intervalo.ini : ref;
    atual = faixa(ini, ref);
    anterior = faixa(soma(ini, -atual.dias), soma(ini, -1));
  }
  return { tipo, atual, anterior, desigual: atual.dias !== anterior.dias };
}

export type Variacao = { estado: "ok" | "sem_base" | "anterior_zero" | "sem_dado"; abs: number | null; pct: number | null; parcial: boolean };

/**
 * `base` = primeiro dia em que o indicador tem dado (null = nunca teve; undefined = não informado).
 * Sem dado no período anterior a resposta é "sem base", nunca 0; base que começa no meio do período
 * anterior é marcada como parcial.
 */
export function variacao(atual: number | null | undefined, anterior: number | null | undefined, base: string | null | undefined, ant: Faixa): Variacao {
  const vazio = { abs: null, pct: null, parcial: false };
  if (atual == null || !isFinite(Number(atual))) return { estado: "sem_dado", ...vazio };
  if (base === null || (!!base && base > ant.fim) || anterior == null || !isFinite(Number(anterior))) return { estado: "sem_base", ...vazio };
  const parcial = !!base && base > ant.ini;
  const abs = Number(atual) - Number(anterior);
  if (Number(anterior) === 0) return { estado: "anterior_zero", abs, pct: null, parcial };
  return { estado: "ok", abs, pct: (abs / Math.abs(Number(anterior))) * 100, parcial };
}

/** Acima disso o percentual engana mais do que informa (ex.: 6 → 304): a tela mostra só a diferença. */
export const LIMITE_PCT = 999;
/** Percentual só aparece com base completa nos dois períodos e período anterior que não seja minúsculo perto do atual. */
export function mostraPercentual(v: Variacao): boolean {
  return v.estado === "ok" && !v.parcial && v.pct != null && Math.abs(v.pct) <= LIMITE_PCT;
}
