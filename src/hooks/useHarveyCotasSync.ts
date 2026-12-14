import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { PainelHarvey } from '@/lib/harveyCotasSync';
import { toast } from 'sonner';

export function useHarveyCotasSync(enabled: boolean) {
  const qc = useQueryClient();
  const painel = useQuery({
    queryKey: ['harvey-cotas-painel'], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('consorcio_harvey_sync_painel');
      if (error) throw error;
      return data as unknown as PainelHarvey;
    },
    // Só acompanha enquanto a execução está em andamento; não cria polling permanente.
    refetchInterval: (query) => (query.state.data as PainelHarvey | undefined)?.execucao?.status === 'em_andamento' ? 5000 : false,
  });
  const iniciar = useMutation({
    mutationFn: async (ids?: string[]) => {
      const { data, error } = await supabase.rpc('consorcio_harvey_sync_iniciar', { p_card_ids: ids ?? null });
      if (error) throw error;
      return data;
    },
    onSuccess: () => { toast.success('Sincronização iniciada. Acompanhe o resultado neste painel.'); qc.invalidateQueries({ queryKey: ['harvey-cotas-painel'] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return { painel, iniciar };
}
