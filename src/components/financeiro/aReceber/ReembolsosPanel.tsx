import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Undo2, CheckCircle2, Clock, XCircle, ShieldAlert, ShieldCheck, HelpCircle, Download, Filter, Siren, Hourglass } from 'lucide-react';
import { loadXLSX, downloadWorkbook } from '@/lib/lazyExport';
import { toast } from 'sonner';
import { useArTitulos } from '@/hooks/useAReceber';
import {
  useArReembolsos,
  useCriarReembolso,
  useMarcarReembolsoPago,
  useCancelarReembolso,
} from '@/hooks/useArReembolsos';
import type { ArReembolsoWithTitulo } from '@/hooks/useArReembolsos';
import { useProtocolosSC } from '@/hooks/useSalaCriseReembolso';
import { EditarReembolsoDialog } from './EditarReembolsoDialog';
import { ExcluirReembolsoDialog } from './ExcluirReembolsoDialog';
import { AprovarReembolsoDialog, RecusarReembolsoDialog } from './AprovacaoReembolsoDialogs';
import { pedidosPrimeiro, reembolsoLancado, totaisReembolsos } from '@/lib/arReembolsoTotais';
import { AR_REEMBOLSO_STATUS_LABEL, type ArReembolsoStatus } from '@/types/aReceber';
import { ticketNumber } from '@/lib/arTicketNumber';
import { getRefundWindow } from '@/lib/refundWindow';

const brl = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const fmtDay = (d: Date) => format(d, 'dd/MM/yyyy', { locale: ptBR });

