import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ReactFlow, ReactFlowProvider, Background, Controls, MiniMap, useNodesState, useEdgesState, useReactFlow, MarkerType, type Node, type Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toast } from 'sonner';
import { useIgEstado, useIgAcao, useIgFluxoAberto, type FluxoAberto } from '@/hooks/useIgFluxos';
import { rpc, isPermError, mensagemErro } from '@/components/marketing/WhatsAppDisparos';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { paraFlow, paraGrafo, novoId, dadosIniciais, podeLigar, limparSetas, organizar, type Grafo, type Validacao, type ItemValidacao } from '@/lib/igFluxo';
import { IgFluxoContexto, tiposDeBloco } from './IgFluxoNos';
import { IgFluxoInspetor } from './IgFluxoInspetor';
import { IgFluxoPrevia } from './IgFluxoPrevia';
import { IgFluxoLigar } from './IgFluxoLigar';
export type ResultadoSalvar = { versao_id: string; revisao: number; salvo_em: string; validacao: Validacao | null };
export function IgFluxoEditor(props: { regraId: string; onFechar: () => void }) {
  useEffect(() => { const anterior = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = anterior; }; }, []);
  return createPortal(<div className="fixed inset-0 z-50 flex flex-col bg-background" role="region" aria-label="Editor de fluxo"><ReactFlowProvider><Editor {...props} /></ReactFlowProvider></div>, document.body);
}
function Editor({ regraId, onFechar }: { regraId: string; onFechar: () => void }) {
  const q = useIgFluxoAberto(regraId), estado = useIgEstado().data, { busy, acao } = useIgAcao(), rf = useReactFlow();
  const [fluxo, setFluxo] = useState<FluxoAberto | null>(null), [nodes, setNodes, onNodesChange] = useNodesState<Node>([]), [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const nodesRef = useRef(nodes); nodesRef.current = nodes; const edgesRef = useRef(edges); edgesRef.current = edges;
  const [validacao, setValidacao] = useState<Validacao | null>(null), [vistaPublicada, setVistaPublicada] = useState(false), [conflito, setConflito] = useState(false), [salvando, setSalvando] = useState(false), [salvoEm, setSalvoEm] = useState<string | null>(null);
  const [aba, setAba] = useState('bloco'), [ligar, setLigar] = useState(false), [sair, setSair] = useState(false), [descartar, setDescartar] = useState(false);
  const [carregado, setCarregado] = useState(false), [enquadrar, setEnquadrar] = useState(0);
  const revisao = useRef(0), ultimoSalvo = useRef(''), atual = useRef(''), promessa = useRef<Promise<ResultadoSalvar | null> | null>(null), parou = useRef(false), leituraRef = useRef(true), precisaValidar = useRef(false), montado = useRef(true);
  const snapshot = useRef<{ nodes: Node[]; edges: Edge[]; validacao: Validacao | null } | null>(null), fluxoRef = useRef<FluxoAberto | null>(null), iniciou = useRef(false), versaoValidada = useRef<{ id: string; validacao: Validacao | null } | null>(null);
  const somenteLeitura = vistaPublicada || !fluxo?.rascunho || !estado?.pode_mexer || fluxo?.regra.estado === 'arquivado'; leituraRef.current = somenteLeitura; parou.current = conflito;
  const texto = JSON.stringify(paraGrafo(nodes, edges)); atual.current = texto;
  const errosAvisados = useRef(new WeakSet<object>());
  const onErro = useCallback((e: unknown) => {
    if (e && typeof e === "object") { if (errosAvisados.current.has(e)) return; errosAvisados.current.add(e); }
    const err = e as { code?: string; message?: string };
    if (isPermError(e)) { parou.current = true; toast.error('Sem permissão para mexer nos fluxos do Instagram'); onFechar(); }
    else if (err?.code === 'PT409' || /conflito_revisao/.test(err?.message ?? '')) { parou.current = true; setConflito(true); setLigar(false); }
    else toast.error(err?.code === 'P0001' ? err.message : mensagemErro(e));
  }, [onFechar]);
  const montar = useCallback((r: FluxoAberto, v?: Validacao | null) => {
    const g = r.rascunho?.grafo ?? r.publicada?.grafo ?? { v: 1, nos: [], arestas: [] } as Grafo; const f = paraFlow(g);
    setNodes(f.nodes); setEdges(f.edges); revisao.current = r.rascunho?.revisao ?? 0; ultimoSalvo.current = JSON.stringify(paraGrafo(f.nodes, f.edges)); atual.current = ultimoSalvo.current;
    setVistaPublicada(!r.rascunho); setValidacao(r.rascunho?.validacao ?? v ?? null); precisaValidar.current = !!r.rascunho && !r.rascunho.validacao; setCarregado(true); setEnquadrar(n => n + 1); snapshot.current = null;
  }, [setNodes, setEdges]);
  const receber = (r: FluxoAberto) => { fluxoRef.current = r; setFluxo(r); };
  useEffect(() => { if (!iniciou.current && q.isFetchedAfterMount && q.data && !q.error) { iniciou.current = true; receber(q.data); montar(q.data); } }, [q.isFetchedAfterMount, q.data, q.error, montar]);
  useEffect(() => { if (q.error) onErro(q.error); }, [q.error, onErro]);
  const recarregar = async (trocar = false, v?: Validacao | null): Promise<FluxoAberto> => {
    const { data: r } = await q.refetch({ throwOnError: true }); if (!r) throw { message: 'Não foi possível atualizar o fluxo.' };
    const anterior = fluxoRef.current; receber(r);
    if (trocar || (!!anterior?.rascunho && !r.rascunho) || (!anterior?.rascunho && (r.rascunho || r.publicada?.versao_id !== anterior?.publicada?.versao_id))) montar(r, v);
    return r;
  };
  const salvar = async (): Promise<ResultadoSalvar | null> => {
    if (promessa.current) { await promessa.current; return salvar(); }
    if (parou.current) throw { code: 'PT409', message: 'conflito_revisao' };
    if (leituraRef.current || (atual.current === ultimoSalvo.current && !precisaValidar.current)) return null;
    const enviado = atual.current, rev = revisao.current; setSalvando(true);
    const tarefa = rpc<ResultadoSalvar>('ig_auto_fluxo_salvar', { p_regra_id: regraId, p_grafo: JSON.parse(enviado), p_revisao: rev }).then(r => {
      revisao.current = r.revisao; ultimoSalvo.current = enviado; precisaValidar.current = false;
      if (montado.current) { setValidacao(r.validacao); setSalvoEm(r.salvo_em); }
      return r;
    }).catch(e => { onErro(e); throw e; }).finally(() => { promessa.current = null; if (montado.current) setSalvando(false); });
    promessa.current = tarefa; const r = await tarefa;
    if (atual.current !== ultimoSalvo.current && !parou.current && !leituraRef.current) return (await salvar()) ?? r;
    return r;
  };
  const salvarRef = useRef(salvar); salvarRef.current = salvar;
  useEffect(() => {
    const aoSair = (e: BeforeUnloadEvent) => { if (atual.current !== ultimoSalvo.current && !leituraRef.current && !parou.current) e.preventDefault(); };
    const aoVoltarRede = () => { void salvarRef.current().catch(() => {}); };
    window.addEventListener('beforeunload', aoSair); window.addEventListener('online', aoVoltarRede);
    return () => { window.removeEventListener('beforeunload', aoSair); window.removeEventListener('online', aoVoltarRede); };
  }, []);
  useEffect(() => {
    if (!carregado || somenteLeitura || conflito || (texto === ultimoSalvo.current && !precisaValidar.current)) return;
    const t = setTimeout(() => { void salvarRef.current().catch(() => {}); }, precisaValidar.current ? 0 : 1500); return () => clearTimeout(t);
  }, [texto, carregado, somenteLeitura, conflito]);
  useEffect(() => { montado.current = true; return () => { montado.current = false; if (!parou.current && !leituraRef.current) void salvarRef.current().catch(() => {}); }; }, []);
  const selecionar = (id: string) => { setNodes(ns => ns.map(n => ({ ...n, selected: n.id === id }))); };
  const focar = (item: ItemValidacao) => { setLigar(false); const s = vistaPublicada && fluxoRef.current?.rascunho ? snapshot.current : null; if (s) { setNodes(s.nodes.map(n => ({ ...n, selected: n.id === item.no }))); setEdges(s.edges.map(e => ({ ...e, selected: e.id === item.aresta }))); setValidacao(s.validacao); setVistaPublicada(false); } else if (item.no) selecionar(item.no); else if (item.aresta) setEdges(es => es.map(e => ({ ...e, selected: e.id === item.aresta }))); if (item.no) { requestAnimationFrame(() => void rf.fitView({ nodes: [{ id: item.no! }], duration: 300, maxZoom: 1.2 })); setAba('bloco'); } else if (item.aresta) setAba('problemas'); };
  useEffect(() => { const limpas = limparSetas(nodes, edges); if (limpas.length !== edges.length) setEdges(limpas); }, [nodes, edges, setEdges]);
  const escolhido = nodes.find(n => n.selected);
  const tipos = useMemo(() => tiposDeBloco([...new Set(nodes.map(n => n.type ?? ''))]), [nodes.map(n => n.type).join('|')]);
  const mudar = (dados: Record<string, any>) => { if (somenteLeitura) return; const ns = nodes.map(n => n.id === escolhido?.id ? { ...n, data: dados } : n); setNodes(ns); setEdges(limparSetas(ns, edges)); };
  const adicionar = (tipo: string, pos?: { x: number; y: number }) => {
    if (somenteLeitura || !estado || nodes.length >= estado.limites.nos_max || (tipo === 'gatilho_comentario' && nodes.some(n => n.type === tipo)) || !['gatilho_comentario', 'mensagem', 'nota'].includes(tipo)) return;
    const box = canvas.current?.getBoundingClientRect(); const position = pos ?? rf.screenToFlowPosition({ x: (box?.left ?? 0) + (box?.width ?? 0) / 2, y: (box?.top ?? 0) + (box?.height ?? 0) / 2 });
    setNodes(ns => [...ns.map(n => ({ ...n, selected: false })), { id: novoId('n_', ns.map(n => n.id)), type: tipo, position, data: dadosIniciais(tipo), selected: true, ...(tipo === 'gatilho_comentario' ? { deletable: false } : {}) }]);
  };
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => { if (carregado) { const frame = requestAnimationFrame(() => void rf.fitView({ padding: 0.15 })); return () => cancelAnimationFrame(frame); } }, [enquadrar, carregado, rf]);
  const abrirLigar = async () => { try { await salvar(); setLigar(true); } catch { /* Salvar já informa o erro. */ } };
  const voltar = async () => { try { await Promise.race([salvar(), new Promise((_, recusar) => setTimeout(() => recusar(new Error('tempo')), 8000))]); onFechar(); } catch { setSair(true); } };
  const trocarVista = async (publicada: boolean) => {
    if (publicada === vistaPublicada || !fluxo) return;
    if (publicada) { let resultado: ResultadoSalvar | null; try { resultado = await salvar(); } catch { return; } snapshot.current = { nodes: nodesRef.current, edges: edgesRef.current, validacao: resultado ? resultado.validacao : validacao }; const f = paraFlow(fluxo.publicada!.grafo); setNodes(f.nodes); setEdges(f.edges); setValidacao(versaoValidada.current?.id === fluxo.publicada!.versao_id ? versaoValidada.current.validacao : null); setVistaPublicada(true); }
    else { const s = snapshot.current; if (s) { setNodes(s.nodes); setEdges(s.edges); setValidacao(s.validacao); } setVistaPublicada(false); }
  };
  const aposPublicar = async (v: Validacao | null) => { const r = await recarregar(true, v); if (r.publicada) versaoValidada.current = { id: r.publicada.versao_id, validacao: v }; return r; };
  const editar = () => acao(async () => { try {
    const r = await rpc<ResultadoSalvar>('ig_auto_fluxo_salvar', { p_regra_id: regraId, p_grafo: fluxo!.publicada!.grafo, p_revisao: 0 }); revisao.current = r.revisao; setValidacao(r.validacao); ultimoSalvo.current = atual.current; precisaValidar.current = false;
    // A releitura não pode substituir a revisão recém-devolvida pelo salvamento.
    const novo = await q.refetch({ throwOnError: true }); if (!novo.data) throw { message: 'Não foi possível atualizar o fluxo.' }; receber(novo.data); setVistaPublicada(false); setSalvoEm(r.salvo_em);
  } catch (e) { onErro(e); } });
  const erros = validacao?.erros ?? [], avisos = validacao?.avisos ?? [], pendente = texto !== ultimoSalvo.current && !vistaPublicada;
  const estadoTexto = { rascunho: 'Rascunho', em_teste: 'Em teste', no_ar: 'No ar', pausado: 'Pausado', arquivado: 'Arquivado' };
  return <><header className="flex flex-wrap items-center gap-2 border-b p-3 text-[13px]"><Button variant="outline" onClick={() => void voltar()}>Voltar</Button><strong className="max-w-[240px] truncate">{fluxo?.regra.nome ?? 'Fluxo do Instagram'}</strong>{fluxo && <Badge variant={fluxo.regra.estado === 'pausado' ? 'secondary' : 'outline'} className={fluxo.regra.estado === 'em_teste' ? 'bg-warning text-warning-foreground' : fluxo.regra.estado === 'no_ar' ? 'bg-success text-success-foreground' : fluxo.regra.estado === 'arquivado' ? 'text-muted-foreground' : ''}>{estadoTexto[fluxo.regra.estado]}</Badge>}<span className="text-muted-foreground">{salvando ? 'Salvando…' : pendente ? 'Alterações ainda não salvas' : salvoEm ? `Salvo às ${new Date(salvoEm).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })}` : ''}</span>
    {fluxo?.rascunho && fluxo.publicada && <><ToggleGroup type="single" value={vistaPublicada ? 'publicada' : 'minhas'} onValueChange={v => { if (v) void trocarVista(v === 'publicada'); }} disabled={busy || salvando || conflito}><ToggleGroupItem value="minhas">Minhas alterações</ToggleGroupItem><ToggleGroupItem value="publicada">Versão publicada</ToggleGroupItem></ToggleGroup><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" disabled={busy || conflito || !estado?.pode_mexer}>Mais opções</Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem onSelect={() => setDescartar(true)}>Descartar alterações</DropdownMenuItem></DropdownMenuContent></DropdownMenu></>}
    {fluxo && !fluxo.rascunho && fluxo.publicada && <><span>Você está vendo a versão publicada (nº {fluxo.publicada.numero}).</span>{estado?.pode_mexer && fluxo.regra.estado !== 'arquivado' && <Button disabled={busy} onClick={() => void editar()}>Editar</Button>}</>}
    <Button variant="outline" disabled={!carregado || somenteLeitura || busy || conflito} onClick={() => { setNodes(organizar(nodes, edges)); requestAnimationFrame(() => void rf.fitView()); }}>Organizar</Button><Button variant="outline" className={erros.length ? 'text-destructive' : avisos.length ? 'text-warning' : ''} onClick={() => setAba('problemas')}>Problemas{validacao ? ` (${erros.length + avisos.length})` : ''}</Button><Button className="ml-auto" disabled={!carregado || busy || conflito || !estado?.pode_mexer || fluxo?.regra.estado === 'arquivado'} onClick={() => void abrirLigar()}>Conferir, testar e abrir ao público</Button></header>
    {conflito && <Alert variant="destructive" className="rounded-none"><AlertDescription className="flex items-center justify-between gap-4">Este fluxo foi alterado em outro lugar. Recarregue para ver a versão mais recente. O que você mudou depois do último salvamento será perdido.<Button variant="outline" onClick={() => void recarregar(true).then(() => { setConflito(false); parou.current = false; }).catch(onErro)}>Recarregar</Button></AlertDescription></Alert>}
    {!carregado ? q.error ? <div className="space-y-4 p-6"><p>{(q.error as any)?.code === 'P0001' ? (q.error as any).message : mensagemErro(q.error)}</p><Button onClick={() => void q.refetch()}>Tentar de novo</Button><Button variant="outline" onClick={onFechar}>Voltar</Button></div> : <Skeleton className="m-6 h-[400px]" /> : <IgFluxoContexto.Provider value={{ validacao, limites: estado?.limites ?? null, rodape: estado?.rodape_entrada ?? null, somenteLeitura, setas: edges }}><div className="flex min-h-0 flex-1">
      {!somenteLeitura && <aside className="w-[200px] shrink-0 space-y-3 overflow-y-auto border-r p-4">{([['gatilho_comentario', 'Quando comentarem'], ['mensagem', 'Mensagem'], ['nota', 'Anotação']] as const).map(([tipo, nome]) => { const maximo = nodes.length >= (estado?.limites.nos_max ?? 0), comeco = tipo === 'gatilho_comentario' && nodes.some(n => n.type === tipo); return <span key={tipo} className="block" title={maximo ? 'Este fluxo chegou ao máximo de blocos' : comeco ? 'O fluxo tem um começo só' : undefined}><Button className="w-full" variant="outline" draggable={!maximo && !comeco} disabled={maximo || comeco || conflito} onDragStart={e => e.dataTransfer.setData('application/ig-fluxo', tipo)} onClick={() => adicionar(tipo)}>{nome}</Button></span>; })}<p className="text-xs text-muted-foreground">Arraste um bloco para o desenho. Puxe a bolinha de um bloco até outro para ligar. Selecione e aperte Delete para apagar.</p></aside>}
      <div ref={canvas} className="h-full min-w-0 flex-1"><ReactFlow nodes={nodes} edges={edges.map(e => ({ ...e, style: e.selected ? { stroke: 'hsl(var(--ring))', strokeWidth: 2 } : { stroke: validacao?.erros?.some(i => i.aresta === e.id) ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))' } }))} nodeTypes={tipos} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} nodesDraggable={!somenteLeitura && !conflito} nodesConnectable={!somenteLeitura && !conflito} deleteKeyCode={somenteLeitura || conflito ? null : ['Delete', 'Backspace']} onBeforeDelete={async () => !!canvas.current?.contains(document.activeElement)} onConnect={c => { if (!somenteLeitura && podeLigar(c, nodes, edges)) setEdges(es => [...es, { ...c, id: novoId('a_', es.map(e => e.id)), type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } }]); }} isValidConnection={c => podeLigar(c, nodes, edges)} onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }} onDrop={e => { e.preventDefault(); adicionar(e.dataTransfer.getData('application/ig-fluxo'), rf.screenToFlowPosition({ x: e.clientX, y: e.clientY })); }} onNodeClick={() => setAba('bloco')} fitView minZoom={0.2} maxZoom={2} proOptions={{ hideAttribution: true }}><Background gap={20} color="hsl(var(--border))" /><Controls showInteractive={false} /><MiniMap pannable zoomable maskColor="hsl(var(--background) / 0.7)" /></ReactFlow></div>
      <aside className="w-[380px] shrink-0 overflow-y-auto border-l p-4"><Tabs value={aba} onValueChange={setAba}><TabsList className="w-full"><TabsTrigger value="bloco">Bloco</TabsTrigger><TabsTrigger value="previa">Como chega</TabsTrigger><TabsTrigger value="problemas">Problemas</TabsTrigger></TabsList><TabsContent value="bloco"><IgFluxoInspetor node={escolhido} mudar={mudar} somenteLeitura={somenteLeitura || conflito} validacao={validacao} limites={estado?.limites ?? null} rodape={estado?.rodape_entrada ?? null} conta={fluxo!.regra.ig_user_id} onErro={onErro} /></TabsContent><TabsContent value="previa" forceMount className="data-[state=inactive]:hidden"><IgFluxoPrevia node={escolhido} nodes={nodes} edges={edges} validacao={validacao} rodape={estado?.rodape_entrada ?? null} publicada={vistaPublicada} selecionar={selecionar} /></TabsContent><TabsContent value="problemas"><div className="space-y-3 text-sm">{!validacao ? <p>{vistaPublicada ? 'Esta é a versão publicada. Ela passou na conferência quando foi publicada.' : 'Os problemas aparecem depois do primeiro salvamento.'}</p> : erros.length + avisos.length === 0 ? <p>Nenhum problema encontrado.</p> : <>{[false, true].map(inteiro => { const doGrupo = [...erros, ...avisos].filter(i => (!i.no && !i.aresta) === inteiro); return <div key={String(inteiro)}>{inteiro && doGrupo.length > 0 && <h3 className="my-2 font-semibold">Do fluxo inteiro</h3>}{doGrupo.map((i, k) => <button key={k} className="mb-2 block w-full rounded border p-3 text-left" onClick={() => focar(i)}><span className={erros.includes(i) ? 'text-destructive' : 'text-warning'}>{erros.includes(i) ? '✕' : '⚠'} {i.msg}</span><small className="ml-2 text-muted-foreground">{i.regra}</small></button>)}</div>; })}</>}</div></TabsContent></Tabs></aside>
    </div></IgFluxoContexto.Provider>}
    {fluxo && estado && <IgFluxoLigar open={ligar} onOpenChange={setLigar} fluxo={fluxo} estado={estado} busy={busy} acao={acao} recarregar={recarregar} salvar={salvar} revisao={() => revisao.current} validacao={snapshot.current && vistaPublicada ? snapshot.current.validacao : validacao} setValidacao={v => { if (vistaPublicada && snapshot.current) snapshot.current.validacao = v; else if (!vistaPublicada) setValidacao(v); }} aposPublicar={aposPublicar} onErro={onErro} focar={focar} />}
    <Dialog open={sair} onOpenChange={setSair}><DialogContent><DialogHeader><DialogTitle>Sair sem salvar as últimas mudanças?</DialogTitle><DialogDescription>As últimas mudanças não foram salvas.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setSair(false)}>Continuar editando</Button><Button onClick={() => { parou.current = true; onFechar(); }}>Sair sem salvar</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={descartar} onOpenChange={v => { if (!busy) setDescartar(v); }}><DialogContent><DialogHeader><DialogTitle>Descartar alterações</DialogTitle><DialogDescription>Descartar as alterações não publicadas? O fluxo volta ao desenho da versão publicada.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDescartar(false)}>Voltar</Button><Button disabled={busy} onClick={() => void acao(async () => { try { if (promessa.current) await promessa.current.catch(() => {}); if (parou.current) { setDescartar(false); return; } await rpc('ig_auto_fluxo_descartar_rascunho', { p_regra_id: regraId }); await recarregar(true); setDescartar(false); } catch (e) { setDescartar(false); onErro(e); } })}>Descartar alterações</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
