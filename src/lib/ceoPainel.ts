// Regras de tela do Painel do CEO (abas por unidade e ranking): período na URL, turnos e prazos.
// As contas ficam no banco (ceo_bu_resumo / ceo_bu_ranking / ceo_bu_registros / ceo_ranking).

export type TipoPeriodo = "dia" | "semana" | "mes" | "ano" | "intervalo";
/** `fimCheio` = último dia do período escolhido, mesmo quando `fim` foi cortado em hoje (semana corrente). */
export type Periodo = { tipo: TipoPeriodo; ini: string; fim: string; rotulo: string; fimCheio: string };
/** Indicador contado pela data da reunião: é o único que olha os dias futuros do período. */
export const METRICA_REUNIOES = "reuniao_periodo";

export const MAX_DIAS_PERIODO = 400;

export const TURNOS = [
  { id: "manha", rotulo: "Manhã", horas: "06:00–11:59" },
  { id: "tarde", rotulo: "Tarde", horas: "12:00–17:59" },
  { id: "noite", rotulo: "Noite", horas: "18:00–23:59" },
  { id: "madrugada", rotulo: "Madrugada", horas: "00:00–05:59" },
] as const;
export type TurnoId = (typeof TURNOS)[number]["id"];
export const ehTurno = (v: string | null | undefined): v is TurnoId => TURNOS.some((t) => t.id === v);
export const rotuloTurno = (id: string | null | undefined) =>
  id === "sem_horario" ? "Sem horário" : TURNOS.find((t) => t.id === id)?.rotulo ?? "—";

