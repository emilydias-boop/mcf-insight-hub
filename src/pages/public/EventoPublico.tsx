import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarClock, User, Video } from 'lucide-react';
import mcfLogo from '@/assets/Group_1321316528.png.asset.json';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { GoogleAgendaIcone } from '@/components/agenda/GoogleAgendaIcone';
import { useAgora, useEventoPublico } from '@/hooks/useAgendaEventos';
import { blocoData, contagemEvento, dataExtenso, horarioEvento, linkGoogleAgendaValido, linkHttpsValido } from '@/lib/agendaEventos';

/** Página do evento para o cliente, sem login. Mostra só título, data/hora, links e organizador. */
export default function EventoPublico() {
  const { slug } = useParams();
  const q = useEventoPublico(slug);
  const agora = useAgora();
  const e = q.data;
  useEffect(() => {
    document.title = e ? `${e.titulo} · MCF Capital` : 'Evento · MCF Capital';
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, [e]);
  // O app usa uma raiz de fonte reduzida; esta página é levada à base de 16px para o cliente ler bem no celular.
  const [zoom] = useState(() => 16 / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16));
  const cancelado = e?.status === 'cancelado';
  const b = e ? blocoData(e.inicio) : null;
  const c = e ? contagemEvento(e.inicio, e.fim, agora) : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 bg-[radial-gradient(60rem_30rem_at_0%_0%,rgba(190,242,60,0.10),transparent_70%),radial-gradient(50rem_30rem_at_100%_0%,rgba(96,165,250,0.10),transparent_70%)] p-4 text-slate-100">
      <div style={{ zoom }} className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
        <header className="flex items-center justify-center bg-white px-6 py-5">
          <img src={mcfLogo.url} alt="MCF Capital" className="h-12 w-auto" />
        </header>
        <div className="space-y-6 p-6 sm:p-8">
          {q.isLoading && <div className="space-y-3"><Skeleton className="h-8 w-3/4 bg-white/10" /><Skeleton className="h-24 bg-white/10" /><Skeleton className="h-12 bg-white/10" /></div>}
          {q.isError && <p className="text-center text-sm text-slate-300">Não foi possível carregar o evento. Atualize a página para tentar de novo.</p>}
          {q.isSuccess && !e && (
            <div className="space-y-2 text-center">
              <h1 className="text-xl font-semibold">Evento não encontrado</h1>
              <p className="text-sm text-slate-400">Confira o link com quem enviou o convite.</p>
            </div>
          )}
          {e && b && c && (
            <>
              <div className="flex items-start gap-4">
                <div className="w-20 shrink-0 overflow-hidden rounded-2xl border border-lime-300/40 bg-lime-300/5 text-center">
                  <div className="bg-lime-300 py-1 text-[11px] font-bold tracking-[0.14em] text-slate-950">{b.mes}</div>
                  <div className="pt-1.5 text-4xl font-bold leading-none tabular-nums">{b.dia}</div>
                  <div className="pb-2 pt-1 text-xs capitalize text-slate-400">{b.semana}</div>
                </div>
                <div className="min-w-0 space-y-2">
                  <span className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${cancelado ? 'border-red-400/50 bg-red-400/10 text-red-300' : c.fase === 'agora' ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300' : 'border-sky-400/40 bg-sky-400/10 text-sky-300'}`}>
                    {cancelado ? 'Evento cancelado' : e.status === 'remarcado' && c.fase === 'futuro' ? `Remarcado · ${c.texto}` : c.texto}
                  </span>
                  <h1 className={`break-words text-2xl font-bold leading-tight ${cancelado ? 'line-through decoration-1' : ''}`}>{e.titulo}</h1>
                </div>
              </div>
              <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
                <p className="flex items-center gap-2"><CalendarClock className="h-4 w-4 shrink-0 text-lime-300" />{dataExtenso(e.inicio)}</p>
                <p className="pl-6 text-lg font-semibold tabular-nums">{horarioEvento(e.inicio, e.fim)}</p>
                {e.organizador_nome && <p className="flex items-center gap-2 text-slate-300"><User className="h-4 w-4 shrink-0" />Organizado por {e.organizador_nome}</p>}
              </div>
              {cancelado ? (
                <p className="text-center text-sm text-slate-400">Este evento foi cancelado. Fale com quem enviou o convite para saber da nova data.</p>
              ) : (
                <div className="space-y-3">
                  {linkHttpsValido(e.link_reuniao) && (
                    <Button asChild size="lg" className="h-12 w-full bg-lime-300 text-base font-semibold text-slate-950 hover:bg-lime-200">
                      <a href={e.link_reuniao!} target="_blank" rel="noopener noreferrer"><Video className="mr-2 h-5 w-5" />Entrar na reunião</a>
                    </Button>
                  )}
                  {linkGoogleAgendaValido(e.google_agenda_url) && (
                    <Button asChild size="lg" variant="outline" className="h-12 w-full border-white/20 bg-white text-base font-medium text-slate-900 hover:bg-slate-100 hover:text-slate-900">
                      <a href={e.google_agenda_url!} target="_blank" rel="noopener noreferrer"><GoogleAgendaIcone className="mr-2 h-5 w-5" />Adicionar ao Google Agenda</a>
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <footer className="border-t border-white/10 px-6 py-3 text-center text-xs text-slate-500">MCF Capital</footer>
      </div>
    </main>
  );
}
