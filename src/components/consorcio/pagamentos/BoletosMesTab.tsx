import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { podeAtribuirCobranca } from '@/lib/consorcioCobranca';
import { dadosConfirmacaoManual, situacaoPagamentoBoleto } from '@/lib/consorcioPagamentoGrade';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { format, parseISO, startOfMonth, endOfMonth, addMonths, addDays } from 'date-fns';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Copy, FileText, Download, Loader2, AlertTriangle, CheckCircle2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { ptBR } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { NegociacaoCobrancaCampos } from '@/components/consorcio/NegociacaoCobrancaCampos';
import { novaNegociacao, validarNegociacao, parcelasVencidasNegociacao, dataInicialPagamento, dataPagamentoValida, hojeSaoPaulo, type ParcelaNegociacao, type NegociacaoPagamento } from '@/lib/consorcioNegociacao';
import { useRegistrarNegociacaoConsorcio } from '@/hooks/useRegistrarNegociacaoConsorcio';

function CampoData({ label, value, onChange, min, max, placeholder = '—' }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const d = value ? parseISO(value) : undefined;
  const valida = !!d && !Number.isNaN(d.getTime());
  const minD = min ? parseISO(min) : undefined, maxD = max ? parseISO(max) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" aria-label={label} className={`${placeholder === '—' ? 'w-40' : 'min-w-40 max-w-full whitespace-normal'} justify-start text-left font-normal`}>
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />{valida && d ? format(d, 'dd/MM/yyyy') : placeholder}
        </Button>
      </PopoverTrigger>
      {/* z-[100]: fica por cima do Dialog (z-50) quando usado dentro de um diálogo */}
      <PopoverContent className="w-auto p-0 z-[100]" align="start">
        <Calendar mode="single" locale={ptBR} weekStartsOn={0} selected={valida ? d : undefined} defaultMonth={valida ? d : new Date()} initialFocus
          disabled={day => (!!minD && day < minD) || (!!maxD && day > maxD)}
          onSelect={x => { if (x) { onChange(format(x, 'yyyy-MM-dd')); setOpen(false); } }}
          className="p-3 pointer-events-auto" />
      </PopoverContent>
    </Popover>
  );
}

export interface BoletoMesRow {
  installment_id: string; card_id: string; data_vencimento: string; grupo: string; cota: string;
  cliente: string | null; documento: string | null; numero_parcela: number; tipo: string;
  valor_parcela: number; status: string; boleto_id: string | null;
  situacao: 'agrupado' | 'individual' | 'sem_boleto'; qtd_itens: number | null;
  linha_digitavel: string | null; codigo_barras: string | null; valor_boleto: number | null;
  nosso_numero: string | null; storage_path: string | null; pagador_nome: string | null;
  tem_individual_antigo: boolean;
  data_pagamento: string | null; pagamento_fonte: string | null; pagamento_confirmado_por: string | null;
  pagamento_confirmado_por_nome: string | null; pagamento_confirmado_em: string | null;
}

