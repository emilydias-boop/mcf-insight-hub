import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarClock, Check, CheckCircle2, Copy, MapPin, Pencil, RotateCcw, User, Video, XCircle } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { useConfirmarPresenca, useStatusEvento } from '@/hooks/useAgendaEventos';
import { GoogleAgendaIcone } from './GoogleAgendaIcone';
import { copiarLinkEvento } from './EventoCard';
import {
  PAPEL_PARTICIPANTE, STATUS_EVENTO, TIPO_EVENTO, buRotuloAgenda, contagemEvento, dataExtenso, horarioEvento, iniciais, linkGoogleAgendaValido, linkHttpsValido,
  type EventoAgenda, type StatusEvento,
} from '@/lib/agendaEventos';

const msgErro = (e: unknown) => String((e as { message?: string })?.message ?? 'Não foi possível concluir. Tente de novo.');

/** Detalhe do evento. Quem organiza (ou um admin) também edita, cancela e marca como realizado aqui. */
export function EventoDrawer({ evento: e, agora, onFechar, onEditar }: { evento: EventoAgenda | null; agora: number; onFechar: () => void; onEditar: (e: EventoAgenda) => void }) {
  const { user } = useAuth();
  const status = useStatusEvento();
  const confirmar = useConfirmarPresenca();
  const [cancelar, setCancelar] = useState(false);
  if (!e) return <Sheet open={false} onOpenChange={() => onFechar()}><SheetContent /></Sheet>;
  const tipo = TIPO_EVENTO[e.tipo] ?? TIPO_EVENTO.outro; const st = STATUS_EVENTO[e.status] ?? STATUS_EVENTO.agendado;
  const cancelado = e.status === 'cancelado';
  const c = contagemEvento(e.inicio, e.fim, agora);
  const eu = e.participantes.find((p) => p.profile_id && p.profile_id === user?.id);
  const mudar = (s: StatusEvento, ok: string) => status.mutate({ id: e.id, status: s }, { onSuccess: () => toast.success(ok), onError: (err) => toast.error(msgErro(err)) });
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onFechar(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="space-y-3 text-left">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <Badge variant="secondary">{tipo.rotulo}</Badge>
            <Badge variant={cancelado ? 'destructive' : 'outline'}>{st.rotulo}</Badge>
            {!cancelado && <Badge variant="outline" className={c.fase === 'agora' ? 'border-primary text-primary' : ''}>{c.texto}</Badge>}
            {e.bu && <Badge variant="outline">{buRotuloAgenda(e.bu)}</Badge>}
          </div>
          <SheetTitle className="break-words text-xl leading-snug">{e.titulo}</SheetTitle>
          <SheetDescription className="space-y-1 text-sm">
            <span className="flex items-center gap-2 text-foreground"><CalendarClock className="h-4 w-4 shrink-0 text-primary" />{dataExtenso(e.inicio)}</span>
            <span className="block pl-6 font-medium tabular-nums text-foreground">{horarioEvento(e.inicio, e.fim)}</span>
            {e.local && <span className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" />{e.local}</span>}
            <span className="flex items-center gap-2"><User className="h-4 w-4 shrink-0" />Organizado por {e.organizador_nome ?? 'sem nome'}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {!cancelado && linkHttpsValido(e.link_reuniao) && (
            <Button asChild className="sm:col-span-2"><a href={e.link_reuniao!} target="_blank" rel="noopener noreferrer"><Video className="mr-2 h-4 w-4" />Entrar na reunião</a></Button>
          )}
          {!cancelado && linkGoogleAgendaValido(e.google_agenda_url) && (
            <Button asChild variant="outline"><a href={e.google_agenda_url!} target="_blank" rel="noopener noreferrer"><GoogleAgendaIcone className="mr-2 h-4 w-4" />Adicionar ao Google Agenda</a></Button>
          )}
          <Button variant="outline" onClick={() => copiarLinkEvento(e.slug_publico)}><Copy className="mr-2 h-4 w-4" />Copiar link do evento</Button>
          {eu && !cancelado && (eu.confirmado_em
            ? <p className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-2"><CheckCircle2 className="h-4 w-4 text-primary" />Você confirmou presença.</p>
            : <Button variant="secondary" className="sm:col-span-2" disabled={confirmar.isPending}
                onClick={() => confirmar.mutate(e.id, { onSuccess: () => toast.success('Presença confirmada.'), onError: (err) => toast.error(msgErro(err)) })}>
                <Check className="mr-2 h-4 w-4" />Confirmar minha presença</Button>)}
        </div>

        {e.descricao && (<><Separator className="my-5" /><section><h4 className="mb-1 text-sm font-semibold">Descrição</h4><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{e.descricao}</p></section></>)}

        <Separator className="my-5" />
        <section>
          <h4 className="mb-2 text-sm font-semibold">Participantes ({e.participantes.length})</h4>
          <ul className="space-y-2">
            {e.participantes.map((p, i) => (
              <li key={p.id ?? i} className="flex items-center gap-3">
                {p.avatar_url
                  ? <img src={p.avatar_url} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                  : <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{iniciais(p.nome)}</span>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.nome ?? 'Sem nome'}</p>
                  <p className="truncate text-xs text-muted-foreground">{PAPEL_PARTICIPANTE[p.papel] ?? p.papel}{p.externo ? ' · externo' : ''}{p.email ? ` · ${p.email}` : ''}</p>
                </div>
                {p.confirmado_em && <Badge variant="outline" className="shrink-0 gap-1"><Check className="h-3 w-3" />Confirmado</Badge>}
              </li>
            ))}
          </ul>
        </section>

        {e.pode_editar && (
          <>
            <Separator className="my-5" />
            <section className="space-y-2">
              <h4 className="text-sm font-semibold">Organização</h4>
              {e.google_calendar_email && <p className="break-all text-xs text-muted-foreground">Agenda Google: {e.google_calendar_email}</p>}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => onEditar(e)}><Pencil className="mr-2 h-4 w-4" />Editar ou remarcar</Button>
                {!cancelado && e.status !== 'realizado' && <Button variant="outline" size="sm" disabled={status.isPending} onClick={() => mudar('realizado', 'Evento marcado como realizado.')}><CheckCircle2 className="mr-2 h-4 w-4" />Marcar como realizado</Button>}
                {(cancelado || e.status === 'realizado') && <Button variant="outline" size="sm" disabled={status.isPending} onClick={() => mudar('agendado', cancelado ? 'Evento reativado. Os participantes foram avisados.' : 'Evento voltou para agendado.')}><RotateCcw className="mr-2 h-4 w-4" />Voltar para agendado</Button>}
                {!cancelado && <Button variant="destructive" size="sm" disabled={status.isPending} onClick={() => setCancelar(true)}><XCircle className="mr-2 h-4 w-4" />Cancelar evento</Button>}
              </div>
            </section>
          </>
        )}

        <AlertDialog open={cancelar} onOpenChange={setCancelar}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar este evento?</AlertDialogTitle>
              <AlertDialogDescription>Os participantes internos recebem um aviso de cancelamento e a página do cliente passa a mostrar o evento como cancelado, sem o link da reunião. Dá para voltar atrás depois.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Manter evento</AlertDialogCancel>
              <AlertDialogAction onClick={() => mudar('cancelado', 'Evento cancelado. Os participantes foram avisados.')}>Cancelar evento</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}
