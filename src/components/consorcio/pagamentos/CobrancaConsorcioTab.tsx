import { Fragment, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, ChevronLeft, MessageCircle, PhoneCall, AlertTriangle, RefreshCw, Info, List, Columns3, Siren } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useCobradoresConsorcio, useFilaConsorcio, usePlacarConsorcio, useRecuperadoConsorcio, useUrgenciaConsorcio, type AbaCobranca, type FiltrosCobranca, type CotaCobranca } from '@/hooks/useConsorcioCobranca';
import { COBRANCA_POR_PAGINA, resultadosContato, linkWhatsApp, podeVerCobranca, podeAtribuirCobranca, responsavelPadrao, textoFaixaUrgencia, textoUrgente } from '@/lib/consorcioCobranca';
import { formatCurrency } from '@/lib/consorcioCalculos';
import { textoConfirmarAtribuicao } from '@/lib/consorcioCobrancaCarteira';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { GradeCobranca, ContatoCobrancaDialog, WhatsAppCobrancaDialog, dataCobranca } from './CobrancaDialogs';
import { CobrancaConsorcioQuadro } from './CobrancaConsorcioQuadro';
import { useQuadroConsorcio, usePlacarQuadro } from '@/hooks/useConsorcioCobrancaQuadro';
import { CotasRecuperadasDialog } from './CotasRecuperadasDialog';

