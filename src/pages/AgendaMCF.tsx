import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ExternalLink, Info, Settings2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useEscala } from '@/components/cliente360/ui360';
import '@/components/cliente360/c360.css';
import '@/components/cliente360/ds-mcf.css';
import { useDensidade } from '@/lib/densidade';
import { AgendasExibidasDialog } from '@/components/agenda/AgendasExibidasDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useAgendasGoogle } from '@/hooks/useAgendaGoogle';
import { VISOES_AGENDA, agendasAtivas, urlAbrirGoogleAgenda, urlEmbedGoogleAgenda, visaoValida } from '@/lib/agendaGoogle';
import { cn } from '@/lib/utils';

/** Agenda MCF: o Google Agenda incorporado. Os eventos ficam só no Google; aqui há apenas a lista de agendas exibidas. */
export default function AgendaMCF() {
  const [sp, setSp] = useSearchParams();
  const { allRoles } = useAuth();
  const admin = ((allRoles as string[] | undefined) ?? []).includes('admin');
  const q = useAgendasGoogle();
  const z = useEscala();
  const densidade = useDensidade();
  const [config, setConfig] = useState(false);
  useEffect(() => { document.title = 'Agenda MCF'; }, []);

  const visao = visaoValida(sp.get('visao'));
  const setVisao = (v: string) => setSp((p) => { const n = new URLSearchParams(p); n.set('visao', v); return n; }, { replace: true });
  const lista = useMemo(() => q.data ?? [], [q.data]);
  const ativas = useMemo(() => agendasAtivas(lista), [lista]);
  const url = useMemo(() => urlEmbedGoogleAgenda(lista, visao), [lista, visao]);
  const btn = 'c360-btn inline-flex h-10 items-center justify-center gap-2 px-4 text-sm whitespace-nowrap';

  return (
    <div data-ds="mcf" data-density={densidade} className="c360 c360-tela -m-2 sm:-m-4 md:-m-5 flex min-h-full flex-col gap-4 p-4 md:p-6">
      <div className="c360-zoom space-y-4" style={{ zoom: z }}>
        <section className="c360-hero t-lima flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="c360-icone"><CalendarDays className="h-6 w-6" /></span>
            <div className="min-w-0">
              <span className="c360-eyebrow">MCF Capital</span>
              <h1 className="text-2xl font-bold leading-tight">Agenda MCF</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                {ativas.length === 0 ? <span>Horário de Brasília</span> : ativas.map((a) => (
                  <span key={a.id} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: a.cor }} />{a.rotulo}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Visão do calendário" className="inline-flex rounded-full border border-border bg-card p-1">
              {VISOES_AGENDA.map((v) => (
                <button key={v.v} type="button" aria-pressed={visao === v.v} onClick={() => setVisao(v.v)}
                  className={cn('rounded-full px-4 py-1.5 text-sm font-medium transition-colors', visao === v.v ? 'bg-[hsl(var(--mcf-lima))] text-[hsl(var(--t-sobre))]' : 'text-muted-foreground hover:text-foreground')}>
                  {v.rotulo}
                </button>
              ))}
            </div>
            <a href={urlAbrirGoogleAgenda(visao)} target="_blank" rel="noopener noreferrer" className={cn(btn, 't-azul')}><ExternalLink className="h-4 w-4" />Abrir no Google Agenda</a>
            {admin && <button type="button" onClick={() => setConfig(true)} className={cn(btn, 't-neutro')}><Settings2 className="h-4 w-4" />Agendas exibidas</button>}
          </div>
        </section>
        <p className="flex items-start gap-2 px-1 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Os eventos aparecem conforme o compartilhamento no Google Agenda: para ver os detalhes, você precisa estar logado no Google com acesso a essas agendas.
        </p>
      </div>

      {/* O iframe fica fora da camada ampliada: dentro dela o Google apareceria em dobro. */}
      <div className="flex-1 overflow-hidden rounded-2xl border border-[hsl(var(--mcf-lima)/0.28)] bg-white shadow-xl" style={{ minHeight: 'max(520px, calc(100vh - 290px))' }}>
        {q.isLoading && <Skeleton className="h-full min-h-[520px] w-full rounded-none" />}
        {q.isError && <div className="flex min-h-[520px] items-center justify-center p-6 text-center text-slate-600" style={{ fontSize: 15 }}>Não foi possível carregar a lista de agendas. Atualize a página para tentar de novo.</div>}
        {q.isSuccess && !url && (
          <div className="flex min-h-[520px] items-center justify-center p-6 text-center text-slate-600" style={{ fontSize: 15 }}>
            Nenhuma agenda ativa para exibir.{admin ? ' Use "Agendas exibidas" para adicionar ou ativar uma.' : ' Peça a um administrador para ativar uma agenda.'}
          </div>
        )}
        {url && (
          <iframe key={url} src={url} title="Google Agenda — Agenda MCF" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
            className="block w-full border-0" style={{ height: 'max(520px, calc(100vh - 290px))' }} />
        )}
      </div>

      {admin && <AgendasExibidasDialog aberto={config} onFechar={() => setConfig(false)} agendas={lista} />}
    </div>
  );
}
