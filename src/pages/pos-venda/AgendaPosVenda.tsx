import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, isSameDay, isSameMonth,
  startOfDay, startOfMonth, startOfWeek,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Video, ExternalLink, Loader2, RefreshCw, Columns3, Search, ArrowUpDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { horariosLivresPosVenda, horariosTravadosPosVenda, inicioSlotSP, type OcupacaoPosVenda } from '@/lib/posVendaDisponibilidade';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';
import { syncConvitePosVenda } from '@/lib/posVendaConvite';
import { useAuth } from '@/contexts/AuthContext';
import { EncaminharBuDialog } from '@/components/pos-venda/EncaminharBuDialog';
import { PALAVRAS_CONSORCIO } from '@/lib/posVendaConsorcioNota';
import { NovaReuniaoPosVendaDialog, usePosVendaGerentes, usePosVendaDisponibilidade, useAgora } from '@/components/pos-venda/NovaReuniaoPosVendaDialog';

// Agenda própria do Pós Venda — separada de closers/meeting_slots para não afetar métricas de outras BUs.
// Visual inspirado na Agenda R1, recriado aqui (sem reaproveitar componentes ligados a meeting_slots/closers).
const db = supabase as any;

type Reuniao = {
  id: string; deal_id: string; gerente_id: string; tipo: 'viabilidade_1' | 'viabilidade_2';
  inicio: string; duracao_min: number; link_reuniao: string | null; status: string; observacao: string | null;
  crm_deals?: { name: string | null } | null; profiles?: { full_name: string | null; email: string | null } | null;
};

type ViewMode = 'day' | 'week' | 'month';

const TIPO_LABEL = { viabilidade_1: 'Viabilidade 1', viabilidade_2: 'Viabilidade 2' } as const;
const STATUS_LABEL: Record<string, string> = { agendada: 'Agendada', realizada: 'Realizada', no_show: 'No-show', cancelada: 'Cancelada' };
const STATUS_CLASS: Record<string, string> = {
  agendada: 'bg-primary/15 text-primary border-primary/30',
  realizada: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  no_show: 'bg-destructive/15 text-destructive border-destructive/30',
  cancelada: 'bg-muted text-muted-foreground border-border line-through',
};
const BLOCO_CLASS: Record<string, string> = {
  agendada: 'border-l-primary bg-primary/10 hover:bg-primary/20',
  realizada: 'border-l-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20',
  no_show: 'border-l-destructive bg-destructive/10 hover:bg-destructive/20',
  cancelada: 'border-l-muted-foreground bg-muted/60 hover:bg-muted opacity-70',
};

