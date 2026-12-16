// Sala de crise: jornada do caso, finalização do atendimento e indicadores. Só leitura e formatação; quem grava é o banco.
import { aguardandoAprovacao, aguardandoReembolso, dtHora } from './salaCrise';

/** Indicadores do caso como o banco devolve (gravados na resolução ou prévia calculada na hora). Tempos em minutos. */
export interface MetricasSC {
  min_delegacao: number | null; min_primeira_tratativa: number | null; min_solucao: number | null; min_pausado: number;
  dentro_sla_delegacao: boolean | null; dentro_sla_solucao: boolean | null; sla_delegacao_horas: number; sla_solucao_horas: number;
  reaberturas: number; interacoes: number; resolvido_em: string | null; previa: boolean;
}

/** Minutos em texto curto: 45min, 2h 15min, 3d 4h. */
export function fmtMin(min: number | null | undefined) {
  if (min == null) return '—';
  const m = Math.max(0, Math.round(min)); const h = Math.floor(m / 60); const d = Math.floor(h / 24);
  return d >= 1 ? `${d}d ${h % 24}h` : h >= 1 ? `${h}h ${m % 60}min` : `${m}min`;
}
/** Quanto sobrou ou estourou do prazo de solução, já sem as pausas. */
export function folgaSolucao(m: Pick<MetricasSC, 'min_solucao' | 'sla_solucao_horas'>) {
  if (m.min_solucao == null) return null;
  const sobra = m.sla_solucao_horas * 60 - m.min_solucao;
  return sobra >= 0 ? `sobraram ${fmtMin(sobra)}` : `estourou ${fmtMin(-sobra)}`;
}

export const ETAPAS_SC = ['Aberto', 'Delegado', 'Em tratativa', 'Resolvido', 'Encerrado'] as const;
export interface JornadaSC {
  /** Índice em ETAPAS_SC; -1 para caso mesclado. */
  etapa: number; pausado: boolean; quem: string | null; texto: string; podeRetomar: boolean;
}
interface CasoJornada {
  status: string; responsavel_id: string | null; responsavel: string | null; pode_tratar?: boolean; pausado_desde?: string | null;
  reembolso_status?: string | null; encerrado_em?: string | null; mesclado_em?: string | null;
}
/** Etapa atual, quem age em seguida e o que falta, nas palavras de quem está olhando o caso. */
export function jornadaCaso(c: CasoJornada, userId: string | null | undefined, ehMod: boolean): JornadaSC {
  const base = { pausado: false, podeRetomar: false };
  const souResp = !!userId && c.responsavel_id === userId;
  const nome = c.responsavel?.trim() || 'O responsável';
  switch (c.status) {
    case 'mesclado': return { ...base, etapa: -1, quem: null, texto: `Este caso foi unido ao ${c.mesclado_em ?? 'caso principal'}; o acompanhamento segue por lá.` };
    case 'novo': return { ...base, etapa: 0, quem: 'Moderação',
      texto: ehMod ? 'Você modera: delegue o caso a um responsável no quadro Moderação abaixo.' : 'Aguardando a moderação delegar o caso a um responsável.' };
    case 'resolvido': return { ...base, etapa: 3, quem: 'Moderação',
      texto: ehMod ? 'Atendimento finalizado pelo responsável. Você modera: confira o resumo abaixo e encerre o caso, ou reabra se a solução não atende.'
        : 'Aguardando a moderação encerrar. O responsável não precisa fazer mais nada neste caso.' };
    case 'encerrado': return { ...base, etapa: 4, quem: null, texto: `Caso encerrado em ${dtHora(c.encerrado_em)}. Nenhuma ação pendente.` };
    case 'aguardando_cliente': return { etapa: 2, pausado: true, quem: 'Cliente', podeRetomar: !!c.pode_tratar,
      texto: `Aguardando o retorno do cliente. O prazo de solução está pausado${c.pausado_desde ? ` desde ${dtHora(c.pausado_desde)}` : ''} e esse tempo não conta no indicador. `
        + (souResp ? 'Quando o cliente responder, retome a tratativa; se já tiver a solução, finalize o atendimento abaixo.' : `Quando o cliente responder, ${nome} retoma a tratativa.`) };
    default: {
      const etapa = c.status === 'delegado' ? 1 : 2;
      const reab = c.status === 'reaberto' ? 'Caso reaberto. ' : '';
      if (aguardandoAprovacao(c)) return { ...base, etapa, quem: 'Financeiro', texto: `${reab}Aguardando o Financeiro aprovar o pedido de reembolso. Se for recusado, o caso volta a pedir tratativa.` };
      if (aguardandoReembolso(c)) return { ...base, etapa, quem: 'Financeiro', texto: `${reab}Aguardando o Financeiro pagar o reembolso. O pagamento encerra o caso automaticamente.` };
      if (!c.responsavel_id) return { ...base, etapa, quem: 'Moderação', texto: `${reab}O caso está sem responsável: a moderação precisa delegar.` };
      if (souResp) return { ...base, etapa, quem: 'Você', texto: `${reab}Você é o responsável: registre a tratativa e finalize o atendimento abaixo.` };
      return { ...base, etapa, quem: nome, texto: `${reab}${nome} precisa registrar a tratativa e finalizar o atendimento.${c.pode_tratar ? ' Como moderação, você também pode registrar e finalizar abaixo.' : ''}` };
    }
  }
}

