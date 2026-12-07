import { hojeSP, telefoneDigitos } from './arCobrancaCalc';
import { formatCurrency } from './consorcioCalculos';
import type { CobrancaStatus } from '@/hooks/useConsorcioPagamentos';

export const CANCELAMENTO_CONSORCIO = 'cancelado';
export const COBRANCA_POR_PAGINA = 50;
export const resultadosContato = {
  sem_resposta: 'Sem resposta', promessa_pagamento: 'Promessa de pagamento', negociando: 'Negociando',
  recusou: 'Recusou', numero_errado: 'Número errado', ja_pagou_conferir: 'Já pagou — conferir',
};
export type ResultadoContato = keyof typeof resultadosContato;
export const podeVerCobranca = (roles: readonly string[]) => roles.some(r => ['admin', 'manager', 'cobranca_consorcio'].includes(r));
export const podeAtribuirCobranca = (roles: readonly string[]) => roles.some(r => ['admin', 'manager'].includes(r));
export const responsavelPadrao = (roles: readonly string[], userId: string) => roles.includes('cobranca_consorcio') && !podeAtribuirCobranca(roles) ? userId : '';
export function statusAposContato(resultado: ResultadoContato): CobrancaStatus | null {
  if (resultado === 'sem_resposta') return 'sem_resposta';
  if (resultado === 'promessa_pagamento' || resultado === 'negociando') return 'aguardando_retorno';
  if (resultado === 'recusou') return 'cobrada';
  return null;
}
export function entraInadimplente(statusCota: string, parcela: { tipo: string; status: string | null; data_pagamento: string | null; data_vencimento: string }, hoje = hojeSP()): boolean {
  return statusCota !== CANCELAMENTO_CONSORCIO && parcela.tipo === 'cliente' && parcela.status !== 'pago' && !parcela.data_pagamento && parcela.data_vencimento < hoje;
}
export function entraVencidaCancelamento(parcela: { status: string | null; data_pagamento: string | null; data_vencimento: string }, dataCancelamento: string | null, hoje = hojeSP()): boolean {
  if (parcela.status === 'pago' || parcela.data_pagamento) return false;
  return dataCancelamento ? parcela.data_vencimento <= dataCancelamento : parcela.data_vencimento < hoje;
}
export function prioridadeCobranca(cota: { resultado?: string | null; promessa?: string | null; proxima?: string | null }, hoje = hojeSP()): number {
  if (cota.resultado === 'promessa_pagamento' && cota.promessa && cota.promessa > hoje) return 2;
  return cota.proxima && cota.proxima <= hoje ? 0 : 1;
}
export function textoCobranca(cota: { cliente: string; grupo: string; cota: string; vencidas_qtd: number; vencidas_valor: number }, linhas: string[], cancelada = false): string {
  const base = cancelada
    ? `Olá, ${cota.cliente}. Somos da MCF. Gostaríamos de conversar sobre sua cota ${cota.cota}, grupo ${cota.grupo}, entender o motivo do cancelamento e avaliar uma possível reativação.`
    : `Olá, ${cota.cliente}. Somos da MCF. Na cota ${cota.cota}, grupo ${cota.grupo}, constam ${cota.vencidas_qtd} parcela(s) vencida(s), total de ${formatCurrency(Number(cota.vencidas_valor))}. Você já realizou o pagamento? Por favor, envie o comprovante para conferirmos.`;
  return base + (linhas.length ? `\n\nLinha(s) digitável(is):\n${linhas.join('\n')}` : '');
}
export function linkWhatsApp(telefone: string | null, texto: string): string | null {
  const numero = telefoneDigitos(telefone);
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : null;
}


// ---- Urgência (só leitura): datas tratadas como texto 'AAAA-MM-DD', sem conversão de fuso.
export interface UrgenciaCota { urgente?: boolean | null; urgente_vencimento?: string | null; urgente_faltam_dias?: number | null; urgente_parcela?: number | null; urgente_parcela_ate?: number | null }
export interface UrgenciaResumo {
  cotas: number; clientes: number;
  datas: { vencimento: string; faltam_dias: number; cotas: number; clientes: number }[];
  responsaveis: { id: string | null; nome: string; cotas: number; clientes: number }[];
}
/** 'AAAA-MM-DD' -> 'DD/MM' usando só o texto (10/12 nunca vira 09/12). */
export const diaMesTexto = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}` : '—';
};
export const textoFaltam = (dias: number) => dias <= 0 ? 'vence hoje' : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`;
/** Selo: "vence DD/MM · parcela Nª em atraso" (ou "parcelas Nª a Mª" quando há mais de uma até a parcela máxima). */
export const textoUrgente = (c: UrgenciaCota) => {
  const de = c.urgente_parcela, ate = c.urgente_parcela_ate;
  const parcela = de == null ? 'parcela em atraso' : ate != null && ate !== de ? `parcelas ${de}ª a ${ate}ª em atraso` : `parcela ${de}ª em atraso`;
  return `vence ${diaMesTexto(c.urgente_vencimento)} · ${parcela}`;
};
/** Faixa: "X clientes urgentes — vencimento em DD/MM (faltam N dias)". */
export const textoFaixaUrgencia = (d: { vencimento: string; faltam_dias: number; clientes: number }) =>
  `${d.clientes} ${d.clientes === 1 ? 'cliente urgente' : 'clientes urgentes'} — vencimento em ${diaMesTexto(d.vencimento)} (${textoFaltam(d.faltam_dias)})`;
