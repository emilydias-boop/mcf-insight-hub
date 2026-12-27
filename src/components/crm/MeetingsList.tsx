import { BriefingLinhas } from '@/components/crm/briefing/BriefingAgendaLinhas';
import { useBriefingsResumo } from '@/hooks/useDealBriefing';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MoreHorizontal, CheckCircle, XCircle, AlertTriangle, ExternalLink, ArrowRightLeft } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { MeetingSlot, useUpdateAttendeeAndSlotStatus, useCancelMeeting } from '@/hooks/useAgendaData';
import { NoShowReasonPicker } from '@/components/crm/NoShowReasonPicker';
import { LeadSegmentBadge } from '@/components/crm/LeadSegmentBadge';
import { cn } from '@/lib/utils';
import { useMemo, useState } from 'react';
import { useActiveBU } from '@/hooks/useActiveBU';

interface MeetingsListProps {
  meetings: MeetingSlot[];
  isLoading: boolean;
  onViewDeal: (dealId: string) => void;
  statusFilter?: string | null;
  searchTerm?: string;
  channelFilter?: string | null;
}

const ATTENDEE_STATUS_FILTERS: Record<string, string[]> = {
  scheduled: ['invited', 'scheduled'],
  rescheduled: ['rescheduled'],
  completed: ['completed'],
  no_show: ['no_show'],
  canceled: ['cancelled', 'canceled'],
  contract_paid: ['contract_paid'],
};

const ATTENDEE_STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: typeof CheckCircle }> = {
  invited: { label: 'Agendada', variant: 'default', icon: CheckCircle },
  scheduled: { label: 'Agendada', variant: 'default', icon: CheckCircle },
  rescheduled: { label: 'Reagendada', variant: 'secondary', icon: AlertTriangle },
  completed: { label: 'Realizada', variant: 'outline', icon: CheckCircle },
  no_show: { label: 'No-show', variant: 'destructive', icon: XCircle },
  canceled: { label: 'Cancelada', variant: 'outline', icon: XCircle },
  cancelled: { label: 'Cancelada', variant: 'outline', icon: XCircle },
  contract_paid: { label: 'Contrato Pago', variant: 'default', icon: CheckCircle },
  approved: { label: 'Aprovado', variant: 'default', icon: CheckCircle },
  rejected: { label: 'Rejeitado', variant: 'destructive', icon: XCircle },
  refunded: { label: 'Reembolsado', variant: 'outline', icon: XCircle },
};

/**
 * Classificação de canal SIMPLIFICADA da Agenda R1 — baseada
 * EXCLUSIVAMENTE em tags do deal (case-insensitive, trim):
 * - A010 → deal tem tag "A010"
 * - ANAMNESE → deal tem tag "ANAMNESE"
 * - PLANILHA → deal tem tag "PLANILHA"
 * - OUTROS → qualquer outra coisa
 * Prioridade quando há múltiplas tags: A010 > ANAMNESE > PLANILHA.
 */
type SimpleChannel = 'A010' | 'ANAMNESE' | 'PLANILHA' | 'OUTROS' | 'PARCEIRO_50K' | 'OS';

/** Rótulo amigável exibido na tabela e no aviso "Filtrado por canal". */
const CHANNEL_LABEL: Record<SimpleChannel, string> = {
  A010: 'A010',
  ANAMNESE: 'ANAMNESE',
  PLANILHA: 'PLANILHA',
  OUTROS: 'OUTROS',
  PARCEIRO_50K: 'Parceiros 50k',
  OS: 'OS',
};

function classifySimple(opts: { tags: string[] }): SimpleChannel {
  const norm = opts.tags.map((t) => (t || '').trim().toUpperCase());
  if (norm.some((t) => t === 'A010')) return 'A010';
  if (norm.some((t) => t === 'ANAMNESE')) return 'ANAMNESE';
  if (norm.some((t) => t === 'PLANILHA')) return 'PLANILHA';
  return 'OUTROS';
}

/**
 * Classificação de canal da BU Crédito Imobiliário — baseada nas tags de
 * entrada do lead: 'parceiro-50k' (indicação de parceiro) e 'os' (ordem de
 * serviço). Qualquer outra combinação cai em OUTROS.
 */
function classifyCredito(tags: string[]): SimpleChannel {
  const norm = tags.map((t) => (t || '').trim().toLowerCase());
  if (norm.some((t) => t === 'parceiro-50k')) return 'PARCEIRO_50K';
  if (norm.some((t) => t === 'os')) return 'OS';
  return 'OUTROS';
}

