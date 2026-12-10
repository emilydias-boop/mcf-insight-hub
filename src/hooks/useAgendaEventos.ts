import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { agdb, type EventoAgenda, type EventoPublico, type PapelParticipante, type StatusEvento } from '@/lib/agendaEventos';

export const CHAVE_AGENDA = ['agenda-eventos'] as const;

/** Relógio da tela (contagens "começa em…"), sem nova consulta ao banco. */
export function useAgora(intervaloMs = 30_000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), intervaloMs); return () => clearInterval(t); }, [intervaloMs]);
  return agora;
}

export function useAgendaPapel() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['agenda-papel', user?.id], enabled: !!user?.id, staleTime: 300_000,
    queryFn: async () => {
      const { data, error } = await agdb.rpc('agenda_meu_papel'); if (error) throw error;
      return data as { publica: boolean; admin: boolean };
    },
  });
}

/** Eventos que o usuário pode ver (admin: todos; demais: os que organiza ou de que participa). */
export function useAgendaEventos() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...CHAVE_AGENDA, user?.id], enabled: !!user?.id, refetchInterval: 60_000, refetchOnWindowFocus: true, staleTime: 15_000,
    queryFn: async () => {
      const { data, error } = await agdb.rpc('agenda_eventos_lista'); if (error) throw error;
      return (data ?? []) as EventoAgenda[];
    },
  });
}

export interface DadosEvento {
  titulo: string; descricao: string; tipo: string; bu: string; inicio: string; fim: string; link_reuniao: string; local: string; google_agenda_url: string;
}
export interface ParticipanteEnvio { profile_id?: string; nome?: string; email?: string; papel: PapelParticipante }

export function useSalvarEvento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string | null; dados: DadosEvento; participantes: ParticipanteEnvio[] }) => {
      const { data, error } = await agdb.rpc('agenda_evento_salvar', { p_id: v.id, p_dados: v.dados, p_participantes: v.participantes });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_AGENDA }),
  });
}

export function useStatusEvento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; status: StatusEvento }) => {
      const { error } = await agdb.rpc('agenda_evento_definir_status', { p_id: v.id, p_status: v.status }); if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_AGENDA }),
  });
}

export function useConfirmarPresenca() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { const { error } = await agdb.rpc('agenda_evento_confirmar_presenca', { p_id: id }); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_AGENDA }),
  });
}

export interface UsuarioAgenda { id: string; nome: string; email: string | null; avatar_url: string | null }
export function useBuscarUsuariosAgenda(busca: string) {
  const termo = busca.trim();
  return useQuery({
    queryKey: ['agenda-usuarios', termo], enabled: termo.length >= 2, staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await agdb.rpc('agenda_buscar_usuarios', { p_busca: termo }); if (error) throw error;
      return (data ?? []) as UsuarioAgenda[];
    },
  });
}

/** Página do cliente, sem login: só os campos públicos do evento. */
export function useEventoPublico(slug: string | undefined) {
  return useQuery({
    queryKey: ['agenda-evento-publico', slug], enabled: !!slug, retry: 1, refetchOnWindowFocus: true, staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await agdb.rpc('agenda_evento_publico', { p_slug: slug }); if (error) throw error;
      return (data ?? null) as EventoPublico | null;
    },
  });
}

/**
 * Lembretes de 1 dia e de 1 hora: o banco grava o aviso no sino uma vez por pessoa, evento e janela.
 * A checagem roda ao abrir o sistema e a cada 5 minutos com a aba em uso; não existe rotina agendada.
 */
export function useAgendaLembretes() {
  const { user } = useAuth();
  const qc = useQueryClient();
  useQuery({
    queryKey: ['agenda-lembretes', user?.id], enabled: !!user?.id, refetchInterval: 300_000, refetchOnWindowFocus: true, staleTime: 120_000, retry: false,
    queryFn: async () => {
      const { data, error } = await agdb.rpc('agenda_lembretes_verificar');
      if (error) { console.warn('[agenda] lembretes indisponíveis'); return 0; }
      if ((data ?? 0) > 0) qc.invalidateQueries({ queryKey: CHAVE_AGENDA });
      return (data ?? 0) as number;
    },
  });
}
