// Agenda de Eventos MCF: regras puras (link do Google Agenda, horários em Brasília, contagem e abas).
// Nada aqui lê ou grava dados; as telas usam estas funções para mostrar o que as RPCs agenda_* devolvem.
import { supabase } from '@/integrations/supabase/client';

export const agdb = supabase as any; // RPCs agenda_* ainda não estão nos tipos gerados
export const FUSO_AGENDA = 'America/Sao_Paulo';
export const PREFIXO_GOOGLE_AGENDA = 'https://calendar.google.com/calendar/event?action=TEMPLATE';

export type TipoEvento = 'cliente' | 'diretoria' | 'equipe' | 'outro';
export type StatusEvento = 'agendado' | 'remarcado' | 'cancelado' | 'realizado';
export type PapelParticipante = 'organizador' | 'participante' | 'cliente' | 'diretor';

export interface ParticipanteAgenda {
  id?: string; profile_id: string | null; nome: string | null; avatar_url?: string | null; email?: string | null;
  papel: PapelParticipante; confirmado_em?: string | null; externo: boolean;
}
export interface EventoAgenda {
  id: string; titulo: string; descricao: string | null; tipo: TipoEvento; bu: string | null; inicio: string; fim: string; fuso: string;
  link_reuniao: string | null; local: string | null; google_agenda_url: string | null; status: StatusEvento;
  organizador_id: string; organizador_nome: string | null; slug_publico: string; created_at: string; pode_editar: boolean;
  google_event_id: string | null; google_calendar_email: string | null; participantes: ParticipanteAgenda[];
}
export interface EventoPublico {
  titulo: string; inicio: string; fim: string; fuso: string; status: StatusEvento;
  link_reuniao: string | null; google_agenda_url: string | null; organizador_nome: string | null;
}

export const TIPO_EVENTO: Record<TipoEvento, { rotulo: string; tema: 'lima' | 'roxo' | 'azul' | 'neutro' }> = {
  cliente: { rotulo: 'Cliente', tema: 'lima' },
  diretoria: { rotulo: 'Diretoria', tema: 'roxo' },
  equipe: { rotulo: 'Equipe', tema: 'azul' },
  outro: { rotulo: 'Outro', tema: 'neutro' },
};
export const STATUS_EVENTO: Record<StatusEvento, { rotulo: string; tema: 'esmeralda' | 'ambar' | 'vermelho' | 'neutro' }> = {
  agendado: { rotulo: 'Agendado', tema: 'esmeralda' },
  remarcado: { rotulo: 'Remarcado', tema: 'ambar' },
  cancelado: { rotulo: 'Cancelado', tema: 'vermelho' },
  realizado: { rotulo: 'Realizado', tema: 'neutro' },
};
export const PAPEL_PARTICIPANTE: Record<PapelParticipante, string> = {
  organizador: 'Organizador', participante: 'Participante', cliente: 'Cliente', diretor: 'Diretor',
};
export const BUS_AGENDA = [
  ['incorporador', 'Incorporador'], ['consorcio', 'Consórcio'], ['credito', 'Crédito imobiliário'], ['pos_venda', 'Pós-venda'], ['war_room', 'War Room'],
] as const;
export const buRotuloAgenda = (bu: string | null) => BUS_AGENDA.find(([v]) => v === bu)?.[1] ?? bu ?? '';

// ---------- Link "Adicionar ao Google Agenda" ----------
const DOMINIOS_ABREVIADOS: Record<string, string> = {
  m: 'gmail.com', g: 'group.calendar.google.com', i: 'import.calendar.google.com', v: 'group.v.calendar.google.com',
};