/** Segmento ICP (aditivo): coluna dedicada crm_deals.icp_segment ('A' | 'B' | 'C'). */
type LeadSegment = string | null;

function resolveLeadSegment(icpSegment: unknown, allowCredito: boolean): LeadSegment {
  const original = (icpSegment ?? '').toString().trim();
  const v = original.toUpperCase();
  // BU Crédito Imobiliário usa a escala própria ICP / Parcial / Fora do ICP —
  // o LeadSegmentBadge já conhece esses rótulos, então devolvemos o valor
  // original (com a caixa de gravado) em vez de só A/B/C.
  if (allowCredito && (v === 'ICP' || v === 'PARCIAL' || v === 'FORA DO ICP')) return original;
  if (v === 'A' || v === 'B' || v === 'C') return v;
  return null;
}


/**
 * Hierarquia de atribuição do SDR (igual ao padrão dos relatórios):
 * booked_by do attendee > booked_by do slot > dono do negócio (owner_id).
 */
function resolveSdrName(att: any, meeting: any): string | null {
  const fromProfile = (p: any) => p?.full_name || p?.email || null;
  return (
    fromProfile(att?.booked_by_profile) ||
    fromProfile(meeting?.booked_by_profile) ||
    fromProfile(att?.deal?.owner_profile) ||
    fromProfile(meeting?.deal?.owner_profile) ||
    att?.deal?.owner_id ||
    meeting?.deal?.owner_id ||
    null
  );
}

interface AttendeeRow {
  meetingId: string;
  meetingStatus: string;
  scheduledAt: string;
  closerName: string | null;
  dealId: string | null;
  attendeeId: string;
  attendeeName: string;
  attendeePhone: string | null;
  attendeeStatus: string;
  isReschedule: boolean;
  /** Tipo real do slot ('r1' | 'r2') — usado na sincronização de estágio. */
  meetingType: 'r1' | 'r2';
  /** true quando a linha veio de um attendee real (não do slot) */
  hasAttendee: boolean;
  isPartner: boolean;
  parentAttendeeId: string | null;
  channel: SimpleChannel;
  segment: LeadSegment;
  sdrName: string | null;
}