const iniciais: FiltrosCobranca = { busca: '', grupo: '', responsavel: '', atraso: '', semContato: '', mes: '', vendedor: '', mcf: '', urgentes: '' };
function FiltroSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return <div className="space-y-1.5"><Label>{label}</Label><Select value={value || 'todos'} onValueChange={v => onChange(v === 'todos' ? '' : v)}><SelectTrigger aria-label={label}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
function mesesRecuperado() {
  const [ano, mes] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).split('-').map(Number);
  return Array.from({ length: 6 }, (_, i) => { const d = new Date(ano, mes - 1 - i, 1); return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) }; });
}
function RecuperadoColaborador() {
  const meses = mesesRecuperado();
  const [mes, setMes] = useState(meses[0].value);
  const [pessoa, setPessoa] = useState<{ id: string | null; nome: string } | null>(null);
  const rec = useRecuperadoConsorcio(mes, true);
  return <section className="space-y-2" aria-labelledby="recuperado-titulo">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 id="recuperado-titulo" className="text-sm font-semibold">Valor recuperado por colaborador</h3><p className="text-xs text-muted-foreground">Parcelas de cliente com baixa registrada depois do vencimento, pelo mês da baixa. Pago em atraso: a data de pagamento informada é posterior ao vencimento, ou houve negociação. Baixa de pagamento em dia: o cliente pagou até o vencimento e a baixa só foi registrada depois; não é recuperação. Com negociação: quem deu a baixa registrou a negociação. Com contato: a pessoa registrou contato entre o vencimento e a baixa.</p></div>
      <Select value={mes} onValueChange={setMes}><SelectTrigger className="w-48" aria-label="Mês da baixa"><SelectValue /></SelectTrigger><SelectContent>{meses.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent></Select></div>
    {rec.isError ? <div role="alert" className="text-sm text-destructive">Não foi possível consultar o valor recuperado.<Button variant="outline" size="sm" onClick={() => rec.refetch()}>Tentar novamente</Button></div>
      : rec.isLoading ? <Skeleton className="h-32" />
      : !rec.data || rec.data.total.parcelas === 0 ? <p className="text-sm text-muted-foreground">Nenhuma parcela baixada em atraso neste mês.</p>
      : <div className="overflow-x-auto rounded-md border"><Table cartoes primeiraColunaFixa><TableHeader><TableRow><TableHead>Colaborador</TableHead><TableHead className="text-right">Cotas</TableHead><TableHead className="text-right">Parcelas</TableHead><TableHead className="text-right">Pago em atraso (carteira)</TableHead><TableHead className="text-right text-muted-foreground">Baixa de pagamento em dia</TableHead><TableHead className="text-right">Recuperado com negociação</TableHead><TableHead className="text-right">Recuperado com contato</TableHead></TableRow></TableHeader><TableBody>
        {rec.data.linhas.map(l => <TableRow key={l.id || 'sem'}><TableCell><Button variant="link" className="h-auto p-0 text-left whitespace-normal" onClick={() => setPessoa({ id: l.id, nome: l.nome })}>{l.nome}</Button></TableCell><TableCell className="text-right">{l.cotas}</TableCell><TableCell className="text-right">{l.parcelas}</TableCell><TableCell className="whitespace-nowrap text-right">{formatCurrency(Number(l.valor_atraso))}<p className="text-xs text-muted-foreground">{l.parcelas_atraso} parcelas</p></TableCell><TableCell className="whitespace-nowrap text-right text-muted-foreground">{formatCurrency(Number(l.valor_baixa_em_dia))}<p className="text-xs">{l.parcelas_baixa_em_dia} parcelas</p></TableCell><TableCell className="whitespace-nowrap text-right">{formatCurrency(Number(l.valor_negociacao))}<p className="text-xs text-muted-foreground">{l.parcelas_negociacao} parcelas</p></TableCell><TableCell className="whitespace-nowrap text-right">{l.id ? <>{formatCurrency(Number(l.valor_contato))}<p className="text-xs text-muted-foreground">{l.parcelas_contato} parcelas</p></> : '—'}</TableCell></TableRow>)}
        <TableRow className="font-semibold"><TableCell>Total</TableCell><TableCell /><TableCell className="text-right">{rec.data.total.parcelas}</TableCell><TableCell className="whitespace-nowrap text-right">{formatCurrency(Number(rec.data.total.valor_atraso))}<p className="text-xs font-normal text-muted-foreground">{rec.data.total.parcelas_atraso} parcelas</p></TableCell><TableCell className="whitespace-nowrap text-right font-normal text-muted-foreground">{formatCurrency(Number(rec.data.total.valor_baixa_em_dia))}<p className="text-xs">{rec.data.total.parcelas_baixa_em_dia} parcelas</p></TableCell><TableCell className="whitespace-nowrap text-right">{formatCurrency(Number(rec.data.total.valor_negociacao))}<p className="text-xs font-normal text-muted-foreground">{rec.data.total.parcelas_negociacao} parcelas</p></TableCell><TableCell className="whitespace-nowrap text-right">{formatCurrency(Number(rec.data.total.valor_contato))}<p className="text-xs font-normal text-muted-foreground">{rec.data.total.parcelas_contato} parcelas</p></TableCell></TableRow>
      </TableBody></Table></div>}
    {pessoa && <CotasRecuperadasDialog key={`${mes}-${pessoa.id}`} pessoa={pessoa} mes={mes} mesNome={meses.find(m => m.value === mes)?.label ?? mes} fechar={() => setPessoa(null)} />}
  </section>;
}
export function CobrancaConsorcioTab({ aba }: { aba: AbaCobranca }) {
  const { user, allRoles, loading } = useAuth();
  if (loading) return <Skeleton className="h-32" />;
  if (!podeVerCobranca(allRoles)) return <p role="alert">Acesso restrito à gestão e à cobrança Consórcio.</p>;
  return <FilaTab key={`${aba}-${user?.id}`} aba={aba} userId={user?.id || ''} gestor={podeAtribuirCobranca(allRoles)} defaultResponsavel={responsavelPadrao(allRoles, user?.id || '')} />;
}
function VencidasCancelamentoCell({ cota }: { cota: CotaCobranca }) {
  return <TableCell className="whitespace-nowrap">
    <div className="flex items-start gap-1.5">
      <div>
        <p>{cota.vencidas_cancelamento_qtd} · {formatCurrency(Number(cota.vencidas_cancelamento_valor))}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          cliente {cota.vencidas_cancelamento_cliente_qtd} ({formatCurrency(Number(cota.vencidas_cancelamento_cliente_valor))}) · MCF {cota.vencidas_cancelamento_mcf_qtd} ({formatCurrency(Number(cota.vencidas_cancelamento_mcf_valor))})
        </p>
      </div>
      {!cota.cancelado_em && <TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button" className="mt-0.5 text-muted-foreground" aria-label="Como as vencidas foram calculadas"><Info className="h-4 w-4" /></button></TooltipTrigger><TooltipContent>Sem data de cancelamento: considerado até hoje</TooltipContent></Tooltip></TooltipProvider>}
    </div>
  </TableCell>;
}
function FilaTab({ aba, userId, gestor, defaultResponsavel }: { aba: AbaCobranca; userId: string; gestor: boolean; defaultResponsavel: string }) {
  const cancelada = aba === 'cancelados';
  const [modo, setModo] = useState<'lista' | 'quadro'>(() => {
    try { return localStorage.getItem('consorcio-cobranca-modo') === 'quadro' ? 'quadro' : 'lista'; } catch { return 'lista'; }
  });
  const quadroAtivo = !cancelada && modo === 'quadro';
  const escolherModo = (novo: 'lista' | 'quadro') => { setModo(novo); try { localStorage.setItem('consorcio-cobranca-modo', novo); } catch { /* Escolha preservada nesta visita. */ } };
  const [filtros, setFiltros] = useState<FiltrosCobranca>(() => ({ ...iniciais, responsavel: cancelada ? '' : defaultResponsavel }));
  const [aplicados, setAplicados] = useState(filtros);
  const [pagina, setPagina] = useState(1);
  const [expandida, setExpandida] = useState<string | null>(null);
  const [contato, setContato] = useState<CotaCobranca | null>(null);
  const [whatsapp, setWhatsapp] = useState<CotaCobranca | null>(null);
  const [atribuindo, setAtribuindo] = useState<string | null>(null);
  const qc = useQueryClient();
  useEffect(() => { const t = setTimeout(() => { setAplicados(filtros); setPagina(1); setExpandida(null); }, 300); return () => clearTimeout(t); }, [filtros]);
  const fila = useFilaConsorcio(aba, aplicados, pagina, !quadroAtivo);
  const quadro = useQuadroConsorcio(aplicados, quadroAtivo);
  const placarQuadro = usePlacarQuadro(!cancelada);
  const cobradores = useCobradoresConsorcio();
  const placar = usePlacarConsorcio(!cancelada);
  const urgencia = useUrgenciaConsorcio(!cancelada);
  const somenteUrgentes = filtros.urgentes === 'sim';
  const total = fila.data?.total || 0;
  const paginas = Math.max(1, Math.ceil(total / COBRANCA_POR_PAGINA));
  const atualizar = (key: keyof FiltrosCobranca, value: string) => setFiltros(f => ({ ...f, [key]: value }));
  const [confirmar, setConfirmar] = useState<{ cardId: string; responsavel: string; cobrador: string; cliente: string; cotas: number } | null>(null);
  // Carteira é por cliente: o cobrador escolhido vale para todas as cotas do cliente, depois de confirmar.
  const pedirAtribuicao = async (c: CotaCobranca, responsavel: string) => {
    if (!gestor || !userId || responsavel === 'sem' || responsavel === c.responsavel_id) return;
    setAtribuindo(c.card_id);
    try {
      const { data, error } = await supabase.rpc('consorcio_cobranca_cliente_cotas', { p_card_id: c.card_id });
      if (error) throw error;
      setConfirmar({ cardId: c.card_id, responsavel, cobrador: cobradores.data?.find(p => p.id === responsavel)?.nome || 'Sem nome', cliente: c.cliente, cotas: Number(data) || 1 });
    } catch { toast.error('Não foi possível consultar as cotas do cliente'); }
    finally { setAtribuindo(null); }
  };
  const atribuir = async () => {
    if (!confirmar || !gestor || !userId) return;
    setAtribuindo(confirmar.cardId);
    try {
      const { data, error } = await supabase.rpc('consorcio_cobranca_atribuir_cliente', { p_card_id: confirmar.cardId, p_responsavel_id: confirmar.responsavel });
      if (error) throw error;
      const n = Number(data) || 1;
      toast.success(n === 1 ? 'Responsável atribuído' : `Responsável atribuído às ${n} cotas do cliente`);
      setConfirmar(null);
      await qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] });
    } catch (e) {
      const msg = e instanceof Error ? e.message : (e as { message?: string })?.message || '';
      toast.error(/Cliente já está na carteira|Selecione um cobrador/.test(msg) ? msg : 'Não foi possível atribuir o responsável');
    }
    finally { setAtribuindo(null); }
  };
  const mudarPagina = (p: number) => { setPagina(p); setExpandida(null); };
  const totais = quadroAtivo ? quadro.data?.totais : fila.data?.totais;
  const cards = cancelada
    ? [{ label: 'Cotas canceladas', valor: fila.data?.totais.cotas }, { label: 'Canceladas neste mês', valor: fila.data?.totais.canceladas_mes }, { label: 'MCF pago em cotas canceladas', valor: fila.data ? formatCurrency(Number(fila.data.totais.mcf_perdido)) : undefined }]
    : [{ label: 'Cotas inadimplentes', valor: totais?.cotas }, { label: 'Parcelas cliente vencidas', valor: totais?.parcelas }, { label: 'Valor vencido', valor: totais ? formatCurrency(Number(totais.valor)) : undefined }];
  const colspan = cancelada ? 12 : 11;
  return <div className="min-w-0 space-y-4">
    {!cancelada && <div role="note" className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-sm"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /><p>Atrasos ainda não conferidos com os mapas da Embracon: antes de cobrar, verifique se o cliente já pagou.</p></div>}
    {!cancelada && !!urgencia.data?.datas.length && <div role="alert" aria-label="Clientes urgentes" className="flex flex-wrap items-center gap-3 rounded-md border-2 border-destructive bg-destructive/10 p-3">
      <Siren className="h-6 w-6 shrink-0 text-destructive" />
      <div className="min-w-0 flex-1 space-y-0.5">{urgencia.data.datas.map(d => <p key={d.vencimento} className="break-words text-base font-semibold text-destructive">{textoFaixaUrgencia(d)}<span className="font-normal"> · {d.cotas} {d.cotas === 1 ? 'cota' : 'cotas'}</span></p>)}
        <p className="text-xs text-muted-foreground">Cota com parcela do cliente em atraso (até a 12ª) e próxima parcela vencendo em até 7 dias.</p></div>
      <Button variant="destructive" aria-pressed={somenteUrgentes} onClick={() => atualizar('urgentes', 'sim')}>Ver urgentes</Button>
    </div>}
    {!cancelada && urgencia.isError && <p role="alert" className="text-xs text-destructive">Aviso de urgentes indisponível.<Button variant="ghost" size="sm" onClick={() => urgencia.refetch()}>Tentar novamente</Button></p>}
    <div className="grid gap-4 border-b pb-4 sm:grid-cols-3">{cards.map(c => <div key={c.label}><p className="text-sm text-muted-foreground">{c.label}</p><p className="mt-1 break-words text-2xl font-semibold">{c.valor ?? '—'}</p></div>)}</div>
    {!cancelada && <section className="space-y-2"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Placar de hoje · São Paulo</h3><Button variant="ghost" size="icon" aria-label="Atualizar fila e placar" title="Atualizar" onClick={() => qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] })}><RefreshCw className="h-4 w-4" /></Button></div>
      {placar.isError ? <div role="alert" className="text-sm text-destructive">Não foi possível consultar o placar.<Button variant="outline" size="sm" onClick={() => placar.refetch()}>Tentar novamente</Button></div> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{placar.isLoading ? <Skeleton className="h-20" /> : placar.data?.map(p => <div key={p.id || 'sem'} className="rounded-md border p-3"><p className="text-sm font-medium">{p.nome}</p><dl className="mt-2 grid grid-cols-3 gap-2 text-xs"><div><dt className="text-muted-foreground">Contatos</dt><dd className="text-lg font-semibold">{p.contatos}</dd></div><div><dt className="text-muted-foreground">Promessas</dt><dd className="text-lg font-semibold">{p.promessas}</dd></div><div><dt className="text-muted-foreground">Pagas</dt><dd className="text-lg font-semibold">{p.pagas}</dd></div></dl><p className="mt-1 text-xs text-muted-foreground">{formatCurrency(Number(p.valor_pago))} cliente · pagas hoje</p>{urgencia.data && <p className={`mt-1 text-sm font-semibold ${urgencia.data.responsaveis.find(r => r.id === p.id)?.cotas ? 'text-destructive' : 'text-muted-foreground'}`}>urgentes: {urgencia.data.responsaveis.find(r => r.id === p.id)?.cotas ?? 0}</p>}<dl className="mt-2 grid grid-cols-2 gap-2 border-t pt-2 text-xs"><div><dt className="text-muted-foreground">Movidos para promessa</dt><dd className="text-lg font-semibold">{placarQuadro.data?.find(c => c.id === p.id)?.movidos_promessa ?? '—'}</dd></div><div><dt className="text-muted-foreground">Regularizados</dt><dd className="text-lg font-semibold">{placarQuadro.data?.find(c => c.id === p.id)?.regularizados ?? '—'}</dd></div></dl></div>)}</div>}
      {placarQuadro.isError && <p role="alert" className="text-xs text-destructive">Movimentos e regularizados indisponíveis.<Button variant="ghost" size="sm" onClick={() => placarQuadro.refetch()}>Tentar novamente</Button></p>}
    </section>}
    {!cancelada && <RecuperadoColaborador />}
    <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <div className="space-y-1.5"><Label htmlFor={`${aba}-busca`}>Busca</Label><Input id={`${aba}-busca`} placeholder="Nome ou cota" value={filtros.busca} onChange={e => atualizar('busca', e.target.value)} /></div>
      <div className="space-y-1.5"><Label htmlFor={`${aba}-grupo`}>Grupo</Label><Input id={`${aba}-grupo`} placeholder="Todos os grupos" value={filtros.grupo} onChange={e => atualizar('grupo', e.target.value)} /></div>
      {cancelada ? <><div className="space-y-1.5"><Label htmlFor="cancelados-mes">Mês do cancelamento</Label><Input id="cancelados-mes" type="month" value={filtros.mes} onChange={e => atualizar('mes', e.target.value)} /></div><div className="space-y-1.5"><Label htmlFor="cancelados-vendedor">Vendedor</Label><Input id="cancelados-vendedor" placeholder="Todos os vendedores" value={filtros.vendedor} onChange={e => atualizar('vendedor', e.target.value)} /></div><FiltroSelect label="MCF pagou parcela" value={filtros.mcf} onChange={v => atualizar('mcf', v)} options={[{ value: 'sim', label: 'Sim' }, { value: 'nao', label: 'Não' }]} /></> : <>
      <FiltroSelect label="Responsável" value={filtros.responsavel} onChange={v => atualizar('responsavel', v)} options={[...(userId ? [{ value: userId, label: 'Meus' }] : []), { value: 'sem', label: 'Sem responsável' }, ...(cobradores.data || []).filter(c => c.id !== userId).map(c => ({ value: c.id, label: c.nome }))]} />
      <FiltroSelect label="Faixa de atraso" value={filtros.atraso} onChange={v => atualizar('atraso', v)} options={['1-30', '31-60', '61-90', '90+'].map(v => ({ value: v, label: `${v.replace('-', '–')} dias` }))} />
      <div className="space-y-1.5"><Label htmlFor="inadimplentes-contato">Sem contato há X dias</Label><Input id="inadimplentes-contato" type="number" min="0" step="1" placeholder="Todos" value={filtros.semContato} onChange={e => atualizar('semContato', e.target.value)} /></div>
      <div className="space-y-1.5"><Label id="inadimplentes-urgentes-label">Urgência</Label><Button type="button" variant={somenteUrgentes ? 'destructive' : 'outline'} className="w-full justify-start" aria-pressed={somenteUrgentes} aria-labelledby="inadimplentes-urgentes-label inadimplentes-urgentes" id="inadimplentes-urgentes" onClick={() => atualizar('urgentes', somenteUrgentes ? '' : 'sim')}><Siren className="mr-2 h-4 w-4" />Somente urgentes</Button></div></>}
    </div>
    {cobradores.isError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar os responsáveis.<Button variant="outline" size="sm" onClick={() => cobradores.refetch()}>Tentar novamente</Button></p>}
    {!cancelada && <div className="flex gap-1" role="group" aria-label="Visualização da cobrança"><Button variant={modo === 'lista' ? 'secondary' : 'ghost'} aria-pressed={modo === 'lista'} onClick={() => escolherModo('lista')}><List className="mr-2 h-4 w-4" />Lista</Button><Button variant={modo === 'quadro' ? 'secondary' : 'ghost'} aria-pressed={modo === 'quadro'} onClick={() => escolherModo('quadro')}><Columns3 className="mr-2 h-4 w-4" />Quadro</Button></div>}
    {quadroAtivo ? <CobrancaConsorcioQuadro data={quadro.data} filtros={aplicados} gestor={gestor} userId={userId} carregando={quadro.isLoading} erro={quadro.isError} tentar={() => quadro.refetch()} /> : <>
    {fila.isError ? <div role="alert" className="flex flex-wrap items-center gap-2 text-destructive">Não foi possível carregar as cotas.<Button variant="outline" onClick={() => fila.refetch()}>Tentar novamente</Button></div> : <Table cartoes><TableHeader><TableRow><TableHead className="w-12" /><TableHead>Cliente / telefone</TableHead><TableHead>Grupo / cota</TableHead><TableHead>Vendedor</TableHead>{cancelada ? <><TableHead>Cancelamento</TableHead><TableHead>Parcelas pagas</TableHead><TableHead>MCF pago</TableHead><TableHead>Vencidas sem pagamento</TableHead><TableHead>Crédito</TableHead><TableHead>Motivo</TableHead><TableHead>Último contato</TableHead></> : <><TableHead>Responsável</TableHead><TableHead>Vencidas / valor</TableHead><TableHead>Atraso</TableHead><TableHead>Última paga</TableHead><TableHead>Último contato</TableHead><TableHead>Próxima ação</TableHead></>}<TableHead className="w-24">Ações</TableHead></TableRow></TableHeader><TableBody>
      {fila.isLoading ? Array.from({ length: 5 }, (_, i) => <TableRow key={i}><TableCell colSpan={colspan}><Skeleton className="h-12" /></TableCell></TableRow>) : fila.data?.linhas.map((c, index, linhas) => <Fragment key={c.card_id}>
        {!cancelada && !c.urgente && c.aguardando_promessa && (index === 0 || !linhas[index - 1].aguardando_promessa || !!linhas[index - 1].urgente) && <TableRow className="bg-muted/40"><TableCell colSpan={colspan} className="font-semibold">Aguardando promessa</TableCell></TableRow>}
        <TableRow><TableCell><Button variant="ghost" size="icon" title="Ver parcelas" aria-label={`Parcelas de ${c.cliente}`} aria-expanded={expandida === c.card_id} onClick={() => setExpandida(s => s === c.card_id ? null : c.card_id)}><ChevronDown className={`h-4 w-4 ${expandida === c.card_id ? '' : '-rotate-90'}`} /></Button></TableCell><TableCell className="min-w-44 max-w-64 whitespace-normal"><p className="font-medium">{c.cliente}</p><p className="text-xs text-muted-foreground">{c.telefone || '—'}</p>{!cancelada && c.urgente && <p className="mt-1 flex flex-wrap items-center gap-1.5"><Badge variant="destructive">URGENTE</Badge><span className="text-xs font-medium text-destructive">{textoUrgente(c)}</span></p>}</TableCell><TableCell className="whitespace-nowrap">{c.grupo} / {c.cota}</TableCell><TableCell className="min-w-36 whitespace-normal">{c.vendedor || '—'}</TableCell>
        {cancelada ? <><TableCell className="whitespace-nowrap">{c.cancelado_em ? new Date(c.cancelado_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'}</TableCell><TableCell className="whitespace-nowrap">{c.pagas_qtd} · {formatCurrency(Number(c.pagas_valor))}</TableCell><TableCell className="whitespace-nowrap text-destructive">{c.mcf_pagas_qtd} · {formatCurrency(Number(c.mcf_pagas_valor))}</TableCell><VencidasCancelamentoCell cota={c} /><TableCell className="whitespace-nowrap">{formatCurrency(Number(c.valor_credito))}</TableCell><TableCell className="min-w-48 max-w-72 whitespace-normal break-words">{c.motivo || '—'}</TableCell></> : <><TableCell className="min-w-48">{gestor ? <Select value={c.responsavel_id || 'sem'} disabled={atribuindo === c.card_id || cobradores.isLoading || cobradores.isError} onValueChange={v => pedirAtribuicao(c, v)}><SelectTrigger aria-label={`Responsável por ${c.cliente}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="sem" disabled>Sem responsável</SelectItem>{(cobradores.data || []).map(p => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent></Select> : c.responsavel || 'Sem responsável'}</TableCell><TableCell className="whitespace-nowrap text-destructive">{c.vencidas_qtd} · {formatCurrency(Number(c.vencidas_valor))}</TableCell><TableCell className="whitespace-nowrap">{c.dias_atraso} dias</TableCell><TableCell className="whitespace-nowrap">{c.ultima_paga ? <>#{c.ultima_paga}<p className="text-xs text-muted-foreground">{dataCobranca(c.ultima_data_paga)}</p></> : 'Nenhuma'}</TableCell></>}
        <TableCell className="min-w-48 whitespace-normal">{c.ultimo_contato_em ? <><p className="text-xs">{new Date(c.ultimo_contato_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p><p>{c.ultimo_contato_por}</p><p className="text-xs text-muted-foreground">{c.ultimo_resultado ? resultadosContato[c.ultimo_resultado] : '—'}</p></> : 'Sem contato'}</TableCell>
        {!cancelada && <TableCell className="min-w-36"><p>{dataCobranca(c.proxima_acao_em)}</p>{c.aguardando_promessa && <><Badge variant="secondary" className="my-1">Promessa</Badge><p className="text-xs text-muted-foreground">{dataCobranca(c.data_promessa)}</p></>}</TableCell>}
        <TableCell><div className="flex gap-1"><Button variant="outline" size="icon" title="WhatsApp" aria-label={`WhatsApp de ${c.cliente}`} disabled={!linkWhatsApp(c.telefone, 'a')} onClick={() => setWhatsapp(c)}><MessageCircle className="h-4 w-4" /></Button><Button variant="outline" size="icon" title="Registrar contato" aria-label={`Registrar contato de ${c.cliente}`} onClick={() => setContato(c)}><PhoneCall className="h-4 w-4" /></Button></div></TableCell></TableRow>
        {expandida === c.card_id && <TableRow><TableCell colSpan={colspan}><GradeCobranca cardId={c.card_id} /></TableCell></TableRow>}
      </Fragment>)}
      {!fila.isLoading && !fila.data?.linhas.length && <TableRow><TableCell colSpan={colspan} className="h-24 text-center text-muted-foreground">Nenhuma cota encontrada.</TableCell></TableRow>}
    </TableBody></Table>}
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><span>{total} cotas · {COBRANCA_POR_PAGINA} por página{fila.isFetching ? ' · Atualizando…' : ''}</span><div className="flex items-center gap-3"><Button variant="outline" size="icon" title="Página anterior" aria-label="Página anterior" disabled={pagina <= 1 || fila.isFetching} onClick={() => mudarPagina(pagina - 1)}><ChevronLeft className="h-4 w-4" /></Button><span>Página {pagina} de {paginas}</span><Button variant="outline" size="icon" title="Próxima página" aria-label="Próxima página" disabled={pagina >= paginas || fila.isFetching} onClick={() => mudarPagina(pagina + 1)}><ChevronRight className="h-4 w-4" /></Button></div></div>
    </>}
    {contato && <ContatoCobrancaDialog cota={contato} cancelada={cancelada} fechar={() => setContato(null)} />}
    {whatsapp && <WhatsAppCobrancaDialog cota={whatsapp} cancelada={cancelada} fechar={() => setWhatsapp(null)} />}
    <AlertDialog open={!!confirmar} onOpenChange={v => { if (!v && !atribuindo) setConfirmar(null); }}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle className="break-words">Atribuir {confirmar?.cliente}</AlertDialogTitle><AlertDialogDescription>{confirmar ? textoConfirmarAtribuicao(confirmar.cotas, confirmar.cobrador) : ''}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel disabled={!!atribuindo}>Cancelar</AlertDialogCancel><Button disabled={!!atribuindo} onClick={atribuir}>{atribuindo ? 'Atribuindo…' : 'Confirmar'}</Button></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </div>;
}