export function hojeSaoPaulo(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

// ---------- semana configurável ----------
// A semana do painel tem sempre 7 dias corridos e começa no dia escolhido (padrão: quinta → quinta a quarta).
export const DIAS_SEMANA = [
  { id: "dom", n: 0, nome: "domingo" }, { id: "seg", n: 1, nome: "segunda-feira" }, { id: "ter", n: 2, nome: "terça-feira" },
  { id: "qua", n: 3, nome: "quarta-feira" }, { id: "qui", n: 4, nome: "quinta-feira" }, { id: "sex", n: 5, nome: "sexta-feira" },
  { id: "sab", n: 6, nome: "sábado" },
] as const;
export type DiaSemanaId = (typeof DIAS_SEMANA)[number]["id"];
export const SEMANA_INICIO_PADRAO: DiaSemanaId = "qui";
export const ehDiaSemana = (v: string | null | undefined): v is DiaSemanaId => DIAS_SEMANA.some((d) => d.id === v);
export const numeroDoDia = (id: string | null | undefined) => DIAS_SEMANA.find((d) => d.id === id)?.n ?? 4;
const diaDaSemana = (iso: string) => new Date(iso + "T12:00:00Z").getUTCDay();
/** Semana cheia (7 dias corridos) que contém `ref`, começando no dia `inicio` (0 = domingo … 6 = sábado). */
export function semanaDe(ref: string, inicio: number): { ini: string; fim: string } {
  const ini = somaDias(ref, -((diaDaSemana(ref) - inicio + 7) % 7));
  return { ini, fim: somaDias(ini, 6) };
}
const diaCurto = (iso: string) => `${DIAS_SEMANA[diaDaSemana(iso)].id} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
/** "qui 03/12 – qua 09/12" */
export const rotuloSemana = (ini: string, fim: string) => `${diaCurto(ini)} – ${diaCurto(fim)}`;
/** Explica a regra no rótulo: sempre 7 dias, do dia escolhido até a véspera dele. */
export function explicaSemana(inicio: number): string {
  const a = DIAS_SEMANA[inicio], b = DIAS_SEMANA[(inicio + 6) % 7];
  return `7 dias corridos, de ${a.nome} a ${b.nome} (não são 8 dias: a ${a.nome} seguinte já abre a próxima semana)`;
}

const p2 = (n: number) => String(n).padStart(2, "0");
const ehData = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T12:00:00Z"));
export const somaDias = (iso: string, dias: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
export const diasEntre = (ini: string, fim: string) => Math.round((Date.parse(fim + "T12:00:00Z") - Date.parse(ini + "T12:00:00Z")) / 86_400_000);
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Lê o período da URL (p = dia | semana | mes | ano | intervalo). Valor inválido cai no padrão da aba. */
export function periodoDaUrl(params: URLSearchParams, hoje: string, padrao: TipoPeriodo = "mes", inicioSemana = 4): Periodo {
  const pedido = params.get("p");
  const tipo: TipoPeriodo = pedido === "dia" || pedido === "semana" || pedido === "mes" || pedido === "ano" || pedido === "intervalo" ? pedido : padrao;
  const anoHoje = Number(hoje.slice(0, 4));

  if (tipo === "dia") {
    const d = params.get("d");
    const dia = ehData(d) ? d : hoje;
    return { tipo, ini: dia, fim: dia, fimCheio: dia, rotulo: dataBR(dia) };
  }
  if (tipo === "semana") {
    // s = qualquer dia da semana desejada; a semana corrente vai só até hoje.
    const s = params.get("s");
    const ref = ehData(s) && s <= hoje ? s : hoje;
    const w = semanaDe(ref, inicioSemana);
    const corrente = w.fim >= hoje;
    return { tipo, ini: w.ini, fim: corrente ? hoje : w.fim, fimCheio: w.fim, rotulo: rotuloSemana(w.ini, w.fim) + (corrente ? " (até hoje)" : "") };
  }
  if (tipo === "ano") {
    const a = Number(params.get("a"));
    const ano = Number.isInteger(a) && a >= 2020 && a <= anoHoje + 1 ? a : anoHoje;
    return { tipo, ini: `${ano}-01-01`, fim: `${ano}-12-31`, fimCheio: `${ano}-12-31`, rotulo: String(ano) };
  }
  if (tipo === "intervalo") {
    const de = params.get("de"), ate = params.get("ate");
    let ini = ehData(de) ? de : `${hoje.slice(0, 8)}01`;
    let fim = ehData(ate) ? ate : hoje;
    if (fim < ini) [ini, fim] = [fim, ini];
    if (diasEntre(ini, fim) > MAX_DIAS_PERIODO) fim = somaDias(ini, MAX_DIAS_PERIODO);
    return { tipo, ini, fim, fimCheio: fim, rotulo: `${dataBR(ini)} a ${dataBR(fim)}` };
  }
  const m = params.get("m");
  const ok = !!m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
  const ano = ok ? Number(m!.slice(0, 4)) : anoHoje;
  const mes = ok ? Number(m!.slice(5, 7)) : Number(hoje.slice(5, 7));
  const fimMes = `${ano}-${p2(mes)}-${p2(ultimoDia(ano, mes))}`;
  return { tipo: "mes", ini: `${ano}-${p2(mes)}-01`, fim: fimMes, fimCheio: fimMes, rotulo: `${MESES[mes - 1]} de ${ano}` };
}

/** Parâmetros de URL que representam o período escolhido (os demais são limpos). */
export function paramsDoPeriodo(tipo: TipoPeriodo, valores: { d?: string; s?: string; m?: string; a?: string; de?: string; ate?: string }): Record<string, string | null> {
  return {
    p: tipo,
    s: tipo === "semana" ? valores.s ?? null : null,
    d: tipo === "dia" ? valores.d ?? null : null,
    m: tipo === "mes" ? valores.m ?? null : null,
    a: tipo === "ano" ? valores.a ?? null : null,
    de: tipo === "intervalo" ? valores.de ?? null : null,
    ate: tipo === "intervalo" ? valores.ate ?? null : null,
  };
}

export type Situacao = "no_prazo" | "atencao" | "vencido" | "contatado" | "sem_data";
export const SITUACAO: Record<Situacao, { rotulo: string; classe: string }> = {
  no_prazo: { rotulo: "No prazo", classe: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  atencao: { rotulo: "Vence em até 24 h", classe: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  vencido: { rotulo: "Vencido", classe: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30" },
  contatado: { rotulo: "Já contatado", classe: "bg-muted text-muted-foreground border-border" },
  sem_data: { rotulo: "Sem data", classe: "bg-muted text-muted-foreground border-border" },
};

// ---------- formatação ----------
export const num = (v: number | null | undefined, dec = 0) =>
  v == null || !isFinite(Number(v)) ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: dec, minimumFractionDigits: dec });
export const brl = (v: number | null | undefined) =>
  v == null || !isFinite(Number(v)) ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const brlCurto = (v: number | null | undefined) => {
  if (v == null || !isFinite(Number(v))) return "—";
  const n = Number(v), a = Math.abs(n);
  if (a >= 1_000_000) return `R$ ${(n / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} mi`;
  if (a >= 1_000) return `R$ ${(n / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return brl(n);
};
export const pct = (a: number | null | undefined, b: number | null | undefined, dec = 1) =>
  a == null || !b ? "—" : `${num((Number(a) / Number(b)) * 100, dec)}%`;
export const dataHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
export const dataCurta = (iso: string | null | undefined) => (iso ? dataBR(iso.slice(0, 10)) : "—");

const BU_ROTULO: Record<string, string> = {
  incorporador: "Incorporador 50K", consorcio: "Consórcio", credito: "Crédito Imobiliário", pos_venda: "Pós-Venda", solar: "War Room",
  sem_bu: "Sem unidade definida", sem_atribuicao: "Sem atribuição",
};
export const rotuloBU = (bu: string) => BU_ROTULO[bu] ?? bu.charAt(0).toUpperCase() + bu.slice(1);
