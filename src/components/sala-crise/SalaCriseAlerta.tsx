import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Siren } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useSalaCriseAlertas } from '@/hooks/useSalaCriseAlertas';
import { BUS_SC, ESTAGIO_SC, alertaComoModal, alertaUrgente, dtHora, estagioCaso, fmtDecorrido, type AlertaSC } from '@/lib/salaCrise';

const ORDEM = { nao_visualizado: 0, aberto_sem_tratativa: 1, em_tratativa: 2, resolvido: 3 } as const;
const buRotulo = (bu: string | null) => (bu ? BUS_SC.find((b) => b.v === bu)?.l ?? bu : 'sem BU');

/**
 * Alerta persistente da Sala de crise para o responsável do caso. Montado no layout global.
 * Não tem "fechar": só some quando o caso é resolvido ou redelegado. "Minimizar" vale para a tela atual e o modal volta ao navegar ou recarregar.
 */
export function SalaCriseAlerta() {
  const { pathname } = useLocation();
  const q = useSalaCriseAlertas();
  const [minimizadoEm, setMinimizadoEm] = useState<string | null>(null);
  const [abertoManual, setAbertoManual] = useState(false);
  const vistos = useRef<Set<string>>(new Set());
  const pend = [...(q.data ?? [])].sort((a, b) => ORDEM[estagioCaso(a)?.estagio ?? 'resolvido'] - ORDEM[estagioCaso(b)?.estagio ?? 'resolvido']);
  const novos = pend.filter((p) => estagioCaso(p)?.estagio === 'nao_visualizado').map((p) => p.id).join(',');

  useEffect(() => { setAbertoManual(false); }, [pathname]);
  // Chegou um caso novo (delegado agora): o modal volta mesmo que estivesse minimizado.
  useEffect(() => {
    const ids = novos ? novos.split(',') : [];
    if (ids.some((id) => !vistos.current.has(id))) setMinimizadoEm(null);
    vistos.current = new Set(ids);
  }, [novos]);

  if (!pend.length) return null;
  const modal = alertaComoModal(pend, pathname, minimizadoEm, abertoManual);
  const urgentes = pend.filter(alertaUrgente).length;
  const primeiro = pend[0];
  const n = pend.length;

  return (
    <>
      {!modal && (
        <div role="alert" data-testid="sc-alerta-faixa"
          className={`t-vermelho flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 text-sm md:px-6 ${urgentes ? 'border-destructive bg-destructive text-destructive-foreground' : 'border-destructive/40 bg-destructive/10 text-foreground'}`}>
          <Siren className={`h-4 w-4 shrink-0 ${urgentes ? '' : 'text-destructive'}`} aria-hidden />
          <span className="min-w-0 flex-1 break-words">
            <strong>Sala de crise · {n} {n === 1 ? 'caso delegado' : 'casos delegados'} a você.</strong>{' '}
            {primeiro.protocolo} — {ESTAGIO_SC[estagioCaso(primeiro)!.estagio].alerta}{n > 1 ? ` (e mais ${n - 1})` : ''}
          </span>
          {n === 1
            ? <Button asChild size="sm" variant={urgentes ? 'secondary' : 'outline'} className="h-8"><Link to={`/sala-crise/caso/${primeiro.id}`}>Abrir caso</Link></Button>
            : <Button size="sm" variant={urgentes ? 'secondary' : 'outline'} className="h-8" onClick={() => setAbertoManual(true)}>Ver os {n} casos</Button>}
        </div>
      )}
      <Dialog open={modal} onOpenChange={() => undefined}>
        <DialogContent data-testid="sc-alerta-modal" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}
          className="t-vermelho max-h-[90vh] max-w-xl overflow-y-auto border-destructive/60 [&>.ui-fechar]:hidden">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <span className="mcf-icone inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive"><Siren className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0 space-y-1 text-left">
                <p className="mcf-eyebrow text-xs font-bold uppercase tracking-widest text-destructive">Sala de crise · {n} {n === 1 ? 'pendência' : 'pendências'}</p>
                <DialogTitle className="text-lg leading-snug">{n === 1 ? ESTAGIO_SC[estagioCaso(primeiro)!.estagio].alerta : `Você tem ${n} casos delegados a você`}</DialogTitle>
                <DialogDescription>Este aviso continua aparecendo até cada caso chegar à solução.</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <ul className="space-y-3">
            {pend.map((c) => <ItemAlerta key={c.id} c={c} mostrarEstagio={n > 1} />)}
          </ul>
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => { setMinimizadoEm(pathname); setAbertoManual(false); }}><ChevronDown className="mr-1 h-4 w-4" />Minimizar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ItemAlerta({ c, mostrarEstagio }: { c: AlertaSC; mostrarEstagio: boolean }) {
  const e = estagioCaso(c)!;
  return (
    <li className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
      {mostrarEstagio && <p className="mb-1 text-sm font-semibold text-destructive">{ESTAGIO_SC[e.estagio].alerta}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5 text-sm">
          <p className="break-words"><span className="font-mono">{c.protocolo}</span> · <span className="font-medium">{c.cliente}</span></p>
          <p className="break-words text-muted-foreground">BU {buRotulo(c.bu)} · aberto em {dtHora(c.created_at)}</p>
          <p className="break-words text-muted-foreground">Aberto há {fmtDecorrido(c.created_at)} · neste estágio há {fmtDecorrido(e.desde)}</p>
        </div>
        <Button asChild variant="destructive"><Link to={`/sala-crise/caso/${c.id}`}>Abrir caso</Link></Button>
      </div>
    </li>
  );
}
