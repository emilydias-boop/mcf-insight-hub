// Agenda MCF = Google Agenda incorporado. Aqui só se monta o endereço do calendário; nenhum evento passa pelo sistema.
export const FUSO_AGENDA_GOOGLE = 'America/Sao_Paulo';
export type VisaoAgenda = 'semana' | 'mes' | 'lista';
export const VISOES_AGENDA: { v: VisaoAgenda; rotulo: string; mode: 'WEEK' | 'MONTH' | 'AGENDA'; caminho: string }[] = [
  { v: 'semana', rotulo: 'Semana', mode: 'WEEK', caminho: 'week' },
  { v: 'mes', rotulo: 'Mês', mode: 'MONTH', caminho: 'month' },
  { v: 'lista', rotulo: 'Lista', mode: 'AGENDA', caminho: 'agenda' },
];
export const visaoValida = (v: string | null | undefined): VisaoAgenda => VISOES_AGENDA.find((x) => x.v === v)?.v ?? 'semana';

export interface AgendaGoogle { id: string; email_agenda: string; rotulo: string; cor: string; ativo: boolean; ordem: number }

export const normalizarEmailAgenda = (s: string) => (s ?? '').trim().toLowerCase();
/** Mesma regra do banco: e-mail simples, em minúsculas, até 254 caracteres. */
export const emailAgendaValido = (s: string) => s.length <= 254 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s);
export const corValida = (s: string) => /^#[0-9A-Fa-f]{6}$/.test(s);

/** Agendas ativas, na ordem configurada, sem e-mail inválido. */
export const agendasAtivas = (lista: AgendaGoogle[]) =>
  lista.filter((a) => a.ativo && emailAgendaValido(a.email_agenda)).sort((a, b) => a.ordem - b.ordem || a.rotulo.localeCompare(b.rotulo));

/** Endereço do iframe: sempre calendar.google.com/calendar/embed, com um par src+color por agenda ativa. Sem agenda ativa, devolve null. */
export function urlEmbedGoogleAgenda(lista: AgendaGoogle[], visao: VisaoAgenda): string | null {
  const ativas = agendasAtivas(lista);
  if (!ativas.length) return null;
  const p = new URLSearchParams({
    ctz: FUSO_AGENDA_GOOGLE, hl: 'pt_BR', mode: VISOES_AGENDA.find((x) => x.v === visao)!.mode,
    showPrint: '0', showTitle: '0', showTabs: '0', showCalendars: ativas.length > 1 ? '1' : '0', showTz: '0',
  });
  for (const a of ativas) { p.append('src', a.email_agenda); p.append('color', corValida(a.cor) ? a.cor : '#7CB342'); }
  return `https://calendar.google.com/calendar/embed?${p.toString()}`;
}

/** "Abrir no Google Agenda": a agenda da própria pessoa no Google, na mesma visão. */
export const urlAbrirGoogleAgenda = (visao: VisaoAgenda) => `https://calendar.google.com/calendar/u/0/r/${VISOES_AGENDA.find((x) => x.v === visao)!.caminho}`;
