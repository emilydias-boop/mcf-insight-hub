// Carteira da cobrança do Consórcio: só leitura e exportação. Nada aqui envia mensagem nem grava atribuição.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useCobradoresConsorcio } from '@/hooks/useConsorcioCobranca';
import { useCarteiraConsorcio } from '@/hooks/useConsorcioCobrancaQuadro';
import { podeVerCobranca, podeAtribuirCobranca, textoUrgente, diaMesTexto } from '@/lib/consorcioCobranca';
import { csvFaltam, baixarCsv } from '@/lib/consorcioCobrancaFaltam';
import { filtrarCarteira, colunasCarteira, chaveClienteCarteira, cotasPorCliente, textoCotasCliente, linhaCsvCarteira, arquivoCarteira, seloAtraso, type CotaCarteira, type ColunaCarteira, type FiltrosCarteira } from '@/lib/consorcioCobrancaCarteira';
import { GradeCobranca } from './CobrancaDialogs';

const POR_COLUNA = 30;
function Filtro({ label, value, onChange, options, todos = 'Todos' }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; todos?: string }) {
  return <div className="space-y-1.5"><Label>{label}</Label><Select value={value || 'todos'} onValueChange={v => onChange(v === 'todos' ? '' : v)}><SelectTrigger aria-label={label}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">{todos}</SelectItem>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export function CobrancaConsorcioCarteira() {
  const { allRoles, loading } = useAuth();
  if (loading) return <Skeleton className="h-32" />;
  if (!podeVerCobranca(allRoles)) return <p role="alert">Acesso restrito à gestão e à cobrança Consórcio.</p>;
  return <CarteiraQuadro gestor={podeAtribuirCobranca(allRoles)} />;
}
function CarteiraQuadro({ gestor }: { gestor: boolean }) {
  const [params, setParams] = useSearchParams();
  const carteira = useCarteiraConsorcio(true);
  const cobradores = useCobradoresConsorcio();
  const [detalhe, setDetalhe] = useState<CotaCarteira | null>(null);
  const [visiveis, setVisiveis] = useState<Record<string, number>>({});
  const situacao = params.get('carteira_situacao');
  const filtros: FiltrosCarteira = useMemo(() => ({
    busca: params.get('carteira_busca') || '', grupo: params.get('carteira_grupo') || '',
    responsavel: gestor ? params.get('carteira_responsavel') || '' : '',
    situacao: situacao === 'atraso' || situacao === 'dia' ? situacao : '',
    dia: params.get('carteira_dia') || '', de: params.get('carteira_de') || '', ate: params.get('carteira_ate') || '',
    semana: params.get('carteira_semana') === '1',
  }), [params, gestor, situacao]);
  const mudar = (chave: keyof FiltrosCarteira, valor: string) => setParams(p => {
    const n = new URLSearchParams(p);
    if (valor) n.set(`carteira_${chave}`, valor); else n.delete(`carteira_${chave}`);
    return n;
  }, { replace: true });
  const limpar = () => setParams(p => {
    const n = new URLSearchParams(p);
    for (const chave of Array.from(n.keys())) if (chave.startsWith('carteira_')) n.delete(chave);
    return n;
  }, { replace: true });
  const cotas = carteira.data?.cotas, hoje = carteira.data?.hoje;
  const grupos = useMemo(() => [...new Set((cotas || []).map(c => c.grupo).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })), [cotas]);
  const dias = useMemo(() => [...new Set((cotas || []).flatMap(c => c.proximo_vencimento ? [Number(c.proximo_vencimento.slice(8, 10))] : []))].sort((a, b) => a - b), [cotas]);
  const porCliente = useMemo(() => cotasPorCliente(cotas || []), [cotas]);
  const filtradas = useMemo(() => filtrarCarteira(cotas || [], filtros, hoje), [cotas, filtros, hoje]);
  const colunas = useMemo(() => colunasCarteira(filtradas), [filtradas]);
  const emAtraso = useMemo(() => filtradas.filter(c => c.vencidas_qtd > 0).length, [filtradas]);
  const exportar = (col: ColunaCarteira) => {
    if (!col.cotas.length) { toast.error('Nenhuma cota nesta coluna para exportar'); return; }
    baixarCsv(csvFaltam(col.cotas.map(linhaCsvCarteira)), arquivoCarteira(col.id, carteira.data?.hoje));
    toast.success(`${col.cotas.length} ${col.cotas.length === 1 ? 'cota exportada' : 'cotas exportadas'}`);
  };
  if (carteira.isError) return <div role="alert" className="flex items-center gap-2 text-destructive">Não foi possível carregar a carteira.<Button variant="outline" onClick={() => carteira.refetch()}>Tentar novamente</Button></div>;
  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">Cotas ativas, contempladas e descontempladas, separadas pelas parcelas do cliente que ainda faltam pagar até a 12ª. {gestor ? 'Você vê todas as carteiras.' : 'Você vê apenas a sua carteira.'}</p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="space-y-1.5"><Label htmlFor="carteira-busca">Buscar</Label><Input id="carteira-busca" placeholder="Nome, cota ou CPF" value={filtros.busca} onChange={e => mudar('busca', e.target.value)} /></div>
      <Filtro label="Grupo" value={filtros.grupo} onChange={v => mudar('grupo', v)} options={grupos.map(g => ({ value: g, label: g }))} />
      {gestor && <Filtro label="Responsável" value={filtros.responsavel} onChange={v => mudar('responsavel', v)} options={[{ value: 'sem', label: 'Sem responsável' }, ...(cobradores.data || []).map(c => ({ value: c.id, label: c.nome }))]} />}
      <Filtro label="Situação" value={filtros.situacao} onChange={v => mudar('situacao', v)} options={[{ value: 'atraso', label: 'Só em atraso' }, { value: 'dia', label: 'Só em dia' }]} />
      <Filtro label="Dia do vencimento" value={filtros.dia} onChange={v => mudar('dia', v)} options={dias.map(d => ({ value: String(d), label: `Dia ${d}` }))} todos="Todos os Dias" />
      <div className="space-y-1.5"><Label htmlFor="carteira-de">Vence de</Label><Input id="carteira-de" type="date" value={filtros.de} disabled={filtros.semana} onChange={e => mudar('de', e.target.value)} /></div>
      <div className="space-y-1.5"><Label htmlFor="carteira-ate">até</Label><Input id="carteira-ate" type="date" value={filtros.ate} disabled={filtros.semana} onChange={e => mudar('ate', e.target.value)} /></div>
      <div className="flex min-h-10 items-center gap-2 self-end pb-2"><Switch id="carteira-semana" checked={filtros.semana} onCheckedChange={v => mudar('semana', v ? '1' : '')} /><Label htmlFor="carteira-semana" className="text-xs">Vencendo esta semana</Label></div>
      <Button type="button" variant="outline" className="w-full self-end" onClick={limpar}>Limpar filtros</Button>
    </div>
    <p className="text-sm" aria-live="polite">{carteira.isLoading ? 'Carregando carteira…' : `${filtradas.length} ${filtradas.length === 1 ? 'cota' : 'cotas'} · ${emAtraso} em atraso`}</p>
    <div className="max-w-full overflow-x-auto pb-3" aria-label="Carteira de cobrança">
      <div className="flex w-max items-start gap-3">
        {colunas.map(col => {
          const chave = String(col.id), limite = visiveis[chave] || POR_COLUNA;
          return <section key={chave} className="w-72 min-w-0 border-t-2 border-primary bg-muted/30" aria-label={col.nome}>
            <header className="space-y-2 border-b p-3">
              <div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold">{col.nome}</h3><Badge variant="secondary">{carteira.isLoading ? '—' : col.cotas.length}</Badge></div>
              <Button size="sm" variant="outline" className="w-full" disabled={!col.cotas.length} onClick={() => exportar(col)}><Download className="mr-2 h-4 w-4" />Exportar coluna (CSV)</Button>
            </header>
            <div className="min-h-36 space-y-2 p-2">
              {carteira.isLoading ? <Skeleton className="h-36" /> : col.cotas.slice(0, limite).map(c => <article key={c.card_id} className="min-w-0 rounded-md border bg-card text-card-foreground shadow-sm">
                <Button variant="ghost" className="h-auto w-full flex-col items-start gap-1 whitespace-normal rounded-md p-3 text-left" onClick={() => setDetalhe(c)} aria-label={`Detalhes de ${c.cliente}`}>
                  <span className="w-full break-words text-sm font-semibold">{c.cliente}</span>
                  {textoCotasCliente(porCliente.get(chaveClienteCarteira(c))) && <span className="text-xs font-medium text-muted-foreground">{textoCotasCliente(porCliente.get(chaveClienteCarteira(c)))}</span>}
                  {c.urgente && <span className="flex w-full flex-wrap items-center gap-1.5"><Badge variant="destructive">URGENTE</Badge><span className="text-xs font-medium text-destructive">{textoUrgente(c)}</span></span>}
                  {c.vencidas_qtd > 0 && <Badge variant="destructive">{seloAtraso(c.vencidas_qtd)}</Badge>}
                  <span className="text-xs text-muted-foreground">Grupo {c.grupo || '—'} / cota {c.cota || '—'}</span>
                  <span className="w-full break-words text-xs text-muted-foreground">{c.responsavel || 'Sem responsável'}</span>
                  <span className="w-full break-words text-xs">{c.telefone || 'Sem telefone'}</span>
                  <span className="text-xs">{c.proxima_parcela_numero != null ? `Próxima: parcela ${c.proxima_parcela_numero}ª · ${diaMesTexto(c.proximo_vencimento)}/${(c.proximo_vencimento || '').slice(0, 4)}` : c.tem_parcela_cliente ? 'Sem parcela do cliente em aberto' : 'Sem parcela do cliente'}</span>
                </Button>
              </article>)}
              {!carteira.isLoading && !col.cotas.length && <p className="py-4 text-center text-xs text-muted-foreground">Nenhuma cota</p>}
              {col.cotas.length > limite && <Button variant="outline" className="w-full" onClick={() => setVisiveis(v => ({ ...v, [chave]: limite + POR_COLUNA }))}>Mostrar mais · {limite} de {col.cotas.length}</Button>}
            </div>
          </section>;
        })}
      </div>
    </div>
    {detalhe && <Dialog open onOpenChange={v => { if (!v) setDetalhe(null); }}><DialogContent className="max-h-[90dvh] max-w-6xl overflow-y-auto"><DialogHeader><DialogTitle>{detalhe.cliente}</DialogTitle><DialogDescription>Grupo {detalhe.grupo} / cota {detalhe.cota} · {detalhe.responsavel || 'Sem responsável'}</DialogDescription></DialogHeader><GradeCobranca cardId={detalhe.card_id} /></DialogContent></Dialog>}
  </div>;
}
