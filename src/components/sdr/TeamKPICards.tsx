import { CONSORCIO_LABELS } from "@/lib/consorcioLabels";
import {
  Calendar, 

  CalendarCheck,
  CheckCircle, 
  XCircle, 
  FileText, Tag, 
  TrendingUp, 
  AlertTriangle,
  Clock,
  ExternalLink,
  AlertCircle,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TeamKPIs } from "@/hooks/useTeamMeetingsData";
import type { KpiBucket } from "@/components/sdr/KpiDrillDownDialog";
import type { PendentesBreakdown } from "@/lib/pendentesBreakdown";

interface TeamKPICardsProps {
  kpis: TeamKPIs;
  isLoading?: boolean;
  isToday?: boolean;
  pendentesHoje?: number;
  bu?: string;
  semStatus?: number;
  /** Breakdown REAL dos pendentes (vindo da agenda deduplicada). Quando
   *  fornecido, substitui o cálculo aritmético R1 − Realizada − No-Show. */
  pendentesBreakdown?: PendentesBreakdown | null;
  onCardClick?: (bucket: KpiBucket, title: string) => void;
  /** true quando o range inclui hoje/futuro — muda o rótulo de Sem Status */
  isFutureWindow?: boolean;
  /** Médias por SDR e por Closer p/ breakdown nas taxas */
  taxaConversaoBreakdown?: { sdrAvg: number; closerAvg: number } | null;
  taxaNoShowBreakdown?: { sdrAvg: number; closerAvg: number } | null;
  onRefundClick?: () => void;
  orphanRefundsCount?: number;
  /** Esconde o card "Agendamentos" (ex.: aba Closers — closer não agenda). */
  hideAgendamentos?: boolean;
  /** Consórcio: clientes distintos que contrataram no período (Vendas Realizadas).
   *  Mesmo totalClientes global usado no Total das abas — sem query nova. */
  totalVendasRealizadas?: number;
  /** Aditivo: totais por segmento ICP, exibidos como "A: x · B: y · C: z · Sem ICP: w".
   *  O segmento C é opcional (telas que ainda não o buscam continuam funcionando). */
  segmentTotals?: {
    a: { agendamentos: number; r1Agendada: number; r1Realizada: number; noShows: number; contratos: number };
    b: { agendamentos: number; r1Agendada: number; r1Realizada: number; noShows: number; contratos: number };
    c?: { agendamentos: number; r1Agendada: number; r1Realizada: number; noShows: number; contratos: number };
  } | null;
  customCards?: TeamKpiCardDefinition[];
  /** Venda direta (A003) — métrica irmã de Contratos, NÃO soma nele.
   *  Card só aparece quando informado. */
  vendaDireta?: { count: number; valor: number } | null;
}

export interface TeamKpiCardDefinition {
  title: string;
  value: string | number;
  icon: typeof Calendar;
  color: string;
  bgColor: string;
  tooltip: string;
  subline?: string;
  segLine?: string;
  bucket?: KpiBucket;
  customOnClick?: () => void;
}