// ---- Finalizar atendimento ----
export interface FinalizacaoSC { causa_raiz: string; causa_raiz_detalhe: string; solucao: string; satisfeito: string; desfecho: string }
export const SATISFACAO_SC = [{ v: 'sim', l: 'Sim' }, { v: 'nao', l: 'Não' }, { v: 'sem_retorno', l: 'Sem retorno' }];
export const DESFECHOS_SC = [
  { v: 'retido', l: 'Retido', d: 'O cliente continua com a MCF.' },
  { v: 'perdido', l: 'Perdido', d: 'O cliente cancelou ou decidiu sair.' },
  { v: 'indefinido', l: 'Indefinido', d: 'Ainda não dá para saber se fica ou sai.' },
];
export const rotuloSatisfacao = (v: string | null | undefined) => SATISFACAO_SC.find((x) => x.v === v)?.l ?? '—';
export const rotuloDesfecho = (v: string | null | undefined) => DESFECHOS_SC.find((x) => x.v === v)?.l ?? '—';
/** O que ainda falta preencher para finalizar; lista vazia = pode finalizar. */
export function faltaParaFinalizar(r: FinalizacaoSC) {
  const f: string[] = [];
  if (!r.causa_raiz) f.push('Escolher a causa raiz');
  if (r.solucao.trim().length < 5) f.push('Descrever a solução aplicada (mínimo 5 caracteres)');
  if (!SATISFACAO_SC.some((x) => x.v === r.satisfeito)) f.push('Informar se o cliente ficou satisfeito');
  if (!DESFECHOS_SC.some((x) => x.v === r.desfecho)) f.push('Informar o desfecho do cliente');
  return f;
}

// ---- Indicadores ----
export interface CasoInd {
  id: string; protocolo: string; status: string; gravidade: string; bu: string | null; tipo: string | null; cliente: string | null;
  responsavel_id: string | null; responsavel: string | null; responsavel_bu: string | null; causa_raiz: string | null; satisfeito: string | null; desfecho: string | null;
  created_at: string; delegado_em: string | null; resolvido_em: string | null; encerrado_em: string | null; reaberturas: number; metricas: MetricasSC | null;
}
export interface FiltroInd { bu: string; resp: string; tipo: string; causa: string }
export const FILTRO_IND_VAZIO: FiltroInd = { bu: 'todos', resp: 'todos', tipo: 'todos', causa: 'todos' };
export const resolvidoSC = (c: { status: string }) => c.status === 'resolvido' || c.status === 'encerrado';
export const filtrarInd = (casos: CasoInd[], f: FiltroInd) => casos.filter((c) =>
  (f.bu === 'todos' || (c.bu ?? 'sem_bu') === f.bu) && (f.resp === 'todos' || (c.responsavel_id ?? 'sem_resp') === f.resp)
  && (f.tipo === 'todos' || (c.tipo ?? 'sem tipo') === f.tipo) && (f.causa === 'todos' || c.causa_raiz === f.causa));

const pct = (n: number, base: number) => (base ? Math.round((1000 * n) / base) / 10 : null);
const media = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null);
const mediana = (v: number[]) => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b); const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const nums = (v: (number | null | undefined)[]) => v.filter((x): x is number => x != null);

