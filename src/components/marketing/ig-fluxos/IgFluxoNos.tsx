import { createContext, memo, useContext, useEffect } from 'react';
import { Handle, Position, useUpdateNodeInternals, type Edge, type NodeProps, type NodeTypes } from '@xyflow/react';
import { Badge } from '@/components/ui/badge';
import { Link } from 'lucide-react';
import { type Validacao, type Limites } from '@/lib/igFluxo';
export const IgFluxoContexto = createContext<{ validacao: Validacao | null; limites: Limites | null; rodape: string | null; somenteLeitura: boolean; setas: Edge[] }>({ validacao: null, limites: null, rodape: null, somenteLeitura: true, setas: [] });
function useBorda(id: string, selected: boolean) { const { validacao } = useContext(IgFluxoContexto); const anel = validacao?.erros?.some(e => e.no === id) ? 'ring-2 ring-destructive' : validacao?.avisos?.some(e => e.no === id) ? 'ring-2 ring-warning' : ''; return anel ? `${anel} ${selected ? 'outline outline-2 outline-offset-2 outline-ring' : ''}` : selected ? 'ring-2 ring-ring' : ''; }
export const BlocoGatilho = memo(({ id, data, selected }: NodeProps) => {
  const palavras = Array.isArray(data.palavras_incluir) ? data.palavras_incluir.filter(p => typeof p === 'string') : [];
  return <div style={{ background: "hsl(var(--card))", color: "hsl(var(--card-foreground))" }} className={`relative w-[260px] rounded-lg border bg-card p-4 shadow-sm ${useBorda(id, selected)}`}><h3 className="font-semibold">Quando comentarem</h3><div className="my-3 flex flex-wrap gap-1">{palavras.length ? palavras.slice(0, 5).map((p, i) => <Badge variant="secondary" key={i}>{p}</Badge>) : <span className="text-muted-foreground">Sem palavra-chave</span>}{palavras.length > 5 && <span>+{palavras.length - 5}</span>}</div><p className="text-sm">{(data.post as any)?.modo === 'um' ? 'Um post específico' : 'Todos os posts'}</p><Handle type="source" position={Position.Right} id="ok" /></div>;
});
export const BlocoMensagem = memo(({ id, data, selected }: NodeProps) => {
  const { validacao, setas } = useContext(IgFluxoContexto); const atualizar = useUpdateNodeInternals();
  const botoes = (Array.isArray(data.botoes) ? data.botoes : []).filter(b => b && typeof b === 'object' && typeof b.id === 'string'); const entrada = validacao?.papeis?.[id] === 'entrada';
  const assinatura = JSON.stringify(botoes.map(b => [b?.id, b?.tipo]));
  const seguir = !entrada || setas.some(e => e.source === id && e.sourceHandle === 'seguir');
  useEffect(() => { atualizar(id); }, [id, assinatura, seguir, atualizar]);
  return <div style={{ background: "hsl(var(--card))", color: "hsl(var(--card-foreground))" }} className={`relative w-[260px] rounded-lg border bg-card shadow-sm ${useBorda(id, selected)}`}><Handle type="target" position={Position.Left} /><div className="space-y-2 p-4"><h3 className="font-semibold">Mensagem</h3>{entrada && <Badge variant="secondary" className="whitespace-normal">1ª mensagem: única até a pessoa reagir</Badge>}<p className={`line-clamp-3 whitespace-pre-wrap text-sm ${data.texto ? '' : 'text-muted-foreground'}`}>{String(data.texto || 'Sem texto')}</p></div>{botoes.map(b => <div key={b.id} className="relative border-t px-4 py-2 text-sm">{b.tipo === 'link' && <Link className="mr-1 inline h-3 w-3" />}{b.titulo || 'Sem título'}{b.tipo === 'continuar' && <Handle type="source" position={Position.Right} id={b.id} style={{ top: '50%' }} />}</div>)}{seguir && <div className="relative border-t px-4 py-2 text-sm text-muted-foreground">Depois, seguir para<Handle type="source" position={Position.Right} id="seguir" style={{ top: '50%' }} /></div>}</div>;
});
export const BlocoNota = memo(({ id, data, selected }: NodeProps) => <div style={{ background: "hsl(var(--warning) / 0.1)", color: "hsl(var(--foreground))" }} className={`w-[260px] rounded-lg border border-dashed bg-warning/10 p-4 shadow-sm ${useBorda(id, selected)}`}><h3 className="mb-2 font-semibold">Anotação</h3><p className="whitespace-pre-wrap text-sm">{String(data.texto ?? '')}</p></div>);
export const BlocoDesconhecido = memo(({ id, selected }: NodeProps) => {
  const { setas } = useContext(IgFluxoContexto); const saidas = [...new Set(setas.filter(e => e.source === id).map(e => e.sourceHandle ?? ''))];
  return <div style={{ background: "hsl(var(--muted))", color: "hsl(var(--muted-foreground))" }} className={`relative w-[260px] rounded-lg border bg-muted p-4 shadow-sm ${useBorda(id, selected)}`}><Handle type="target" position={Position.Left} /><p>Bloco ainda não disponível nesta tela</p>{saidas.map(s => <div className="relative mt-2" key={s}>{s}<Handle type="source" id={s} position={Position.Right} style={{ top: '50%' }} isConnectable={false} /></div>)}</div>;
});
export function tiposDeBloco(tiposNoDesenho: string[]): NodeTypes { const tipos: NodeTypes = { gatilho_comentario: BlocoGatilho, mensagem: BlocoMensagem, nota: BlocoNota }; tiposNoDesenho.forEach(t => { if (!tipos[t]) tipos[t] = BlocoDesconhecido; }); return tipos; }
