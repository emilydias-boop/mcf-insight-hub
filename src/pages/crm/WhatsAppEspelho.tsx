// WhatsApp dos SDRs — espelho SOMENTE LEITURA. Não há campo de digitação nem envio; abrir uma conversa registra o acesso no banco.
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useWaEspelhoConversas, useWaEspelhoInstancias } from '@/hooks/useWaEspelho';
import { useAgoraMinuto } from '@/hooks/useWaResumoDeals';
import { faixaAguardando, FUNDO_FAIXA, SELO_FAIXA } from '@/lib/waResumoDeals';
import { filtrarConversas, nomeConversa, quandoLista, rotuloVinculo, textoAguardando, ultimoEvento, type FiltrosEspelho } from '@/lib/waEspelho';
import { ConversaEspelhoPainel } from '@/components/crm/whatsapp/ConversaEspelhoPainel';

export default function WhatsAppEspelho() {
  const agora = useAgoraMinuto();
  const [params, setParams] = useSearchParams();
  const ehSdr = useAuth().role === 'sdr'; // o banco já devolve só as conversas dela
  const instancias = useWaEspelhoInstancias();
  const conversas = useWaEspelhoConversas();
  const selecionadaId = params.get('c');
  const vinculo = params.get('vinculo');
  const filtros: FiltrosEspelho = useMemo(() => ({
    busca: params.get('q') || '', sdr: params.get('sdr') || '',
    vinculo: vinculo === 'com' || vinculo === 'sem' ? vinculo : '', aguardando: params.get('aguardando') === '1',
  }), [params, vinculo]);
  const mudar = (chave: string, valor: string) => setParams(p => {
    const n = new URLSearchParams(p);
    if (valor) n.set(chave, valor); else n.delete(chave);
    return n;
  }, { replace: true });
  const lista = conversas.data;
  const sdrs = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const c of lista || []) if (c.owner_profile_id) mapa.set(c.owner_profile_id, c.sdr || 'Sem nome');
    return [...mapa].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [lista]);
  const filtradas = useMemo(() => filtrarConversas(lista || [], filtros), [lista, filtros]);
  const selecionada = useMemo(() => (lista || []).find(c => c.id === selecionadaId) || null, [lista, selecionadaId]);

  return <div className="flex h-[calc(100dvh-11rem)] min-h-[34rem] flex-col gap-3">
    <header className="space-y-2">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold"><MessageCircle className="h-5 w-5" />WhatsApp dos SDRs</h1>
        <p className="text-xs text-muted-foreground">Somente leitura. Cada abertura de conversa fica registrada.</p>
      </div>
      {instancias.isError ? <p role="alert" className="text-xs text-destructive">Não foi possível carregar as instâncias.</p>
        : instancias.isLoading ? <Skeleton className="h-14 w-64" />
        : <ul className="flex flex-wrap gap-2" aria-label="Instâncias de WhatsApp">
            {(instancias.data || []).map(i => <li key={i.id} className="min-w-0 max-w-full rounded-md border bg-card px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="break-words font-medium">{i.nome || 'Sem nome'}</span>
                {i.status === 'conectada'
                  ? <Badge className="border-transparent bg-emerald-600 text-white hover:bg-emerald-600">conectada</Badge>
                  : <Badge variant="destructive">{i.status || 'desconectada'}</Badge>}
                {i.aviso && !i.aviso_resolvido_em && <Badge className="border-transparent bg-amber-400 text-amber-950 hover:bg-amber-400">{i.aviso}</Badge>}
              </div>
              <p className="mt-0.5 text-muted-foreground">{ultimoEvento(i.last_event_at)}</p>
            </li>)}
            {!instancias.data?.length && <li className="text-xs text-muted-foreground">Nenhuma instância cadastrada.</li>}
          </ul>}
    </header>

    <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden rounded-md border bg-card md:grid-cols-[380px_minmax(0,1fr)]">
      <aside className={cn('min-h-0 flex-col border-r', selecionadaId ? 'hidden md:flex' : 'flex')} aria-label="Conversas">
        <div className="space-y-2 border-b p-3">
          <div className="relative"><Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Buscar conversa" placeholder="Nome, negócio ou telefone" className="pl-8" value={filtros.busca} onChange={e => mudar('q', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-2">
            {!ehSdr && <Select value={filtros.sdr || 'todos'} onValueChange={v => mudar('sdr', v === 'todos' ? '' : v)}><SelectTrigger aria-label="SDR"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos os SDRs</SelectItem>{sdrs.map(s => <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>)}</SelectContent></Select>}
            <Select value={filtros.vinculo || 'todos'} onValueChange={v => mudar('vinculo', v === 'todos' ? '' : v)}><SelectTrigger aria-label="Vínculo"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="com">Com deal</SelectItem><SelectItem value="sem">Sem deal</SelectItem></SelectContent></Select>
          </div>
          <div className="flex items-center gap-2"><Switch id="wa-aguardando" checked={filtros.aguardando} onCheckedChange={v => mudar('aguardando', v ? '1' : '')} /><Label htmlFor="wa-aguardando" className="text-xs">Aguardando resposta</Label></div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {conversas.isError ? <div role="alert" className="space-y-2 p-4 text-center text-sm text-destructive">Não foi possível carregar as conversas.<br /><Button variant="outline" size="sm" onClick={() => conversas.refetch()}>Tentar novamente</Button></div>
            : conversas.isLoading ? <div className="space-y-2 p-3">{[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16" />)}</div>
            : !lista?.length ? <p className="p-6 text-center text-sm text-muted-foreground">Nenhuma conversa espelhada ainda.</p>
            : !filtradas.length ? <p className="p-6 text-center text-sm text-muted-foreground">Nenhuma conversa com esses filtros.</p>
            : <ul>{filtradas.map(c => {
                const aguardando = textoAguardando(c.aguardando_resposta_desde, new Date(agora));
                const faixa = faixaAguardando(c.aguardando_resposta_desde, agora);
                return <li key={c.id}>
                  <button type="button" aria-current={c.id === selecionadaId ? 'true' : undefined} onClick={() => mudar('c', c.id)}
                    className={cn('flex w-full items-start gap-2 border-b px-3 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', faixa && FUNDO_FAIXA[faixa], c.id === selecionadaId && (faixa ? 'ring-2 ring-inset ring-primary' : 'bg-muted'))}>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="break-words text-sm font-medium">{nomeConversa(c)}</p>
                      {c.deal_id
                        ? <p className="flex flex-wrap items-center gap-1.5 text-xs"><span className="break-words">{c.deal || 'Negócio sem nome'}</span>{c.etapa && <Badge variant="outline">{c.etapa}</Badge>}</p>
                        : <Badge variant="secondary">{rotuloVinculo(c.vinculo_metodo)}</Badge>}
                      <p className="break-words text-xs text-muted-foreground">SDR: {c.sdr || 'Sem nome'} · ↓{c.total_in ?? 0} ↑{c.total_out ?? 0}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs text-muted-foreground">{quandoLista(c.ultima_msg_em)}</span>
                      {aguardando && <Badge variant="outline" className={cn('border', faixa ? SELO_FAIXA[faixa] : '')}>{aguardando}</Badge>}
                    </div>
                  </button>
                </li>;
              })}</ul>}
        </div>
      </aside>
      <div className={cn('min-h-0', selecionadaId ? 'block' : 'hidden md:block')}>
        {selecionada ? <ConversaEspelhoPainel key={selecionada.id} conversa={selecionada} voltar={() => mudar('c', '')} />
          : <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <MessageCircle className="h-8 w-8" />
              {selecionadaId && !conversas.isLoading ? <><span>Esta conversa não está entre as 300 mais recentes.</span><Button variant="outline" size="sm" onClick={() => mudar('c', '')}>Voltar para a lista</Button></> : selecionadaId ? 'Carregando conversa…' : 'Selecione uma conversa'}
            </div>}
      </div>
    </div>
  </div>;
}
