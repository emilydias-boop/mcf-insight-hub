import { ticketNumber } from './arTicketNumber';

/** Regras puras da Esteira de Cobrança: busca e distribuição das parcelas em aberto nas colunas. */
export type EsteiraStage = 'mes' | 'atraso' | 'judicial';

export interface EsteiraTitulo {
  id: string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_document?: string | null;
  cobranca_stage?: string | null;
  cobranca_responsavel_id?: string | null;
}

export interface EsteiraParcela {
  id: string;
  titulo_id: string;
  data_vencimento: string | null;
}

export interface EsteiraItem<P, T> {
  parcela: P;
  titulo: T;
  stage: EsteiraStage;
  diasAtraso: number;
}

/** Minúsculas, sem acentos e com espaços simples. */
export function normalizarBusca(v?: string | null): string {
  return (v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const soDigitos = (v?: string | null) => (v || '').replace(/\D/g, '');

/** Busca por nome, e-mail, CPF/CNPJ ou número do título, ignorando acentos e maiúsculas. */
export function tituloCasaBusca(t: EsteiraTitulo, busca?: string | null): boolean {
  const q = normalizarBusca(busca);
  if (!q) return true;
  if (normalizarBusca(t.customer_name).includes(q)) return true;
  if ((t.customer_email || '').toLowerCase().includes(q)) return true;
  // só números (com ou sem pontuação): CPF/CNPJ ou número do título / documento da parcela
  if (/^[\d.\-/\s]+$/.test(q)) {
    const dig = soDigitos(q);
    if (dig.length >= 3 && soDigitos(t.customer_document).includes(dig)) return true;
    const num = ticketNumber(t.id);
    if (num.includes(dig) || q.startsWith(num)) return true;
  }
  return false;
}

export interface EsteiraFiltros {
  /** Todas as buscas preenchidas precisam casar (barra global + campo da esteira). */
  buscas?: (string | null | undefined)[];
  /** 'todos', 'none' (sem responsável) ou o id do responsável de cobrança. */
  responsavel?: string;
  hoje?: Date;
}

/** Distribui as parcelas em aberto nas colunas: do mês, em atraso e judicial. */
export function distribuirEsteira<P extends EsteiraParcela, T extends EsteiraTitulo>(
  parcelas: P[],
  titulos: Map<string, T>,
  filtros: EsteiraFiltros = {},
): Record<EsteiraStage, EsteiraItem<P, T>[]> {
  const buckets: Record<EsteiraStage, EsteiraItem<P, T>[]> = { mes: [], atraso: [], judicial: [] };
  const today = new Date(filtros.hoje ?? new Date());
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const buscas = (filtros.buscas ?? []).filter((b) => normalizarBusca(b));
  const resp = filtros.responsavel ?? 'todos';

  for (const p of parcelas) {
    const titulo = titulos.get(p.titulo_id);
    if (!titulo) continue;
    if (!buscas.every((b) => tituloCasaBusca(titulo, b))) continue;
    if (resp !== 'todos') {
      if (resp === 'none') {
        if (titulo.cobranca_responsavel_id) continue;
      } else if (titulo.cobranca_responsavel_id !== resp) continue;
    }

    const dv = p.data_vencimento ? new Date(p.data_vencimento + 'T00:00:00') : null;
    const diasAtraso = dv && dv < today ? Math.floor((today.getTime() - dv.getTime()) / 86400000) : 0;

    let stage: EsteiraStage;
    // Título marcado judicial (manual) leva apenas parcelas em aberto
    // (em atraso ou vencendo no mês corrente) para a coluna judicial.
    // Parcelas futuras além do mês corrente ficam ocultas.
    if (titulo.cobranca_stage === 'judicial') {
      const vencidaOuNoMes = diasAtraso > 0 || (dv && dv >= monthStart && dv <= monthEnd);
      if (!vencidaOuNoMes) continue;
      stage = 'judicial';
    } else if (diasAtraso > 0) {
      stage = 'atraso';
    } else {
      stage = 'mes';
    }
    buckets[stage].push({ parcela: p, titulo, stage, diasAtraso });
  }

  // ordena cada coluna por vencimento (mais antigos primeiro)
  (Object.keys(buckets) as EsteiraStage[]).forEach((k) => {
    buckets[k].sort((a, b) => (a.parcela.data_vencimento || '').localeCompare(b.parcela.data_vencimento || ''));
  });
  return buckets;
}
