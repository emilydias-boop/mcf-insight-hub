import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { AgendaGoogle } from '@/lib/agendaGoogle';

const tabela = () => (supabase as any).from('agenda_google_calendarios'); // tabela nova, ainda fora dos tipos gerados
export const CHAVE_AGENDAS_GOOGLE = ['agenda-google-calendarios'] as const;

/** Agendas do Google exibidas em /agenda. Usuários ativos leem; só admin altera (regra no banco). */
export function useAgendasGoogle() {
  return useQuery({
    queryKey: CHAVE_AGENDAS_GOOGLE, staleTime: 300_000,
    queryFn: async () => {
      const { data, error } = await tabela().select('id, email_agenda, rotulo, cor, ativo, ordem').order('ordem').order('rotulo');
      if (error) throw error;
      return (data ?? []) as AgendaGoogle[];
    },
  });
}

export function useSalvarAgendaGoogle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id?: string } & Partial<Omit<AgendaGoogle, 'id'>>) => {
      const { id, ...campos } = v;
      const { error } = id ? await tabela().update(campos).eq('id', id) : await tabela().insert(campos);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_AGENDAS_GOOGLE }),
  });
}

export function useRemoverAgendaGoogle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { const { error } = await tabela().delete().eq('id', id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_AGENDAS_GOOGLE }),
  });
}
