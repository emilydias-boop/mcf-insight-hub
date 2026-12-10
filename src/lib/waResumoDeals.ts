// Selos do WhatsApp no card do kanban (somente leitura): regras puras de tempo, cor e lotes.
export const WA_RESUMO_LOTE = 500;
const TZ = 'America/Sao_Paulo';
const MIN = 60_000;

export interface WaResumoDeal {
  deal_id: string;
  conversas: number;
  ultima_msg_em: string | null;
  ultima_direcao: 'in' | 'out' | string | null;
  ultima_msg_in_em: string | null;
  ultima_msg_out_em: string | null;
  ultima_ligacao_em: string | null;
  aguardando_desde: string | null;
  nao_lidas: number;
  nao_lida_desde: string | null;
  incerto: boolean;
}

export const chaveDeal = (id: string) => String(id).toLowerCase().trim();

/** Ids únicos e ordenados: chave estável para o cache, qualquer que seja a ordem dos cards. */
export function idsEstaveis(ids: (string | null | undefined)[]): string[] {
  return [...new Set(ids.filter(Boolean).map(id => chaveDeal(id as string)))].sort();
}

export function dividirEmLotes<T>(itens: T[], tamanho: number = WA_RESUMO_LOTE): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) lotes.push(itens.slice(i, i + tamanho));
  return lotes;
}

/** Tempo curto desde um instante: "<1min", "12min", "3h", "2d". Instante futuro conta como zero. */
export function tempoCurto(desde: string | null | undefined, agora: number = Date.now()): string | null {
  if (!desde) return null;
  const t = new Date(desde).getTime();
  if (Number.isNaN(t)) return null;
  const min = Math.floor(Math.max(0, agora - t) / MIN);
  if (min < 1) return '<1min';
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export type FaixaAguardando = 'verde' | 'amarelo' | 'vermelho';
/** Verde abaixo de 15 min, amarelo de 15 min a 2 h, vermelho acima de 2 h. */
export function faixaAguardando(desde: string | null | undefined, agora: number = Date.now()): FaixaAguardando | null {
  if (!desde) return null;
  const t = new Date(desde).getTime();
  if (Number.isNaN(t)) return null;
  const ms = Math.max(0, agora - t);
  if (ms < 15 * MIN) return 'verde';
  if (ms <= 120 * MIN) return 'amarelo';
  return 'vermelho';
}

/** Selo "Aguardando" (pílula) por faixa. */
export const SELO_FAIXA: Record<FaixaAguardando, string> = {
  verde: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  amarelo: 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400',
  vermelho: 'border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400',
};
/** Fundo do card/linha enquanto o lead espera resposta. */
export const FUNDO_FAIXA: Record<FaixaAguardando, string> = {
  verde: 'border-emerald-500/50 bg-emerald-50 hover:bg-emerald-100/70 dark:bg-emerald-950/50 dark:hover:bg-emerald-950/70',
  amarelo: 'border-amber-500/60 bg-amber-50 hover:bg-amber-100/70 dark:bg-amber-950/50 dark:hover:bg-amber-950/70',
  vermelho: 'border-red-500/60 bg-red-50 hover:bg-red-100/70 dark:bg-red-950/50 dark:hover:bg-red-950/70',
};

const partes = (iso: string) => {
  const p = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
  const v = (tipo: string) => p.find(x => x.type === tipo)?.value || '';
  return { dia: v('day'), mes: v('month'), hora: v('hour'), minuto: v('minute') };
};
/** dd/MM HH:mm no fuso de São Paulo. */
export function dataHoraSP(iso: string | null | undefined): string | null {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return null;
  const p = partes(iso);
  return `${p.dia}/${p.mes} ${p.hora}:${p.minuto}`;
}
/** HH:mm no fuso de São Paulo. */
export function horaSP(iso: string | null | undefined): string | null {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return null;
  const p = partes(iso);
  return `${p.hora}:${p.minuto}`;
}

export const rotuloNovas = (n: number, incerto = false) => `${n} ${n === 1 ? 'nova' : 'novas'}${incerto ? '?' : ''}`;
