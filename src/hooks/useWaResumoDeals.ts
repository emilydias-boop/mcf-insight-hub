// Resumo do WhatsApp espelhado por negócio (somente leitura: horários e contagens, sem conteúdo).
// Uma chamada por board/coluna; nunca lê mensagens nem chama a RPC de conversa (que grava log de acesso).
import { useSyncExternalStore } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chaveDeal, dividirEmLotes, idsEstaveis, WA_RESUMO_LOTE, type WaResumoDeal } from '@/lib/waResumoDeals';

export function useWaResumoDeals(dealIds: (string | null | undefined)[]) {
  const ids = idsEstaveis(dealIds);
  return useQuery({
    queryKey: ['wa-resumo-deals', ids],
    enabled: ids.length > 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
    retry: 1,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Map<string, WaResumoDeal>> => {
      const respostas = await Promise.all(
        dividirEmLotes(ids, WA_RESUMO_LOTE).map(lote => supabase.rpc('wa_espelho_resumo_deals', { _deal_ids: lote })),
      );
      const mapa = new Map<string, WaResumoDeal>();
      for (const { data, error } of respostas) {
        if (error) throw error; // sem toast e sem log: o card apenas fica sem selo
        for (const linha of (data || []) as WaResumoDeal[]) mapa.set(chaveDeal(linha.deal_id), linha);
      }
      return mapa;
    },
  });
}

// Relógio único da página: um só intervalo de 60 s para todos os cards, ligado apenas enquanto houver selo na tela.
const ouvintes = new Set<() => void>();
let agora = Date.now();
let timer: ReturnType<typeof setInterval> | null = null;
function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  if (!timer) {
    agora = Date.now();
    timer = setInterval(() => { agora = Date.now(); ouvintes.forEach(o => o()); }, 60_000);
  }
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size === 0 && timer) { clearInterval(timer); timer = null; }
  };
}
export const useAgoraMinuto = () => useSyncExternalStore(assinar, () => agora, () => agora);
