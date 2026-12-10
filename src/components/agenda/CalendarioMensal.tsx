import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TIPO_EVENTO, diaBrasilia, gradeDoMes, horaBrasilia, type EventoAgenda } from '@/lib/agendaEventos';

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Visão mensal: cada evento aparece no dia em que começa (horário de Brasília). `mes` no formato AAAA-MM. */
export function CalendarioMensal({ eventos, mes, onMes, onAbrir, agora }: {
  eventos: EventoAgenda[]; mes: string; onMes: (m: string) => void; onAbrir: (id: string) => void; agora: number;
}) {
  const [ano, m] = mes.split('-').map(Number);
  const semanas = useMemo(() => gradeDoMes(ano, m), [ano, m]);
  const porDia = useMemo(() => {
    const mapa = new Map<string, EventoAgenda[]>();
    for (const e of eventos) { const d = diaBrasilia(e.inicio); mapa.set(d, [...(mapa.get(d) ?? []), e]); }
    for (const l of mapa.values()) l.sort((a, b) => a.inicio.localeCompare(b.inicio));
    return mapa;
  }, [eventos]);
  const hoje = diaBrasilia(new Date(agora));
  const mover = (delta: number) => { const d = new Date(Date.UTC(ano, m - 1 + delta, 1)); onMes(d.toISOString().slice(0, 7)); };
  const tituloMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(ano, m - 1, 1)));
  const titulo = tituloMes.charAt(0).toUpperCase() + tituloMes.slice(1);
  const nav = 'c360-btn t-neutro inline-flex h-9 w-9 items-center justify-center';
  return (
    <section className="c360-card t-azul p-3 sm:p-5">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{titulo}</h3>
        <div className="flex items-center gap-2">
          <button type="button" className={cn(nav, 'w-auto px-3 text-sm')} onClick={() => onMes(hoje.slice(0, 7))}>Hoje</button>
          <button type="button" className={nav} onClick={() => mover(-1)} aria-label="Mês anterior"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" className={nav} onClick={() => mover(1)} aria-label="Próximo mês"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </header>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {SEMANA.map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {semanas.flat().map((dia) => {
          const lista = porDia.get(dia) ?? [];
          const fora = Number(dia.slice(5, 7)) !== m;
          return (
            <div key={dia} className={cn('min-h-[4.5rem] sm:min-h-[6.5rem] rounded-xl border border-border bg-[hsl(var(--background)/0.5)] p-1 sm:p-1.5', fora && 'opacity-45', dia === hoje && 'border-[hsl(var(--mcf-lima))] bg-[hsl(var(--mcf-lima)/0.08)]')}>
              <div className={cn('mb-1 text-right text-xs tabular-nums', dia === hoje ? 'font-bold text-[hsl(var(--mcf-lima))]' : 'text-muted-foreground')}>{Number(dia.slice(8))}</div>
              <div className="space-y-1">
                {lista.map((e) => (
                  <button key={e.id} type="button" onClick={() => onAbrir(e.id)} title={`${horaBrasilia(e.inicio)} · ${e.titulo}`}
                    className={cn('block w-full truncate rounded-md border border-[hsl(var(--t)/0.4)] bg-[hsl(var(--t)/0.16)] px-1 py-0.5 text-left text-[0.6875rem] leading-4 sm:px-1.5 sm:text-xs',
                      `t-${(TIPO_EVENTO[e.tipo] ?? TIPO_EVENTO.outro).tema}`, e.status === 'cancelado' && 'line-through opacity-60')}>
                    <span className="font-semibold tabular-nums">{horaBrasilia(e.inicio)}</span> <span className="hidden sm:inline">{e.titulo}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
