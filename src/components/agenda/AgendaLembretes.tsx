import { useAgendaLembretes } from '@/hooks/useAgendaEventos';

/** Montado no layout global: confere os lembretes de 1 dia e de 1 hora dos eventos do usuário. Não desenha nada. */
export function AgendaLembretes() {
  useAgendaLembretes();
  return null;
}
