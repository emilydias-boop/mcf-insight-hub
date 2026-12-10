import { getDealStatusFromStage } from '@/lib/dealStatusHelper';

/** Cliente 360: a carteira lista só compras. Negócio do CRM é oportunidade e nunca vira produto. */
type Compra = { product_code: string | null; product_name: string | null; reembolsado: boolean };
type NegocioCrm = { pipeline: string | null; etapa: string | null; arquivado: boolean; bu_rotulo?: string | null };

/** Compra não reembolsada de A008/A009 (exceto renovação de parceiro) ou com "THE CLUB" no nome. */
export function ehTheClub(t: Compra): boolean {
  if (t.reembolsado) return false;
  const nome = (t.product_name ?? '').toUpperCase();
  const codigo = (t.product_code ?? '').trim().toUpperCase();
  if (nome.includes('THE CLUB')) return true;
  return (codigo === 'A008' || codigo === 'A009') && !nome.includes('RENOVA');
}

/** Venda Solar = compra não reembolsada de produto Solar. Negócio no funil Solar não conta. */
export function temVendaSolar(compras: Compra[]): boolean {
  return compras.some((t) => !t.reembolsado && /solar/i.test(`${t.product_code ?? ''} ${t.product_name ?? ''}`));
}

export type StatusNegocio = 'Em andamento' | 'Ganho' | 'Perdido' | 'Arquivado';
export function statusNegocio(n: NegocioCrm): StatusNegocio {
  if (n.arquivado) return 'Arquivado';
  const s = getDealStatusFromStage(n.etapa);
  return s === 'won' ? 'Ganho' : s === 'lost' ? 'Perdido' : 'Em andamento';
}

/** "Consórcio · Efeito Alavanca + Clube"; sem BU mapeada, só o nome do funil. */
export function rotuloFunil(n: NegocioCrm): string {
  const funil = n.pipeline ?? 'sem dado';
  return n.bu_rotulo ? `${n.bu_rotulo} · ${funil}` : funil;
}
