import { toast } from 'sonner';
import { CalendarClock, Clock, Copy, MapPin, Radio, Video } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Pill } from '@/components/cliente360/ui360';
import { GoogleAgendaIcone } from './GoogleAgendaIcone';
import {
  STATUS_EVENTO, TIPO_EVENTO, blocoData, buRotuloAgenda, contagemEvento, horarioEvento, iniciais, linkGoogleAgendaValido, linkHttpsValido, linkPublicoEvento,
  type EventoAgenda, type ParticipanteAgenda,
} from '@/lib/agendaEventos';

export async function copiarLinkEvento(slug: string) {
  try {
    await navigator.clipboard.writeText(linkPublicoEvento(slug, window.location.origin));
    toast.success('Link do evento copiado. Quem receber abre sem precisar de login.');
  } catch {
    toast.error('Não consegui copiar. Copie o endereço pelo detalhe do evento.');
  }
}

/** Bloco de data: mês, dia grande e dia da semana (horário de Brasília). */
export function BlocoData({ inicio, className }: { inicio: string; className?: string }) {
  const b = blocoData(inicio);
  return (
    <div className={cn('shrink-0 w-[4.75rem] sm:w-[5.5rem] overflow-hidden rounded-2xl border border-[hsl(var(--t)/0.45)] bg-[hsl(var(--t)/0.08)] text-center', className)}>
      <div className="bg-[hsl(var(--t))] py-1 text-[0.6875rem] font-bold tracking-[0.14em] text-[hsl(var(--t-sobre))]">{b.mes}</div>
      <div className="pt-1.5 text-[2.25rem] font-bold leading-none tabular-nums">{b.dia}</div>
      <div className="pb-2 pt-1 text-xs font-medium capitalize text-muted-foreground">{b.semana}</div>
    </div>
  );
}

export function PillContagem({ evento: e, agora }: { evento: Pick<EventoAgenda, 'inicio' | 'fim' | 'status'>; agora: number }) {
  if (e.status === 'cancelado') return null;
  const c = contagemEvento(e.inicio, e.fim, agora);
  if (c.fase === 'agora') return <Pill tema="esmeralda" icone={Radio} className="motion-safe:animate-pulse">{c.texto}</Pill>;
  if (c.fase === 'futuro') return <Pill tema="azul" icone={Clock}>{c.texto}</Pill>;
  return <Pill tema="neutro">{c.texto}</Pill>;
}

export function Avatares({ participantes, max = 5 }: { participantes: ParticipanteAgenda[]; max?: number }) {
  if (!participantes.length) return null;
  const vistos = participantes.slice(0, max);
  const nomes = participantes.slice(0, 3).map((p) => (p.nome ?? '').split(' ')[0]).filter(Boolean).join(', ');
  const resto = participantes.length - Math.min(3, participantes.length);
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex shrink-0 pl-1.5">
        {vistos.map((p, i) => p.avatar_url
          ? <img key={p.id ?? i} src={p.avatar_url} alt="" title={p.nome ?? ''} className="-ml-1.5 h-7 w-7 rounded-full object-cover ring-2 ring-[hsl(var(--card))]" />
          : <span key={p.id ?? i} title={p.nome ?? ''} className={cn('c360-avatar -ml-1.5 h-7 w-7 text-[0.6875rem] ring-2 ring-[hsl(var(--card))]', p.externo && 't-ambar')}>{iniciais(p.nome)}</span>)}
      </div>
      <span className="truncate text-sm text-muted-foreground">{nomes}{resto > 0 ? ` +${resto}` : ''}</span>
    </div>
  );
}

const btn = 'c360-btn inline-flex h-10 items-center justify-center gap-2 px-4 text-sm whitespace-nowrap';

/** Card do evento na Agenda MCF. O clique na área principal abre o detalhe. */
export function EventoCard({ evento: e, agora, onAbrir }: { evento: EventoAgenda; agora: number; onAbrir: () => void }) {
  const tipo = TIPO_EVENTO[e.tipo] ?? TIPO_EVENTO.outro;
  const st = STATUS_EVENTO[e.status] ?? STATUS_EVENTO.agendado;
  const cancelado = e.status === 'cancelado';
  const acontecendo = !cancelado && contagemEvento(e.inicio, e.fim, agora).fase === 'agora';
  return (
    <article className={cn('c360-card flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center', `t-${tipo.tema}`, cancelado && 'opacity-70')} data-testid="evento-card">
      <button type="button" onClick={onAbrir} aria-label={`Ver detalhes de ${e.titulo}`} className="flex min-w-0 flex-1 items-start gap-4 rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--t))]">
        <BlocoData inicio={e.inicio} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tema={tipo.tema}>{tipo.rotulo}</Pill>
            <Pill tema={st.tema}>{st.rotulo}</Pill>
            <PillContagem evento={e} agora={agora} />
            {e.bu && <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{buRotuloAgenda(e.bu)}</span>}
          </div>
          <h3 className={cn('break-words text-lg font-semibold leading-snug sm:text-xl', cancelado && 'line-through decoration-1')}>{e.titulo}</h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium tabular-nums"><CalendarClock className="h-4 w-4 c360-cor" />{horarioEvento(e.inicio, e.fim)}</span>
            {e.local && <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{e.local}</span></span>}
          </div>
          <Avatares participantes={e.participantes} />
        </div>
      </button>
      <div className="flex flex-wrap gap-2 lg:w-[15.5rem] lg:shrink-0 lg:flex-col">
        {!cancelado && linkHttpsValido(e.link_reuniao) && (
          <a href={e.link_reuniao!} target="_blank" rel="noopener noreferrer" className={cn(btn, acontecendo && 'cheio')}><Video className="h-4 w-4" />Entrar na reunião</a>
        )}
        {!cancelado && linkGoogleAgendaValido(e.google_agenda_url) && (
          <a href={e.google_agenda_url!} target="_blank" rel="noopener noreferrer" className={cn(btn, 't-azul')}><GoogleAgendaIcone className="h-4 w-4" />Adicionar ao Google Agenda</a>
        )}
        <button type="button" onClick={() => copiarLinkEvento(e.slug_publico)} className={cn(btn, 't-neutro')}><Copy className="h-4 w-4" />Copiar link do evento</button>
      </div>
    </article>
  );
}
