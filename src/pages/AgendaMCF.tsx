import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, CalendarPlus } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Tela360, Vazio } from '@/components/cliente360/ui360';
import { EventoCard } from '@/components/agenda/EventoCard';
import { EventoDrawer } from '@/components/agenda/EventoDrawer';
import { CalendarioMensal } from '@/components/agenda/CalendarioMensal';
import { PublicarEventoDialog } from '@/components/agenda/PublicarEventoDialog';
import { useAgendaEventos, useAgendaPapel, useAgora } from '@/hooks/useAgendaEventos';
import { diaBrasilia, eventosDaAba, type AbaAgenda, type EventoAgenda } from '@/lib/agendaEventos';

const ABAS: { v: AbaAgenda; l: string }[] = [{ v: 'proximos', l: 'Próximos' }, { v: 'hoje', l: 'Hoje' }, { v: 'passados', l: 'Passados' }, { v: 'calendario', l: 'Calendário' }];
const VAZIOS: Record<Exclude<AbaAgenda, 'calendario'>, string> = {
  proximos: 'Nenhum evento agendado para você por enquanto.', hoje: 'Nenhum evento seu hoje.', passados: 'Nenhum evento encerrado ainda.',
};

export default function AgendaMCF() {
  const [sp, setSp] = useSearchParams();
  const agora = useAgora();
  const papel = useAgendaPapel();
  const q = useAgendaEventos();
  const [form, setForm] = useState<{ aberto: boolean; evento: EventoAgenda | null }>({ aberto: false, evento: null });
  useEffect(() => { document.title = 'Agenda MCF'; }, []);

  const aba = (ABAS.find((a) => a.v === sp.get('aba'))?.v ?? 'proximos') as AbaAgenda;
  const mes = /^\d{4}-\d{2}$/.test(sp.get('mes') ?? '') ? sp.get('mes')! : diaBrasilia(new Date(agora)).slice(0, 7);
  const setP = (k: string, v: string | null) => setSp((p) => { const n = new URLSearchParams(p); if (v === null) n.delete(k); else n.set(k, v); return n; }, { replace: k !== 'evento' });
  const eventos = useMemo(() => q.data ?? [], [q.data]);
  const contagem = useMemo(() => ({
    proximos: eventosDaAba(eventos, 'proximos', agora).length, hoje: eventosDaAba(eventos, 'hoje', agora).length, passados: eventosDaAba(eventos, 'passados', agora).length,
  }), [eventos, agora]);
  const lista = aba === 'calendario' ? [] : eventosDaAba(eventos, aba, agora);
  const idAberto = sp.get('evento');
  const aberto = idAberto ? eventos.find((e) => e.id === idAberto) ?? null : null;

  return (
    <Tela360>
      <div className="space-y-5">
        <section className="c360-hero t-lima flex flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="c360-icone"><CalendarDays className="h-6 w-6" /></span>
            <div className="min-w-0">
              <span className="c360-eyebrow">MCF Capital</span>
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">Agenda MCF</h1>
              <p className="text-sm text-muted-foreground">Eventos com clientes, diretoria e equipe. Horários sempre em Brasília.</p>
            </div>
          </div>
          {papel.data?.publica && (
            <button type="button" onClick={() => setForm({ aberto: true, evento: null })} className="c360-btn cheio inline-flex h-11 shrink-0 items-center justify-center gap-2 px-5 text-sm">
              <CalendarPlus className="h-4 w-4" />Publicar evento
            </button>
          )}
        </section>

        <Tabs value={aba} onValueChange={(v) => setP('aba', v)}>
          <TabsList className="c360-abas relative h-auto w-full justify-start gap-1.5 overflow-x-auto rounded-full border border-border bg-card p-1.5">
            {ABAS.map((a) => (
              <TabsTrigger key={a.v} value={a.v} className="rounded-full px-4 py-2 text-sm">
                {a.l}{a.v !== 'calendario' && <span className="ml-2 tabular-nums text-muted-foreground">{contagem[a.v]}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {q.isLoading && <div className="space-y-3"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>}
        {q.isError && <div className="c360-card t-vermelho p-5 text-sm">Não foi possível carregar a agenda. Atualize a página para tentar de novo.</div>}
        {q.isSuccess && aba !== 'calendario' && (
          lista.length === 0
            ? <div className="c360-card t-neutro p-8 text-center"><Vazio>{VAZIOS[aba]}{papel.data?.publica && aba === 'proximos' ? ' Use "Publicar evento" para criar o primeiro.' : ''}</Vazio></div>
            : <div className="space-y-3">{lista.map((e) => <EventoCard key={e.id} evento={e} agora={agora} onAbrir={() => setP('evento', e.id)} />)}</div>
        )}
        {q.isSuccess && aba === 'calendario' && <CalendarioMensal eventos={eventos} mes={mes} onMes={(m) => setP('mes', m)} onAbrir={(id) => setP('evento', id)} agora={agora} />}
        {q.isSuccess && idAberto && !aberto && <div className="c360-card t-ambar p-4 text-sm">Este evento não está disponível para você ou foi removido.</div>}
      </div>

      <EventoDrawer evento={aberto} agora={agora} onFechar={() => setP('evento', null)} onEditar={(e) => setForm({ aberto: true, evento: e })} />
      <PublicarEventoDialog aberto={form.aberto} evento={form.evento} onFechar={() => setForm((o) => ({ ...o, aberto: false }))}
        onSalvo={(id) => { setForm((o) => ({ ...o, aberto: false })); setP('evento', id); }} />
    </Tela360>
  );
}
