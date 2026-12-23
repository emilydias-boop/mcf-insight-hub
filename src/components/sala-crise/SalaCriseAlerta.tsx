import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BellRing, ChevronDown, Siren } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useConfirmarCienciaSC, useSalaCriseAlertas, useSalaCriseAvisosAbertura } from '@/hooks/useSalaCriseAlertas';
import { STATUS_SC, alertaComoModal, avisoInformativo, avisosNaTela, estagioTexto, alertaUrgente, buRotuloSC, dtHora, estagioCaso, fmtDecorrido, rotuloAndamento, textoAvisoAbertura, tituloAvisosAbertura, type AlertaSC, type AvisoAberturaSC, type ItemAndamentoSC } from '@/lib/salaCrise';
import { fmtMin, rotuloDesfecho, rotuloSatisfacao } from '@/lib/salaCriseJornada';

const ORDEM = { nao_visualizado: 0, aberto_sem_tratativa: 1, em_tratativa: 2, resolvido: 3 } as const;
const buRotulo = buRotuloSC;

/**
 * Alerta persistente da Sala de crise para o responsável do caso. Montado no layout global.
 * Também avisa quem abriu a reclamação quando ela é delegada ou redelegada, tem andamento ou é concluída: aviso informativo, que fica até o "Ciente" ser gravado no banco.
 * Não tem "fechar": só some quando o caso é resolvido ou redelegado. "Minimizar" vale para a tela atual e o modal volta ao navegar ou recarregar.
 */
export function SalaCriseAlerta() {
  const { pathname } = useLocation();
  const q = useSalaCriseAlertas();
  const avisos = avisosNaTela(useSalaCriseAvisosAbertura().data ?? [], pathname);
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

  if (!pend.length) return avisos.length ? <AvisosAbertura avisos={avisos} modal /> : null;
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
            {primeiro.protocolo} — {estagioTexto(estagioCaso(primeiro)!).alerta}{n > 1 ? ` (e mais ${n - 1})` : ''}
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
                <DialogTitle className="text-lg leading-snug">{n === 1 ? estagioTexto(estagioCaso(primeiro)!).alerta : `Você tem ${n} casos delegados a você`}</DialogTitle>
                <DialogDescription>Este aviso continua aparecendo até cada caso chegar à solução.</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <ul className="space-y-3">
            {pend.map((c) => <ItemAlerta key={c.id} c={c} mostrarEstagio={n > 1} />)}
          </ul>
          {avisos.length > 0 && <AvisosAbertura avisos={avisos} />}
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => { setMinimizadoEm(pathname); setAbertoManual(false); }}><ChevronDown className="mr-1 h-4 w-4" />Minimizar</Button>
          </div>
        </DialogContent>
      </Dialog>
      {!modal && avisos.length > 0 && <AvisosAbertura avisos={avisos} modal />}
    </>
  );
}

/** Aviso informativo a quem abriu a reclamação. Como modal não tem "fechar": cada aviso sai quando a ciência é gravada. */
function AvisosAbertura({ avisos, modal = false }: { avisos: AvisoAberturaSC[]; modal?: boolean }) {
  const navigate = useNavigate();
  const ciencia = useConfirmarCienciaSC();
  const confirmar = (a: AvisoAberturaSC, abrir: boolean) => ciencia.mutate(a, {
    onSuccess: () => { if (abrir) navigate(`/sala-crise/caso/${a.id}`); },
    onError: () => toast.error('Não foi possível registrar a ciência. Tente de novo.'),
  });
  const n = avisos.length;
  const lista = (
    <ul className="space-y-3" data-testid="sc-aviso-abertura-lista">
      {avisos.map((a) => (
        <li key={`${a.id}-${a.tipo ?? 'delegacao'}`} className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <p className="break-words text-sm font-semibold text-foreground">{textoAvisoAbertura(a)}</p>
          <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
            <p className="break-words">Cliente: <span className="text-foreground">{a.cliente}</span> · BU {buRotuloSC(a.bu)}</p>
            <p className="break-words">Aberta em {dtHora(a.created_at)}{avisoInformativo(a) ? '' : ` · ${a.tipo === 'encerrado_reembolso' ? `encerrada em ${dtHora(a.encerrado_em)}` : `${a.redelegado ? 'redelegada' : 'delegada'} em ${dtHora(a.responsavel_desde)}`}`}</p>
          </div>
          {a.tipo === 'conclusao' && <ResumoConclusao a={a} />}
          {avisoInformativo(a) && !!a.itens?.length && <ListaAndamento itens={a.itens} titulo={a.tipo === 'conclusao' ? 'Andamentos que você ainda não tinha visto' : undefined} />}
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {avisoInformativo(a)
              ? a.pode_ver && <Button variant="outline" size="sm" disabled={ciencia.isPending} onClick={() => navigate(`/sala-crise/caso/${a.id}`)}>Ver caso</Button>
              : <Button variant="outline" size="sm" disabled={ciencia.isPending} onClick={() => confirmar(a, true)}>Ciente e ver caso</Button>}
            <Button size="sm" disabled={ciencia.isPending} onClick={() => confirmar(a, false)}>Ciente</Button>
          </div>
        </li>
      ))}
    </ul>
  );
  if (!modal) {
    return (
      <section className="t-azul space-y-2 border-t border-border pt-3">
        <p className="mcf-eyebrow text-xs font-bold uppercase tracking-widest text-primary">Reclamações que você abriu</p>
        {lista}
      </section>
    );
  }
  return (
    <Dialog open onOpenChange={() => undefined}>
      <DialogContent data-testid="sc-aviso-abertura-modal" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}
        className="t-azul max-h-[90vh] max-w-xl overflow-y-auto border-primary/40 [&>.ui-fechar]:hidden">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span className="mcf-icone inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><BellRing className="h-5 w-5" aria-hidden /></span>
            <div className="min-w-0 space-y-1 text-left">
              <p className="mcf-eyebrow text-xs font-bold uppercase tracking-widest text-primary">Sala de crise · {n === 1 ? 'aviso' : `${n} avisos`}</p>
              <DialogTitle className="text-lg leading-snug">{n === 1 ? textoAvisoAbertura(avisos[0]) : tituloAvisosAbertura(avisos)}</DialogTitle>
              <DialogDescription>Confirme a ciência para este aviso não aparecer de novo.</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {lista}
      </DialogContent>
    </Dialog>
  );
}