export function calcularIndicadores(casos: CasoInd[]) {
  const res = casos.filter((c) => resolvidoSC(c) && c.metricas);
  const del = res.filter((c) => c.metricas!.dentro_sla_delegacao != null);
  const delDentro = del.filter((c) => c.metricas!.dentro_sla_delegacao).length;
  const solDentro = res.filter((c) => c.metricas!.dentro_sla_solucao).length;
  const conta = (k: 'satisfeito' | 'desfecho', v: string) => res.filter((c) => c[k] === v).length;
  // Reabertura: dos casos que já foram resolvidos alguma vez, quantos voltaram a ser abertos.
  const jaResolvidos = casos.filter((c) => resolvidoSC(c) || c.reaberturas > 0);
  const reabertos = jaResolvidos.filter((c) => c.reaberturas > 0).length;
  return {
    total: casos.length, resolvidos: res.length,
    slaDelegacao: { dentro: delDentro, fora: del.length - delDentro, pct: pct(delDentro, del.length) },
    slaSolucao: { dentro: solDentro, fora: res.length - solDentro, pct: pct(solDentro, res.length) },
    mediaSolucao: media(nums(res.map((c) => c.metricas!.min_solucao))), medianaSolucao: mediana(nums(res.map((c) => c.metricas!.min_solucao))),
    mediaPrimeiraTratativa: media(nums(res.map((c) => c.metricas!.min_primeira_tratativa))),
    satisfacao: SATISFACAO_SC.map((s) => ({ ...s, n: conta('satisfeito', s.v), pct: pct(conta('satisfeito', s.v), res.length) })),
    retencao: DESFECHOS_SC.map((s) => ({ ...s, n: conta('desfecho', s.v), pct: pct(conta('desfecho', s.v), res.length) })),
    reabertura: { reabertos, base: jaResolvidos.length, pct: pct(reabertos, jaResolvidos.length) },
  };
}

export const FAIXAS_IDADE_SC = [{ k: '0', l: 'Até 24h', ate: 24 }, { k: '1', l: '1 a 3 dias', ate: 72 }, { k: '2', l: '3 a 7 dias', ate: 168 }, { k: '3', l: 'Mais de 7 dias', ate: Infinity }];
const faixaIdade = (c: CasoInd, agora: number) => { const h = (agora - new Date(c.created_at).getTime()) / 3_600_000; return FAIXAS_IDADE_SC.find((f) => h <= f.ate)!.k; };
/** Casos em aberto hoje, por tempo desde o registro. */
export const backlogPorIdade = (backlog: CasoInd[], agora = Date.now()) => FAIXAS_IDADE_SC.map((f) => ({ k: f.k, l: f.l, n: backlog.filter((c) => faixaIdade(c, agora) === f.k).length }));

/** Ranking por responsável: casos resolvidos, % dentro do prazo de solução e tempo médio de solução. */
export function rankingResponsaveis(casos: CasoInd[]) {
  const g = new Map<string, CasoInd[]>();
  for (const c of casos) if (resolvidoSC(c) && c.metricas) { const k = c.responsavel_id ?? 'sem_resp'; g.set(k, [...(g.get(k) ?? []), c]); }
  return [...g.entries()].map(([id, l]) => {
    const noSla = l.filter((c) => c.metricas!.dentro_sla_solucao).length;
    return { id, nome: l[0].responsavel ?? 'Sem responsável', resolvidos: l.length, noSla, pct: pct(noSla, l.length), mediaSolucao: media(nums(l.map((c) => c.metricas!.min_solucao))) };
  }).sort((a, b) => b.resolvidos - a.resolvidos || (b.pct ?? 0) - (a.pct ?? 0) || a.nome.localeCompare(b.nome));
}

/** Lista de casos por trás de um número da aba Indicadores. */
export function casosDoDrill(chave: string, casos: CasoInd[], backlog: CasoInd[], agora = Date.now()): { titulo: string; casos: CasoInd[] } | null {
  const res = casos.filter((c) => resolvidoSC(c) && c.metricas);
  const [tipo, v] = chave.split(':');
  switch (tipo) {
    case 'todos': return { titulo: 'Casos abertos no período', casos };
    case 'resolvidos': return { titulo: 'Casos resolvidos', casos: res };
    case 'del': return { titulo: v === 'dentro' ? 'Delegados dentro do prazo' : 'Delegados fora do prazo', casos: res.filter((c) => c.metricas!.dentro_sla_delegacao === (v === 'dentro')) };
    case 'sol': return { titulo: v === 'dentro' ? 'Resolvidos dentro do prazo' : 'Resolvidos fora do prazo', casos: res.filter((c) => c.metricas!.dentro_sla_solucao === (v === 'dentro')) };
    case 'sat': return { titulo: `Cliente satisfeito: ${rotuloSatisfacao(v)}`, casos: res.filter((c) => c.satisfeito === v) };
    case 'des': return { titulo: `Desfecho: ${rotuloDesfecho(v)}`, casos: res.filter((c) => c.desfecho === v) };
    case 'reab': return { titulo: 'Casos reabertos', casos: casos.filter((c) => c.reaberturas > 0) };
    case 'idade': return { titulo: `Em aberto hoje · ${FAIXAS_IDADE_SC.find((f) => f.k === v)?.l ?? ''}`, casos: backlog.filter((c) => faixaIdade(c, agora) === v) };
    case 'resp': return { titulo: `Resolvidos por ${res.find((c) => (c.responsavel_id ?? 'sem_resp') === v)?.responsavel ?? 'sem responsável'}`, casos: res.filter((c) => (c.responsavel_id ?? 'sem_resp') === v) };
    default: return null;
  }
}
