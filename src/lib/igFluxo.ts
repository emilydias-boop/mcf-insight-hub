import { MarkerType, type Node, type Edge, type Connection } from '@xyflow/react';
import dagre from '@dagrejs/dagre';

export type Botao = { id: string; tipo: 'continuar' | 'link'; titulo: string; url?: string | null };
export type DadosGatilho = { post: { modo: 'todos' | 'um'; media_id: string | null }; palavras_incluir: string[]; palavras_excluir: string[]; so_comentario_raiz: boolean; inicio_em: string | null; fim_em: string | null; respostas_publicas: string[] };
export type DadosMensagem = { texto: string; botoes: Botao[]; link_como_texto?: boolean; formato?: 'botao' | 'resposta_rapida' | 'texto'; texto_plano_b?: string };
export type DadosNota = { texto: string };
export type NoGrafo = { id: string; tipo: string; pos: { x: number; y: number }; dados: Record<string, any> };
export type ArestaGrafo = { id: string; de: string; saida: string; para: string };
export type Grafo = { v: 1; nos: NoGrafo[]; arestas: ArestaGrafo[] };
export type ItemValidacao = { regra: string; nivel: string; no: string | null; aresta: string | null; campo: string | null; msg: string };
export type Validacao = { ok: boolean; erros: ItemValidacao[]; avisos: ItemValidacao[]; papeis: Record<string, 'entrada' | 'seguinte'> };
export type Limites = { texto_bytes: number; modelo_chars: number; botao_chars: number; botoes_max: number; publica_chars: number; publicas_max: number; palavras_max: number; espera_min: number; espera_max_min: number; nos_max: number; rodape_chars: number; link_bytes: number | null };
const conhecidos = new Set(['gatilho_comentario', 'mensagem', 'nota']);
export function paraFlow(grafo: Grafo): { nodes: Node[]; edges: Edge[] } {
  const nos = (Array.isArray(grafo?.nos) ? grafo.nos : []).filter(n => n && typeof n === 'object'), arestas = (Array.isArray(grafo?.arestas) ? grafo.arestas : []).filter(a => a && typeof a === 'object');
  return { nodes: nos.map(n => ({ id: n.id, type: n.tipo, position: { x: Number(n.pos?.x) || 0, y: Number(n.pos?.y) || 0 }, data: n.dados ?? {}, ...(n.tipo === 'gatilho_comentario' ? { deletable: false } : {}) })), edges: arestas.map(a => ({ id: a.id, source: a.de, sourceHandle: a.saida, target: a.para, type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } })) };
}
export function paraGrafo(nodes: Node[], edges: Edge[]): Grafo {
  return { v: 1, nos: nodes.map(n => ({ id: n.id, tipo: n.type ?? '', pos: { x: Math.round(n.position.x), y: Math.round(n.position.y) }, dados: n.data })), arestas: edges.map(e => ({ id: e.id, de: e.source, saida: e.sourceHandle ?? '', para: e.target })) };
}
export function novoId(prefixo: string, usados: Iterable<string>) {
  const set = new Set(usados); let id: string;
  do { id = prefixo + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); } while (set.has(id));
  return id;
}
export function dadosIniciais(tipo: string): Record<string, any> {
  if (tipo === 'gatilho_comentario') return { post: { modo: 'todos', media_id: null }, palavras_incluir: [], palavras_excluir: [], so_comentario_raiz: false, inicio_em: null, fim_em: null, respostas_publicas: [] };
  if (tipo === 'mensagem') return { texto: '', botoes: [], link_como_texto: false };
  return { texto: '' };
}
export function saidasDoNo(node: Node, edges: Edge[]): string[] {
  if (node.type === 'gatilho_comentario') return ['ok'];
  if (node.type === 'mensagem') return [...(Array.isArray(node.data.botoes) ? node.data.botoes.filter(b => b?.tipo === 'continuar').map(b => b.id) : []), 'seguir'];
  if (node.type === 'nota') return [];
  return [...new Set(edges.filter(e => e.source === node.id).map(e => e.sourceHandle ?? ''))];
}
export function podeLigar(c: Connection | Edge, nodes: Node[], edges: Edge[]) {
  const origem = nodes.find(n => n.id === c.source), destino = nodes.find(n => n.id === c.target);
  if (!origem || !destino || c.source === c.target || destino.type === 'gatilho_comentario' || destino.type === 'nota' || origem.type === 'nota' || !conhecidos.has(origem.type ?? '')) return false;
  if (!saidasDoNo(origem, edges).includes(c.sourceHandle ?? '') || edges.some(e => e.source === c.source && e.sourceHandle === c.sourceHandle)) return false;
  const vistos = new Set<string>(), fila = [c.target];
  while (fila.length) { const id = fila.pop()!; if (id === c.source) return false; if (vistos.has(id)) continue; vistos.add(id); edges.filter(e => e.source === id).forEach(e => fila.push(e.target)); }
  return true;
}
export function limparSetas(nodes: Node[], edges: Edge[]) {
  return edges.filter(e => { const a = nodes.find(n => n.id === e.source), b = nodes.find(n => n.id === e.target); if (!a || !b) return false; if (!conhecidos.has(a.type ?? '') || !conhecidos.has(b.type ?? '')) return true; return saidasDoNo(a, edges).includes(e.sourceHandle ?? ''); });
}
export const tamanho = (texto: string) => new TextEncoder().encode(texto).length;
export const letras = (texto: string) => [...texto].length;
export const textoDaPrimeira = (texto: string, rodape: string | null) => rodape ? texto + '\n\n' + rodape : texto;
export const textoComLink = (texto: string, url: string) => texto + '\n\n' + url;
export function organizar(nodes: Node[], edges: Edge[]): Node[] {
  const g = new dagre.graphlib.Graph(); g.setGraph({ rankdir: 'LR', nodesep: 40, ranksep: 100 }); g.setDefaultEdgeLabel(() => ({}));
  nodes.filter(n => n.type !== 'nota').forEach(n => g.setNode(n.id, { width: n.measured?.width ?? 260, height: n.measured?.height ?? 140 }));
  edges.forEach(e => { if (g.hasNode(e.source) && g.hasNode(e.target)) g.setEdge(e.source, e.target); }); dagre.layout(g);
  return nodes.map(n => { const p = g.node(n.id); return p ? { ...n, position: { x: Math.round(p.x - (n.measured?.width ?? 260) / 2), y: Math.round(p.y - (n.measured?.height ?? 140) / 2) } } : n; });
}
