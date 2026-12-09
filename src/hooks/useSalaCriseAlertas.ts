import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { scdb, type AlertaSC } from '@/lib/salaCrise';

export const CHAVE_ALERTAS_SC = ['sc-alertas'] as const;

/** Casos da Sala de crise delegados ao usuário logado e ainda sem solução. Tempo real pelos sinais do próprio usuário; reserva a cada 60 s. */
export function useSalaCriseAlertas() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id;
  useEffect(() => {
    if (!uid) return;
    const canal = supabase
      .channel(`sc-alerta-${uid}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sala_crise_alerta_sinais', filter: `user_id=eq.${uid}` }, () => {
        qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_SC });
      })
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [uid, qc]);
  return useQuery({
    queryKey: [...CHAVE_ALERTAS_SC, uid], enabled: !!uid, refetchInterval: 60_000, refetchOnWindowFocus: true, staleTime: 15_000, retry: 1,
    queryFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_meus_alertas'); if (error) throw error;
      return (data ?? []) as AlertaSC[];
    },
  });
}
