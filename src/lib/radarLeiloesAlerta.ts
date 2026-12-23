import { cidadeUf, lerRadarResumo, rotuloContagemRadar, type RadarResumo } from './radarLeiloes';

/** Alerta em tela de cliente novo na pipeline do Radar de Leilões. O conteúdo vem do próprio card, na hora de exibir. */
export interface AlertaRadar {
  id: string;
  deal_id: string;
  criado_em: string | null;
  nome: string | null;
  radar: unknown;
  /** Só na prévia do admin: nada é gravado nem avisado a ninguém. */
  exemplo?: boolean;
}

export const RADAR_NEGOCIOS_PATH = '/radar-leiloes/crm/negocios';
/** Pedido para a tela de Negócios do Radar abrir o detalhe de um card (quando ela já está aberta). */
export const EVENTO_ABRIR_CARD_RADAR = 'radar-leiloes:abrir-card';

export interface TextosAlertaRadar {
  cliente: string;
  contagem: string | null;
  imovel: string | null;
  local: string | null;
  preco: number | null;
  pedidoEm: string | null;
}

/** Os mesmos textos do card do kanban (nome, contagem e imóvel pedido mais recente). */
export function textosAlertaRadar(a: Pick<AlertaRadar, 'nome' | 'radar'>): TextosAlertaRadar {
  const r: RadarResumo | null = lerRadarResumo({ radar: a.radar });
  const u = r?.ultimoPedido ?? null;
  return {
    cliente: a.nome?.trim() || 'Cliente Radar de Leilões',
    contagem: r ? rotuloContagemRadar(r.pedidosAtivos, r.carteiraTotal) : null,
    imovel: u ? (u.titulo ?? (u.imovel_id ? `Imóvel ${u.imovel_id}` : null)) : null,
    local: u ? cidadeUf(u.cidade, u.uf) || null : null,
    preco: u?.preco ?? null,
    pedidoEm: u?.pedido_em ?? null,
  };
}

/** Fila: um alerta por vez, o mais antigo primeiro; a prévia do admin passa na frente sem entrar na fila. */
export function filaAlertasRadar(pendentes: AlertaRadar[], exemplo: AlertaRadar | null): { atual: AlertaRadar | null; naFila: number } {
  if (exemplo) return { atual: exemplo, naFila: 0 };
  return { atual: pendentes[0] ?? null, naFila: Math.max(0, pendentes.length - 1) };
}

// Prévia do admin: fica só na memória da aba de quem clicou.
let exemploAtual: AlertaRadar | null = null;
const ouvintes = new Set<() => void>();
export const exemploAlertaRadar = {
  ler: () => exemploAtual,
  assinar: (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
  mostrar: (a: Omit<AlertaRadar, 'exemplo'>) => { exemploAtual = { ...a, exemplo: true }; ouvintes.forEach((f) => f()); },
  fechar: () => { exemploAtual = null; ouvintes.forEach((f) => f()); },
};
