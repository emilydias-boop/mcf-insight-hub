// Conversa aberta do espelho de WhatsApp: somente leitura, sem campo de envio.
import { Fragment, useLayoutEffect, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useWaEspelhoMensagens } from '@/hooks/useWaEspelho';
import { diaSP, nomeConversa, rotuloVinculo, separadorDia, telefoneFormatado, type ConversaEspelho } from '@/lib/waEspelho';
import { MensagemBolha } from './MensagemBolha';
import { useAuth } from '@/contexts/AuthContext';
import { SugestaoRespostaPainel } from './SugestaoRespostaPainel';

export function ConversaEspelhoPainel({ conversa, voltar }: { conversa: ConversaEspelho; voltar: () => void }) {
  const qc = useQueryClient();
  const { user, role } = useAuth();
  const podeSugerir = !!user && (conversa.owner_profile_id === user.id || role === 'admin');
  const q = useWaEspelhoMensagens(conversa.id);
  const paginas = q.data?.pages.length || 0;
  // A RPC devolve da mais nova para a mais antiga: junta as páginas e inverte para exibir.
  const mensagens = useMemo(() => (q.data?.pages.flat() || []).slice().reverse(), [q.data]);
  const rolagem = useRef<HTMLDivElement>(null);
  const anterior = useRef({ paginas: 0, altura: 0 });
  useLayoutEffect(() => {
    const el = rolagem.current;
    if (!el || !paginas) { anterior.current = { paginas: 0, altura: 0 }; return; }
    // Primeira carga (ou "Atualizar"): vai para a mensagem mais nova. Ao carregar antigas, mantém a posição.
    if (paginas > anterior.current.paginas && anterior.current.paginas > 0) el.scrollTop += el.scrollHeight - anterior.current.altura;
    else el.scrollTop = el.scrollHeight;
    anterior.current = { paginas, altura: el.scrollHeight };
  }, [paginas, q.dataUpdatedAt]);
  const atualizar = () => qc.resetQueries({ queryKey: ['wa-espelho', 'mensagens', conversa.id] });
  const semPermissao = (q.error as { code?: string } | null)?.code === '42501';
  const telefone = telefoneFormatado(conversa.phone_e164);

  return <section className="flex h-full min-h-0 flex-col" aria-label={`Conversa com ${nomeConversa(conversa)}`}>
    <header className="flex flex-wrap items-start justify-between gap-3 border-b p-3">
      <div className="flex min-w-0 items-start gap-2">
        <Button variant="ghost" size="icon" className="shrink-0 md:hidden" aria-label="Voltar para a lista" onClick={voltar}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="min-w-0 space-y-1">
          <h2 className="break-words text-base font-semibold">{nomeConversa(conversa)}</h2>
          <p className="break-words text-xs text-muted-foreground">{telefone || 'Contato sem telefone'} · SDR: {conversa.sdr || 'Sem nome'}</p>
          <Badge variant="secondary">{rotuloVinculo(conversa.vinculo_metodo)}</Badge>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {conversa.deal_id && <Button asChild variant="outline" size="sm"><a href={`/crm/negocios?deal=${conversa.deal_id}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Abrir negócio</a></Button>}
        <Button variant="outline" size="sm" disabled={q.isFetching} onClick={atualizar}><RefreshCw className={`mr-2 h-4 w-4 ${q.isFetching && !q.isFetchingNextPage ? 'animate-spin' : ''}`} />Atualizar</Button>
      </div>
    </header>
    {podeSugerir && <div className="max-h-[45%] shrink-0 overflow-y-auto border-b p-3"><SugestaoRespostaPainel conversaId={conversa.id} /></div>}
    <div ref={rolagem} className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted/30 p-3">
      {q.isLoading ? <div className="space-y-3"><Skeleton className="h-12 w-2/3" /><Skeleton className="ml-auto h-12 w-1/2" /><Skeleton className="h-12 w-3/5" /></div>
        : q.isError && !mensagens.length ? <div role="alert" className="flex flex-col items-center gap-2 py-10 text-center text-sm text-destructive">
            {semPermissao ? 'Você não tem permissão para ver esta conversa.' : 'Não foi possível carregar as mensagens.'}
            {!semPermissao && <Button variant="outline" size="sm" onClick={atualizar}>Tentar novamente</Button>}
          </div>
        : <>
          {q.hasNextPage && <div className="flex justify-center"><Button variant="outline" size="sm" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Carregar mais antigas</Button></div>}
          {q.isError && <p role="alert" className="text-center text-xs text-destructive">Não foi possível carregar as mensagens mais antigas.</p>}
          {!mensagens.length && <p className="py-10 text-center text-sm text-muted-foreground">Nenhuma mensagem nesta conversa.</p>}
          {mensagens.map((m, i) => <Fragment key={m.id}>
            {(i === 0 || diaSP(mensagens[i - 1].enviada_em) !== diaSP(m.enviada_em)) && <div className="flex justify-center py-1"><span className="rounded-full border bg-background px-3 py-0.5 text-xs text-muted-foreground">{separadorDia(m.enviada_em)}</span></div>}
            <MensagemBolha m={m} />
          </Fragment>)}
        </>}
    </div>
  </section>;
}