/** Andamentos ainda sem ciência, do mais recente para o mais antigo: data e hora, quem registrou, tipo e o texto da tratativa. */
function ListaAndamento({ itens, titulo }: { itens: ItemAndamentoSC[]; titulo?: string }) {
  return (
    <div className="mt-2 space-y-2" data-testid="sc-aviso-andamento">
      {titulo && <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</p>}
      <ul className="space-y-2">
        {itens.map((i, k) => (
          <li key={`${i.quando}-${k}`} className="rounded-md border border-border bg-background/60 p-2 text-sm">
            <p className="break-words text-xs text-muted-foreground">{dtHora(i.quando)} · {i.por?.trim() || 'Sistema'} · {rotuloAndamento(i)}</p>
            {i.tipo !== 'status' && <p className="mt-1 whitespace-pre-wrap break-words text-foreground">{i.texto}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Conclusão para quem abriu: os mesmos campos do resumo de finalização e o tempo até a solução. */
function ResumoConclusao({ a }: { a: AvisoAberturaSC }) {
  const linha = 'break-words';
  return (
    <dl className="mt-2 space-y-1 rounded-md border border-border bg-background/60 p-2 text-sm" data-testid="sc-aviso-conclusao">
      <div className={linha}><dt className="inline font-semibold">Status: </dt><dd className="inline">{STATUS_SC[a.status ?? ''] ?? a.status ?? '—'} em {dtHora(a.concluido_em)}</dd></div>
      <div className={linha}><dt className="inline font-semibold">Responsável: </dt><dd className="inline">{a.responsavel?.trim() || '—'}</dd></div>
      <div className={linha}><dt className="inline font-semibold">Causa raiz: </dt><dd className="inline">{a.causa_raiz || '—'}{a.causa_raiz_detalhe ? ` — ${a.causa_raiz_detalhe}` : ''}</dd></div>
      <div className={linha}><dt className="inline font-semibold">Solução: </dt><dd className="inline whitespace-pre-wrap">{a.solucao || '—'}</dd></div>
      <div className={linha}><dt className="inline font-semibold">Cliente satisfeito: </dt><dd className="inline">{rotuloSatisfacao(a.satisfeito)}</dd> · <dt className="inline font-semibold">Desfecho: </dt><dd className="inline">{rotuloDesfecho(a.desfecho)}</dd></div>
      <div className={linha}><dt className="inline font-semibold">Tempo até a solução: </dt><dd className="inline">{a.min_solucao == null ? '—' : fmtMin(a.min_solucao)}</dd></div>
    </dl>
  );
}

function ItemAlerta({ c, mostrarEstagio }: { c: AlertaSC; mostrarEstagio: boolean }) {
  const e = estagioCaso(c)!;
  return (
    <li className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
      {(mostrarEstagio || e.aguardandoReembolso || e.aguardandoAprovacao) && <p className="mb-1 text-sm font-semibold text-destructive">{estagioTexto(e).alerta}</p>}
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