export function TeamKPICards({
  kpis,
  isLoading,
  isToday,
  pendentesHoje,
  bu,
  semStatus,
  pendentesBreakdown,
  onCardClick,
  isFutureWindow = true,
  taxaConversaoBreakdown,
  taxaNoShowBreakdown,
  onRefundClick,
  orphanRefundsCount = 0,
  hideAgendamentos = false,
  totalVendasRealizadas,
  segmentTotals = null,
  customCards,
  vendaDireta,
}: TeamKPICardsProps) {
  const isConsorcio = (bu || '').toLowerCase() === 'consorcio';
  const semStatusLabel = isFutureWindow ? "Sem Status" : "Backlog Histórico";
  const semStatusTooltip = isFutureWindow
    ? "Pendentes vivos: reuniões cuja hora já passou e ainda estão sem desfecho (convidada/remarcada/sem sucesso). Cap de 2 por lead."
    : "Backlog histórico: reuniões do período que ficaram sem desfecho registrado (convidada/remarcada/sem sucesso). Cap de 2 por lead.";
  // Pendentes / Sem Desfecho — quando temos o breakdown real (vindo da agenda
  // deduplicada) usamos ele. Caso contrário, fallback para o cálculo
  // aritmético antigo (R1 − Realizada − No-Show).
  const pendentesArit =
    (kpis.totalR1Agendada || 0)
    - (kpis.totalRealizadas || 0)
    - (kpis.totalNoShows || 0);
  const pendentesTotal = pendentesBreakdown ? pendentesBreakdown.total : pendentesArit;
  const pendentesTooltip = pendentesBreakdown
    ? `Reuniões marcadas para o período que não viraram Realizada nem No-Show:\n• Futuras (ainda vão acontecer): ${pendentesBreakdown.futuras}\n• Vencidas s/ desfecho (já passaram e ninguém atualizou): ${pendentesBreakdown.vencidas}\n• Remanejados/Restituídos: ${pendentesBreakdown.canceladas}\nClique para destrinchar.`
    : `${isConsorcio ? CONSORCIO_LABELS.reunioesAgendadas : "R1 Agendada"} − (Realizada + No-Show). Inclui futuras (ainda vão acontecer), vencidas sem desfecho registrado e canceladas/remarcadas. Clique para destrinchar.`;
  // Quebra por segmento ICP mostrando TODOS os segmentos (A, B, C) e o resíduo
  // realmente sem ICP, para que total = A + B + C + Sem ICP em todos os cards.
  const segLineFor = (
    key: 'agendamentos' | 'r1Agendada' | 'r1Realizada' | 'noShows' | 'contratos',
    total: number,
  ): string | undefined => {
    if (!segmentTotals) return undefined;
    const a = segmentTotals.a[key] ?? 0;
    const b = segmentTotals.b[key] ?? 0;
    const c = segmentTotals.c?.[key] ?? 0;
    const semIcp = Math.max(0, (total || 0) - a - b - c);
    // Formato compacto para caber no card sem truncar.
    return `A ${a} · B ${b} · C ${c} · s/ICP ${semIcp}`;
  };
  const contratosSegLine = segLineFor('contratos', kpis.totalContratos || 0);


  const defaultCards: Array<{
    title: string;
    value: string | number;
    icon: typeof Calendar;
    color: string;
    bgColor: string;
    tooltip: string;
    bucket?: KpiBucket;
    subline?: string;
    segLine?: string;
    customOnClick?: () => void;
  }> = [
    // Card condicional: Pendentes Hoje (1ª posição)
    ...(isToday ? [{
      title: "Pendentes Hoje",
      value: pendentesHoje ?? 0,
      icon: Clock,
      color: "text-sky-500",
      bgColor: "bg-sky-500/10",
      tooltip: "Reuniões agendadas para hoje que ainda não aconteceram"
    }] : []),
    ...(hideAgendamentos ? [] : [{
      title: "Agendamentos",
      value: kpis.totalAgendamentos,
      icon: Calendar,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      tooltip: isConsorcio
        ? "Agendamentos feitos no período (data do agendamento), enquanto Reuniões Agendadas conta reuniões marcadas para o período (data da reunião). Por serem eixos diferentes, os dois números não precisam ser iguais."
        : "Reuniões criadas (booked_at) no período. Fato consumado — só conta o que já foi criado até hoje.",
      bucket: "agendamentos" as KpiBucket,
      segLine: segLineFor('agendamentos', kpis.totalAgendamentos),
    }]),
    {
      title: isConsorcio ? CONSORCIO_LABELS.reunioesAgendadas : "R1 Agendada",
      value: kpis.totalR1Agendada,
      icon: CalendarCheck,
      color: "text-cyan-500",
      bgColor: "bg-cyan-500/10",
      tooltip: "Toda reunião marcada PARA o período, contada linha por linha como aparece na Agenda R1 — inclusive as agendadas por closer/coordenador. Se o mesmo lead tem duas marcações, as duas contam. Bate com a linha Total da aba Closers; as abas mostram a atribuição por pessoa.",
      bucket: "r1_agendada" as KpiBucket,
      segLine: segLineFor('r1Agendada', kpis.totalR1Agendada),
    },
    {
      title: isConsorcio ? CONSORCIO_LABELS.reunioesRealizadas : "R1 Realizada",
      value: kpis.totalRealizadas,
      icon: CheckCircle,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      tooltip: "Reuniões em que o lead compareceu, contadas linha por linha na Agenda R1 (compareceu, contrato pago ou reembolsado). Independe de quem agendou e bate com a linha Total da aba Closers.",
      bucket: "realizada" as KpiBucket,
      segLine: segLineFor('r1Realizada', kpis.totalRealizadas),
    },
    {
      title: "No-Shows",
      value: kpis.totalNoShows,
      icon: XCircle,
      color: "text-red-500",
      bgColor: "bg-red-500/10",
      tooltip: "Toda falta registrada na agenda no período, inclusive de lead que compareceu depois: se faltou, aconteceu, conta. Contado linha por linha na Agenda R1, independente de quem agendou, e bate com a linha Total da aba Closers.",
      bucket: "no_show" as KpiBucket,
      segLine: segLineFor('noShows', kpis.totalNoShows),
    },
    // Card unificado: Pendentes / Sem Desfecho
    ...(pendentesTotal > 0 ? [{
      title: "Pendentes / Sem Desfecho",
      value: pendentesTotal,
      icon: AlertCircle,
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10",
      tooltip: pendentesTooltip,
      bucket: "pendentes" as KpiBucket,
      subline: pendentesBreakdown
        ? `${pendentesBreakdown.futuras} futuras · ${pendentesBreakdown.vencidas} vencidas · ${pendentesBreakdown.canceladas} reman.`
        : undefined,
    }] : []),
    // Consórcio: Vendas Realizadas (pessoas) ANTES de Cotas Contratadas, para a
    // leitura seguir a mesma ordem das tabelas (primeiro vendas, depois cotas).
    // Mesmo totalClientes global — sem query nova, mesma fonte do Total das abas.
    ...(isConsorcio ? [{
      title: "Vendas Realizadas",
      value: totalVendasRealizadas ?? 0,
      icon: Users,
      color: "text-lime-500",
      bgColor: "bg-lime-500/10",
      tooltip: "Clientes distintos que contrataram ao menos uma cota no período. Um cliente que contrata várias cotas conta uma vez. É o numerador da Conversão Vendas / Reunião.",
    }] : []),
    {
      title: isConsorcio ? "Cotas Contratadas" : "Contratos",
      value: kpis.totalContratos || 0,
      icon: FileText,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      tooltip: isConsorcio
        ? "Cotas efetivamente contratadas no período (Controle Consórcio, tipo de registro 'contratação', eixo data de contratação). É a mesma base do Total das tabelas de SDRs e Closers."
        : "Cauções do período com negócio no CRM (régua caucoes_efetivas), somando Lead A + Lead B + Lead C. Número BRUTO: inclui as que foram reembolsadas depois — o que voltou está no card Reembolsos, ao lado. Transações sem negócio vinculado NÃO entram neste total.",
      bucket: "contratos" as KpiBucket,
      segLine: contratosSegLine,
    },
    ...(vendaDireta && !isConsorcio ? [{
      title: "Venda direta",
      value: vendaDireta.count,
      subline: vendaDireta.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      icon: Tag,
      color: "text-violet-500",
      bgColor: "bg-violet-500/10",
      tooltip: "Vendas de A003 - Anticrise Completo vinculadas manualmente a uma R1 do período. Não é contrato pago e não entra no total de Contratos.",
    }] : []),
    ...(isConsorcio ? [] : [{
      title: "Outside",
      value: kpis.totalOutside || 0,
      icon: ExternalLink,
      color: "text-rose-400",
      bgColor: "bg-rose-400/10",
      tooltip: "Venda de contrato que não passou pelo time: fora do MCF Pay e fora dos links de closer (CLS). Inclui vendas de Live e Lançamento. Um mesmo contrato pode aparecer aqui e também no card Contratos quando o closer atendeu o lead depois — são leituras diferentes: canal x esforço.",
    }]),
    {
      title: "Reembolsos",
      value: kpis.totalReembolsos || 0,
      icon: XCircle,
      color: "text-red-400",
      bgColor: "bg-red-400/10",
      tooltip: orphanRefundsCount > 0
        ? `Contratos reembolsados no período. ⚠ ${orphanRefundsCount} reembolso(s) órfão(s) sem deal vinculado — clique para verificar.`
        : "Contratos reembolsados no período. Clique para ver clientes, SDRs e Closers atribuídos.",
      subline: orphanRefundsCount > 0 ? `⚠ ${orphanRefundsCount} órfão(s)` : undefined,
      customOnClick: onRefundClick,
    },
    {
      title: isConsorcio ? CONSORCIO_LABELS.conversaoVendasReuniao : "Taxa Conversão",
      value: `${kpis.taxaConversao.toFixed(1)}%`,
      icon: TrendingUp,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      tooltip: isConsorcio
        ? "Conversão Bruta = Vendas Realizadas ÷ Reuniões Realizadas × 100 (o que gera de venda).\nConversão Líquida = (Vendas − Reembolsos) ÷ Reuniões Realizadas × 100 (o que vai até o final)."
        : "Conversão Bruta = Σ Contratos (bruto) ÷ Σ R1 Realizada × 100 — o que o time gera de venda.\nConversão Líquida = (Σ Contratos − Σ Reembolsos) ÷ Σ R1 Realizada × 100 — o que fica depois dos estornos.",
      subline: (() => {
        const realizadas = kpis.totalRealizadas || 0;
        if (realizadas === 0) return undefined;
        const liquida = ((kpis.totalContratos - (kpis.totalReembolsos || 0)) / realizadas) * 100;
        return `líquida: ${liquida.toFixed(1)}%`;
      })(),
    },
    {
      title: "Taxa No-Show",
      value: `${kpis.taxaNoShow.toFixed(1)}%`,
      icon: AlertTriangle,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
      tooltip: `Global agregada: Σ No-Shows / Σ ${isConsorcio ? CONSORCIO_LABELS.reunioesAgendadas : "R1 Agendada"} × 100.`,
    },
  ];
  const cards = customCards ?? defaultCards;

  // Tailwind precisa de classes estáticas — mapa seguro por contagem
  const lgColsClass: Record<number, string> = {
    4: "lg:grid-cols-4",
    5: "lg:grid-cols-5",
    6: "lg:grid-cols-6",
    7: "lg:grid-cols-7",
    8: "lg:grid-cols-8",
    9: "lg:grid-cols-9",
    10: "lg:grid-cols-10",
  };
  const lgCols = lgColsClass[cards.length] || "lg:grid-cols-7";

  return (
    <TooltipProvider>
      <div className={`grid grid-cols-2 md:grid-cols-4 ${lgCols} gap-3`}>
        {cards.map((card) => (
          <Tooltip key={card.title}>
            <TooltipTrigger asChild>
              <Card
                className={`bg-card border-border transition-colors ${
                  (card.bucket && onCardClick) || card.customOnClick
                    ? "cursor-pointer hover:border-primary/60 hover:bg-muted/30"
                    : "cursor-help hover:border-primary/30"
                }`}
                onClick={() => {
                  if (card.customOnClick) card.customOnClick();
                  else if (card.bucket && onCardClick) onCardClick(card.bucket, card.title);
                }}
              >
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${card.bgColor}`}>
                      <card.icon className={`h-4 w-4 ${card.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-muted-foreground truncate uppercase tracking-wide" title={card.title}>
                        {card.title}
                      </p>
                      <p className="text-xl font-bold text-foreground">
                        {isLoading ? "..." : card.value}
                      </p>
                      {card.subline && !isLoading && (
                        <p className="text-[9px] text-muted-foreground/80 mt-0.5 whitespace-normal break-words leading-tight">
                          {card.subline}
                        </p>
                      )}
                      {card.segLine && !isLoading && (
                        <p className="text-[9px] text-muted-foreground/70 mt-0.5 whitespace-normal break-words leading-tight">
                          {card.segLine}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent>
              <p className="whitespace-pre-line max-w-xs">
                {card.tooltip}
                {(card.bucket && onCardClick) || card.customOnClick ? "\n— clique para ver detalhes" : ""}
              </p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