/** tmeid é base64url de "<eventId> <email>"; o Google abrevia os domínios mais comuns (ex.: "@m" = gmail.com). */
export function decodificarTmeid(tmeid: string | null | undefined): { eventId: string | null; email: string | null } {
  const vazio = { eventId: null, email: null };
  if (!tmeid || !/^[A-Za-z0-9_-]+$/.test(tmeid)) return vazio;
  try {
    const b64 = tmeid.replace(/-/g, '+').replace(/_/g, '/');
    const txt = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const [eventId, bruto] = txt.split(' ');
    let email: string | null = bruto || null;
    if (email && email.includes('@')) {
      const [usuario, dominio] = email.split('@');
      email = `${usuario}@${DOMINIOS_ABREVIADOS[dominio] ?? dominio}`;
    }
    return { eventId: eventId || null, email };
  } catch { return vazio; }
}

export type LinkGoogleAgenda = { ok: true; url: string; eventId: string | null; email: string | null } | { ok: false; erro: string };

/**
 * Recebe o HTML do botão do Google Agenda OU a URL e devolve só o endereço, já conferido.
 * O texto colado é tratado como texto puro: nunca é inserido na página.
 */
export function extrairLinkGoogleAgenda(colado: string): LinkGoogleAgenda {
  const texto = (colado ?? '').trim();
  if (!texto) return { ok: false, erro: 'Cole o botão ou o link do Google Agenda.' };
  const achado = texto.match(/https:\/\/calendar\.google\.com\/calendar\/event\?[^\s"'<>]+/i)?.[0];
  if (!achado) return { ok: false, erro: 'Não encontrei um link do Google Agenda. Ele começa com https://calendar.google.com/calendar/event?action=TEMPLATE' };
  let u: URL;
  try { u = new URL(achado.replace(/&amp;/gi, '&')); } catch { return { ok: false, erro: 'Link do Google Agenda inválido.' }; }
  if (u.protocol !== 'https:' || u.hostname !== 'calendar.google.com' || u.pathname !== '/calendar/event' || u.username || u.password || u.port) {
    return { ok: false, erro: 'Só aceito links de https://calendar.google.com/calendar/event' };
  }
  if (u.searchParams.get('action') !== 'TEMPLATE') return { ok: false, erro: 'O link precisa ser o de "Adicionar ao Google Agenda" (action=TEMPLATE).' };
  const resto = new URLSearchParams(u.searchParams); resto.delete('action');
  const cauda = resto.toString();
  const url = PREFIXO_GOOGLE_AGENDA + (cauda ? `&${cauda}` : '');
  if (url.length > 2000) return { ok: false, erro: 'Link do Google Agenda longo demais.' };
  return { ok: true, url, ...decodificarTmeid(u.searchParams.get('tmeid')) };
}

/** Só links https abrem em "Entrar na reunião" e "Adicionar ao Google Agenda". */
export const linkHttpsValido = (s: string | null | undefined) => !!s && /^https:\/\/[^\s<>"']+$/.test(s);
export const linkGoogleAgendaValido = (s: string | null | undefined) => !!s && (s === PREFIXO_GOOGLE_AGENDA || s.startsWith(`${PREFIXO_GOOGLE_AGENDA}&`)) && linkHttpsValido(s);

// ---------- Datas, sempre no horário de Brasília ----------
const partes = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO_AGENDA, ...opts }).formatToParts(d).map((p) => [p.type, p.value]));