/** Chip compacto com o prazo limite de reembolso (180d cartão / 90d PIX) */
function PrazoReembolsoBadge({
  saleDate,
  paymentMethod,
  referenceDate,
}: {
  saleDate?: string | null;
  paymentMethod?: string | null;
  referenceDate?: string | null;
}) {
  const w = getRefundWindow(saleDate, paymentMethod, referenceDate);
  if (w.allowed === null) {
    return (
      <Badge variant="outline" className="bg-muted text-muted-foreground">
        <HelpCircle className="w-3 h-3 mr-1" />
        Sem data de venda
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={
        w.allowed
          ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
          : 'bg-rose-500/15 text-rose-600 border-rose-500/30'
      }
    >
      {w.allowed ? <ShieldCheck className="w-3 h-3 mr-1" /> : <ShieldAlert className="w-3 h-3 mr-1" />}
      {w.allowed ? `${w.daysLeft}d restantes` : `Expirado há ${Math.abs(w.daysLeft!)}d`}
    </Badge>
  );
}

/** Bloco detalhado exibido no formulário de novo reembolso */
function PrazoReembolsoInfo({
  saleDate,
  paymentMethod,
  referenceDate,
}: {
  saleDate?: string | null;
  paymentMethod?: string | null;
  referenceDate?: string | null;
}) {
  const w = getRefundWindow(saleDate, paymentMethod, referenceDate);
  const tone =
    w.allowed === null
      ? 'border-border bg-muted/40'
      : w.allowed
        ? 'border-emerald-500/40 bg-emerald-500/10'
        : 'border-rose-500/40 bg-rose-500/10';
  return (
    <div className={`rounded-md border p-3 text-xs space-y-1 ${tone}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm">Tempo limite de reembolso</span>
        <PrazoReembolsoBadge
          saleDate={saleDate}
          paymentMethod={paymentMethod}
          referenceDate={referenceDate}
        />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <div>
          <div className="text-muted-foreground">Meio de pagamento</div>
          <div className="font-medium">{w.methodLabel}</div>
        </div>
        <div>
          <div className="text-muted-foreground">Prazo</div>
          <div className="font-medium">{w.limitDays} dias</div>
        </div>
        <div>
          <div className="text-muted-foreground">Data da venda</div>
          <div className="font-medium">
            {saleDate ? fmtDay(new Date(String(saleDate).slice(0, 10) + 'T00:00:00')) : '—'}
          </div>
        </div>
        <div>
          <div className="text-muted-foreground">Limite para reembolsar</div>
          <div className="font-medium">{w.deadline ? fmtDay(w.deadline) : '—'}</div>
        </div>
      </div>
      <p className="text-muted-foreground pt-1">
        Regra: 180 dias para cartão de crédito e 90 dias para PIX, contados da data da venda.
        {w.allowed === false && ' Prazo expirado — o estorno pelo gateway pode ser recusado.'}
        {w.allowed === null && ' Sem data de venda no título não é possível calcular o prazo.'}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: ArReembolsoStatus }) {
  const cfg: Record<ArReembolsoStatus, { className: string; Icon: any }> = {
    solicitado: { className: 'bg-sky-500/15 text-sky-600 border-sky-500/30', Icon: Hourglass },
    pendente: { className: 'bg-amber-500/15 text-amber-600 border-amber-500/30', Icon: Clock },
    pago: { className: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30', Icon: CheckCircle2 },
    cancelado: { className: 'bg-muted text-muted-foreground', Icon: XCircle },
  };
  const c = cfg[status];
  const I = c.Icon;
  return (
    <Badge variant="outline" className={c.className}>
      <I className="w-3 h-3 mr-1" />
      {AR_REEMBOLSO_STATUS_LABEL[status]}
    </Badge>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ReembolsosPanel({ open, onOpenChange }: Props) {
  const [tab, setTab] = useState<'novo' | 'lista'>('novo');

  // ============ NOVO REEMBOLSO ============
  const [search, setSearch] = useState('');
  // filtro de situação do prazo na aba "Novo reembolso"
  const [filtroPrazoTit, setFiltroPrazoTit] = useState<'todos' | 'dentro' | 'expirado' | 'sem_data'>('todos');
  const { data: titulos, isLoading: loadingTit } = useArTitulos({
    search: search.trim() || undefined,
  });
  const [selectedTituloId, setSelectedTituloId] = useState<string | null>(null);
  const selectedTitulo = useMemo(
    () => (titulos || []).find((t) => t.id === selectedTituloId) || null,
    [titulos, selectedTituloId],
  );

  // Títulos filtrados pela situação do prazo (180d cartão / 90d PIX)
  const titulosFiltrados = useMemo(() => {
    const base = (titulos || []).slice(0, 80);
    if (filtroPrazoTit === 'todos') return base;
    return base.filter((t) => {
      const w = getRefundWindow(t.sale_date, t.payment_method);
      if (filtroPrazoTit === 'sem_data') return w.allowed === null;
      if (filtroPrazoTit === 'dentro') return w.allowed === true;
      if (filtroPrazoTit === 'expirado') return w.allowed === false;
      return true;
    });
  }, [titulos, filtroPrazoTit]);

  // Totais dos títulos (quitados / em aberto) sobre a lista filtrada
  const totaisTitulos = useMemo(() => {
    const acc = { quitadoValor: 0, quitadoQtd: 0, abertoValor: 0, abertoQtd: 0, totalQtd: 0 };
    titulosFiltrados.forEach((t) => {
      const v = Number(t.valor_total || 0);
      acc.totalQtd += 1;
      if (t.status === 'quitado') {
        acc.quitadoValor += v;
        acc.quitadoQtd += 1;
      } else if (t.status === 'aberto') {
        acc.abertoValor += v;
        acc.abertoQtd += 1;
      }
    });
    return acc;
  }, [titulosFiltrados]);

  const [valor, setValor] = useState<string>('');
  const [motivo, setMotivo] = useState<string>('');
  const [dataPedido, setDataPedido] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [dataPrevista, setDataPrevista] = useState<string>('');

  const criar = useCriarReembolso();

  const handleSelect = (id: string) => {
    setSelectedTituloId(id);
    const t = (titulos || []).find((x) => x.id === id);
    if (t) setValor(String(Number(t.valor_total || 0).toFixed(2)));
  };

  const handleCriar = async () => {
    if (!selectedTitulo) return;
    const v = Number(valor);
    if (!Number.isFinite(v) || v <= 0) {
      toast.error('Informe um valor de reembolso válido.');
      return;
    }
    if (!dataPedido) {
      toast.error('Informe a data do pedido.');
      return;
    }
    try {
      await criar.mutateAsync({
        titulo_id: selectedTitulo.id,
        valor: v,
        motivo: motivo.trim() || undefined,
        data_pedido: dataPedido,
        data_prevista_pagamento: dataPrevista || null,
      });
      toast.success('Reembolso criado. Pagamentos do título foram estornados.');
      setSelectedTituloId(null);
      setValor('');
      setMotivo('');
      setDataPrevista('');
      setSearch('');
      setTab('lista');
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao criar reembolso.');
    }
  };

  // ============ LISTA ============
  const { data: reembolsos, isLoading: loadingList } = useArReembolsos();
  const marcarPago = useMarcarReembolsoPago();
  const cancelar = useCancelarReembolso();

  const [pagoDialog, setPagoDialog] = useState<{ id: string; valor: number } | null>(null);
  const [dataEfetiva, setDataEfetiva] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [editando, setEditando] = useState<ArReembolsoWithTitulo | null>(null);
  const [excluindo, setExcluindo] = useState<ArReembolsoWithTitulo | null>(null);
  // pedidos vindos da Sala de crise: aprovar (faz a baixa) ou recusar (com motivo)
  const [aprovando, setAprovando] = useState<ArReembolsoWithTitulo | null>(null);
  const [recusando, setRecusando] = useState<ArReembolsoWithTitulo | null>(null);
  const [listSearch, setListSearch] = useState('');
  // filtros por status do reembolso e por situação do prazo
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'solicitado' | 'pendente' | 'pago' | 'cancelado'>('todos');
  const [filtroPrazo, setFiltroPrazo] = useState<'todos' | 'dentro' | 'expirado' | 'sem_data'>('todos');
  // só os reembolsos ligados a um caso da Sala de crise
  const [filtroSC, setFiltroSC] = useState<'todos' | 'vinculados'>('todos');
  const idsSC = useMemo(() => Array.from(new Set((reembolsos || []).map((r) => r.sala_crise_caso_id).filter((x): x is string => !!x))), [reembolsos]);
  const { data: protocolosSC } = useProtocolosSC(idsSC);
  const [prazoDe, setPrazoDe] = useState('');
  const [prazoAte, setPrazoAte] = useState('');
  const [pedidoDe, setPedidoDe] = useState('');
  const [pedidoAte, setPedidoAte] = useState('');
  const [previstaDe, setPrevistaDe] = useState('');
  const [previstaAte, setPrevistaAte] = useState('');
  const [pagoDe, setPagoDe] = useState('');
  const [pagoAte, setPagoAte] = useState('');

  const limparFiltrosData = () => {
    setPrazoDe(''); setPrazoAte('');
    setPedidoDe(''); setPedidoAte('');
    setPrevistaDe(''); setPrevistaAte('');
    setPagoDe(''); setPagoAte('');
    setFiltroStatus('todos');
    setFiltroPrazo('todos');
    setFiltroSC('todos');
  };

  const temFiltroData = !!(prazoDe || prazoAte || pedidoDe || pedidoAte || previstaDe || previstaAte || pagoDe || pagoAte || filtroStatus !== 'todos' || filtroPrazo !== 'todos' || filtroSC !== 'todos');

  const reembolsosFiltrados = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    const inRange = (iso: string | null | undefined, de: string, ate: string) => {
      if (!de && !ate) return true;
      if (!iso) return false;
      const d = String(iso).slice(0, 10);
      if (de && d < de) return false;
      if (ate && d > ate) return false;
      return true;
    };
    return pedidosPrimeiro((reembolsos || []).filter((r) => {
      if (q) {
        const t = r.titulo;
        const match = [t?.customer_name, t?.customer_email, t?.customer_document, t?.product_code]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
        if (!match) return false;
      }
      if (!inRange(r.data_pedido, pedidoDe, pedidoAte)) return false;
      if (!inRange(r.data_prevista_pagamento, previstaDe, previstaAte)) return false;
      if (!inRange(r.data_pagamento, pagoDe, pagoAte)) return false;
      if (prazoDe || prazoAte) {
        const w = getRefundWindow(r.titulo?.sale_date, r.titulo?.payment_method);
        const deadlineIso = w.deadline ? format(w.deadline, 'yyyy-MM-dd') : null;
        if (!inRange(deadlineIso, prazoDe, prazoAte)) return false;
      }
      if (filtroSC === 'vinculados' && !r.sala_crise_caso_id) return false;
      // filtro por status do reembolso (a pagar / pago / cancelado)
      if (filtroStatus !== 'todos' && r.status !== filtroStatus) return false;
      // filtro por situação do prazo (dentro / expirado / sem data)
      if (filtroPrazo !== 'todos') {
        const w = getRefundWindow(r.titulo?.sale_date, r.titulo?.payment_method);
        if (filtroPrazo === 'sem_data' && w.allowed !== null) return false;
        if (filtroPrazo === 'dentro' && w.allowed !== true) return false;
        if (filtroPrazo === 'expirado' && w.allowed !== false) return false;
      }
      return true;
    }));
  }, [reembolsos, listSearch, prazoDe, prazoAte, pedidoDe, pedidoAte, previstaDe, previstaAte, pagoDe, pagoAte, filtroStatus, filtroPrazo, filtroSC]);

  // Totais dos cards (sobre a lista filtrada). Pedido aguardando aprovação não soma em nenhum deles.
  const totais = useMemo(() => totaisReembolsos(reembolsosFiltrados), [reembolsosFiltrados]);
  // Pedidos aguardando aprovação (lista inteira, sem filtros), para o destaque e o contador da aba.
  const aguardando = useMemo(() => totaisReembolsos(reembolsos || []), [reembolsos]);
  // Ao abrir com pedidos aguardando, já mostra a listagem, onde eles vêm primeiro.
  const temPedidos = aguardando.solicitadoQtd > 0;
  useEffect(() => { if (open && temPedidos) setTab('lista'); }, [open, temPedidos]);

  const [exportando, setExportando] = useState(false);

  const handleExportar = async () => {
    // Pedido aguardando aprovação ainda não é reembolso: fica fora do arquivo.
    const exportaveis = reembolsosFiltrados.filter(reembolsoLancado);
    if (exportaveis.length === 0) {
      toast.error(reembolsosFiltrados.length > 0 ? 'Pedidos aguardando aprovação não entram na exportação.' : 'Nada para exportar com o filtro atual.');
      return;
    }
    setExportando(true);
    try {
      const XLSX = await loadXLSX();
      const fmt = (d?: string | null) =>
        d ? format(new Date(String(d).slice(0, 10) + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR }) : '';
      const rows = exportaveis.map((r) => {
        // dias restantes calculados a partir de hoje (mesma regra do formulário)
        const w = getRefundWindow(r.titulo?.sale_date, r.titulo?.payment_method);

        return {
          'Nº Título': r.titulo?.id ? ticketNumber(r.titulo.id) : '',
          Cliente: r.titulo?.customer_name || '',
          'E-mail': r.titulo?.customer_email || '',
          Documento: r.titulo?.customer_document || '',
          Produto: r.titulo?.product_code || '',
          'Valor do reembolso': Number(r.valor || 0),
          Status: AR_REEMBOLSO_STATUS_LABEL[r.status],
          'Data do pedido': fmt(r.data_pedido),
          'Prev. pagamento': fmt(r.data_prevista_pagamento),
          'Pago em': fmt(r.data_pagamento),
          'Data da venda': fmt(r.titulo?.sale_date),
          'Meio de pagamento': w.methodLabel,
          'Prazo (dias)': w.limitDays ?? '',
          'Limite para reembolsar': w.deadline ? fmtDay(w.deadline) : '',
          'Prazo situação':
            w.allowed === null
              ? 'Sem data de venda'
              : w.allowed
                ? `${w.daysLeft}d restantes`
                : `Expirado há ${Math.abs(w.daysLeft!)}d`,
          Motivo: r.motivo || '',
          'Sala de crise': r.sala_crise_caso_id ? protocolosSC?.get(r.sala_crise_caso_id) || 'Vinculado' : '',
        };
      });
      rows.push({} as any);
      rows.push({
        Cliente: 'TOTAIS',
        Status: `A reembolsar: ${totais.pendenteQtd} | Reembolsados: ${totais.pagoQtd} | Cancelados: ${totais.canceladoQtd}`,
        'Valor do reembolso': totais.pendenteValor + totais.pagoValor,
      } as any);

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Reembolsos');
      await downloadWorkbook(XLSX, wb, `reembolsos-${format(new Date(), 'yyyy-MM-dd-HHmm')}.xlsx`);
      toast.success('Arquivo gerado. Verifique os downloads do navegador.');
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao exportar.');
    } finally {
      setExportando(false);
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mcf-area-neutra !flex max-w-[98vw] w-[98vw] h-[96dvh] max-h-[96dvh] flex-col gap-2 overflow-hidden p-3 sm:p-4">
        <DialogHeader className="shrink-0 space-y-1">
          <DialogTitle className="flex items-center gap-2">
            <Undo2 className="w-5 h-5 text-rose-600" />
            Reembolsos — baixa sem numerário
          </DialogTitle>
          <DialogDescription>
            Selecione um título para criar o reembolso. Ao confirmar, os pagamentos já lançados desse
            título são estornados e o título passa a constar como <b>Reembolsado</b>. Depois, marque
            o reembolso como pago quando o valor for efetivamente devolvido.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as any)}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <TabsList className="shrink-0">
            <TabsTrigger value="novo">Novo reembolso</TabsTrigger>
            <TabsTrigger value="lista">
              Reembolsos ({(reembolsos || []).filter(reembolsoLancado).length})
              {aguardando.solicitadoQtd > 0 && <Badge variant="outline" className="ml-2 border-sky-500/40 bg-sky-500/15 text-sky-600">{aguardando.solicitadoQtd} aguardando aprovação</Badge>}
            </TabsTrigger>
          </TabsList>

          {/* NOVO */}
          <TabsContent value="novo" className="mt-2 hidden min-h-0 flex-1 flex-col gap-2 overflow-hidden data-[state=active]:flex">
            {/* Cards de totais — quitados e em aberto */}
            <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3">
              <Card className="border-emerald-500/40 bg-emerald-500/5">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" /> Quitados
                  </div>
                  <div className="mt-0.5 text-xl font-bold">{brl(totaisTitulos.quitadoValor)}</div>
                  <div className="text-xs text-muted-foreground">{totaisTitulos.quitadoQtd} título(s)</div>
                </CardContent>
              </Card>
              <Card className="border-amber-500/40 bg-amber-500/5">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-amber-600">
                    <Clock className="w-4 h-4" /> Em aberto
                  </div>
                  <div className="mt-0.5 text-xl font-bold">{brl(totaisTitulos.abertoValor)}</div>
                  <div className="text-xs text-muted-foreground">{totaisTitulos.abertoQtd} título(s)</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <Undo2 className="w-4 h-4" /> Total exibido
                  </div>
                  <div className="mt-0.5 text-xl font-bold">{brl(totaisTitulos.quitadoValor + totaisTitulos.abertoValor)}</div>
                  <div className="text-xs text-muted-foreground">{totaisTitulos.totalQtd} título(s)</div>
                </CardContent>
              </Card>
            </div>

            {/* Busca + filtro de prazo */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por cliente, e-mail ou CPF…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Select value={filtroPrazoTit} onValueChange={(v) => setFiltroPrazoTit(v as any)}>
                <SelectTrigger className="w-[180px] h-9 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="Prazo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os prazos</SelectItem>
                  <SelectItem value="dentro">Dentro do prazo</SelectItem>
                  <SelectItem value="expirado">Expirados</SelectItem>
                  <SelectItem value="sem_data">Sem data de venda</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Tabela ocupando todo o espaço restante */}
            {/* Grid de títulos ocupando todo o espaço restante, com scroll vertical e lateral */}
            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <CardContent className="min-h-0 flex-1 overflow-auto p-0">
                {loadingTit ? (
                  <div className="text-center text-sm text-muted-foreground py-6">Carregando…</div>
                ) : (titulos || []).length === 0 ? (
                  <div className="text-center text-sm text-muted-foreground py-6">
                    Nenhum título encontrado.
                  </div>
                ) : (
                  <div className="min-w-[760px]">
                    <Table cartoes>
                      <TableHeader className="sticky top-0 z-10 bg-background">
                        <TableRow>
                          <TableHead className="w-[50px]"></TableHead>
                          <TableHead>Nº</TableHead>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Produto</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                          <TableHead>Prazo</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {titulosFiltrados.map((t) => (
                          <TableRow
                            key={t.id}
                            className={`cursor-pointer hover:bg-muted/40 ${
                              selectedTituloId === t.id ? 'bg-rose-500/10' : ''
                            }`}
                            onClick={() => handleSelect(t.id)}
                          >
                            <TableCell>
                              <input
                                type="radio"
                                checked={selectedTituloId === t.id}
                                onChange={() => handleSelect(t.id)}
                              />
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {ticketNumber(t.id)}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-sm">{t.customer_name}</div>
                              <div className="text-xs text-muted-foreground">
                                {t.customer_email || t.customer_document || '—'}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs">{t.product_code}</TableCell>
                            <TableCell className="text-right text-sm">
                              {brl(Number(t.valor_total || 0))}
                            </TableCell>
                            <TableCell className="text-xs">
                              <PrazoReembolsoBadge
                                saleDate={t.sale_date}
                                paymentMethod={t.payment_method}
                              />
                            </TableCell>
                            <TableCell className="text-xs">{t.status}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* LISTA */}
          <TabsContent value="lista" className="mt-2 hidden min-h-0 flex-1 flex-col gap-2 overflow-hidden data-[state=active]:flex">
            <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3">
              <Card className="border-amber-500/40 bg-amber-500/5">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-amber-600">
                    <Clock className="w-4 h-4" /> A reembolsar
                  </div>
                  <div className="mt-0.5 text-xl font-bold">{brl(totais.pendenteValor)}</div>
                  <div className="text-xs text-muted-foreground">{totais.pendenteQtd} pendente(s)</div>
                </CardContent>
              </Card>
              <Card className="border-emerald-500/40 bg-emerald-500/5">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" /> Reembolsados
                  </div>
                  <div className="mt-0.5 text-xl font-bold">{brl(totais.pagoValor)}</div>
                  <div className="text-xs text-muted-foreground">{totais.pagoQtd} pago(s)</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <XCircle className="w-4 h-4" /> Cancelados
                  </div>
                  <div className="mt-0.5 text-xl font-bold">{brl(totais.canceladoValor)}</div>
                  <div className="text-xs text-muted-foreground">{totais.canceladoQtd} cancelado(s)</div>
                </CardContent>
              </Card>
            </div>
            {aguardando.solicitadoQtd > 0 && (
              <button type="button" onClick={() => setFiltroStatus(filtroStatus === 'solicitado' ? 'todos' : 'solicitado')}
                className="flex w-full shrink-0 flex-wrap items-center gap-2 rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-left text-sm text-sky-700 dark:text-sky-300">
                <Hourglass className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 break-words">
                  <b>{aguardando.solicitadoQtd} pedido(s) da Sala de crise aguardando aprovação</b> — {brl(aguardando.solicitadoValor)}. Ainda não são reembolsos: não entram nos totais nem na exportação.
                </span>
                <span className="underline">{filtroStatus === 'solicitado' ? 'Ver todos' : 'Ver só os pedidos'}</span>
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative max-w-md flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Filtrar por nome do contato, e-mail, CPF ou produto…"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Select value={filtroStatus} onValueChange={(v) => setFiltroStatus(v as any)}>
                <SelectTrigger className="w-[150px] h-9 text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os status</SelectItem>
                  <SelectItem value="solicitado">Aguardando aprovação</SelectItem>
                  <SelectItem value="pendente">A pagar</SelectItem>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filtroPrazo} onValueChange={(v) => setFiltroPrazo(v as any)}>
                <SelectTrigger className="w-[170px] h-9 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="Prazo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os prazos</SelectItem>
                  <SelectItem value="dentro">Dentro do prazo</SelectItem>
                  <SelectItem value="expirado">Expirados</SelectItem>
                  <SelectItem value="sem_data">Sem data de venda</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filtroSC} onValueChange={(v) => setFiltroSC(v as any)}>
                <SelectTrigger className="w-[230px] h-9 text-xs">
                  <Siren className="w-3.5 h-3.5 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="Sala de crise" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os reembolsos</SelectItem>
                  <SelectItem value="vinculados">Vinculados à Sala de crise</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={handleExportar} disabled={exportando}>
                <Download className="w-4 h-4 mr-2" />
                {exportando ? 'Exportando…' : 'Exportar Excel'}
              </Button>
            </div>
            <div className="grid shrink-0 grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-md border p-2 space-y-1">
                <Label className="text-xs text-muted-foreground">Prazo limite</Label>
                <div className="flex items-center gap-2">
                  <Input type="date" value={prazoDe} onChange={(e) => setPrazoDe(e.target.value)} className="h-8 text-xs" />
                  <span className="text-xs text-muted-foreground">até</span>
                  <Input type="date" value={prazoAte} onChange={(e) => setPrazoAte(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
              <div className="rounded-md border p-2 space-y-1">
                <Label className="text-xs text-muted-foreground">Data de solicitação</Label>
                <div className="flex items-center gap-2">
                  <Input type="date" value={pedidoDe} onChange={(e) => setPedidoDe(e.target.value)} className="h-8 text-xs" />
                  <span className="text-xs text-muted-foreground">até</span>
                  <Input type="date" value={pedidoAte} onChange={(e) => setPedidoAte(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
              <div className="rounded-md border p-2 space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Data prevista</Label>
                  {temFiltroData && (
                    <button
                      type="button"
                      onClick={limparFiltrosData}
                      className="text-[11px] text-muted-foreground hover:text-foreground underline"
                    >
                      limpar datas
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Input type="date" value={previstaDe} onChange={(e) => setPrevistaDe(e.target.value)} className="h-8 text-xs" />
                  <span className="text-xs text-muted-foreground">até</span>
                  <Input type="date" value={previstaAte} onChange={(e) => setPrevistaAte(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
              <div className="rounded-md border p-2 space-y-1">
                <Label className="text-xs text-muted-foreground">Pago em</Label>
                <div className="flex items-center gap-2">
                  <Input type="date" value={pagoDe} onChange={(e) => setPagoDe(e.target.value)} className="h-8 text-xs" />
                  <span className="text-xs text-muted-foreground">até</span>
                  <Input type="date" value={pagoAte} onChange={(e) => setPagoAte(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </div>
            {/* Grid de reembolsos ocupando todo o espaço restante, com scroll vertical e lateral */}
            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <CardContent className="min-h-0 flex-1 overflow-auto p-0">
                {loadingList ? (
                  <div className="text-center text-sm text-muted-foreground py-6">Carregando…</div>
                ) : reembolsosFiltrados.length === 0 ? (
                  <div className="text-center text-sm text-muted-foreground py-6">
                    {listSearch || temFiltroData
                      ? 'Nenhum reembolso encontrado para esse filtro.'
                      : 'Nenhum reembolso registrado.'}
                  </div>
                ) : (
                  <div className="min-w-[1100px]">
                    <Table cartoes>
                      <TableHeader className="sticky top-0 z-10 bg-background">
                        <TableRow>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Produto</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                          <TableHead>Prazo limite</TableHead>
                          <TableHead>Pedido</TableHead>
                          <TableHead>Prev. pagamento</TableHead>
                          <TableHead>Pago em</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reembolsosFiltrados.map((r) => (
                          <TableRow key={r.id} className={r.status === 'solicitado' ? 'bg-sky-500/10 hover:bg-sky-500/15' : undefined}>
                            <TableCell>
                              <div className="font-medium text-sm">
                                {r.titulo?.customer_name || '—'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {r.titulo?.customer_email || r.titulo?.customer_document || '—'}
                              </div>
                              {r.sala_crise_caso_id && (
                                <Link to={`/sala-crise/caso/${r.sala_crise_caso_id}`} title="Abrir o caso na Sala de crise" className="mt-1 inline-flex">
                                  <Badge variant="outline" className="border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20">
                                    <Siren className="w-3 h-3 mr-1" />
                                    Sala de crise{protocolosSC?.get(r.sala_crise_caso_id) ? ` ${protocolosSC.get(r.sala_crise_caso_id)}` : ''}
                                  </Badge>
                                </Link>
                              )}
                            </TableCell>
                            <TableCell className="text-xs">{r.titulo?.product_code || '—'}</TableCell>
                            <TableCell className="text-right text-sm font-medium text-rose-600">
                              {brl(Number(r.valor || 0))}
                            </TableCell>
                            <TableCell className="text-xs">
                              <PrazoReembolsoBadge
                                saleDate={r.titulo?.sale_date}
                                paymentMethod={r.titulo?.payment_method}
                                /* prazo restante é sempre em relação a hoje, não à data do pedido */
                              />
                            </TableCell>
                            <TableCell className="text-xs">
                              {r.data_pedido
                                ? format(new Date(r.data_pedido + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })
                                : '—'}
                            </TableCell>
                            <TableCell className="text-xs">
                              {r.data_prevista_pagamento
                                ? format(new Date(r.data_prevista_pagamento + 'T00:00:00'), 'dd/MM/yyyy', {
                                    locale: ptBR,
                                  })
                                : '—'}
                            </TableCell>
                            <TableCell className="text-xs">
                              {r.data_pagamento
                                ? format(new Date(r.data_pagamento + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })
                                : '—'}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={r.status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                {r.status === 'solicitado' && (
                                  <>
                                    <Button size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => setAprovando(r)}>Aprovar</Button>
                                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setRecusando(r)}>Recusar</Button>
                                  </>
                                )}
                                {r.status !== 'cancelado' && r.status !== 'solicitado' && (
                                  <Button size="sm" variant="outline" onClick={() => setEditando(r)}>
                                    Editar
                                  </Button>
                                )}
                                {r.status === 'cancelado' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => setExcluindo(r)}
                                  >
                                    Excluir
                                  </Button>
                                )}
                                {r.status === 'pendente' && (
                                  <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setPagoDialog({ id: r.id, valor: Number(r.valor || 0) });
                                      setDataEfetiva(
                                        r.data_prevista_pagamento || format(new Date(), 'yyyy-MM-dd'),
                                      );
                                    }}
                                  >
                                    Marcar pago
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={async () => {
                                      if (!confirm('Cancelar este reembolso?')) return;
                                      try {
                                        await cancelar.mutateAsync({ id: r.id });
                                        toast.success('Reembolso cancelado.');
                                      } catch (e: any) {
                                        toast.error(e?.message || 'Erro ao cancelar reembolso.');
                                      }
                                    }}
                                  >
                                    Cancelar
                                  </Button>
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* FORMULÁRIO NOVO REEMBOLSO — abre como caixinha sobre a tabela */}
        <Dialog
          open={!!selectedTitulo}
          onOpenChange={(v) => {
            if (!v) {
              setSelectedTituloId(null);
              setValor('');
              setMotivo('');
            }
          }}
        >
          <DialogContent className="mcf-area-neutra sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Undo2 className="w-4 h-4 text-rose-600" />
                Novo reembolso
              </DialogTitle>
              <DialogDescription>
                Título {selectedTitulo ? ticketNumber(selectedTitulo.id) : ''} —{' '}
                <b>{selectedTitulo?.customer_name}</b>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              {selectedTitulo && (
                <PrazoReembolsoInfo
                  saleDate={selectedTitulo.sale_date}
                  paymentMethod={selectedTitulo.payment_method}
                  referenceDate={dataPedido}
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Valor do reembolso</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Data do pedido</Label>
                  <Input
                    type="date"
                    value={dataPedido}
                    onChange={(e) => setDataPedido(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Data prevista para pagamento</Label>
                  <Input
                    type="date"
                    value={dataPrevista}
                    onChange={(e) => setDataPrevista(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Motivo</Label>
                  <Textarea
                    rows={2}
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Descreva o motivo do reembolso"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedTituloId(null);
                  setValor('');
                  setMotivo('');
                }}
              >
                Cancelar
              </Button>
              <Button
                className="bg-rose-600 hover:bg-rose-700 text-white"
                disabled={criar.isPending}
                onClick={handleCriar}
              >
                {criar.isPending ? 'Criando…' : 'Criar reembolso'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <EditarReembolsoDialog
          reembolso={editando}
          onOpenChange={(v) => !v && setEditando(null)}
        />

        <ExcluirReembolsoDialog
          reembolso={excluindo}
          onOpenChange={(v) => !v && setExcluindo(null)}
        />

        <AprovarReembolsoDialog reembolso={aprovando} protocolo={aprovando?.sala_crise_caso_id ? protocolosSC?.get(aprovando.sala_crise_caso_id) : undefined} onClose={() => setAprovando(null)} />
        <RecusarReembolsoDialog reembolso={recusando} protocolo={recusando?.sala_crise_caso_id ? protocolosSC?.get(recusando.sala_crise_caso_id) : undefined} onClose={() => setRecusando(null)} />

        {/* MARCAR COMO PAGO */}
        <Dialog open={!!pagoDialog} onOpenChange={(v) => !v && setPagoDialog(null)}>
          <DialogContent className="mcf-area-neutra">
            <DialogHeader>
              <DialogTitle>Marcar reembolso como pago</DialogTitle>
              <DialogDescription>
                Valor: <b className="text-rose-600">{brl(pagoDialog?.valor || 0)}</b>. Informe a data
                em que o reembolso foi efetivamente pago ao cliente.
              </DialogDescription>
            </DialogHeader>
            <div>
              <Label>Data de pagamento</Label>
              <Input
                type="date"
                value={dataEfetiva}
                onChange={(e) => setDataEfetiva(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setPagoDialog(null)}>
                Cancelar
              </Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={marcarPago.isPending || !dataEfetiva}
                onClick={async () => {
                  if (!pagoDialog) return;
                  try {
                    await marcarPago.mutateAsync({
                      id: pagoDialog.id,
                      data_pagamento: dataEfetiva,
                    });
                    toast.success('Reembolso marcado como pago.');
                    setPagoDialog(null);
                  } catch (e: any) {
                    toast.error(e?.message || 'Erro ao marcar como pago.');
                  }
                }}
              >
                {marcarPago.isPending ? 'Salvando…' : 'Confirmar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}