const brl = (v: number | null | undefined) => (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtData = (d: string) => format(parseISO(d), 'dd/MM/yyyy');
const fmtDM = (d: string) => format(parseISO(d), 'dd/MM');
const mcfPaga = (r: BoletoMesRow) => (r.pagador_nome ?? '').trim().toUpperCase().startsWith('MCF PAGA');
const quemPaga = (r: BoletoMesRow) => (r.tipo === 'empresa' ? 'MCF' : 'Cliente');
const situacaoLabel = (r: BoletoMesRow) =>
  r.situacao === 'agrupado' ? `Agrupado (${r.qtd_itens ?? '?'} cotas)` : r.situacao === 'individual' ? 'Individual' : 'Sem boleto';
const observacao = (r: BoletoMesRow) =>
  [mcfPaga(r) && 'MCF paga — não enviar ao cliente', r.tem_individual_antigo && 'Mandar só o agrupado',
   r.boleto_id && r.valor_boleto != null && Math.abs(r.valor_boleto - r.valor_parcela) > 0.009 && `Boleto: ${brl(r.valor_boleto)}`]
    .filter(Boolean).join(' · ');

async function copiar(texto: string | null) {
  if (!texto) return;
  try { await navigator.clipboard.writeText(texto); toast.success('Copiado'); }
  catch { window.prompt('Copie o texto:', texto); }
}
async function abrirPdf(path: string | null) {
  if (!path) return;
  const w = window.open('', '_blank');
  const { data, error } = await supabase.storage.from('consorcio-boletos').createSignedUrl(path, 60);
  if (error || !data?.signedUrl) { w?.close(); toast.error('Não foi possível abrir o PDF'); return; }
  if (w) w.location.href = data.signedUrl; else window.open(data.signedUrl, '_blank');
}

function csv(linhas: (string | number | null)[][], nome: string) {
  const esc = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob(['\uFEFF' + linhas.map(l => l.map(esc).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); URL.revokeObjectURL(a.href);
}

// O calendário do Popover é montado em portal, fora do DOM do DialogContent.
// Sem esta guarda o Radix tratava o clique no calendário como "clique fora"
// e fechava o diálogo.
const cliqueEmCalendario = (e: any) => {
  const alvo = (e?.detail?.originalEvent?.target ?? e?.target) as HTMLElement | null;
  return !!alvo?.closest?.('[data-radix-popper-content-wrapper]');
};

export function BoletosMesTab() {
  const hoje = format(new Date(), 'yyyy-MM-dd');
  const [params, setParams] = useSearchParams();
  const de = params.get('bm_de') ?? hoje;
  const ate = params.get('bm_ate') ?? format(addDays(new Date(), 30), 'yyyy-MM-dd');
  const periodoOk = !!de && !!ate && de <= ate;
  const setPeriodo = (d: string, a: string) => setParams(p => { const n = new URLSearchParams(p); n.set('bm_de', d); n.set('bm_ate', a); return n; }, { replace: true });
  const atalhos: [string, () => [Date, Date]][] = [
    ['Este mês', () => [startOfMonth(new Date()), endOfMonth(new Date())]],
    ['Próximo mês', () => [startOfMonth(addMonths(new Date(), 1)), endOfMonth(addMonths(new Date(), 1))]],
    ['Próximos 30 dias', () => [new Date(), addDays(new Date(), 30)]],
    ['Vencidos (até ontem)', () => [new Date(2000, 0, 1), addDays(new Date(), -1)]],
  ];

  const { data: rows = [], isLoading, error } = useQuery({
    queryKey: ['consorcio-boletos-vencimento', 'periodo', de, ate],
    enabled: periodoOk,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)('consorcio_boletos_periodo', { p_inicio: de, p_fim: ate });
      if (error) throw error;
      return ((data ?? []) as BoletoMesRow[]).sort((x, y) => x.data_vencimento.localeCompare(y.data_vencimento)
        || (x.pagador_nome ?? x.cliente ?? '').localeCompare(y.pagador_nome ?? y.cliente ?? ''));
    },
  });
  const carregandoDatas = false;

  const [situacao, setSituacao] = useState('todas');
  const [pagador, setPagador] = useState('todos');
  const [busca, setBusca] = useState('');
  const [agrupar, setAgrupar] = useState(false);
  const [filtroPag, setFiltroPag] = useState('todos');
  const { allRoles } = useAuth() as any;
  const gestor = podeAtribuirCobranca(allRoles ?? []);
  const qc = useQueryClient();
  const [confirmar, setConfirmar] = useState<BoletoMesRow[] | null>(null);
  const [dataPag, setDataPag] = useState(hoje);
  const [negociacao, setNegociacao] = useState(() => novaNegociacao(0));
  const registrar = useRegistrarNegociacaoConsorcio();
  const vencidas = parcelasVencidasNegociacao((confirmar ?? []).filter(x => x.status !== 'pago').map(x => ({ ...x, id: x.installment_id })));
  const validacaoNegociacao = validarNegociacao(negociacao);
  const [desfazer, setDesfazer] = useState<BoletoMesRow | null>(null);
  const invalidar = () => ['consorcio-boletos-vencimento', 'consorcio-boleto-agrupado', 'consorcio-parcelas-cota', 'consorcio-resumo-cotas', 'consorcio-pagamentos-all', 'consortium-card-details', 'consortium-summary']
    .forEach(k => qc.invalidateQueries({ queryKey: [k] }));
  const confirmarMut = useMutation({
    mutationFn: async ({ ids, data, parcelas, negociacao: registro }: { ids: string[]; data: string; parcelas: ParcelaNegociacao[]; negociacao?: NegociacaoPagamento }) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Faça login para confirmar o pagamento');
      if (!ids.length) throw new Error('Todas as parcelas já estão pagas');
      const { data: upd, error } = await supabase.from('consortium_installments')
        .update(dadosConfirmacaoManual(data, session.user.id, new Date().toISOString()) as any)
        .in('id', ids).neq('status', 'pago').select('id');
      if (error) throw error;
      if (registro) await registrar(parcelas.filter(p => (upd ?? []).some(i => i.id === p.id)), registro);
      return upd?.length ?? 0;
    },
    onSuccess: n => { toast.success(`${n} parcela(s) marcada(s) como paga(s)`); setConfirmar(null); invalidar(); },
    onError: (e: any) => toast.error(e.message || 'Erro ao confirmar pagamento'),
  });
  const desfazerMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('consortium_installments')
        .update({ status: 'pendente', data_pagamento: null } as any).eq('id', id).eq('status', 'pago');
      if (error) throw error;
    },
    onSuccess: () => { toast.success('Pagamento desfeito'); setDesfazer(null); invalidar(); },
    onError: (e: any) => toast.error(e.message || 'Erro ao desfazer pagamento'),
  });
  const abrirConfirmar = (linhas: BoletoMesRow[]) => {
    const parcelas = linhas.filter(x => x.status !== 'pago').map(x => ({ ...x, id: x.installment_id }));
    setDataPag(dataInicialPagamento(parcelas, hoje));
    setNegociacao(novaNegociacao(parcelasVencidasNegociacao(parcelas).length));
    setConfirmar(linhas);
  };

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase(); const qd = q.replace(/\D/g, '');
    return rows.filter(r => {
      if (situacao === 'sem_pdf' ? !(r.boleto_id && !r.storage_path) : situacao !== 'todas' && r.situacao !== situacao) return false;
      if (pagador !== 'todos' && r.tipo !== pagador) return false;
      if (filtroPag === 'pagos' && r.status !== 'pago') return false;
      if (filtroPag === 'pendentes' && r.status === 'pago') return false;
      if (!q) return true;
      return (r.cliente ?? '').toLowerCase().includes(q) || r.grupo.includes(q) || r.cota.includes(q)
        || `${r.grupo}/${r.cota}`.includes(q) || (!!qd && (r.documento ?? '').replace(/\D/g, '').includes(qd));
    });
  }, [rows, situacao, pagador, busca, filtroPag]);

  const kpi = useMemo(() => ({
    total: filtradas.length,
    cliente: filtradas.filter(r => r.tipo !== 'empresa').reduce((s, r) => s + Number(r.valor_parcela), 0),
    mcf: filtradas.filter(r => r.tipo === 'empresa').reduce((s, r) => s + Number(r.valor_parcela), 0),
    com: filtradas.filter(r => r.boleto_id).length,
    sem: filtradas.filter(r => !r.boleto_id).length,
    pdf: filtradas.filter(r => r.storage_path).length,
    pagosN: filtradas.filter(r => r.status === 'pago').length,
    pagosV: filtradas.filter(r => r.status === 'pago').reduce((s, r) => s + Number(r.valor_parcela), 0),
    abertoN: filtradas.filter(r => r.status !== 'pago').length,
    abertoV: filtradas.filter(r => r.status !== 'pago').reduce((s, r) => s + Number(r.valor_parcela), 0),
  }), [filtradas]);

  const grupos = useMemo(() => {
    const m = new Map<string, BoletoMesRow[]>();
    filtradas.forEach(r => { const k = r.boleto_id ?? `sem:${r.installment_id}`; m.set(k, [...(m.get(k) ?? []), r]); });
    return [...m.values()];
  }, [filtradas]);

  const exportar = () => {
    const nome = `boletos_${de}_a_${ate}.csv`;
    if (agrupar) csv([['Vencimento', 'Pagador', 'Cotas', 'Valor parcelas', 'Valor boleto', 'Situação', 'Linha digitável', 'Código de barras', 'Nosso número', 'PDF'],
      ...grupos.map(g => [fmtData(g[0].data_vencimento), g[0].pagador_nome ?? g[0].cliente, g.map(r => `${r.grupo}/${r.cota} p${r.numero_parcela}`).join(', '),
        g.reduce((s, r) => s + Number(r.valor_parcela), 0).toFixed(2).replace('.', ','), g[0].valor_boleto?.toFixed(2).replace('.', ',') ?? '',
        situacaoLabel(g[0]), g[0].linha_digitavel, g[0].codigo_barras, g[0].nosso_numero, g[0].storage_path ? 'sim' : 'não'])], nome);
    else csv([['Vencimento', 'Grupo', 'Cota', 'Cliente', 'CPF/CNPJ', 'Parcela', 'Quem paga', 'Valor', 'Status', 'Situação', 'Linha digitável', 'Código de barras', 'Valor boleto', 'Nosso número', 'PDF', 'Pagador', 'Observação'],
      ...filtradas.map(r => [fmtData(r.data_vencimento), r.grupo, r.cota, r.cliente, r.documento, r.numero_parcela, quemPaga(r),
        Number(r.valor_parcela).toFixed(2).replace('.', ','), r.status, situacaoLabel(r), r.linha_digitavel, r.codigo_barras,
        r.valor_boleto?.toFixed(2).replace('.', ',') ?? '', r.nosso_numero, r.storage_path ? 'sim' : 'não', r.pagador_nome, observacao(r)])], nome);
  };

  const acoes = (r: BoletoMesRow) => (
    <div className="flex items-center gap-1">
      <Button size="sm" variant="outline" disabled={!r.linha_digitavel} onClick={() => copiar(r.linha_digitavel)}><Copy className="h-3.5 w-3.5 sm:mr-1" /><span className="hidden sm:inline">Copiar</span></Button>
      <Button size="sm" variant="outline" disabled={!r.storage_path} onClick={() => abrirPdf(r.storage_path)}><FileText className="h-3.5 w-3.5 sm:mr-1" /><span className="hidden sm:inline">PDF</span></Button>
    </div>
  );
  const linhasBoleto = (r: BoletoMesRow) => r.boleto_id ? rows.filter(x => x.boleto_id === r.boleto_id) : [r];
  const pagamentoCell = (r: BoletoMesRow) => {
    const sit = situacaoPagamentoBoleto(r, hoje);
    if (sit !== 'pago') return <Badge variant={sit === 'vencido' ? 'destructive' : 'outline'} className="whitespace-nowrap">{sit === 'vencido' ? 'Vencido' : 'Pendente'}</Badge>;
    return <TooltipProvider><Tooltip><TooltipTrigger asChild>
      <Badge className="whitespace-nowrap bg-green-600 hover:bg-green-600 text-white">Pago em {r.data_pagamento ? format(parseISO(r.data_pagamento), 'dd/MM') : '—'}</Badge>
    </TooltipTrigger><TooltipContent>Confirmado por: {r.pagamento_confirmado_por_nome ?? '—'} · Fonte: {r.pagamento_fonte ?? '—'}</TooltipContent></Tooltip></TooltipProvider>;
  };
  const pagamentoAcoes = (r: BoletoMesRow, grupo?: BoletoMesRow[]) => {
    const alvo = grupo ?? linhasBoleto(r);
    const pend = alvo.filter(x => x.status !== 'pago');
    const mcf = alvo.every(x => x.tipo === 'empresa');
    return <div className="flex flex-col gap-1">
      {pend.length > 0 && <Button size="sm" variant="outline" className="whitespace-nowrap" onClick={() => abrirConfirmar(alvo)}><CheckCircle2 className="h-3.5 w-3.5 sm:mr-1" /><span className="hidden sm:inline">{mcf ? 'Confirmar pagamento MCF' : 'Confirmar pagamento'}</span></Button>}
      {gestor && !grupo && r.status === 'pago' && <Button size="sm" variant="ghost" className="whitespace-nowrap" onClick={() => setDesfazer(r)}><Undo2 className="h-3.5 w-3.5 sm:mr-1" /><span className="hidden sm:inline">Desfazer pagamento</span></Button>}
    </div>;
  };
  const situacaoBadge = (r: BoletoMesRow) => <Badge variant={r.situacao === 'sem_boleto' ? 'outline' : r.situacao === 'agrupado' ? 'default' : 'secondary'} className="whitespace-nowrap">{situacaoLabel(r)}</Badge>;
  const obsCell = (r: BoletoMesRow) => (
    <div className="flex flex-col gap-1 text-xs">
      {mcfPaga(r) && <Badge variant="destructive" className="w-fit whitespace-nowrap">MCF paga — não enviar ao cliente</Badge>}
      {r.tem_individual_antigo && <span className="flex items-center gap-1 text-amber-600 whitespace-nowrap"><AlertTriangle className="h-3 w-3" />Mandar só o agrupado</span>}
      {r.boleto_id && r.valor_boleto != null && Math.abs(r.valor_boleto - r.valor_parcela) > 0.009 && <span className="text-muted-foreground whitespace-nowrap">Boleto: {brl(r.valor_boleto)}</span>}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1"><Label>Vencimento</Label>
          <div className="flex items-center gap-2">
            <CampoData label="De" value={de} max={ate} onChange={v => setPeriodo(v, ate)} />
            <span className="text-xs text-muted-foreground">até</span>
            <CampoData label="Até" value={ate} min={de} onChange={v => setPeriodo(de, v)} />
          </div>
          <div className="flex flex-wrap gap-1">{atalhos.map(([t, f]) => <Button key={t} size="sm" variant="ghost" className="h-6 px-2 text-xs"
            onClick={() => { const [d, a] = f(); setPeriodo(format(d, 'yyyy-MM-dd'), format(a, 'yyyy-MM-dd')); }}>{t}</Button>)}</div>
          {!periodoOk && <p className="text-xs text-destructive">"De" deve ser anterior ou igual a "Até".</p>}
        </div>
        <div className="space-y-1"><Label>Situação</Label>
          <Select value={situacao} onValueChange={setSituacao}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="agrupado">Agrupado</SelectItem><SelectItem value="individual">Individual</SelectItem><SelectItem value="sem_boleto">Sem boleto</SelectItem><SelectItem value="sem_pdf">Sem PDF</SelectItem></SelectContent></Select></div>
        <div className="space-y-1"><Label>Quem paga</Label>
          <Select value={pagador} onValueChange={setPagador}><SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="cliente">Cliente</SelectItem><SelectItem value="empresa">MCF</SelectItem></SelectContent></Select></div>
        <div className="space-y-1"><Label>Pagamento</Label>
          <Select value={filtroPag} onValueChange={setFiltroPag}><SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="pagos">Pagos</SelectItem><SelectItem value="pendentes">Pendentes</SelectItem></SelectContent></Select></div>
        <div className="space-y-1 min-w-[200px] flex-1"><Label>Busca</Label><Input placeholder="Nome, CPF, grupo ou cota" value={busca} onChange={e => setBusca(e.target.value)} /></div>
        <div className="flex items-center gap-2 pb-2"><Switch id="agrupar-boleto" checked={agrupar} onCheckedChange={setAgrupar} /><Label htmlFor="agrupar-boleto">Agrupar por boleto</Label></div>
        <Button variant="outline" onClick={exportar} disabled={!filtradas.length}><Download className="h-4 w-4 mr-1" />Exportar CSV</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-8">
        {[[periodoOk ? `Parcelas · ${fmtDM(de)} a ${fmtDM(ate)}` : 'Parcelas', String(kpi.total)], ['Valor cliente', brl(kpi.cliente)], ['Valor MCF', brl(kpi.mcf)], ['Com boleto', String(kpi.com)], ['Sem boleto', String(kpi.sem)], ['Com PDF', String(kpi.pdf)], ['Pagos', `${kpi.pagosN} · ${brl(kpi.pagosV)}`], ['A pagar', `${kpi.abertoN} · ${brl(kpi.abertoV)}`]].map(([t, v]) => (
          <Card key={t}><CardContent className="p-3"><p className="text-xs text-muted-foreground">{t}</p><p className="text-lg font-semibold">{v}</p></CardContent></Card>))}
      </div>

      {error ? <p className="text-sm text-destructive">Não foi possível carregar os boletos.</p>
      : isLoading || carregandoDatas ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div>
      : <div className="overflow-x-auto rounded-md border"><Table cartoes className="min-w-[1000px]">
        {agrupar ? <>
          <TableHeader><TableRow><TableHead>Vencimento</TableHead><TableHead>Pagador</TableHead><TableHead>Cotas incluídas</TableHead><TableHead>Valor total</TableHead><TableHead>Situação</TableHead><TableHead>Pagamento</TableHead><TableHead>Linha digitável</TableHead><TableHead>Ações</TableHead><TableHead>Observação</TableHead></TableRow></TableHeader>
          <TableBody>{grupos.map(g => { const r = g[0]; return <TableRow key={r.boleto_id ?? r.installment_id}>
            <TableCell className="whitespace-nowrap">{fmtDM(r.data_vencimento)}</TableCell>
            <TableCell className="font-medium">{r.pagador_nome ?? r.cliente}</TableCell>
            <TableCell className="text-xs">{g.map(x => `${x.grupo}/${x.cota} p${x.numero_parcela}`).join(', ')}</TableCell>
            <TableCell className="whitespace-nowrap">{brl(g.reduce((s, x) => s + Number(x.valor_parcela), 0))}{r.valor_boleto != null && <div className="text-xs text-muted-foreground">Boleto: {brl(r.valor_boleto)}</div>}</TableCell>
            <TableCell>{situacaoBadge(r)}</TableCell>
            <TableCell>{(() => { const pg = g.filter(x => x.status === 'pago').length; return pg === g.length ? pagamentoCell(r) : pg ? <Badge variant="secondary" className="whitespace-nowrap">{pg}/{g.length} pagas</Badge> : pagamentoCell(r); })()}</TableCell>
            <TableCell className="font-mono text-xs select-all">{r.linha_digitavel ?? '—'}</TableCell>
            <TableCell><div className="flex flex-col gap-1">{acoes(r)}{pagamentoAcoes(r, r.boleto_id ? linhasBoleto(r) : g)}</div></TableCell><TableCell>{obsCell({ ...r, tem_individual_antigo: g.some(x => x.tem_individual_antigo) })}</TableCell>
          </TableRow>; })}</TableBody>
        </> : <>
          <TableHeader><TableRow><TableHead>Vencimento</TableHead><TableHead>Cliente</TableHead><TableHead>Grupo/Cota</TableHead><TableHead>Parcela</TableHead><TableHead>Quem paga</TableHead><TableHead>Valor</TableHead><TableHead>Situação</TableHead><TableHead>Pagamento</TableHead><TableHead>Linha digitável</TableHead><TableHead>Ações</TableHead><TableHead>Observação</TableHead></TableRow></TableHeader>
          <TableBody>{filtradas.map(r => <TableRow key={r.installment_id}>
            <TableCell className="whitespace-nowrap">{fmtDM(r.data_vencimento)}</TableCell>
            <TableCell><div className="font-medium">{r.cliente ?? '—'}</div><div className="text-xs text-muted-foreground">{r.documento}</div></TableCell>
            <TableCell className="whitespace-nowrap">{r.grupo}/{r.cota}</TableCell>
            <TableCell>{r.numero_parcela}<div className="text-xs text-muted-foreground">{r.status}</div></TableCell>
            <TableCell>{quemPaga(r)}</TableCell>
            <TableCell className="whitespace-nowrap">{brl(r.valor_parcela)}</TableCell>
            <TableCell>{situacaoBadge(r)}</TableCell>
            <TableCell>{pagamentoCell(r)}</TableCell>
            <TableCell className="font-mono text-xs select-all">{r.linha_digitavel ?? '—'}</TableCell>
            <TableCell><div className="flex flex-col gap-1">{acoes(r)}{pagamentoAcoes(r)}</div></TableCell><TableCell>{obsCell(r)}</TableCell>
          </TableRow>)}</TableBody>
        </>}
      </Table>{!filtradas.length && <p className="p-6 text-center text-sm text-muted-foreground">Nenhuma parcela para os filtros.</p>}</div>}

      <Dialog open={!!confirmar} onOpenChange={o => { if (!o && !confirmarMut.isPending) setConfirmar(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto max-w-lg"
          onPointerDownOutside={e => { if (cliqueEmCalendario(e)) e.preventDefault(); }}
          onInteractOutside={e => { if (cliqueEmCalendario(e)) e.preventDefault(); }}>{confirmar && (() => {
          const pend = confirmar.filter(x => x.status !== 'pago');
          const total = pend.reduce((s, x) => s + Number(x.valor_parcela), 0);
          return <>
            <DialogHeader><DialogTitle>Confirmar pagamento</DialogTitle>
              <DialogDescription>{confirmar[0].boleto_id ? 'Serão baixadas todas as parcelas ainda não pagas deste boleto.' : 'Sem boleto: será baixada só esta parcela.'}</DialogDescription></DialogHeader>
            <div className="space-y-1"><Label>Data do pagamento</Label>
              <CampoData label="Data do pagamento" value={dataPag} max={hojeSaoPaulo()} onChange={setDataPag} placeholder={vencidas.length > 0 ? 'Informe a data em que o cliente pagou' : '—'} />
              {vencidas.length > 0 && !dataPag && <p role="status" className="text-xs text-destructive">Informe a data em que o cliente pagou para confirmar o pagamento.</p>}
              {dataPag > hojeSaoPaulo() && <p role="alert" className="text-xs text-destructive">A data do pagamento não pode ser no futuro.</p>}</div>
            <div className="max-h-60 overflow-y-auto rounded border text-sm">
              {confirmar.map(x => <div key={x.installment_id} className="flex justify-between gap-2 border-b px-3 py-1.5 last:border-0">
                <span>{x.grupo}/{x.cota} · p{x.numero_parcela} · {quemPaga(x)}</span>
                <span className="whitespace-nowrap">{brl(x.valor_parcela)}{x.status === 'pago' && <span className="ml-1 text-xs text-muted-foreground">(já paga)</span>}</span></div>)}
              <div className="flex justify-between px-3 py-1.5 font-semibold"><span>Total a baixar</span><span>{brl(total)}</span></div>
            </div>
            <p className="text-sm font-medium">Confirmar pagamento de {brl(total)} ({pend.length} parcela{pend.length === 1 ? '' : 's'}) em {dataPag ? format(parseISO(dataPag), 'dd/MM') : '—'}?</p>
            {vencidas.length > 0 && <NegociacaoCobrancaCampos value={negociacao} onChange={setNegociacao} disabled={confirmarMut.isPending} />}
            <DialogFooter><Button variant="outline" disabled={confirmarMut.isPending} onClick={() => setConfirmar(null)}>Cancelar</Button>
              <Button disabled={!dataPagamentoValida(dataPag) || !pend.length || confirmarMut.isPending || (vencidas.length > 0 && !validacaoNegociacao.success)}
                onClick={() => confirmarMut.mutate({ ids: pend.map(x => x.installment_id), data: dataPag, parcelas: vencidas, negociacao: vencidas.length && validacaoNegociacao.success ? validacaoNegociacao.data : undefined })}>
                {confirmarMut.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Confirmar</Button></DialogFooter>
          </>; })()}</DialogContent>
      </Dialog>
      <AlertDialog open={!!desfazer} onOpenChange={o => !o && setDesfazer(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Desfazer pagamento?</AlertDialogTitle>
          <AlertDialogDescription>{desfazer && `A parcela ${desfazer.numero_parcela} da cota ${desfazer.grupo}/${desfazer.cota} (${brl(desfazer.valor_parcela)}) volta para pendente e os dados de confirmação são apagados.`}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={desfazerMut.isPending} onClick={e => { e.preventDefault(); desfazer && desfazerMut.mutate(desfazer.installment_id); }}>Desfazer</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
