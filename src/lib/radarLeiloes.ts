/** BU - Radar de Leilões: pipeline única "Radar de Leilões - Atendimento MCF". */
export const RADAR_LEILOES_GROUP_ID = '7ada0000-0000-4000-8000-000000000001';
export const RADAR_LEILOES_ORIGIN_ID = '7ada0000-0000-4000-8000-000000000002';
export const RADAR_LEILOES_NOVO_PEDIDO_STAGE_ID = '7ada0001-0000-4000-8000-000000000001';
export const RADAR_LEILOES_ETIQUETA = 'Pediu para a MCF resolver';

export const isRadarLeiloesDeal = (deal: unknown): boolean =>
  (deal as { origin_id?: string | null } | null)?.origin_id === RADAR_LEILOES_ORIGIN_ID;

export interface RadarUltimoPedido {
  imovel_id: string | null;
  titulo: string | null;
  cidade: string | null;
  uf: string | null;
  preco: number | null;
  pedido_em: string | null;
}

export interface RadarResumo {
  pedidosAtivos: number;
  carteiraTotal: number;
  ultimoPedido: RadarUltimoPedido | null;
  pedidoRetirado: boolean;
  novoPedidoEm: string | null;
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const txt = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Lê o resumo gravado pelo recebimento em custom_fields.radar. */
export function lerRadarResumo(customFields: unknown): RadarResumo | null {
  const r = (customFields as { radar?: Record<string, unknown> } | null)?.radar;
  if (!r || typeof r !== 'object') return null;
  const u = r.ultimo_pedido as Record<string, unknown> | null | undefined;
  return {
    pedidosAtivos: num(r.pedidos_ativos) ?? 0,
    carteiraTotal: num(r.carteira_total) ?? 0,
    ultimoPedido: u && typeof u === 'object'
      ? { imovel_id: txt(u.imovel_id), titulo: txt(u.titulo), cidade: txt(u.cidade), uf: txt(u.uf), preco: num(u.preco), pedido_em: txt(u.pedido_em) }
      : null,
    pedidoRetirado: r.pedido_retirado === true,
    novoPedidoEm: txt(r.novo_pedido_em),
  };
}

export const rotuloContagemRadar = (pedidos: number, carteira: number): string =>
  `${pedidos} ${pedidos === 1 ? 'imóvel pedido' : 'imóveis pedidos'} · ${carteira} na carteira`;

export const cidadeUf = (cidade?: string | null, uf?: string | null): string =>
  [cidade?.trim(), uf?.trim()].filter(Boolean).join('/');

/** Link do imóvel no site da Caixa: só os dígitos do imovel_id; sem dígitos não há link. */
export function urlCaixa(imovelId: string | null | undefined): string | null {
  const digitos = String(imovelId ?? '').replace(/\D/g, '');
  if (!digitos) return null;
  return `https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=${digitos}`;
}

/** % abaixo da avaliação (positivo = mais barato que a avaliação). Sem base válida → null. */
export function percentualAbaixoAvaliacao(preco: number | null | undefined, avaliacao: number | null | undefined): number | null {
  if (preco === null || preco === undefined || avaliacao === null || avaliacao === undefined) return null;
  if (!(avaliacao > 0) || preco < 0) return null;
  return Math.round(((avaliacao - preco) / avaliacao) * 1000) / 10;
}

export const brl = (v: number | null | undefined): string =>
  v === null || v === undefined ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
