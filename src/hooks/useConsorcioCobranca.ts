import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ResumoCota } from './useConsorcioCotasPagamentos';
import type { ResultadoContato, UrgenciaCota, UrgenciaResumo } from '@/lib/consorcioCobranca';

export type AbaCobranca = 'inadimplentes' | 'cancelados';
export interface CotaCobranca extends UrgenciaCota {
  card_id: string; cliente: string; telefone: string | null; grupo: string; cota: string; status_cota: string;
  vendedor: string | null; valor_credito: number; motivo: string | null; prazo: number; parcelas_geradas: number;
  ultima_paga: number; ultima_data_paga: string | null; vencidas_qtd: number; vencidas_valor: number; dias_atraso: number;
  pagas_qtd: number; pagas_valor: number; mcf_pagas_qtd: number; mcf_pagas_valor: number;
  vencidas_cancelamento_qtd: number; vencidas_cancelamento_valor: number;
  vencidas_cancelamento_cliente_qtd: number; vencidas_cancelamento_cliente_valor: number;
  vencidas_cancelamento_mcf_qtd: number; vencidas_cancelamento_mcf_valor: number;
  responsavel_id: string | null; responsavel: string | null; ultimo_contato_em: string | null; ultimo_contato_por: string | null;
  ultimo_resultado: ResultadoContato | null; data_promessa: string | null; proxima_acao_em: string | null;
  aguardando_promessa: boolean | null; cancelado_em: string | null;
}
export interface FiltrosCobranca {
  busca: string; grupo: string; responsavel: string; atraso: string; semContato: string; mes: string; vendedor: string; mcf: string;
  /** 'sim' = somente urgentes (só na aba Inadimplentes). */
  urgentes?: string;
}
export interface FilaCobranca {
  linhas: CotaCobranca[]; total: number;
  totais: { cotas: number; parcelas: number; valor: number; canceladas_mes: number; mcf_perdido: number };
}
export interface ContatoCobranca {
  id: string; canal: string; resultado: ResultadoContato; observacao: string | null; data_promessa: string | null;
  proxima_acao_em: string | null; valor_prometido: number | null; criado_nome: string; criado_em: string;
}
export interface DetalheCobranca {
  parcelas: { id: string; numero_parcela: number; valor_parcela: number; cobranca_status: string | null; linha_digitavel: string | null }[];
  contatos: ContatoCobranca[];
}
export interface PlacarCobranca { id: string | null; nome: string; contatos: number; promessas: number; pagas: number; valor_pago: number }
export function useCobradoresConsorcio() {
  return useQuery({ queryKey: ['consorcio-cobranca', 'cobradores'], queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobradores'); if (error) throw error; return data || [];
  }, staleTime: 60_000 });
}
export function useFilaConsorcio(aba: AbaCobranca, filtros: FiltrosCobranca, pagina: number, enabled = true) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'fila', aba, filtros, pagina], enabled, queryFn: async () => {
    const args = {
      p_aba: aba, p_pagina: pagina, p_busca: filtros.busca, p_grupo: filtros.grupo, p_responsavel: filtros.responsavel,
      p_atraso: filtros.atraso, p_sem_contato: filtros.semContato ? Number(filtros.semContato) : undefined,
      p_mes: filtros.mes, p_vendedor: filtros.vendedor, p_mcf: filtros.mcf,
    };
    // Inadimplentes: mesma fila, com urgência (selo, filtro e urgentes primeiro). Cancelados segue na consulta original.
    const { data, error } = aba === 'inadimplentes'
      ? await supabase.rpc('consorcio_cobranca_fila_urgencia', { ...args, p_somente_urgentes: filtros.urgentes === 'sim' })
      : await supabase.rpc('consorcio_cobranca_fila', args);
    if (error) throw error; return data as unknown as FilaCobranca;
  }, placeholderData: keepPreviousData, staleTime: 30_000 });
}
export function useUrgenciaConsorcio(enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'urgencia'], enabled, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_urgencia_resumo'); if (error) throw error;
    return data as unknown as UrgenciaResumo;
  }, staleTime: 30_000 });
}
export function usePlacarConsorcio(enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'placar'], enabled, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_placar'); if (error) throw error;
    return data as unknown as PlacarCobranca[];
  }, staleTime: 30_000 });
}
export interface RecuperadoClassificacao { parcelas_atraso: number; valor_atraso: number; cotas_atraso: number; parcelas_baixa_em_dia: number; valor_baixa_em_dia: number }
export interface RecuperadoLinha extends RecuperadoClassificacao { id: string | null; nome: string; cotas: number; parcelas: number; valor: number; parcelas_contato: number; valor_contato: number; parcelas_negociacao: number; valor_negociacao: number }
export interface RecuperadoCobranca { mes: string; linhas: RecuperadoLinha[]; total: RecuperadoClassificacao & { parcelas: number; valor: number; parcelas_contato: number; valor_contato: number; parcelas_negociacao: number; valor_negociacao: number; parcelas_em_dia: number; valor_em_dia: number } }
export interface ParcelaSemNegociacao { id: string; numero_parcela: number; data_vencimento: string; valor_parcela: number; data_baixa: string; pagamento_confirmado_por: string | null; pode_registrar: boolean }
export interface NegociacaoRecuperada { houve_negociacao: boolean; motivo_atraso: string | null; canal: string | null; parcelas_pagas: number | null; parcelas_abertas: number | null; data_restante: string | null; conversa: string | null; criado_nome: string; criado_em: string; registrada_depois_baixa: boolean }
export interface CotaRecuperada { card_id: string; cliente: string; grupo: string; cota: string; parcelas_pagas: number; parcelas_atraso: number; parcelas_baixa_em_dia: number; valor_pago: number; ainda_vencidas: number; ultima_baixa: string; maior_atraso_dias: number; negociacoes: NegociacaoRecuperada[]; parcelas_sem_negociacao: ParcelaSemNegociacao[]; pode_registrar: boolean }
export function useRecuperadoDetalheConsorcio(mes: string, pessoaId: string | null, enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'recuperado-detalhe', mes, pessoaId], enabled, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_recuperado_detalhe', { p_mes: mes, p_pessoa: pessoaId ?? undefined });
    if (error) throw error;
    return data as unknown as CotaRecuperada[];
  }, staleTime: 30_000 });
}
export function useRecuperadoConsorcio(mes: string, enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'recuperado', mes], enabled, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_recuperado', { p_mes: mes }); if (error) throw error;
    return data as unknown as RecuperadoCobranca;
  }, staleTime: 60_000 });
}
export function useDetalheCobranca(cardId: string) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'detalhe', cardId], queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_detalhe', { p_card_id: cardId });
    if (error) throw error; return data as unknown as DetalheCobranca;
  }, staleTime: 0 });
}
export function useGradeResumoCobranca(cardId: string) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'grade', cardId], queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_grade_resumo', { p_card_id: cardId });
    if (error) throw error; return data as unknown as ResumoCota | null;
  }, staleTime: 30_000 });
}
