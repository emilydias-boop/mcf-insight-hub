import { useEffect, useRef, useState } from 'react';
import { type Node, type Edge } from '@xyflow/react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { textoComLink, textoDaPrimeira, type Validacao, type Botao } from '@/lib/igFluxo';
export function IgFluxoPrevia({ node, nodes, edges, validacao, rodape, publicada, selecionar }: { node?: Node; nodes: Node[]; edges: Edge[]; validacao: Validacao | null; rodape: string | null; publicada: boolean; selecionar: (id: string) => void }) {
  const [computador, setComputador] = useState(false), [reserva, setReserva] = useState(false), [resposta, setResposta] = useState(0);
  const [simulando, setSimulando] = useState(false), [historico, setHistorico] = useState<string[]>([]), [recado, setRecado] = useState('');
  const [atual, setAtual] = useState<string | null>(null); const fim = useRef<HTMLDivElement>(null);
  useEffect(() => { setResposta(0); }, [node?.id]);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'nearest', behavior: 'auto' }); }, [historico, recado]);
  const andar = (inicio: string | undefined, anteriores: string[]) => {
    const ids = [...anteriores]; let id = inicio; let mensagem = 'Fim do fluxo.'; let ultimo: string | null = null;
    while (id && ids.length < 50) {
      const n = nodes.find(n => n.id === id); if (!n) break; ids.push(id); ultimo = id;
      if (n.type === 'gatilho_comentario') id = edges.find(e => e.source === id && e.sourceHandle === 'ok')?.target;
      else if (n.type === 'mensagem') { const proximo = edges.find(e => e.source === id && e.sourceHandle === 'seguir'); if (!proximo) { mensagem = (Array.isArray(n.data.botoes) && n.data.botoes.some(b => b?.tipo === 'continuar')) ? '' : 'Fim do fluxo.'; break; } id = proximo.target; }
      else break;
    }
    if (ids.length >= 50) mensagem = 'A simulação parou em 50 passos.';
    setHistorico(ids); setAtual(ultimo); setRecado(mensagem); if (ultimo) selecionar(ultimo);
  };
  const comecar = () => { setSimulando(true); andar(nodes.find(n => n.type === 'gatilho_comentario')?.id, []); };
  const tocar = (n: Node, b: Botao) => { if (b.tipo === 'link') { setRecado(`Aqui a pessoa abriria: ${b.url ?? ''}`); return; } const e = edges.find(e => e.source === n.id && e.sourceHandle === b.id); if (!e) { setRecado('Este botão não leva a lugar nenhum.'); return; } andar(e.target, historico); };
  const balao = (n: Node, interativo: boolean, chave: string) => {
    if (n.type === 'gatilho_comentario') { const respostas = Array.isArray(n.data.respostas_publicas) ? n.data.respostas_publicas : []; const indice = interativo ? 0 : resposta % Math.max(1, respostas.length); return <div key={chave} className="space-y-2"><p className="rounded-xl bg-background p-3">@pessoa: {String((n.data.palavras_incluir as string[])?.[0] ?? 'comentário de exemplo')}</p><p className="rounded-xl bg-card p-3">{String(respostas[indice] ?? 'Nenhuma resposta pública cadastrada.')}</p>{!interativo && respostas.length > 0 && <div className="flex items-center justify-center gap-2"><Button variant="ghost" aria-label="Resposta anterior" onClick={() => setResposta(v => (v + respostas.length - 1) % respostas.length)}>‹</Button>{indice + 1} de {respostas.length}<Button variant="ghost" aria-label="Próxima resposta" onClick={() => setResposta(v => (v + 1) % respostas.length)}>›</Button></div>}</div>; }
    if (n.type !== 'mensagem') return <p key={chave}>Selecione o começo ou uma mensagem para ver como chega.</p>;
    const d = n.data as Record<string, any>, entrada = validacao?.papeis?.[n.id] === 'entrada', botoes: Botao[] = (Array.isArray(d.botoes) ? d.botoes : []).filter(b => b && typeof b === 'object' && typeof b.id === 'string');
    const linkNoTexto = !!d.link_como_texto && botoes.some(b => b.tipo === 'link'), travado = interativo && historico.length >= 50, continuar = botoes.find(b => b.tipo === 'continuar');
    const usarReserva = interativo ? entrada && d.formato === 'texto' : entrada && (reserva || d.formato === 'texto'); let texto = usarReserva ? String(d.texto_plano_b ?? '') : String(d.texto ?? '');
    if (linkNoTexto && !usarReserva) texto = textoComLink(texto, botoes.find(b => b.tipo === 'link')?.url ?? ''); else if (entrada) texto = textoDaPrimeira(texto, rodape);
    return <div key={chave} className="space-y-2"><div className="whitespace-pre-wrap break-words rounded-2xl bg-background p-3 text-sm">{texto || 'Sem texto'}</div>{!usarReserva && !linkNoTexto && (interativo || !computador) && botoes.map(b => <button key={b.id} disabled={travado} className={`border bg-background p-2 text-sm text-primary disabled:opacity-50 ${entrada && d.formato === 'resposta_rapida' ? 'inline-block w-auto rounded-full px-4' : 'block w-full rounded-lg'}`} onClick={() => { if (interativo) tocar(n, b); }}>{b.titulo || 'Sem título'}</button>)}{interativo && usarReserva && continuar && <button disabled={travado} className="block w-full rounded-lg border bg-background p-2 text-sm text-primary disabled:opacity-50" onClick={() => tocar(n, continuar)}>A pessoa respondeu</button>}</div>;
  };
  return <div className="space-y-4 text-[13px]"><Button variant="outline" onClick={() => simulando ? setSimulando(false) : comecar()}>{simulando ? 'Parar simulação' : 'Simular'}</Button><p className="text-xs text-muted-foreground">A prévia não envia mensagens.</p>
    <ToggleGroup type="single" value={computador ? 'computador' : 'celular'} onValueChange={v => { if (v) setComputador(v === 'computador'); }}><ToggleGroupItem value="celular">Celular</ToggleGroupItem><ToggleGroupItem value="computador">Computador</ToggleGroupItem></ToggleGroup>
    {validacao?.papeis?.[node?.id ?? ''] === 'entrada' && <ToggleGroup type="single" value={reserva ? 'reserva' : 'botao'} onValueChange={v => { if (v) setReserva(v === 'reserva'); }}><ToggleGroupItem value="botao">Com botão</ToggleGroupItem><ToggleGroupItem value="reserva">Texto reserva</ToggleGroupItem></ToggleGroup>}
    <div className="mx-auto max-h-[65vh] w-[320px] max-w-full space-y-3 overflow-y-auto rounded-[32px] border-4 border-border bg-muted p-4"><p className="mb-4 border-b pb-2 text-center font-semibold">Instagram · prévia</p>{simulando ? <>{historico.map((id, i) => { const n = nodes.find(n => n.id === id); return n ? balao(n, true, `${id}-${i}`) : null; })}{recado && <p>{recado}</p>}<Button variant="outline" onClick={comecar}>Recomeçar</Button></> : node ? balao(node, false, node.id) : <p>Selecione o começo ou uma mensagem para ver como chega.</p>}<div ref={fim} /></div>
    {computador && <p>No Instagram do computador os botões não aparecem.</p>}{publicada && !validacao && <p>Na versão publicada, a prévia não mostra o aviso do fim da primeira mensagem.</p>}
  </div>;
}
