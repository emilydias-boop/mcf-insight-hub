import { Check, PauseCircle, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ETAPAS_SC, type JornadaSC } from '@/lib/salaCriseJornada';

/** Barra de etapas do caso, com quem age em seguida e o que falta. Só exibe: as mudanças continuam pelas ações do caso. */
export function JornadaCaso({ j, onRetomar, pendente }: { j: JornadaSC; onRetomar?: () => void; pendente?: boolean }) {
  return (
    <section aria-label="Andamento do caso" className="rounded-lg border bg-card p-3 sm:p-4 space-y-3">
      {j.etapa >= 0 && <ol className="flex items-start">
        {ETAPAS_SC.map((e, i) => {
          const feito = i < j.etapa || j.etapa === ETAPAS_SC.length - 1; const atual = i === j.etapa;
          return (
            <li key={e} aria-current={atual ? 'step' : undefined} className="relative flex-1 min-w-0 flex flex-col items-center gap-1 px-0.5">
              {i > 0 && <span aria-hidden className={cn('absolute top-3.5 right-1/2 h-0.5 w-full', i <= j.etapa ? 'bg-primary' : 'bg-border')} />}
              <span className={cn('relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-semibold',
                feito ? 'border-primary bg-primary text-primary-foreground' : atual ? 'border-primary bg-background text-primary ring-4 ring-primary/20' : 'border-border bg-background text-muted-foreground')}>
                {feito ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
              </span>
              <span className={cn('text-center text-[11px] leading-tight sm:text-xs break-words', atual || feito ? 'text-foreground' : 'text-muted-foreground', atual && 'font-semibold')}>
                {e}<span className="sr-only">{feito ? ' (concluída)' : atual ? ' (etapa atual)' : ''}</span>
              </span>
            </li>
          );
        })}
      </ol>}
      <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border p-3 text-sm',
        j.pausado ? 'border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.1)]' : 'border-primary/30 bg-primary/5')}>
        {j.pausado && <PauseCircle className="h-5 w-5 shrink-0 text-[hsl(var(--warning))]" aria-hidden />}
        <p className="min-w-0 flex-1 basis-56 break-words">
          {j.quem && <><span className="text-muted-foreground">Próximo a agir: </span><b>{j.quem}</b>. </>}{j.texto}
        </p>
        {j.podeRetomar && onRetomar && <Button size="sm" disabled={pendente} onClick={onRetomar}><Play className="mr-1 h-4 w-4" />Retomar tratativa</Button>}
      </div>
    </section>
  );
}