export function MeetingsList({ meetings, isLoading, onViewDeal, statusFilter, searchTerm = '', channelFilter }: MeetingsListProps) {
  const updateStatus = useUpdateAttendeeAndSlotStatus();
  const cancelMeeting = useCancelMeeting();
  const [noShowRowId, setNoShowRowId] = useState<string | null>(null);
  const activeBU = useActiveBU();
  const isCredito = activeBU === 'credito';

  // Expand meetings into attendee-level rows
  const attendeeRows = useMemo((): AttendeeRow[] => {
    const rows: AttendeeRow[] = [];
    const validStatuses = statusFilter ? ATTENDEE_STATUS_FILTERS[statusFilter] || [statusFilter] : null;
    const search = searchTerm.trim().toLowerCase();
    const searchDigits = searchTerm.replace(/\D/g, '');

    for (const meeting of meetings) {
      if (meeting.attendees?.length) {
        for (const att of meeting.attendees) {
          // Skip partners - they share the slot with the main lead
          if (att.is_partner) continue;
          if (validStatuses && !validStatuses.includes(att.status || meeting.status)) continue;

          if (search.length >= 2) {
            const name = (att.attendee_name || att.contact?.name || '').toLowerCase();
            const phone = (att.attendee_phone || att.contact?.phone || '').replace(/\D/g, '');
            if (!name.includes(search) && !(searchDigits.length >= 2 && phone.includes(searchDigits))) continue;
          }

          const dealForChannel: any = (att as any).deal || meeting.deal;
          const rawTags = dealForChannel?.tags;
          const tagsArr: string[] = Array.isArray(rawTags)
            ? rawTags.map((t: any) => {
                if (typeof t === 'string') {
                  if (t.startsWith('{')) {
                    try { const p = JSON.parse(t); return p?.name || t; } catch { return t; }
                  }
                  return t;
                }
                return (t as any)?.name || '';
              })
            : [];
          const channel = isCredito ? classifyCredito(tagsArr) : classifySimple({ tags: tagsArr });

          if (channelFilter && channel !== channelFilter) continue;

          rows.push({
            meetingId: meeting.id,
            meetingStatus: meeting.status,
            scheduledAt: meeting.scheduled_at,
            closerName: meeting.closer?.name || null,
            dealId: att.deal_id || meeting.deal_id || null,
            attendeeId: att.id,
            attendeeName: att.attendee_name || att.contact?.name || 'Lead',
            attendeePhone: att.attendee_phone || att.contact?.phone || null,
            attendeeStatus: att.status || meeting.status,
            isReschedule: !!(att.parent_attendee_id && !att.is_partner &&
              !['contract_paid', 'completed', 'refunded', 'approved', 'rejected'].includes(att.status)),
            meetingType: meeting.meeting_type === 'r2' ? 'r2' : 'r1',
            hasAttendee: true,
            isPartner: !!att.is_partner,
            parentAttendeeId: att.parent_attendee_id || null,
            channel,
            segment: resolveLeadSegment(dealForChannel?.icp_segment, isCredito),
            sdrName: resolveSdrName(att, meeting),
          });
        }
      } else {
        const dealForChannel: any = meeting.deal;
        const rawTags = dealForChannel?.tags;
        const tagsArr: string[] = Array.isArray(rawTags)
          ? rawTags.map((t: any) => {
              if (typeof t === 'string') {
                if (t.startsWith('{')) {
                  try { const p = JSON.parse(t); return p?.name || t; } catch { return t; }
                }
                return t;
              }
              return (t as any)?.name || '';
            })
          : [];
        const channel = isCredito ? classifyCredito(tagsArr) : classifySimple({ tags: tagsArr });

        if (channelFilter && channel !== channelFilter) continue;

        // Slot without attendees - show slot-level info
        rows.push({
          meetingId: meeting.id,
          meetingStatus: meeting.status,
          scheduledAt: meeting.scheduled_at,
          closerName: meeting.closer?.name || null,
          dealId: meeting.deal_id || null,
          attendeeId: meeting.id,
          attendeeName: meeting.deal?.contact?.name || meeting.deal?.name || 'Sem lead',
          attendeePhone: meeting.deal?.contact?.phone || null,
          attendeeStatus: meeting.status,
          isReschedule: false,
          meetingType: meeting.meeting_type === 'r2' ? 'r2' : 'r1',
          hasAttendee: false,
          isPartner: false,
          parentAttendeeId: null,
          channel,
          segment: resolveLeadSegment(dealForChannel?.icp_segment, isCredito),
          sdrName: resolveSdrName(null, meeting),
        });
      }
    }
    return rows;
  }, [meetings, statusFilter, searchTerm, channelFilter, isCredito]);
  const { data: briefingMap } = useBriefingsResumo(attendeeRows.map(r => r.dealId || ''));

  /**
   * Grava o status no ATTENDEE (não no slot) e sincroniza o slot apenas para
   * completed/contract_paid de participante principal — mesma regra do
   * AgendaMeetingDrawer. Antes usava o id do slot e o negócio não mudava de
   * estágio no CRM.
   */
  const handleUpdateStatus = (
    row: AttendeeRow,
    status: string,
    outcome?: { reason: string; note?: string },
  ) => {
    updateStatus.mutate({
      attendeeId: row.attendeeId,
      status,
      meetingId: row.meetingId,
      syncSlot:
        ['completed', 'contract_paid'].includes(status) && !row.isPartner && !row.parentAttendeeId,
      meetingType: row.meetingType,
      outcomeReason: outcome?.reason,
      outcomeReasonNote: outcome?.note,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (attendeeRows.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhuma reunião encontrada
      </div>
    );
  }

  const channelCounts = {
    A010: 0,
    ANAMNESE: 0,
    PLANILHA: 0,
    OUTROS: 0,
    PARCEIRO_50K: 0,
    OS: 0,
  } as Record<SimpleChannel, number>;
  for (const r of attendeeRows) channelCounts[r.channel]++;
  const total = attendeeRows.length;

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-muted/30 border-b text-xs">
        <span className="text-muted-foreground">
          {channelFilter
            ? `Filtrado por canal: ${isCredito ? (CHANNEL_LABEL[channelFilter as SimpleChannel] || channelFilter) : channelFilter}`
            : 'Todos os canais'}
        </span>
        <div className="flex items-center gap-2">
          {!channelFilter && (
            isCredito ? (
              <>
                <Badge variant="outline" className="mcf-rotulo-neutro border-amber-400 text-amber-600">Parceiros 50k: {channelCounts.PARCEIRO_50K}</Badge>
                <Badge variant="outline" className="border-sky-400 text-sky-600">OS: {channelCounts.OS}</Badge>
                <Badge variant="outline" className="text-muted-foreground">OUTROS: {channelCounts.OUTROS}</Badge>
              </>
            ) : (
              <>
                <Badge variant="outline" className="mcf-rotulo-neutro border-blue-400 text-blue-600">A010: {channelCounts.A010}</Badge>
                <Badge variant="outline" className="mcf-rotulo-neutro border-purple-400 text-purple-600">ANAMNESE: {channelCounts.ANAMNESE}</Badge>
                <Badge variant="outline" className="mcf-rotulo-neutro border-emerald-400 text-emerald-600">PLANILHA: {channelCounts.PLANILHA}</Badge>
                <Badge variant="outline" className="text-muted-foreground">OUTROS: {channelCounts.OUTROS}</Badge>
              </>
            )
          )}
          <Badge variant="secondary" className="font-semibold">Total: {total}</Badge>
        </div>
      </div>
      <Table cartoes>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead>Data/Hora</TableHead>
            <TableHead>Lead</TableHead>
            <TableHead>Canal</TableHead>
            <TableHead>Segmento</TableHead>
            <TableHead>SDR</TableHead>
            <TableHead>Closer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {attendeeRows.map(row => {
            const statusConfig = ATTENDEE_STATUS_CONFIG[row.attendeeStatus] || ATTENDEE_STATUS_CONFIG.scheduled;
            const StatusIcon = statusConfig.icon;
            const canChangeStatus = ['invited', 'scheduled', 'rescheduled'].includes(row.attendeeStatus);

            return (
              <TableRow key={`${row.meetingId}-${row.attendeeId}`}>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {format(parseISO(row.scheduledAt), "dd/MM/yyyy", { locale: ptBR })}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {format(parseISO(row.scheduledAt), "HH:mm")}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium">{row.attendeeName}</span>
                      {row.isReschedule && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0 bg-orange-100 text-orange-700 border-orange-300 gap-0.5">
                          <ArrowRightLeft className="h-2.5 w-2.5" />
                          Remanej.
                        </Badge>
                      )}
                    </div>
                    <BriefingLinhas info={row.dealId ? briefingMap?.get(row.dealId) : undefined} />
                    {row.attendeePhone && (
                      <span className="text-sm text-muted-foreground">{row.attendeePhone}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[11px]',
                      row.channel === 'A010' && 'mcf-rotulo-neutro border-blue-400 text-blue-600',
                      row.channel === 'ANAMNESE' && 'mcf-rotulo-neutro border-purple-400 text-purple-600',
                      row.channel === 'PLANILHA' && 'mcf-rotulo-neutro border-emerald-400 text-emerald-600',
                      row.channel === 'PARCEIRO_50K' && 'mcf-rotulo-neutro border-amber-400 text-amber-600',
                      row.channel === 'OS' && 'border-sky-400 text-sky-600',
                      row.channel === 'OUTROS' && 'text-muted-foreground'
                    )}
                  >
                    {CHANNEL_LABEL[row.channel]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {row.segment ? (
                    <LeadSegmentBadge segment={row.segment} />
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </TableCell>

                <TableCell>
                  <span className={cn('text-sm', !row.sdrName && 'text-muted-foreground')}>
                    {row.sdrName || '-'}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="font-medium">{row.closerName || '-'}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={statusConfig.variant} className="gap-1">
                    <StatusIcon className="h-3 w-3" />
                    {statusConfig.label}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {row.dealId && (
                        <DropdownMenuItem onClick={() => onViewDeal(row.dealId!)}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Ver negócio
                        </DropdownMenuItem>
                      )}
                      {canChangeStatus && row.hasAttendee && (
                        <>
                          <DropdownMenuItem onClick={() => handleUpdateStatus(row, 'completed')}>
                            <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                            Marcar como realizada
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={(e) => {
                              e.preventDefault();
                              setNoShowRowId(row.attendeeId);
                            }}
                          >
                            <AlertTriangle className="h-4 w-4 mr-2 text-yellow-500" />
                            Marcar como no-show
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => cancelMeeting.mutate(row.meetingId)}
                            className="text-destructive"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Cancelar reunião
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Seletor de motivo do no-show (catálogo único) */}
                  <NoShowReasonPicker
                    open={noShowRowId === row.attendeeId}
                    onOpenChange={(v) => setNoShowRowId(v ? row.attendeeId : null)}
                    loading={updateStatus.isPending}
                    onConfirm={(payload) => {
                      handleUpdateStatus(row, 'no_show', payload);
                      setNoShowRowId(null);
                    }}
                  >
                    <span aria-hidden className="block h-0 w-0" />
                  </NoShowReasonPicker>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
