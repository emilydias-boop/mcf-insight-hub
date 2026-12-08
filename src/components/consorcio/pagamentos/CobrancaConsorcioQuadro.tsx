import { useEffect, useMemo, useRef, useState } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { GripVertical, MoreHorizontal, MessageCircle, PhoneCall, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { etapasCobranca, etapaMovivel, podeMoverCota, type EtapaCobranca } from '@/lib/consorcioCobrancaQuadro';
import { formatCurrency } from '@/lib/consorcioCalculos';
import { linkWhatsApp, textoUrgente } from '@/lib/consorcioCobranca';
import { consultarQuadro, useMoverCobranca, useFaltamAte12, type QuadroCobranca, type CartaoCobranca, type ColunaCobranca } from '@/hooks/useConsorcioCobrancaQuadro';
import type { FiltrosCobranca } from '@/hooks/useConsorcioCobranca';
import { filtrarFaltam, gruposFaltam, ordenarFaltam, rotuloGrupoFaltam, seloFaltam, csvFaltam, arquivoFaltam, baixarCsv } from '@/lib/consorcioCobrancaFaltam';
import { GradeCobranca, ContatoCobrancaDialog, WhatsAppCobrancaDialog, dataCobranca } from './CobrancaDialogs';

export function CobrancaConsorcioQuadro({ data, filtros, gestor, userId, carregando, erro, tentar }: {
  data?: QuadroCobranca; filtros: FiltrosCobranca; gestor: boolean; userId: string; carregando: boolean; erro: boolean; tentar: () => void;
}) {
  const mover = useMoverCobranca();
  const [detalhe, setDetalhe] = useState<CartaoCobranca | null>(null);
  const [contato, setContato] = useState<CartaoCobranca | null>(null);
  const [whatsapp, setWhatsapp] = useState<CartaoCobranca | null>(null);
  const [extra, setExtra] = useState<Partial<Record<EtapaCobranca, CartaoCobranca[]>>>({});
  const [pagina, setPagina] = useState<Partial<Record<EtapaCobranca, number>>>({});
  const [carregandoMais, setCarregandoMais] = useState<EtapaCobranca | null>(null);
  const geracao = useRef(0);
  // Regularizado por parcelas do cliente que faltam até a 12ª: só leitura e exportação, sem nenhum envio.
  const faltam = useFaltamAte12(true);
  const [grupoFaltam, setGrupoFaltam] = useState<number | null>(null);
  const regularizadas = useMemo(() => filtrarFaltam(faltam.data || [], filtros), [faltam.data, filtros]);
  const faltamPorCota = useMemo(() => new Map((faltam.data || []).map(l => [l.card_id, l.faltam_ate_12])), [faltam.data]);
  const gruposReg = useMemo(() => gruposFaltam(regularizadas), [regularizadas]);
  const doGrupo = useMemo(() => ordenarFaltam(grupoFaltam == null ? regularizadas : regularizadas.filter(l => l.faltam_ate_12 === grupoFaltam)), [regularizadas, grupoFaltam]);
  const exportarGrupo = () => {
    if (!doGrupo.length) { toast.error('Nenhuma cota neste grupo para exportar'); return; }
    baixarCsv(csvFaltam(doGrupo), arquivoFaltam(grupoFaltam));
    toast.success(`${doGrupo.length} ${doGrupo.length === 1 ? 'cota exportada' : 'cotas exportadas'}`);
  };
  useEffect(() => { geracao.current += 1; setExtra({}); setPagina({}); setCarregandoMais(null); }, [data, filtros]);
  const mudar = async (c: CartaoCobranca, etapa: EtapaCobranca) => {
    if (!etapaMovivel(etapa) || !etapaMovivel(c.etapa) || !podeMoverCota(gestor, userId, c.responsavel_id) || mover.isPending || etapa === c.etapa) return;
    try { await mover.mutateAsync({ cardId: c.card_id, etapa }); toast.success('Etapa registrada'); setDetalhe(null); }
    catch (e) { toast.error(e instanceof Error ? e.message : (e as { message?: string })?.message || 'Não foi possível mover a cota'); }
  };
  const arrastar = (result: DropResult) => {
    if (!result.destination) return;
    const etapa = etapasCobranca.find(e => e.id === result.destination?.droppableId)?.id;
    const c = [...(data?.colunas.flatMap(col => col.cartoes) || []), ...Object.values(extra).flatMap(cs => cs || [])].find(c => c.card_id === result.draggableId);
    if (etapa && c) void mudar(c, etapa);
  };
  const mais = async (col: ColunaCobranca) => {
    if (carregandoMais) return;
    setCarregandoMais(col.etapa);
    const requisicao = geracao.current;
    try {
      const proxima = (pagina[col.etapa] || 1) + 1;
      const resposta = await consultarQuadro(filtros, col.etapa, proxima);
      if (requisicao !== geracao.current) return;
      setExtra(e => ({ ...e, [col.etapa]: [...(e[col.etapa] || []), ...(resposta.colunas[0]?.cartoes || [])] }));
      setPagina(p => ({ ...p, [col.etapa]: proxima }));
    } catch { toast.error('Não foi possível carregar mais cotas'); }
    finally { if (requisicao === geracao.current) setCarregandoMais(null); }
  };
  if (erro) return <div role="alert" className="flex items-center gap-2 text-destructive">Não foi possível carregar o quadro.<Button variant="outline" onClick={tentar}>Tentar novamente</Button></div>;
  return <>
    <DragDropContext onDragEnd={arrastar}><div className="max-w-full overflow-x-auto pb-3" aria-label="Quadro de cobrança">
      <div className="grid w-max grid-cols-7 items-start gap-3">
        {etapasCobranca.map(e => {
          const col = data?.colunas.find(c => c.etapa === e.id);
          const porGrupo = e.id === 'regularizado' && grupoFaltam != null;
          const cartoes = porGrupo ? doGrupo.map(l => l.dados) : [...(col?.cartoes || []), ...(extra[e.id] || [])];
          return <section key={e.id} className="w-72 min-w-0 border-t-2 border-primary bg-muted/30" aria-label={e.nome}>
            <header className="space-y-1 border-b p-3"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold">{e.nome}</h3><Badge variant="secondary">{col?.total ?? '—'}</Badge></div><p className="text-sm text-muted-foreground">{col ? formatCurrency(Number(col.valor)) : '—'}</p>
              {e.id === 'regularizado' && <div className="space-y-2 pt-1">
                <p id="faltam-ate-12-titulo" className="text-xs font-medium">Faltam até a 12ª</p>
                {faltam.isError ? <p role="alert" className="text-xs text-destructive">Agrupamento indisponível.<Button variant="ghost" size="sm" onClick={() => faltam.refetch()}>Tentar novamente</Button></p>
                  : faltam.isLoading ? <Skeleton className="h-8" />
                  : <div role="group" aria-labelledby="faltam-ate-12-titulo" className="flex flex-wrap gap-1">
                    <Button size="sm" variant={grupoFaltam == null ? 'secondary' : 'outline'} className="h-7 px-2 text-xs" aria-pressed={grupoFaltam == null} onClick={() => setGrupoFaltam(null)}>Todas ({regularizadas.length})</Button>
                    {gruposReg.map(g => <Button key={g.faltam} size="sm" variant={grupoFaltam === g.faltam ? 'secondary' : 'outline'} className="h-7 px-2 text-xs" aria-pressed={grupoFaltam === g.faltam} onClick={() => setGrupoFaltam(g.faltam)}>{rotuloGrupoFaltam(g.faltam)} ({g.total})</Button>)}
                  </div>}
                <Button size="sm" variant="outline" className="w-full" disabled={!faltam.data || !doGrupo.length} onClick={exportarGrupo}><Download className="mr-2 h-4 w-4" />Exportar grupo (CSV)</Button>
              </div>}
            </header>
            <Droppable droppableId={e.id} isDropDisabled={!etapaMovivel(e.id) || mover.isPending}>{provided => <div ref={provided.innerRef} {...provided.droppableProps} className="min-h-36 space-y-2 p-2">
              {carregando ? <Skeleton className="h-36" /> : cartoes.map((c, index) => {
                const permitido = etapaMovivel(c.etapa) && podeMoverCota(gestor, userId, c.responsavel_id) && !mover.isPending;
                return <Draggable key={c.card_id} draggableId={c.card_id} index={index} isDragDisabled={!permitido} disableInteractiveElementBlocking>{drag => <article ref={drag.innerRef} {...drag.draggableProps} className="min-w-0 rounded-md border bg-card text-card-foreground shadow-sm" style={drag.draggableProps.style}>
                  <div className="flex items-start justify-between gap-1 p-2 pb-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!permitido} {...drag.dragHandleProps} aria-label={`Arrastar ${c.cliente}`} title="Arrastar"><GripVertical className="h-4 w-4" /></Button>
                    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" disabled={!permitido} aria-label={`Mover ${c.cliente} para…`} title="Mover para…"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuLabel>Mover para…</DropdownMenuLabel>{etapasCobranca.filter(e => etapaMovivel(e.id)).map(e => <DropdownMenuItem key={e.id} disabled={e.id === c.etapa} onSelect={() => void mudar(c, e.id)}>{e.nome}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
                  </div>
                  <Button variant="ghost" className="h-auto w-full flex-col items-start gap-1 whitespace-normal rounded-none px-3 pb-3 pt-1 text-left" onClick={() => setDetalhe(c)} aria-label={`Detalhes de ${c.cliente}`}>
                    <span className="w-full break-words text-sm font-semibold">{c.cliente}</span>
                    {c.urgente && <span className="flex w-full flex-wrap items-center gap-1.5"><Badge variant="destructive">URGENTE</Badge><span className="text-xs font-medium text-destructive">{textoUrgente(c)}</span></span>}
                    {e.id === 'regularizado' && faltamPorCota.has(c.card_id) && <Badge variant="outline">{seloFaltam(faltamPorCota.get(c.card_id)!)}</Badge>}
                    <span className="text-xs text-muted-foreground">Grupo {c.grupo} / cota {c.cota}</span>
                    <span className="text-sm text-destructive">{c.vencidas_qtd} · {formatCurrency(Number(c.vencidas_valor))}</span>
                    <span className="text-xs">{c.dias_atraso} dias de atraso</span>
                    <span className="w-full break-words text-xs text-muted-foreground">{c.responsavel || 'Sem responsável'}</span>
                    {c.proxima_acao_em && <span className="text-xs">Próxima ação: {dataCobranca(c.proxima_acao_em)}</span>}
                    {c.data_promessa && <span className="text-xs">Promessa: {dataCobranca(c.data_promessa)}</span>}
                  </Button>
                </article>}</Draggable>;
              })}
              {provided.placeholder}
              {!carregando && !cartoes.length && <p className="py-4 text-center text-xs text-muted-foreground">Nenhuma cota</p>}
              {col && !porGrupo && cartoes.length < col.total && <Button variant="outline" className="w-full" disabled={!!carregandoMais || mover.isPending} onClick={() => void mais(col)}>{carregandoMais === col.etapa ? 'Carregando…' : `Carregar mais · ${cartoes.length} de ${col.total}`}</Button>}
            </div>}</Droppable>
          </section>;
        })}
      </div>
    </div></DragDropContext>
    {detalhe && <Dialog open onOpenChange={v => { if (!v) setDetalhe(null); }}><DialogContent className="max-h-[90dvh] max-w-6xl overflow-y-auto"><DialogHeader><DialogTitle>{detalhe.cliente}</DialogTitle><DialogDescription>Grupo {detalhe.grupo} / cota {detalhe.cota} · {detalhe.responsavel || 'Sem responsável'}</DialogDescription></DialogHeader><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setContato(detalhe); setDetalhe(null); }}><PhoneCall className="mr-2 h-4 w-4" />Registrar contato</Button><Button variant="outline" disabled={!linkWhatsApp(detalhe.telefone, 'a')} onClick={() => { setWhatsapp(detalhe); setDetalhe(null); }}><MessageCircle className="mr-2 h-4 w-4" />WhatsApp</Button></div><GradeCobranca cardId={detalhe.card_id} /></DialogContent></Dialog>}
    {contato && <ContatoCobrancaDialog cota={contato} cancelada={contato.etapa === 'cancelada'} fechar={() => setContato(null)} />}
    {whatsapp && <WhatsAppCobrancaDialog cota={whatsapp} cancelada={whatsapp.etapa === 'cancelada'} fechar={() => setWhatsapp(null)} />}
  </>;
}