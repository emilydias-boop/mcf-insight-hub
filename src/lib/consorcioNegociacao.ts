import { z } from 'zod';

export interface ParcelaNegociacao { id: string; card_id: string; tipo: string; data_vencimento: string }
export const motivosNegociacao = { esqueceu: 'Esqueceu', sem_dinheiro: 'Sem dinheiro no momento', nao_recebeu_boleto: 'Não recebeu o boleto', quer_cancelar: 'Quer cancelar', discorda_valor: 'Discorda do valor', outro: 'Outro' };
export const canaisNegociacao = { whatsapp: 'WhatsApp', ligacao: 'Ligação', email: 'E-mail' };
export const negociacaoSchema = z.discriminatedUnion('houve_negociacao', [
  z.object({ houve_negociacao: z.literal(false) }),
  z.object({ houve_negociacao: z.literal(true), motivo_atraso: z.enum(['esqueceu','sem_dinheiro','nao_recebeu_boleto','quer_cancelar','discorda_valor','outro']), canal: z.enum(['whatsapp','ligacao','email']), parcelas_pagas: z.number().int().min(1), parcelas_abertas: z.number().int().min(0), data_restante: z.string().nullable(), conversa: z.string().trim().min(20) }),
]).refine(v => !v.houve_negociacao || v.parcelas_abertas === 0 || (!!v.data_restante && z.string().date().safeParse(v.data_restante).success), { message: 'Informe a data combinada para o restante.' });
export type NegociacaoPagamento = z.infer<typeof negociacaoSchema>;
export interface NegociacaoForm { escolha: '' | 'sim' | 'nao'; motivo: string; canal: string; pagas: string; abertas: string; restante: string; conversa: string }
export const novaNegociacao = (quantidade: number): NegociacaoForm => ({ escolha: '', motivo: '', canal: '', pagas: String(quantidade), abertas: '0', restante: '', conversa: '' });
export function parcelasSelecionadasPosterior<T extends { id: string; pode_registrar: boolean }>(parcelas: T[], ids: string[]) {
  return parcelas.filter(p => p.pode_registrar && ids.includes(p.id));
}
export function validarNegociacao(f: NegociacaoForm) {
  return negociacaoSchema.safeParse(f.escolha === 'nao' ? { houve_negociacao: false } : { houve_negociacao: f.escolha === 'sim' ? true : undefined, motivo_atraso: f.motivo, canal: f.canal, parcelas_pagas: f.pagas.trim() ? Number(f.pagas) : NaN, parcelas_abertas: f.abertas.trim() ? Number(f.abertas) : NaN, data_restante: Number(f.abertas) > 0 ? f.restante || null : null, conversa: f.conversa });
}
export function hojeSaoPaulo(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
}
export function parcelasVencidasNegociacao(parcelas: ParcelaNegociacao[], hoje = hojeSaoPaulo()) {
  return parcelas.filter(p => p.tipo === 'cliente' && p.data_vencimento < hoje);
}
export function dataInicialPagamento(parcelas: ParcelaNegociacao[], padrao: string, hoje = hojeSaoPaulo()) {
  return parcelasVencidasNegociacao(parcelas, hoje).length ? '' : padrao;
}
export function dataPagamentoValida(data: string, hoje = hojeSaoPaulo()) {
  return z.string().date().safeParse(data).success && data <= hoje;
}
export function baixaEmDia(dataPagamento: string | null, vencimento: string, negociacoes: boolean[]) {
  return negociacoes.includes(false) || (dataPagamento !== null && dataPagamento <= vencimento && !negociacoes.includes(true));
}
export function linhasNegociacao(parcelas: ParcelaNegociacao[], negociacao: NegociacaoPagamento) {
  const grupos = new Map<string, Set<string>>();
  for (const p of parcelas) { const ids = grupos.get(p.card_id) ?? new Set<string>(); ids.add(p.id); grupos.set(p.card_id, ids); }
  return [...grupos].map(([card_id, ids]) => ({ card_id, installment_ids: [...ids], houve_negociacao: negociacao.houve_negociacao, motivo_atraso: negociacao.houve_negociacao ? negociacao.motivo_atraso : null, canal: negociacao.houve_negociacao ? negociacao.canal : null, parcelas_pagas: negociacao.houve_negociacao ? negociacao.parcelas_pagas : null, parcelas_abertas: negociacao.houve_negociacao ? negociacao.parcelas_abertas : null, data_restante: negociacao.houve_negociacao ? negociacao.data_restante : null, conversa: negociacao.houve_negociacao ? negociacao.conversa : null }));
}
/** The payment is committed first; negotiation failures must never roll it back. */
export async function registrarNegociacaoAposBaixa(parcelas: ParcelaNegociacao[], negociacao: NegociacaoPagamento, inserir: (linhas: ReturnType<typeof linhasNegociacao>) => Promise<void>, avisar: () => void, invalidar: () => Promise<unknown>) {
  if (!parcelas.length) return;
  try { await inserir(linhasNegociacao(parcelas, negociacao)); } catch { avisar(); }
  finally { await invalidar(); }
}