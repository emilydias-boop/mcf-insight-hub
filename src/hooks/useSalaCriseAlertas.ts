import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { scdb, type AlertaSC, type AvisoAberturaSC } from '@/lib/salaCrise';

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

/** Avisos pendentes de ciência (delegação, andamento, conclusão e encerramento por reembolso) nas reclamações que o usuário logado abriu. Usa o mesmo sinal de tempo real (a chave começa por CHAVE_ALERTAS_SC). */
export function useSalaCriseAvisosAbertura() {
  const { user } = useAuth();
  const uid = user?.id;
  return useQuery({
    queryKey: [...CHAVE_ALERTAS_SC, 'abertura', uid], enabled: !!uid, refetchInterval: 60_000, refetchOnWindowFocus: true, staleTime: 15_000, retry: 1,
    queryFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_meus_avisos_abertura'); if (error) throw error;
      return (data ?? []) as AvisoAberturaSC[];
    },
  });
}

/** Registra no banco a ciência de quem abriu a reclamação; o aviso só some depois que a gravação confirma. */
export function useConfirmarCienciaSC() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: string | Pick<AvisoAberturaSC, 'id' | 'tipo' | 'itens'>) => {
      const casoId = typeof a === 'string' ? a : a.id;
      const tipo = typeof a === 'string' ? undefined : a.tipo;
      // Cada aviso tem a sua ciência: delegação (como antes), encerramento por reembolso pago, andamento e conclusão.
      const fn = tipo === 'encerrado_reembolso' ? 'sala_crise_confirmar_ciencia_encerramento' : tipo === 'andamento' ? 'sala_crise_confirmar_ciencia_andamento'
        : tipo === 'conclusao' ? 'sala_crise_confirmar_ciencia_conclusao' : 'sala_crise_confirmar_ciencia';
      // No andamento a ciência vale até o item mais recente mostrado: o que chegar depois continua avisando.
      const args = tipo === 'andamento' && typeof a !== 'string' ? { _caso: casoId, _ate: a.itens?.[0]?.quando ?? null } : { _caso: casoId };
      const { data, error } = await scdb.rpc(fn, args); if (error) throw error;
      if (!data) throw new Error('Ciência não registrada');
      return casoId;
    },
    onSuccess: (casoId) => { qc.invalidateQueries({ queryKey: ['sc-caso', casoId] }); },
    // Mesmo quando a gravação falha (ex.: o caso mudou enquanto o aviso estava aberto), a lista é relida.
    onSettled: () => { qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_SC }); },
  });
}

/** Quantidade de reclamações em aberto sem responsável, só para quem modera (o banco devolve vazio para os demais, e aí a consulta não se repete).
 * Atualiza pelo mesmo sinal de tempo real (a chave começa por CHAVE_ALERTAS_SC, assinada no alerta global); reserva a cada 60 s. */
export function useSalaCriseSemDelegacao() {
  const { user } = useAuth();
  const uid = user?.id;
  const q = useQuery({
    queryKey: [...CHAVE_ALERTAS_SC, 'sem-delegacao', uid], enabled: !!uid, refetchOnWindowFocus: true, staleTime: 15_000, retry: 1,
    refetchInterval: (query) => (typeof query.state.data === 'number' ? 60_000 : false),
    queryFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_sem_delegacao_qtd'); if (error) throw error;
      return (typeof data === 'number' ? data : null) as number | null;
    },
  });
  return q.data ?? 0;
}

