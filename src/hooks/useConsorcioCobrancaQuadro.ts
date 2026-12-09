import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { CotaCobranca, FiltrosCobranca } from './useConsorcioCobranca';
import type { EtapaCobranca } from '@/lib/consorcioCobrancaQuadro';
import type { FaltamAte12 } from '@/lib/consorcioCobrancaFaltam';
import type { Carteira } from '@/lib/consorcioCobrancaCarteira';

export interface CartaoCobranca extends CotaCobranca { etapa: EtapaCobranca }
export interface ColunaCobranca { etapa: EtapaCobranca; total: number; valor: number; cartoes: CartaoCobranca[] }
export interface QuadroCobranca { colunas: ColunaCobranca[]; totais: { cotas: number; parcelas: number; valor: number } }
export async function consultarQuadro(filtros: FiltrosCobranca, etapa?: EtapaCobranca, pagina = 1): Promise<QuadroCobranca> {
  const { data, error } = await supabase.rpc('consorcio_cobranca_quadro_urgencia', {
    p_somente_urgentes: filtros.urgentes === 'sim',
    p_busca: filtros.busca, p_grupo: filtros.grupo, p_responsavel: filtros.responsavel,
    p_atraso: filtros.atraso, p_sem_contato: filtros.semContato ? Number(filtros.semContato) : undefined,
    p_etapa: etapa, p_pagina: pagina,
  });
  if (error) throw error;
  return data as unknown as QuadroCobranca;
}
export function useQuadroConsorcio(filtros: FiltrosCobranca, enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'quadro', filtros], enabled, staleTime: 30_000,
    queryFn: async () => {
      const { error } = await supabase.rpc('consorcio_cobranca_quadro_sincronizar');
      if (error) throw error;
      return consultarQuadro(filtros);
    },
  });
}
export function useMoverCobranca() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ cardId, etapa }: { cardId: string; etapa: EtapaCobranca }) => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_mover', { p_card_id: cardId, p_etapa: etapa });
    if (error) throw error;
    return data;
  }, onSuccess: () => qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] }) });
}
export function usePlacarQuadro(enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'quadro-placar'], enabled, staleTime: 30_000, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_quadro_placar');
    if (error) throw error;
    return data as unknown as { id: string; movidos_promessa: number; regularizados: number }[];
  } });
}
/** Regularizados com as parcelas do cliente que faltam até a 12ª (só leitura). */
export function useFaltamAte12(enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'faltam-ate-12'], enabled, staleTime: 30_000, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_faltam_ate_12', { p_etapa: 'regularizado' });
    if (error) throw error;
    return (data || []) as unknown as FaltamAte12[];
  } });
}
/** Carteira: cotas ativas/contempladas/descontempladas por parcelas que faltam até a 12ª (só leitura). */
export function useCarteiraConsorcio(enabled: boolean) {
  return useQuery({ queryKey: ['consorcio-cobranca', 'carteira'], enabled, staleTime: 30_000, queryFn: async () => {
    const { data, error } = await supabase.rpc('consorcio_cobranca_carteira');
    if (error) throw error;
    return data as unknown as Carteira;
  } });
}
