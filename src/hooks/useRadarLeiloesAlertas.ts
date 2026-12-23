import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useMyBU } from '@/hooks/useMyBU';
import type { AlertaRadar } from '@/lib/radarLeiloesAlerta';

export const CHAVE_ALERTAS_RADAR = ['radar-leiloes-alertas'] as const;
// As rotinas novas ainda não estão nos tipos gerados do banco.
const rpc = (fn: string, args?: Record<string, unknown>) => (supabase as any).rpc(fn, args);

/** Admin ou BU radar_leiloes no cadastro (o banco aplica a mesma regra; aqui só evita consultas de quem não recebe alerta). */
export function usePodeReceberAlertaRadar(): boolean {
  const { user, allRoles } = useAuth();
  const { data: bus = [] } = useMyBU();
  return !!user?.id && (((allRoles as string[] | undefined) ?? []).includes('admin') || (bus as string[]).includes('radar_leiloes'));
}

/**
 * Alertas pendentes de cliente novo no Radar de Leilões para o usuário logado.
 * O sinal em tempo real traz só o identificador do alerta; o conteúdo é lido pela rotina que confere o acesso. Reserva a cada 60 s e ao voltar para a aba.
 */
export function useRadarLeiloesAlertas() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id;
  const pode = usePodeReceberAlertaRadar();
  useEffect(() => {
    if (!uid || !pode) return;
    const canal = supabase
      .channel(`radar-alerta-${uid}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'radar_leiloes_alertas', filter: `user_id=eq.${uid}` }, () => {
        qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_RADAR });
      })
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [uid, pode, qc]);
  return useQuery({
    queryKey: [...CHAVE_ALERTAS_RADAR, uid], enabled: !!uid && pode, refetchInterval: 60_000, refetchOnWindowFocus: true, staleTime: 15_000, retry: 1,
    queryFn: async () => {
      const { data, error } = await rpc('radar_leiloes_meus_alertas'); if (error) throw error;
      return (data ?? []) as AlertaRadar[];
    },
  });
}

/** Marca como vistos os alertas indicados (só os do próprio usuário). O cartão some na hora; se a gravação falhar, a lista é relida e ele volta. */
export function useMarcarAlertasRadarVistos() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const chave = [...CHAVE_ALERTAS_RADAR, user?.id];
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (!ids.length) return 0;
      const { data, error } = await rpc('radar_leiloes_alertas_marcar_vistos', { p_ids: ids }); if (error) throw error;
      return (data ?? 0) as number;
    },
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: chave });
      qc.setQueryData<AlertaRadar[]>(chave, (atual) => (atual ?? []).filter((a) => !ids.includes(a.id)));
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_RADAR }); },
  });
}