/** Dia em Brasília no formato AAAA-MM-DD. */
export function diaBrasilia(iso: string | Date): string {
  const p = partes(new Date(iso), { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p.year}-${p.month}-${p.day}`;
}
export function horaBrasilia(iso: string | Date): string {
  const p = partes(new Date(iso), { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
}
/** "16:00 – 17:00 (Brasília)"; quando termina em outro dia, mostra a data do fim. */
export function horarioEvento(inicio: string, fim: string): string {
  const outroDia = diaBrasilia(inicio) !== diaBrasilia(fim);
  const f = outroDia ? `${diaBrasilia(fim).split('-').reverse().slice(0, 2).join('/')} ${horaBrasilia(fim)}` : horaBrasilia(fim);
  return `${horaBrasilia(inicio)} – ${f} (Brasília)`;
}
/** Bloco de data do card: dia grande, mês e dia da semana. */
export function blocoData(iso: string) {
  const d = new Date(iso);
  const p = partes(d, { day: '2-digit', month: 'short', weekday: 'short', year: 'numeric' });
  const limpa = (s: string) => s.replace('.', '');
  return { dia: p.day, mes: limpa(p.month).toUpperCase(), semana: limpa(p.weekday), ano: p.year };
}
export function dataExtenso(iso: string): string {
  const s = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO_AGENDA, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** O Brasil não tem horário de verão: Brasília é sempre UTC-3. Campo datetime-local ("AAAA-MM-DDTHH:mm") → instante. */
export const campoParaIso = (campo: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(campo) ? `${campo}:00-03:00` : '');
export const isoParaCampo = (iso: string) => `${diaBrasilia(iso)}T${horaBrasilia(iso)}`;

// ---------- Contagem e abas ----------
export type FaseEvento = 'futuro' | 'agora' | 'encerrado';
export function contagemEvento(inicio: string, fim: string, agora: number): { fase: FaseEvento; texto: string } {
  const i = new Date(inicio).getTime(), f = new Date(fim).getTime();
  if (agora >= f) return { fase: 'encerrado', texto: 'encerrado' };
  if (agora >= i) return { fase: 'agora', texto: 'acontecendo agora' };
  const min = Math.round((i - agora) / 60_000);
  if (min < 1) return { fase: 'futuro', texto: 'começa em instantes' };
  if (min < 60) return { fase: 'futuro', texto: `começa em ${min} min` };
  const h = Math.round(min / 60);
  if (h < 48) return { fase: 'futuro', texto: `começa em ${h} h` };
  return { fase: 'futuro', texto: `começa em ${Math.round(h / 24)} dias` };
}

export type AbaAgenda = 'proximos' | 'hoje' | 'passados' | 'calendario';
/** Próximos: ainda não terminou. Hoje: começa hoje ou está acontecendo. Passados: já terminou. */
export function eventosDaAba<T extends { inicio: string; fim: string }>(eventos: T[], aba: Exclude<AbaAgenda, 'calendario'>, agora: number): T[] {
  const hoje = diaBrasilia(new Date(agora));
  const t = (s: string) => new Date(s).getTime();
  if (aba === 'passados') return eventos.filter((e) => t(e.fim) <= agora).sort((a, b) => t(b.inicio) - t(a.inicio));
  const lista = aba === 'hoje'
    ? eventos.filter((e) => diaBrasilia(e.inicio) === hoje || (t(e.inicio) <= agora && t(e.fim) > agora))
    : eventos.filter((e) => t(e.fim) > agora);
  return lista.sort((a, b) => t(a.inicio) - t(b.inicio));
}

/** Semanas (domingo a sábado) que cobrem o mês; cada dia como AAAA-MM-DD. `mes` de 1 a 12. */
export function gradeDoMes(ano: number, mes: number): string[][] {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const primeiro = new Date(Date.UTC(ano, mes - 1, 1));
  const cursor = new Date(primeiro); cursor.setUTCDate(1 - primeiro.getUTCDay());
  const semanas: string[][] = [];
  do {
    const s: string[] = [];
    for (let i = 0; i < 7; i++) { s.push(iso(cursor)); cursor.setUTCDate(cursor.getUTCDate() + 1); }
    semanas.push(s);
  } while (cursor.getUTCMonth() === mes - 1 && cursor.getUTCFullYear() === ano);
  return semanas;
}

/** Endereço que o cliente abre sem login. */
export const linkPublicoEvento = (slug: string, origem: string) => `${origem.replace(/\/$/, '')}/evento/${slug}`;
export const iniciais = (nome: string | null | undefined) =>
  (nome ?? '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