const HORA_INICIO = 8;
const HORA_FIM = 20;
const GRADE_HORAS = Array.from({ length: (HORA_FIM - HORA_INICIO) * 2 }, (_, i) => `${String(HORA_INICIO + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const SLOT_PX = 40; // 30 min
const SLOTS = (HORA_FIM - HORA_INICIO) * 2;

const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const iniciais = (n?: string | null) => (n ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
const primeiroNome = (n?: string | null) => (n ?? '').split(/\s+/)[0] ?? '';

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-medium leading-4', STATUS_CLASS[status] ?? STATUS_CLASS.agendada)}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

/** Distribui reuniões sobrepostas em colunas lado a lado. */
function layoutDia(lista: Reuniao[]) {
  const ord = [...lista].sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio));
  const res: { r: Reuniao; col: number; cols: number }[] = [];
  let grupo: { r: Reuniao; col: number; fim: number }[] = [];
  let grupoFim = 0;
  const fechar = () => { const n = Math.max(1, ...grupo.map((g) => g.col + 1)); grupo.forEach((g) => res.push({ r: g.r, col: g.col, cols: n })); grupo = []; };
  for (const r of ord) {
    const ini = +new Date(r.inicio); const fim = ini + (r.duracao_min || 30) * 60000;
    if (grupo.length && ini >= grupoFim) fechar();
    const ocupadas = new Set(grupo.filter((g) => g.fim > ini).map((g) => g.col));
    let col = 0; while (ocupadas.has(col)) col++;
    grupo.push({ r, col, fim }); grupoFim = Math.max(grupoFim, fim);
  }
  if (grupo.length) fechar();
  return res;
}

function posicao(r: Reuniao) {
  const d = new Date(r.inicio);
  const min = (d.getHours() - HORA_INICIO) * 60 + d.getMinutes();
  const top = Math.max(0, (min / 30) * SLOT_PX);
  const altura = Math.max(SLOT_PX * 0.9, ((r.duracao_min || 30) / 30) * SLOT_PX - 2);
  return { top, altura: Math.min(altura, SLOTS * SLOT_PX - top) };
}

function BlocoReuniao({ r, style, onClick, mostrarGerente = true }: { r: Reuniao; style?: React.CSSProperties; onClick: () => void; mostrarGerente?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={style}
      title={`${format(new Date(r.inicio), 'HH:mm')} · ${TIPO_LABEL[r.tipo]} · ${r.crm_deals?.name ?? 'Cliente'} · ${r.profiles?.full_name ?? ''}`}
      className={cn('absolute overflow-hidden rounded-md border border-border border-l-4 px-1.5 py-1 text-left text-[11px] leading-tight shadow-sm transition-colors', BLOCO_CLASS[r.status] ?? BLOCO_CLASS.agendada)}
    >
      <div className="font-semibold truncate">{format(new Date(r.inicio), 'HH:mm')} · {TIPO_LABEL[r.tipo]}</div>
      <div className="truncate">{r.crm_deals?.name ?? 'Cliente'}</div>
      <div className="mt-0.5 flex items-center gap-1">
        {mostrarGerente && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-muted px-1 text-[9px] font-semibold text-foreground" title={r.profiles?.full_name ?? ''}>
            {iniciais(r.profiles?.full_name)}
          </span>
        )}
        {mostrarGerente && <span className="truncate text-muted-foreground">{primeiroNome(r.profiles?.full_name)}</span>}
        <StatusBadge status={r.status} />
      </div>
    </button>
  );
}

/** Grade de horários: coluna de horas + uma coluna por "coluna" (dia ou gerente). */
function GradeHorarios({ colunas, onSelect, mostrarGerente }: {
  colunas: { key: string; titulo: React.ReactNode; destaque?: boolean; dia: Date; reunioes: Reuniao[]; livres?: string[]; travados?: string[]; onLivre?: (hora: string) => void }[];
  onSelect: (r: Reuniao) => void; mostrarGerente: boolean;
}) {
  const agora = useAgora();
  const minAgora = (agora.getHours() - HORA_INICIO) * 60 + agora.getMinutes();
  const linhaAgora = minAgora >= 0 && minAgora <= (HORA_FIM - HORA_INICIO) * 60 ? (minAgora / 30) * SLOT_PX : null;
  const horas = Array.from({ length: SLOTS }, (_, i) => `${String(HORA_INICIO + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  return (
    <div className="rounded-lg border border-border bg-card overflow-auto max-h-[calc(100vh-280px)]">
      <div className="grid min-w-full" style={{ gridTemplateColumns: `64px repeat(${colunas.length}, minmax(140px, 1fr))` }}>
        <div className="sticky top-0 left-0 z-30 border-b border-r border-border bg-card" />
        {colunas.map((c) => (
          <div key={c.key} className={cn('sticky top-0 z-20 border-b border-r border-border bg-card px-2 py-2 text-center text-xs font-medium capitalize', c.destaque && 'bg-primary/10 text-primary')}>
            {c.titulo}
          </div>
        ))}
        <div className="sticky left-0 z-10 border-r border-border bg-card">
          {horas.map((h, i) => (
            <div key={h} style={{ height: SLOT_PX }} className={cn('pr-2 text-right text-[10px] text-muted-foreground -translate-y-1.5', i % 2 && 'opacity-60')}>{h}</div>
          ))}
        </div>
        {colunas.map((c) => (
          <div key={c.key} className={cn('relative border-r border-border', c.destaque && 'bg-primary/[0.03]')} style={{ height: SLOTS * SLOT_PX }}>
            {horas.map((h, i) => (
              <div key={h} style={{ top: i * SLOT_PX, height: SLOT_PX }} className={cn('absolute inset-x-0 border-b', i % 2 ? 'border-border/60' : 'border-dashed border-border/40')} />
            ))}
            {c.travados?.map((hora) => (
              <div key={`t-${hora}`} title="Fora dos horários disponíveis do gerente" className="pointer-events-none absolute inset-x-0 flex items-center justify-center bg-muted/60 text-[10px] text-muted-foreground"
                style={{ top: ((Number(hora.slice(0, 2)) - HORA_INICIO) * 2 + Number(hora.slice(3)) / 30) * SLOT_PX, height: SLOT_PX }}>Indisponível</div>
            ))}
            {c.livres?.map((hora) => (
              <Button key={hora} variant="outline" size="sm" className="absolute inset-x-1 h-8 border-primary/30 bg-primary/10 text-primary text-xs"
                style={{ top: ((Number(hora.slice(0, 2)) - HORA_INICIO) * 2 + Number(hora.slice(3)) / 30) * SLOT_PX + 3 }}
                onClick={() => c.onLivre?.(hora)}>{hora} · Disponível</Button>
            ))}
            {layoutDia(c.reunioes).map(({ r, col, cols }) => {
              const { top, altura } = posicao(r);
              const w = 100 / cols;
              return (
                <BlocoReuniao key={r.id} r={r} onClick={() => onSelect(r)} mostrarGerente={mostrarGerente}
                  style={{ top, height: altura, left: `calc(${col * w}% + 2px)`, width: `calc(${w}% - 4px)` }} />
              );
            })}
            {isSameDay(c.dia, agora) && linhaAgora !== null && (
              <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: linhaAgora }}>
                <div className="relative h-0.5 bg-destructive"><span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-destructive" /></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function VisaoMes({ data, reunioes, onSelect, onDia }: { data: Date; reunioes: Reuniao[]; onSelect: (r: Reuniao) => void; onDia: (d: Date) => void }) {
  const ini = startOfWeek(startOfMonth(data), { weekStartsOn: 1 });
  const fim = endOfWeek(endOfMonth(data), { weekStartsOn: 1 });
  const dias: Date[] = []; for (let d = ini; d <= fim; d = addDays(d, 1)) dias.push(d);
  const hoje = new Date();
  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-border">
        {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {dias.map((d) => {
          const doDia = reunioes.filter((r) => isSameDay(new Date(r.inicio), d)).sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio));
          return (
            <div key={d.toISOString()} className={cn('min-h-[110px] border-b border-r border-border p-1', !isSameMonth(d, data) && 'bg-muted/30 text-muted-foreground')}>
              <button type="button" onClick={() => onDia(d)} className={cn('mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs hover:bg-muted', isSameDay(d, hoje) && 'bg-primary text-primary-foreground hover:bg-primary')}>
                {format(d, 'd')}
              </button>
              <div className="space-y-0.5">
                {doDia.slice(0, 3).map((r) => (
                  <button key={r.id} type="button" onClick={() => onSelect(r)} className={cn('block w-full truncate rounded border-l-2 px-1 text-left text-[10px] leading-4', BLOCO_CLASS[r.status] ?? BLOCO_CLASS.agendada)}>
                    {format(new Date(r.inicio), 'HH:mm')} {r.crm_deals?.name ?? 'Cliente'}
                  </button>
                ))}
                {doDia.length > 3 && <button type="button" onClick={() => onDia(d)} className="text-[10px] text-primary hover:underline">+{doDia.length - 3} mais</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AgendaPosVenda() {
  const qc = useQueryClient();
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [dataSel, setDataSel] = useState(() => new Date());
  const [calAberto, setCalAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [fGerente, setFGerente] = useState('todos');
  const [fStatus, setFStatus] = useState('todos');
  const [fTipo, setFTipo] = useState('todos');
  const [ordemAsc, setOrdemAsc] = useState(true);
  const [novaAberta, setNovaAberta] = useState(false);
  const [selecionada, setSelecionada] = useState<Reuniao | null>(null);
  const { data: gerentes = [] } = usePosVendaGerentes();
  const { data: disponibilidade = [] } = usePosVendaDisponibilidade();
  const [preSelecao, setPreSelecao] = useState<{ gerenteId: string; dia: string; hora: string }>();
  const agoraSlots = useAgora();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dealIdUrl, setDealIdUrl] = useState(() => searchParams.get('dealId') ?? undefined);
  useEffect(() => { if (dealIdUrl) setNovaAberta(true); }, [dealIdUrl]);
  const fecharNova = () => {
    setNovaAberta(false);
    setDealIdUrl(undefined);
    if (searchParams.has('dealId')) {
      const p = new URLSearchParams(searchParams);
      p.delete('dealId');
      setSearchParams(p, { replace: true });
    }
  };
  const abrirSlot = (gerenteId: string, dia: Date, hora: string) => {
    setPreSelecao({ gerenteId, dia: format(dia, 'yyyy-MM-dd'), hora });
    setNovaAberta(true);
  };

  const { inicio, fim } = useMemo(() => {
    if (viewMode === 'day') return { inicio: startOfDay(dataSel), fim: addDays(startOfDay(dataSel), 1) };
    if (viewMode === 'week') { const s = startOfWeek(dataSel, { weekStartsOn: 1 }); return { inicio: s, fim: addDays(s, 7) }; }
    return { inicio: startOfWeek(startOfMonth(dataSel), { weekStartsOn: 1 }), fim: addDays(endOfWeek(endOfMonth(dataSel), { weekStartsOn: 1 }), 1) };
  }, [viewMode, dataSel]);

  const { data: reunioes = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['pos-venda-reunioes', inicio.toISOString(), fim.toISOString()],
    queryFn: async () => {
      const { data, error } = await db.from('pos_venda_reunioes')
        .select('*, crm_deals(name), profiles:gerente_id(full_name, email)')
        .gte('inicio', inicio.toISOString()).lt('inicio', fim.toISOString())
        .order('inicio');
      if (error) throw error;
      return data as Reuniao[];
    },
  });

  const filtradas = useMemo(() => {
    const b = semAcento(busca.trim());
    return reunioes.filter((r) =>
      (!b || semAcento(r.crm_deals?.name ?? '').includes(b)) &&
      (fGerente === 'todos' || r.gerente_id === fGerente) &&
      (fStatus === 'todos' || r.status === fStatus) &&
      (fTipo === 'todos' || r.tipo === fTipo));
  }, [reunioes, busca, fGerente, fStatus, fTipo]);

  const andar = (dir: 1 | -1) => setDataSel((d) => viewMode === 'day' ? addDays(d, dir) : viewMode === 'week' ? addWeeks(d, dir) : addMonths(d, dir));

  const rotulo = viewMode === 'day'
    ? format(dataSel, "EEE, dd 'de' MMM", { locale: ptBR })
    : viewMode === 'week'
      ? `${format(inicio, 'dd/MM', { locale: ptBR })} – ${format(addDays(inicio, 6), 'dd/MM/yyyy', { locale: ptBR })}`
      : format(dataSel, 'MMMM yyyy', { locale: ptBR });

  const diasVisiveis = useMemo(() => {
    if (viewMode === 'day') return [startOfDay(dataSel)];
    if (viewMode === 'week') return Array.from({ length: 7 }, (_, i) => addDays(inicio, i));
    return [];
  }, [viewMode, dataSel, inicio]);

  const hoje = new Date();
  // Calendário mostra horários do gerente filtrado; em "Todos", do único gerente com agenda configurada.
  const configurados = [...new Set(disponibilidade.map((d) => d.gerente_id))];
  const gerenteCalendario = fGerente !== 'todos' ? fGerente : configurados.length === 1 ? configurados[0] : null;
  const colunasDias = diasVisiveis.map((d) => ({
    key: d.toISOString(), dia: d, destaque: isSameDay(d, hoje),
    titulo: <>{format(d, 'EEE', { locale: ptBR })} <span className="font-bold">{format(d, 'dd/MM')}</span></>,
    reunioes: filtradas.filter((r) => isSameDay(new Date(r.inicio), d)),
    ...(gerenteCalendario ? {
      livres: horariosLivresPosVenda(disponibilidade, gerenteCalendario, format(d, 'yyyy-MM-dd'), reunioes, 60, agoraSlots),
      travados: horariosTravadosPosVenda(disponibilidade, gerenteCalendario, format(d, 'yyyy-MM-dd'), GRADE_HORAS, agoraSlots),
      onLivre: (hora: string) => abrirSlot(gerenteCalendario, d, hora),
    } : {}),
  }));

  // Por Gerente: no Dia, uma coluna por gerente; na Semana/Mês, colunas por gerente com a lista do período.
  const gerentesVisiveis = useMemo(() => {
    const ids = new Set(filtradas.map((r) => r.gerente_id));
    const base = fGerente === 'todos' ? gerentes.filter((g) => ids.has(g.id) || viewMode === 'day' || disponibilidade.some((d) => d.gerente_id === g.id)) : gerentes.filter((g) => g.id === fGerente);
    const extras = [...ids].filter((id) => !base.some((g) => g.id === id)).map((id) => {
      const r = filtradas.find((x) => x.gerente_id === id);
      return { id, full_name: r?.profiles?.full_name ?? null, email: r?.profiles?.email ?? null };
    });
    return [...base, ...extras];
  }, [gerentes, filtradas, fGerente, viewMode, disponibilidade]);

  const ordenadas = useMemo(() => [...filtradas].sort((a, b) => (ordemAsc ? 1 : -1) * (+new Date(a.inicio) - +new Date(b.inicio))), [filtradas, ordemAsc]);
  const invalidar = () => qc.invalidateQueries({ queryKey: ['pos-venda-reunioes'] });

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <CalendarDays className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          <div>
            <h1 className="text-lg sm:text-2xl font-bold">Agenda de Reuniões — Viabilidade</h1>
            <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">Reuniões de Viabilidade 1 e 2 dos gerentes de relacionamento</p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button variant="outline" size="icon" onClick={() => refetch()} className="h-8 w-8 sm:h-9 sm:w-9" title="Atualizar">
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
          </Button>
          <Button onClick={() => { setPreSelecao(undefined); setNovaAberta(true); }} size="sm" className="flex-1 sm:flex-none">
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Nova reunião</span>
            <span className="sm:hidden">Nova</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup type="single" value={viewMode} onValueChange={(v) => { if (v) { setViewMode(v as ViewMode); setDataSel(new Date()); } }} className="flex-shrink-0">
            <ToggleGroupItem value="day" className="text-xs px-2 sm:px-3">Dia</ToggleGroupItem>
            <ToggleGroupItem value="week" className="text-xs px-2 sm:px-3">Sem</ToggleGroupItem>
            <ToggleGroupItem value="month" className="text-xs px-2 sm:px-3">Mês</ToggleGroupItem>
          </ToggleGroup>
          <div className="flex items-center gap-1 border rounded-md px-1 py-0.5 bg-muted/30">
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => andar(-1)} title="Período anterior"><ChevronLeft className="h-4 w-4" /></Button>
            <Popover open={calAberto} onOpenChange={setCalAberto}>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="text-xs sm:text-sm font-medium px-1 sm:px-2 min-w-[100px] sm:min-w-[140px] text-center capitalize h-7 hover:bg-muted" title="Clique para selecionar data">
                  {rotulo}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="center">
                <Calendar mode="single" selected={dataSel} onSelect={(d) => { if (d) { setDataSel(d); setCalAberto(false); } }} locale={ptBR} className="pointer-events-auto" />
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => andar(1)} title="Próximo período"><ChevronRight className="h-4 w-4" /></Button>
          </div>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setDataSel(new Date())}>Hoje</Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-[220px]">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente..." className="h-9 pl-8 text-sm" />
          </div>
          <Select value={fGerente} onValueChange={setFGerente}>
            <SelectTrigger className="h-9 w-[200px] text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os gerentes</SelectItem>
              {gerentes.map((g) => <SelectItem key={g.id} value={g.id}>{g.full_name ?? g.email}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fStatus} onValueChange={setFStatus}>
            <SelectTrigger className="h-9 w-[150px] text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos status</SelectItem>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fTipo} onValueChange={setFTipo}>
            <SelectTrigger className="h-9 w-[160px] text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              <SelectItem value="viabilidade_1">Viabilidade 1</SelectItem>
              <SelectItem value="viabilidade_2">Viabilidade 2</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">{filtradas.length} reunião(ões)</span>
        </div>
      </div>

      <Tabs defaultValue="calendar" className="w-full">
        <TabsList>
          <TabsTrigger value="calendar" className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Calendário</TabsTrigger>
          <TabsTrigger value="gerentes" className="flex items-center gap-1.5"><Columns3 className="h-4 w-4" />Por Gerente</TabsTrigger>
          <TabsTrigger value="list">Lista</TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="mt-4">
          {isLoading ? <Skeleton className="h-[600px] w-full" /> : viewMode === 'month'
            ? <VisaoMes data={dataSel} reunioes={filtradas} onSelect={setSelecionada} onDia={(d) => { setDataSel(d); setViewMode('day'); }} />
            : <GradeHorarios colunas={colunasDias} onSelect={setSelecionada} mostrarGerente />}
        </TabsContent>

        <TabsContent value="gerentes" className="mt-4">
          {isLoading ? <Skeleton className="h-[600px] w-full" /> : gerentesVisiveis.length === 0 ? (
            <p className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">Nenhuma reunião no período.</p>
          ) : viewMode === 'day' ? (
            <GradeHorarios mostrarGerente={false} onSelect={setSelecionada}
              colunas={gerentesVisiveis.map((g) => ({
                key: g.id, dia: startOfDay(dataSel), titulo: <span className="normal-case">{g.full_name ?? g.email}</span>,
                reunioes: filtradas.filter((r) => r.gerente_id === g.id),
                livres: horariosLivresPosVenda(disponibilidade, g.id, format(dataSel, 'yyyy-MM-dd'), reunioes, 60, agoraSlots),
                travados: horariosTravadosPosVenda(disponibilidade, g.id, format(dataSel, 'yyyy-MM-dd'), GRADE_HORAS, agoraSlots),
                onLivre: (hora: string) => abrirSlot(g.id, dataSel, hora),
              }))} />
          ) : (
            <div className="rounded-lg border border-border bg-card overflow-auto">
              <div className="grid" style={{ gridTemplateColumns: `repeat(${gerentesVisiveis.length}, minmax(200px, 1fr))` }}>
                {gerentesVisiveis.map((g) => {
                  const dele = filtradas.filter((r) => r.gerente_id === g.id).sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio));
                  return (
                    <div key={g.id} className="border-r border-border last:border-r-0">
                      <div className="sticky top-0 border-b border-border bg-card px-3 py-2 text-xs font-medium">
                        <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-semibold">{iniciais(g.full_name)}</span>
                        {g.full_name ?? g.email} <span className="text-muted-foreground">({dele.length})</span>
                      </div>
                      <div className="space-y-1.5 p-2">
                        {viewMode === 'week' && diasVisiveis.map((dia) => {
                          const livres = horariosLivresPosVenda(disponibilidade, g.id, format(dia, 'yyyy-MM-dd'), reunioes, 60, agoraSlots);
                          return livres.length > 0 ? <div key={dia.toISOString()} className="space-y-1 pb-2">
                            <p className="text-xs font-medium capitalize">{format(dia, 'EEE dd/MM', { locale: ptBR })}</p>
                            <div className="flex flex-wrap gap-1">{livres.map((hora) => <Button key={hora} variant="outline" size="sm" className="h-7 px-2 text-xs border-primary/30 text-primary" onClick={() => abrirSlot(g.id, dia, hora)}>{hora}</Button>)}</div>
                          </div> : null;
                        })}
                        {dele.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
                        {dele.map((r) => (
                          <button key={r.id} type="button" onClick={() => setSelecionada(r)}
                            className={cn('w-full rounded-md border border-border border-l-4 px-2 py-1.5 text-left text-[11px] leading-tight transition-colors', BLOCO_CLASS[r.status] ?? BLOCO_CLASS.agendada)}>
                            <div className="font-semibold capitalize">{format(new Date(r.inicio), "EEE dd/MM · HH:mm", { locale: ptBR })} · {TIPO_LABEL[r.tipo]}</div>
                            <div className="truncate">{r.crm_deals?.name ?? 'Cliente'}</div>
                            <div className="mt-0.5"><StatusBadge status={r.status} /></div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="list" className="mt-4">
          {isLoading ? <Skeleton className="h-[400px] w-full" /> : (
            <div className="rounded-lg border border-border bg-card">
              <Table cartoes>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button type="button" className="inline-flex items-center gap-1" onClick={() => setOrdemAsc((v) => !v)}>Data <ArrowUpDown className="h-3 w-3" /></button>
                    </TableHead>
                    <TableHead>Hora</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Gerente</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ordenadas.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground">Nenhuma reunião no período.</TableCell></TableRow>
                  )}
                  {ordenadas.map((r) => (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelecionada(r)}>
                      <TableCell className="capitalize">{format(new Date(r.inicio), 'EEE dd/MM/yyyy', { locale: ptBR })}</TableCell>
                      <TableCell className="tabular-nums">{format(new Date(r.inicio), 'HH:mm')}</TableCell>
                      <TableCell>{TIPO_LABEL[r.tipo]}</TableCell>
                      <TableCell>{r.crm_deals?.name ?? 'Cliente'}</TableCell>
                      <TableCell>{r.profiles?.full_name ?? '—'}</TableCell>
                      <TableCell><StatusBadge status={r.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {novaAberta && <NovaReuniaoPosVendaDialog preSelecao={preSelecao} dealId={dealIdUrl} onClose={fecharNova} onSalvo={invalidar} />}
      {selecionada && <ReuniaoDialog reuniao={selecionada} onClose={() => setSelecionada(null)} onSalvo={invalidar} />}
    </div>
  );
}


function ReuniaoDialog({ reuniao, onClose, onSalvo }: { reuniao: Reuniao; onClose: () => void; onSalvo: () => void }) {
  const [status, setStatus] = useState(reuniao.status);
  const [obs, setObs] = useState(reuniao.observacao ?? '');
  const [abrindo, setAbrindo] = useState<string | null>(null);
  // Reagendamento: só reuniões agendadas que ainda não aconteceram.
  const agoraR = useAgora();
  const podeReagendar = reuniao.status === 'agendada' && new Date(reuniao.inicio).getTime() > agoraR.getTime();
  const [reagendando, setReagendando] = useState(false);
  const { hasAnyRole } = useAuth();
  const [encaminhando, setEncaminhando] = useState(false);
  const [novaData, setNovaData] = useState(() => format(new Date(reuniao.inicio), 'yyyy-MM-dd'));
  const [novaHora, setNovaHora] = useState('');
  const { data: dispR = [], isLoading: carregandoDispR } = usePosVendaDisponibilidade();
  const configuradoR = dispR.some((d) => d.gerente_id === reuniao.gerente_id);
  const { data: ocupadasR = [], isLoading: carregandoOcupR } = useQuery({
    queryKey: ['pos-venda-ocupacao', reuniao.gerente_id, novaData, 'reagendar', reuniao.id],
    enabled: reagendando && configuradoR && Boolean(novaData),
    queryFn: async () => {
      const ini = inicioSlotSP(novaData, '00:00');
      const { data, error } = await db.from('pos_venda_reunioes').select('id, gerente_id, inicio, duracao_min, status')
        .eq('gerente_id', reuniao.gerente_id).neq('status', 'cancelada').neq('id', reuniao.id)
        .lt('inicio', new Date(+ini + 86_400_000).toISOString())
        .gte('inicio', new Date(+ini - 86_400_000).toISOString());
      if (error) throw error;
      return (data ?? []) as OcupacaoPosVenda[];
    },
  });
  const livresR = horariosLivresPosVenda(dispR, reuniao.gerente_id, novaData, ocupadasR, reuniao.duracao_min, agoraR);

  const reagendar = useMutation({
    mutationFn: async () => {
      if (!novaData || !/^\d{2}:\d{2}$/.test(novaHora)) throw new Error('Escolha a nova data e o horário.');
      if (configuradoR && !livresR.includes(novaHora)) throw new Error('Escolha um horário disponível.');
      const novoInicio = inicioSlotSP(novaData, novaHora);
      if (novoInicio.getTime() <= Date.now()) throw new Error('O novo horário precisa ser no futuro.');
      const nota = `Reagendada de ${format(new Date(reuniao.inicio), 'dd/MM HH:mm')}`;
      const observacao = [obs.trim(), nota].filter(Boolean).join('\n');
      const { error } = await db.from('pos_venda_reunioes').update({ inicio: novoInicio.toISOString(), observacao }).eq('id', reuniao.id);
      if (error) throw error;
      return novoInicio;
    },
    onSuccess: async (novoInicio) => {
      toast.success(`Reunião reagendada para ${format(novoInicio, "dd/MM 'às' HH:mm")}. O novo convite vai por e-mail para o cliente.`);
      onSalvo(); onClose();
      // Cancela o convite antigo e só depois cria o novo (a criação é ignorada enquanto existir o evento antigo).
      try { await supabase.functions.invoke('pos-venda-calendar-sync', { body: { action: 'cancel', reuniao_id: reuniao.id } }); }
      catch (err) { console.warn('[pos-venda-convite]', err); }
      syncConvitePosVenda('create', reuniao.id);
    },
    onError: (e: any) => toast.error(e.message ?? 'Erro ao reagendar'),
  });

  const { data: gravacoes = [], isLoading } = useQuery({
    queryKey: ['pos-venda-gravacoes', reuniao.id],
    queryFn: async () => {
      const { data, error } = await db.rpc('pos_venda_gravacoes_da_reuniao', { p_reuniao_id: reuniao.id });
      if (error) throw error;
      return (data ?? []) as { id: string; title: string | null; started_at: string | null; duration_minutes: number | null; summary: any; transcript: any }[];
    },
  });

  const salvar = useMutation({
    mutationFn: async () => {
      const { error } = await db.from('pos_venda_reunioes').update({ status, observacao: obs || null }).eq('id', reuniao.id);
      if (error) throw error;
    },
    onSuccess: () => {
      if (status === 'cancelada' && reuniao.status !== 'cancelada') syncConvitePosVenda('cancel', reuniao.id);
      toast.success('Reunião atualizada'); onSalvo(); onClose();
    },
    onError: (e: any) => toast.error(e.message ?? 'Erro ao salvar'),
  });

  const assistir = async (recordingId: string) => {
    setAbrindo(recordingId);
    const { data, error } = await supabase.functions.invoke('pos-venda-gravacao', { body: { reuniao_id: reuniao.id, recording_id: recordingId } });
    setAbrindo(null);
    if (error || !data?.link) { toast.error(data?.mensagem ?? 'Não foi possível abrir a gravação'); return; }
    window.open(data.link, '_blank', 'noopener');
  };

  if (encaminhando) return <EncaminharBuDialog dealId={reuniao.deal_id} clienteNome={reuniao.crm_deals?.name} onClose={() => { setEncaminhando(false); onClose(); }} onConcluido={onSalvo} />;

  const resumo = (s: any) => {
    const html = typeof s === 'string' ? s : s?.summary ?? null;
    if (!html) return null;
    const el = document.createElement('div');
    el.innerHTML = String(html).replace(/<a[^>]*title="Open transcript[^"]*"[^>]*>[^<]*<\/a>/gi, '')
      .replace(/<li[^>]*>/gi, '\n• ').replace(/<br\s*\/?>|<\/p>|<\/strong>|<\/ul>/gi, '\n');
    return (el.textContent ?? '').replace(/\n\s*\n+/g, '\n').trim();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{TIPO_LABEL[reuniao.tipo]} — {reuniao.crm_deals?.name}</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            {format(new Date(reuniao.inicio), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })} · {reuniao.duracao_min} min · {reuniao.profiles?.full_name}
          </p>
          <AgendadoPor createdBy={(reuniao as any).created_by} createdAt={(reuniao as any).created_at} />
          {reuniao.link_reuniao && (
            <a href={reuniao.link_reuniao} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline">
              <ExternalLink className="h-3 w-3" />Entrar na reunião
            </a>
          )}
          {hasAnyRole('gerente_relacionamento', 'admin') && (
            <Button variant="outline" size="sm" onClick={() => setEncaminhando(true)}>
              <CalendarDays className="mr-1 h-4 w-4" />Agendar em outra BU
            </Button>
          )}
          {podeReagendar && (
            <div className="rounded-md border border-border p-3 space-y-2">
              {!reagendando ? (
                <Button variant="outline" size="sm" onClick={() => setReagendando(true)}>
                  <CalendarDays className="mr-1 h-4 w-4" />Reagendar
                </Button>
              ) : (
                <>
                  <p className="font-medium">Reagendar reunião</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <Label>Nova data</Label>
                      <Input type="date" value={novaData} min={format(new Date(), 'yyyy-MM-dd')} onChange={(e) => { setNovaData(e.target.value); setNovaHora(''); }} />
                    </div>
                    <div>
                      <Label>Novo horário</Label>
                      {configuradoR ? (
                        <Select value={novaHora} onValueChange={setNovaHora} disabled={carregandoDispR || carregandoOcupR}>
                          <SelectTrigger><SelectValue placeholder={carregandoOcupR ? 'Carregando…' : 'Escolha'} /></SelectTrigger>
                          <SelectContent>{livresR.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                        </Select>
                      ) : (
                        <Input type="time" value={novaHora} onChange={(e) => setNovaHora(e.target.value)} />
                      )}
                    </div>
                  </div>
                  {configuradoR && !carregandoOcupR && livresR.length === 0 && <p className="text-xs text-muted-foreground">Nenhum horário disponível nesta data.</p>}
                  <div className="flex gap-2">
                    <Button size="sm" disabled={!novaHora || reagendar.isPending} onClick={() => reagendar.mutate()}>
                      {reagendar.isPending && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}Confirmar reagendamento
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setReagendando(false)}>Voltar</Button>
                  </div>
                </>
              )}
            </div>
          )}
          <div>
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Observação</Label><Textarea value={obs} onChange={(e) => setObs(e.target.value)} /></div>

          <div className="border-t border-border pt-3">
            <div className="flex items-center gap-2 font-medium mb-2"><Video className="h-4 w-4" />Gravações (MeetGeek)</div>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : gravacoes.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhuma gravação encontrada ainda. Ela aparece aqui quando o MeetGeek do gerente grava a reunião neste horário (pode levar alguns minutos depois do fim).
              </p>
            ) : gravacoes.map((g) => (
              <div key={g.id} className="rounded border border-border p-2 mb-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{g.title ?? 'Gravação'}</span>
                  <Button size="sm" variant="outline" disabled={abrindo === g.id} onClick={() => assistir(g.id)}>
                    {abrindo === g.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Assistir'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {g.started_at ? format(new Date(g.started_at), 'dd/MM HH:mm') : ''}{g.duration_minutes ? ` · ${g.duration_minutes} min` : ''}
                </p>
                <GravacaoConteudo resumoTexto={resumo(g.summary)} transcript={g.transcript} />
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button disabled={salvar.isPending} onClick={() => salvar.mutate()}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function destacar(texto: string) {
  return texto.split(PALAVRAS_CONSORCIO).map((p, i) => i % 2 === 1 ? <mark key={i} className="rounded bg-primary/25 px-0.5 text-foreground">{p}</mark> : p);
}

function GravacaoConteudo({ resumoTexto, transcript }: { resumoTexto: string | null; transcript: any }) {
  const [busca, setBusca] = useState('');
  const linhas = (Array.isArray(transcript) ? transcript : []) as { speaker?: string; timestamp?: string; transcript?: string }[];
  const filtradas = busca.trim() ? linhas.filter((l) => (l.transcript ?? '').toLowerCase().includes(busca.trim().toLowerCase())) : linhas;
  return (
    <Tabs defaultValue="resumo" className="mt-1">
      <TabsList className="h-8"><TabsTrigger value="resumo" className="text-xs">Resumo</TabsTrigger><TabsTrigger value="transcricao" className="text-xs">Transcrição ({linhas.length})</TabsTrigger></TabsList>
      <TabsContent value="resumo">
        {resumoTexto ? <p className="text-xs whitespace-pre-line max-h-64 overflow-y-auto">{destacar(resumoTexto)}</p> : <p className="text-xs text-muted-foreground">Resumo ainda não disponível.</p>}
      </TabsContent>
      <TabsContent value="transcricao" className="space-y-2">
        <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar na transcrição..." className="h-8 text-xs" />
        <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
          {filtradas.length === 0 ? <p className="text-xs text-muted-foreground">Sem transcrição.</p> : filtradas.map((l, i) => (
            <p key={i} className="text-xs"><span className="font-medium text-muted-foreground">{l.timestamp ? format(new Date(l.timestamp), 'HH:mm:ss') : ''} {l.speaker ?? ''}:</span> {destacar(l.transcript ?? '')}</p>
          ))}
        </div>
      </TabsContent>
    </Tabs>
  );
}

function AgendadoPor({ createdBy, createdAt }: { createdBy?: string | null; createdAt?: string | null }) {
  const { data: nome } = useQuery({
    queryKey: ['pv-agendado-por', createdBy],
    enabled: !!createdBy,
    queryFn: async () => {
      const { data } = await (supabase as any).from('profiles').select('full_name').eq('id', createdBy).maybeSingle();
      return (data?.full_name as string | null) ?? null;
    },
  });
  return (
    <p className="text-muted-foreground">
      Agendado por: <span className="text-foreground">{nome ?? 'não identificado'}</span>
      {createdAt && <> em {format(new Date(createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</>}
    </p>
  );
}
