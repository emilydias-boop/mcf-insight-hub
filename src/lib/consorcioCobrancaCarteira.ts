// Cobrança do Consórcio — aba "Carteira": cotas ativas/contempladas/descontempladas por parcelas do CLIENTE que faltam até a 12ª.
// Só leitura e exportação: nada aqui grava dados nem aciona envio (WhatsApp, e-mail, webhook ou cobrança).
import { hojeSP } from './arCobrancaCalc';
import type { UrgenciaCota } from './consorcioCobranca';
import type { FaltamAte12 } from './consorcioCobrancaFaltam';

export interface CotaCarteira extends UrgenciaCota {
  card_id: string; cliente: string; documento: string | null; telefone: string | null; grupo: string | null; cota: string | null;
  status_cota: string; responsavel_id: string | null; responsavel: string | null;
  tem_parcela_cliente: boolean; faltam_ate_12: number | null;
  proxima_parcela_numero: number | null; proximo_vencimento: string | null; vencidas_qtd: number;
}
export interface Carteira { hoje: string; gestor: boolean; cotas: CotaCarteira[] }
export interface FiltrosCarteira {
  busca: string; grupo: string; responsavel: string; situacao: '' | 'atraso' | 'dia';
  dia: string; de: string; ate: string; semana: boolean;
}
export const SEM_PARCELA = 'sem-parcela';
export type ColunaCarteiraId = number | typeof SEM_PARCELA;
export interface ColunaCarteira { id: ColunaCarteiraId; nome: string; cotas: CotaCarteira[] }

export const colunaDaCota = (c: CotaCarteira): ColunaCarteiraId => c.tem_parcela_cliente ? Number(c.faltam_ate_12) || 0 : SEM_PARCELA;
export const nomeColunaCarteira = (id: ColunaCarteiraId) =>
  id === SEM_PARCELA ? 'Sem parcela do cliente' : id === 0 ? 'Pagou até a 12ª' : id === 1 ? 'Falta 1' : `Faltam ${id}`;
export const seloAtraso = (n: number) => `em atraso: ${n} ${n === 1 ? 'parcela' : 'parcelas'}`;
const digitos = (v: string | null | undefined) => (v || '').replace(/\D/g, '');

/** Carteira é por cliente: CPF/CNPJ só dígitos; sem documento, nome sem acento em minúsculas; "Sem nome" vale só a própria cota. Mesma chave do banco. */
export function chaveClienteCarteira(c: Pick<CotaCarteira, 'card_id' | 'cliente' | 'documento'>): string {
  const doc = digitos(c.documento);
  if (doc) return `d:${doc}`;
  const nome = (c.cliente || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  return !nome || nome === 'sem nome' ? `c:${c.card_id}` : `n:${nome}`;
}
export function cotasPorCliente(cotas: CotaCarteira[]): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const c of cotas) { const k = chaveClienteCarteira(c); mapa.set(k, (mapa.get(k) || 0) + 1); }
  return mapa;
}
export const textoCotasCliente = (n: number | undefined) => n && n > 1 ? `cliente com ${n} cotas` : null;
export const textoConfirmarAtribuicao = (n: number, cobrador: string) =>
  n === 1 ? `Este cliente tem 1 cota. Ela passará para ${cobrador}.` : `Este cliente tem ${n} cotas. Todas passarão para ${cobrador}.`;

const domingoDaSemana = (hoje: string) => {
  const data = new Date(`${hoje}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + (7 - data.getUTCDay()) % 7);
  return data.toISOString().slice(0, 10);
};

/** Busca por nome, cota, grupo ou CPF/CNPJ; responsável 'sem' = sem responsável. Datas são ISO e inclusivas. */
export function filtrarCarteira(cotas: CotaCarteira[], f: FiltrosCarteira, hoje = hojeSP()): CotaCarteira[] {
  const busca = f.busca.trim().toLowerCase(), numeros = digitos(f.busca);
  const de = f.semana ? hoje : f.de, ate = f.semana ? domingoDaSemana(hoje) : f.ate;
  const filtraVencimento = Boolean(f.dia || de || ate);
  return cotas.filter(c => {
    if (f.grupo && c.grupo !== f.grupo) return false;
    if (f.responsavel && (f.responsavel === 'sem' ? !!c.responsavel_id : c.responsavel_id !== f.responsavel)) return false;
    if (f.situacao === 'atraso' && !(c.vencidas_qtd > 0)) return false;
    if (f.situacao === 'dia' && c.vencidas_qtd > 0) return false;
    if (filtraVencimento) {
      if (!c.proximo_vencimento) return false;
      if (f.dia && Number(c.proximo_vencimento.slice(8, 10)) !== Number(f.dia)) return false;
      if (de && c.proximo_vencimento < de) return false;
      if (ate && c.proximo_vencimento > ate) return false;
    }
    if (!busca) return true;
    if (`${c.cliente ?? ''} ${c.cota ?? ''} ${c.grupo ?? ''}`.toLowerCase().includes(busca)) return true;
    return numeros.length >= 3 && digitos(c.documento).includes(numeros);
  });
}
/** Colunas fixas 11…1, "Pagou até a 12ª" e "Sem parcela do cliente"; a 12 só aparece se tiver cota. */
export function colunasCarteira(cotas: CotaCarteira[]): ColunaCarteira[] {
  const mapa = new Map<ColunaCarteiraId, CotaCarteira[]>();
  for (const c of cotas) { const id = colunaDaCota(c); mapa.set(id, [...(mapa.get(id) || []), c]); }
  const ids: ColunaCarteiraId[] = [...(mapa.has(12) ? [12] : []), 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, SEM_PARCELA];
  const ordem = (a: CotaCarteira, b: CotaCarteira) => (a.proximo_vencimento || '9999').localeCompare(b.proximo_vencimento || '9999')
    || (a.cliente || '').localeCompare(b.cliente || '', 'pt-BR') || a.card_id.localeCompare(b.card_id);
  return ids.map(id => ({ id, nome: nomeColunaCarteira(id), cotas: (mapa.get(id) || []).sort(ordem) }));
}
/** Mesmo formato de exportação do "Faltam até a 12ª" (csvFaltam). Sem parcela do cliente sai com a contagem em branco. */
export const linhaCsvCarteira = (c: CotaCarteira): FaltamAte12 => ({
  card_id: c.card_id, faltam_ate_12: (c.tem_parcela_cliente ? Number(c.faltam_ate_12) || 0 : null) as number,
  proxima_parcela_numero: c.proxima_parcela_numero, proximo_vencimento: c.proximo_vencimento, documento: c.documento,
  dados: { cliente: c.cliente, telefone: c.telefone, grupo: c.grupo, cota: c.cota, responsavel: c.responsavel } as FaltamAte12['dados'],
});
export const arquivoCarteira = (id: ColunaCarteiraId, hoje = hojeSP()) =>
  `carteira-${id === SEM_PARCELA ? 'sem-parcela-do-cliente' : id === 0 ? 'pagou-ate-12' : `faltam-${id}`}-${hoje}.csv`;
