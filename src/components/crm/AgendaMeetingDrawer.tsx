import { EncaminhamentoPosVendaCard } from '@/components/crm/pos-venda/EncaminhamentoPosVendaCard';
import { RefundedBadge } from '@/components/crm/RefundedBadge';
import { MeetingBriefingSection } from '@/components/crm/briefing/MeetingBriefingSection';
import { useState, useEffect, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Phone, MessageCircle, Calendar, CheckCircle, XCircle, AlertTriangle, 
  ExternalLink, Clock, User, Mail, X, Save, Copy, Users, Plus, Trash2, Send, 
  Lock, DollarSign, UserCircle, StickyNote, Pencil, Check, ArrowRightLeft, Video, Link2, MessageSquareReply,
  Loader2, PlayCircle, Download, Minus, Sparkles, Tag, Unlink
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCloserMeetingLink } from '@/hooks/useCloserMeetingLink';
import { supabase } from '@/integrations/supabase/client';
import { useOutsideDetectionBatch } from '@/hooks/useOutsideDetection';
import { usePartnerProductDetectionBatch } from '@/hooks/usePartnerProductDetection';
import { useBUContext } from '@/contexts/BUContext';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { 
  MeetingSlot, 
  MeetingAttendee,
  useUpdateMeetingStatus, 
  useCancelMeeting, 
  useUpdateMeetingNotes,
  useAddMeetingAttendee,
  useRemoveMeetingAttendee,
  useMarkAttendeeNotified,
  useDeleteMeeting,
  useUpdateAttendeeAndSlotStatus,
  useUpdateAttendeeNotes,
  useUpdateAttendeePhone,
} from '@/hooks/useAgendaData';
import { MoveAttendeeModal } from './MoveAttendeeModal';
import { MoveEntireMeetingModal } from './MoveEntireMeetingModal';
import { AttendeeNotesSection } from './AttendeeNotesSection';
import { MovementHistorySection } from '@/components/sdr/MovementHistorySection';
import { LeadProfileSection } from '@/components/crm/LeadProfileSection';
import { LinkContractDialog } from './LinkContractDialog';
import { LinkedContractCard } from './LinkedContractCard';
import { VincularVendaDiretaDialog } from './VincularVendaDiretaDialog';
import { useVendasDiretasDoParticipante, useDesvincularVendaDireta } from '@/hooks/useVendaDiretaR1';
import { VincularVendaR2Dialog } from './VincularVendaR2Dialog';
import { useVendasDoParticipante, useDesvincularVenda } from '@/hooks/useVincularVendaR2';
import { formatCurrency } from '@/lib/formatters';
import { OutcomeRequiredModal } from '@/components/consorcio/OutcomeRequiredModal';
import { NoShowEvidenceDialog } from './NoShowEvidenceDialog';
import { NoShowReasonPicker } from './NoShowReasonPicker';
import { LeadNoShowEvidenceHistory } from './LeadNoShowEvidenceHistory';
import { LeadSegmentBadge } from '@/components/crm/LeadSegmentBadge';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useMyAgendaCapabilities } from '@/hooks/useMyAgendaCapabilities';
import { useAttendeeChannels, CHANNEL_EMOJI, CHANNEL_BADGE_CLASS } from '@/hooks/useAttendeeChannels';
import { useUpdateCRMDeal } from '@/hooks/useCRMData';
import { useCreateDealActivity } from '@/hooks/useDealActivities';
import { AgendadorEditor } from '@/components/crm/AgendadorEditor';
import { QualificationHistorySection } from './qualification/QualificationHistorySection';
import { CreditoEsteiraActions } from '@/components/crm/credito/CreditoEsteiraActions';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useMeetingRecording, type MeetingAiReviewEtapa, type TranscriptLine } from '@/hooks/useMeetingRecording';

const FOLLOWUP_CLOSER_STAGE_ID = 'c2d1b8f3-ae5a-4b2d-9f4c-3a6e7b9d0e02';

interface AgendaMeetingDrawerProps {
  meeting: MeetingSlot | null;
  relatedMeetings?: MeetingSlot[]; // Other meetings at the same time/closer
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReschedule: (meeting: MeetingSlot) => void;
  /** Visão completa de outro closer: só exibe, nenhuma ação que grava */
  somenteLeitura?: boolean;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  scheduled: { label: 'Agendada', color: 'bg-primary' },
  invited: { label: 'Convidado', color: 'bg-blue-400' },
  rescheduled: { label: 'Reagendada', color: 'bg-yellow-500' },
  completed: { label: 'Realizada', color: 'bg-green-500' },
  no_show: { label: 'No-show', color: 'bg-red-500' },
  canceled: { label: 'Cancelada', color: 'bg-muted' },
  contract_paid: { label: 'Contrato Pago', color: 'bg-emerald-600' },
};

// Parse reschedule history from notes
const parseRescheduleHistory = (notes: string | null | undefined) => {
  if (!notes) return { originalNote: null, reschedules: [] };
  
  const separator = '--- Reagendado em';
  const parts = notes.split(separator);
  
  if (parts.length <= 1) {
    return { originalNote: notes.trim() || null, reschedules: [] };
  }
  
  const originalNote = parts[0].trim() || null;
  const reschedules = parts.slice(1).map(part => {
    const lines = part.trim().split('\n');
    const dateMatch = lines[0]?.match(/^(\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2})/);
    const fromToMatch = lines[1]?.match(/De:\s*(.+?)\s*→\s*Para:\s*(.+)/);
    const motivoMatch = lines[2]?.match(/Motivo:\s*(.+)/);
    
    return {
      date: dateMatch?.[1] || 'Data não informada',
      from: fromToMatch?.[1] || 'N/A',
      to: fromToMatch?.[2] || 'N/A',
      reason: motivoMatch?.[1] || lines.slice(2).join(' ').replace('Motivo:', '').trim() || 'Não informado'
    };
  });
  
  return { originalNote, reschedules };
};

// Roles that can delete meetings (sdr só se tiver can_cancel_meeting=true)
const DELETE_ALLOWED_ROLES = ['admin', 'manager', 'coordenador'];

export function AgendaMeetingDrawer({ meeting, relatedMeetings = [], open, onOpenChange, onReschedule, somenteLeitura = false }: AgendaMeetingDrawerProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, user } = useAuth();
  const { activeBU } = useBUContext();
  const isCredito = activeBU === 'credito';
  const isSdr = role === 'sdr';
  const { canManageAgenda, canLinkContract, canCancelMeeting } = useMyAgendaCapabilities();
  const [closerNotes, setCloserNotes] = useState(meeting?.closer_notes || '');
  const [sdrNote, setSdrNote] = useState(meeting?.notes || '');
  
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [showVincularVendaR1Dialog, setShowVincularVendaR1Dialog] = useState(false);
  const [showNoShowConfirm, setShowNoShowConfirm] = useState(false);
  // Motivo do no-show escolhido no popover, aplicado após evidência/confirmação
  const [pendingNoShowReason, setPendingNoShowReason] = useState<{ reason: string; note?: string } | null>(null);
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [editedPhone, setEditedPhone] = useState('');
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showMoveEntireModal, setShowMoveEntireModal] = useState(false);
  const [showR2PromptDialog, setShowR2PromptDialog] = useState(false);
  const [showLinkContractDialog, setShowLinkContractDialog] = useState(false);
  const [showVendaDiretaDialog, setShowVendaDiretaDialog] = useState(false);
  const [contractPaidParticipant, setContractPaidParticipant] = useState<{ id: string; name: string; dealId: string | null } | null>(null);
  const [outcomeModalDeal, setOutcomeModalDeal] = useState<{ dealId: string; dealName: string; contactName: string; originId: string } | null>(null);
  
  const updateStatus = useUpdateMeetingStatus();
  const cancelMeeting = useCancelMeeting();
  const updateDeal = useUpdateCRMDeal();
  const createDealActivity = useCreateDealActivity();
  const [movingFollowup, setMovingFollowup] = useState(false);
  const updateNotes = useUpdateMeetingNotes();
  const addAttendee = useAddMeetingAttendee();
  const removeAttendee = useRemoveMeetingAttendee();
  const markNotified = useMarkAttendeeNotified();
  const deleteMeeting = useDeleteMeeting();
  const updateAttendeeAndSlotStatus = useUpdateAttendeeAndSlotStatus();
  const updateAttendeeNotes = useUpdateAttendeeNotes();
  const updateAttendeePhone = useUpdateAttendeePhone();
  

  // Check if user can delete meetings
  const canDeleteMeeting = (role && DELETE_ALLOWED_ROLES.includes(role)) || canCancelMeeting;
  
  // Check if user can transfer attendees
  const canTransfer = ['admin', 'manager', 'coordenador'].includes(role || '');

  const handleDeleteMeeting = () => {
    deleteMeeting.mutate(activeMeeting.id, {
      onSuccess: () => {
        onOpenChange(false);
      }
    });
  };

  // Handler to update participant status - uses combined mutation to prevent race condition
  // Syncs meeting_slots.status when the principal participant changes to completed/contract_paid
  // Note: no_show is individual per participant - should NOT sync to slot to avoid affecting other leads
  const handleParticipantStatusChange = (
    participantId: string,
    newStatus: string,
    outcome?: { reason: string; note?: string },
  ) => {
    const statusesToSync = ['completed', 'contract_paid'];
    const attendee = activeMeeting?.attendees?.find(a => a.id === participantId);
    const isPrincipal = attendee && !attendee.is_partner && !attendee.parent_attendee_id;
    const shouldSyncSlot = statusesToSync.includes(newStatus) && isPrincipal;

    updateAttendeeAndSlotStatus.mutate({
      attendeeId: participantId,
      status: newStatus,
      meetingId: activeMeeting?.id,
      syncSlot: shouldSyncSlot,
      meetingType: activeMeeting?.meeting_type === 'r2' ? 'r2' : 'r1',
      outcomeReason: outcome?.reason,
      outcomeReasonNote: outcome?.note,
    }, {
      onSuccess: () => {
        if (newStatus === 'no_show') {
          setShowNoShowConfirm(false);
          setPendingNoShowReason(null);
        }
      }
    });
  };

  const handleNoShowConfirm = () => {
    if (selectedParticipant) {
      handleParticipantStatusChange(
        selectedParticipant.id,
        'no_show',
        pendingNoShowReason ?? undefined,
      );
    }
  };

  // Apenas SDRs precisam anexar evidência + IA ao marcar No-Show.
  // Closers/Closer Sombra marcam direto, sem confirmação (decisão de produto).
  // Liderança (manager/admin) recebe um AlertDialog simples de confirmação.
  const requiresEvidence = role === 'sdr';
  const skipNoShowConfirm = role === 'closer' || role === 'closer_sombra';

  const handleContractPaid = () => {
    if (selectedParticipant) {
      // Store participant info for R2 prompt
      const participantName = selectedParticipant.name;
      const dealId = activeMeeting?.deal_id || null;
      
      handleParticipantStatusChange(selectedParticipant.id, 'contract_paid');
      
      // Show R2 scheduling prompt after contract paid
      setContractPaidParticipant({
        id: selectedParticipant.id,
        name: participantName,
        dealId
      });
      // Small delay to let the status update complete
      setTimeout(() => {
        setShowR2PromptDialog(true);
        // Invalidate pending leads query to update count
        queryClient.invalidateQueries({ queryKey: ['r2-pending-leads'] });
      }, 500);
    }
  };

  const handleCompleted = () => {
    if (!selectedParticipant) return;
    const participantName = selectedParticipant.name;
    const dealId = (selectedParticipant as any).dealId || activeMeeting?.deal_id || null;
    const dealName = activeMeeting?.deal?.name || participantName;
    const originId = (activeMeeting?.deal as any)?.origin_id || '';

    handleParticipantStatusChange(selectedParticipant.id, 'completed');

    // Para BU Consórcio, abrir modal de desfecho obrigatório após marcar Realizada
    if (activeBU === 'consorcio' && dealId) {
      setTimeout(() => {
        setOutcomeModalDeal({
          dealId,
          dealName,
          contactName: participantName,
          originId,
        });
      }, 400);
    }
  };

  // All meetings at this slot (main + related)
  const allMeetings = meeting ? [meeting, ...relatedMeetings.filter(m => m.id !== meeting.id)] : [];
  // Use first meeting as reference for slot data (closer, time, etc) - attendees are consolidated
  const activeMeeting = meeting;

  // Sync notes when active meeting changes (only reset participant selection)
  useEffect(() => {
    // Reset participant selection when meeting changes
    setSelectedParticipantId(null);
  }, [activeMeeting?.id]);

  // Get participants - needed before early return for useEffect dependency
  // Consolidate attendees from ALL meetings at this slot
  const getParticipantsListEarly = () => {
    if (!activeMeeting) return [];
    
    const allAttendees: { id: string; notes: string | null; closerNotes: string | null; dealId: string | null }[] = [];
    for (const m of allMeetings) {
      if (m.attendees) {
        allAttendees.push(...m.attendees.map(att => ({
          id: att.id,
          notes: att.notes,
          closerNotes: att.closer_notes,
          dealId: (att as any).deal_id || m.deal_id || null,
        })));
      }
    }
    return allAttendees;
  };
  
  const participantsEarly = getParticipantsListEarly();
  const selectedParticipantEarly = participantsEarly.find(p => p.id === selectedParticipantId) || participantsEarly[0];

  // Sync notes when selected participant changes - MUST be before any conditional return
  // Fallback: if attendee.notes is empty, use meeting_slots.notes
  useEffect(() => {
    const attendeeNotes = selectedParticipantEarly?.notes;
    const slotNotes = activeMeeting?.notes;
    setSdrNote(attendeeNotes || slotNotes || '');
    setCloserNotes(selectedParticipantEarly?.closerNotes || '');
  }, [selectedParticipantEarly?.id, selectedParticipantEarly?.notes, selectedParticipantEarly?.closerNotes, activeMeeting?.notes]);

  // Check if current user is the SDR who booked this meeting
  const isBookedBySdr = user?.id === activeMeeting?.booked_by;
  const canEditSdrNote = isBookedBySdr && (activeMeeting?.status === 'scheduled' || activeMeeting?.status === 'rescheduled');

  // Fetch SDR notes for the SELECTED participant's deal - MUST be before any conditional return
  const selectedDealId = selectedParticipantEarly?.dealId;
  const { data: sdrNotes } = useQuery({
    queryKey: ['deal-sdr-notes', selectedDealId],
    queryFn: async () => {
      if (!selectedDealId) return [];
      
      const { data, error } = await supabase
        .from('deal_activities')
        .select('id, description, created_at')
        .eq('deal_id', selectedDealId)
        .eq('activity_type', 'note')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!selectedDealId,
  });

  // Fetch dynamic meeting link based on closer, day and time - MUST be before any conditional return
  const { data: dynamicMeetingLink } = useCloserMeetingLink(
    activeMeeting?.closer_id,
    activeMeeting?.scheduled_at
  );

  // Collect attendees for Outside detection - MUST be before any conditional return
  const attendeesForOutsideCheck = useMemo(() => {
    return (activeMeeting?.attendees || []).map(att => ({
      id: att.id,
      email: att.contact?.email || null,
      meetingDate: activeMeeting?.scheduled_at || ''
    }));
  }, [activeMeeting?.attendees, activeMeeting?.scheduled_at]);

  // Hook to detect Outside leads (purchased contract before meeting) - MUST be before any conditional return
  const { data: outsideData = {} } = useOutsideDetectionBatch(attendeesForOutsideCheck);

  // Hook to detect partner products (Consórcio BU) - MUST be before any conditional return
  const attendeesForPartnerCheck = useMemo(() => {
    if (activeBU !== 'consorcio') return [];
    return (activeMeeting?.attendees || []).map(att => ({
      id: att.id,
      email: att.contact?.email || null,
    }));
  }, [activeMeeting?.attendees, activeBU]);

  const { data: partnerData = {} } = usePartnerProductDetectionBatch(attendeesForPartnerCheck);

  // Canal (A010 / ANAMNESE / Outro) por participante
  const channelInputs = useMemo(() => {
    return (activeMeeting?.attendees || []).map(att => ({
      id: att.id,
      email: att.contact?.email || (att as any).deal?.contact?.email || activeMeeting?.deal?.contact?.email || null,
      phone: att.attendee_phone || att.contact?.phone || activeMeeting?.deal?.contact?.phone || null,
      scheduledAt: activeMeeting?.scheduled_at,
      tags: ((att as any).deal?.tags) ?? (activeMeeting?.deal as any)?.tags ?? [],
    }));
  }, [activeMeeting?.attendees, activeMeeting?.scheduled_at, activeMeeting?.deal]);
  const channelMap = useAttendeeChannels(channelInputs);

  if (!meeting || !activeMeeting) return null;

  const contact = activeMeeting.deal?.contact;
  const statusInfo = STATUS_LABELS[activeMeeting.status] || STATUS_LABELS.scheduled;
  const isPending = activeMeeting.status === 'scheduled' || activeMeeting.status === 'rescheduled';
  const isCompleted = activeMeeting.status === 'completed';
  
  // Video conference link - use saved link first, fallback to dynamic link
  const videoConferenceLink = activeMeeting.video_conference_link || dynamicMeetingLink;

  // Format date/time for WhatsApp message
  const scheduledDate = parseISO(activeMeeting.scheduled_at);
  const formattedDateParam = format(scheduledDate, 'dd/MM/yyyy');
  const formattedTimeParam = format(scheduledDate, 'HH:mm');

  const handleCall = () => {
    if (contact?.phone) {
      window.open(`tel:${contact.phone}`, '_blank');
    }
  };

  const handleWhatsApp = () => {
    if (!contact?.phone) return;
    const phone = contact.phone.replace(/\D/g, '');
    window.open(`https://wa.me/55${phone}`, '_blank');
  };

  const handleViewDeal = () => {
    if (meeting.deal_id) {
      navigate(`/crm/negocios?deal=${meeting.deal_id}`);
      onOpenChange(false);
    }
  };

  const handleSaveCloserNotes = () => {
    if (!selectedParticipant) return;
    
    // All participants use the attendees table now
    updateAttendeeNotes.mutate({ 
      attendeeId: selectedParticipant.id, 
      field: 'closer_notes', 
      notes: closerNotes 
    });
  };

  const ensureProtocol = (url: string): string => {
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return 'https://' + url;
  };

  const handleCopyLink = () => {
    if (videoConferenceLink) {
      navigator.clipboard.writeText(ensureProtocol(videoConferenceLink));
      toast.success('Link copiado!');
    }
  };

  const handleOpenVideoConference = () => {
    if (videoConferenceLink) {
      window.open(ensureProtocol(videoConferenceLink), '_blank');
    } else {
      toast.error('Link de videoconferência não disponível.');
    }
  };

  const handleSendLinkViaWhatsApp = (phone: string, name: string) => {
    if (!phone) return;
    const formattedPhone = phone.replace(/\D/g, '');

    if (videoConferenceLink) {
      const safeLink = ensureProtocol(videoConferenceLink);
      const message = encodeURIComponent(
        `Olá ${name}! 👋\n\nSegue o link para nossa reunião (${formattedDateParam} às ${formattedTimeParam}):\n\n🔗 ${safeLink}\n\nÉ só clicar no link no horário agendado!\n\nAguardo você!`
      );
      window.open(`https://wa.me/55${formattedPhone}?text=${message}`, '_blank');
    } else {
      // Reunião sem link (ex.: passada): abre WhatsApp sem mensagem pré-pronta
      window.open(`https://wa.me/55${formattedPhone}`, '_blank');
    }
  };

  const handleAddPartner = () => {
    if (!partnerName.trim()) {
      toast.error('Informe o nome do sócio');
      return;
    }
    
    if (!selectedParticipant) {
      toast.error('Selecione um participante primeiro');
      return;
    }
    
    addAttendee.mutate({
      meetingSlotId: activeMeeting.id,
      dealId: selectedParticipant.dealId,
      attendeeName: partnerName,
      attendeePhone: partnerPhone || undefined,
      isPartner: true,
      parentAttendeeId: selectedParticipant.id,
    }, {
      onSuccess: () => {
        setPartnerName('');
        setPartnerPhone('');
        setShowAddPartner(false);
      }
    });
  };

  const handleRemoveAttendee = (attendeeId: string) => {
    removeAttendee.mutate(attendeeId);
  };

  const handleSendToAll = () => {
    const allParticipants = getParticipantsList();
    allParticipants.forEach(p => {
      if (p.phone) {
        handleSendLinkViaWhatsApp(p.phone, p.name);
      }
    });
  };

  // Get all participants from ALL meetings at this slot - consolidated view
  const getParticipantsList = () => {
    // Combine attendees from ALL meetings at the same slot
    const allAttendees: MeetingAttendee[] = [];
    for (const m of allMeetings) {
      if (m.attendees) {
        allAttendees.push(...m.attendees);
      }
    }
    
    // Create a map for parent attendee lookup
    const attendeeMap = new Map(allAttendees.map(a => [a.id, a]));
    
    return allAttendees.map(att => {
      // Find the meeting this attendee belongs to for fallback data
      const attendeeMeeting = allMeetings.find(m => m.attendees?.some(a => a.id === att.id)) || activeMeeting;
      
      // Fallback chain for name: attendee_name -> contact.name -> deal.name -> meeting.deal.contact.name -> meeting.deal.name -> 'Participante'
      const name = att.attendee_name 
        || att.contact?.name 
        || att.deal?.name
        || attendeeMeeting.deal?.contact?.name 
        || attendeeMeeting.deal?.name 
        || 'Participante';
      // Fallback chain for phone: attendee_phone -> contact.phone -> meeting.deal.contact.phone
      const phone = att.attendee_phone || att.contact?.phone || attendeeMeeting.deal?.contact?.phone;
      const parentAttendee = att.parent_attendee_id ? attendeeMap.get(att.parent_attendee_id) : null;
      
      return {
        id: att.id,
        name,
        phone,
        contactId: att.contact_id || parentAttendee?.contact_id || attendeeMeeting.contact_id,
        dealId: att.deal_id || parentAttendee?.deal_id || attendeeMeeting.deal_id,
        isPartner: att.is_partner || false,
        notifiedAt: att.notified_at,
        bookedBy: att.booked_by || parentAttendee?.booked_by || attendeeMeeting.booked_by,
        notes: att.notes,
        closerNotes: att.closer_notes,
        status: att.status || 'scheduled',
        contractPaidAt: att.contract_paid_at,
        refundedAt: (att as any).refunded_at ?? null,
        bookedByProfile: att.booked_by_profile || parentAttendee?.booked_by_profile || attendeeMeeting.booked_by_profile,
        parentAttendeeId: att.parent_attendee_id,
        parentAttendeeName: parentAttendee ? (parentAttendee.attendee_name || parentAttendee.contact?.name || 'Lead') : null,
        icpSegment: (att.deal as any)?.icp_segment ?? (attendeeMeeting.deal as any)?.icp_segment ?? null,
        slotId: attendeeMeeting.id, // Track which slot this attendee belongs to

      };
    });
  };

  const participants = getParticipantsList();
  
  // Selected participant.
  // IMPORTANTE: só fazemos fallback automático para o primeiro participante quando
  // há APENAS 1 lead no slot. Em slots multi-lead, exigimos seleção EXPLÍCITA do
  // SDR/Closer para evitar que ações destrutivas (no-show, contrato pago, realizada,
  // exclusão) sejam aplicadas ao lead errado — bug histórico onde o fallback silencioso
  // marcou no-show no lead de outro SDR.
  const selectedParticipant = participants.find(p => p.id === selectedParticipantId)
    || (participants.length === 1 ? participants[0] : undefined);
  
  // Check if current user can edit note for the selected participant
  // Roles que podem editar notas de qualquer SDR
  const NOTE_EDIT_ALLOWED_ROLES = ['admin', 'manager', 'coordenador'];
  const isNoteOwner = user?.id === selectedParticipant?.bookedBy;
  const hasElevatedRole = role && NOTE_EDIT_ALLOWED_ROLES.includes(role);
  const isEditableStatus = activeMeeting?.status === 'scheduled' || activeMeeting?.status === 'rescheduled';
  
  const canEditSelectedNote = (isNoteOwner || hasElevatedRole) && isEditableStatus;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col">
        <SheetHeader className="border-b p-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg">
              Reunião às {format(parseISO(meeting.scheduled_at), 'HH:mm')}
            </SheetTitle>
            {somenteLeitura && (
              <Badge variant="outline" className="text-xs">Somente leitura</Badge>
            )}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1 p-6 [&>[data-radix-scroll-area-viewport]>div]:!block">
          <div className="space-y-6">
            {/* Video Conference Link Section - Primary action */}
            {videoConferenceLink && (
              <div className="bg-green-500/10 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-sm text-green-700 dark:text-green-400">Entrar na Reunião</span>
                </div>
                <Button 
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                  onClick={handleOpenVideoConference}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Abrir Google Meet / Zoom
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Clique para entrar diretamente na sala de videoconferência
                </p>
              </div>
            )}

            {/* Copy meeting link */}
            {videoConferenceLink && (
              <Button 
                variant="secondary" 
                size="sm" 
                className="w-full"
                onClick={handleCopyLink}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copiar link da reunião
              </Button>
            )}

            {/* Reschedule Banner - Show if participant has reschedule history */}
            {(() => {
              const { reschedules } = parseRescheduleHistory(selectedParticipant?.notes);
              if (reschedules.length === 0) return null;
              
              const lastReschedule = reschedules[reschedules.length - 1];
              
              return (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="h-4 w-4 text-amber-600" />
                    <span className="font-medium text-sm text-amber-700 dark:text-amber-400">
                      ⚠️ Reagendamento ({reschedules.length}x)
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p><strong>Último:</strong> {lastReschedule.date}</p>
                    <p><strong>De:</strong> {lastReschedule.from}</p>
                    <p><strong>Para:</strong> {lastReschedule.to}</p>
                    <p><strong>Motivo:</strong> {lastReschedule.reason}</p>
                  </div>
                  {reschedules.length > 1 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-amber-600 hover:underline">
                        Ver histórico completo ({reschedules.length} reagendamentos)
                      </summary>
                      <div className="mt-2 space-y-2 pl-2 border-l-2 border-amber-500/30">
                        {reschedules.slice(0, -1).reverse().map((r, i) => (
                          <div key={i} className="text-muted-foreground">
                            <p className="font-medium">{r.date}</p>
                            <p>{r.from} → {r.to}</p>
                            <p className="italic">"{r.reason}"</p>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              );
            })()}

            {/* Participants Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">Participantes ({participants.length})</span>
              </div>

              {/* Participants List - Clickable */}
              <div className="space-y-2">
                {participants.map((p, idx) => (
                  <div 
                    key={p.id || idx} 
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all",
                      selectedParticipant?.id === p.id 
                        ? "bg-primary/20 ring-2 ring-primary" 
                        : "bg-muted/30 hover:bg-muted/50"
                    )}
                    onClick={() => setSelectedParticipantId(p.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div 
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-white font-bold",
                          selectedParticipant?.id === p.id && "ring-2 ring-offset-2 ring-primary"
                        )}
                        style={{ backgroundColor: activeMeeting.closer?.color || '#3B82F6' }}
                      >
                        {p.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{p.name}</span>
                          <RefundedBadge date={p.refundedAt} />
                          <LeadSegmentBadge segment={p.icpSegment} />
                          {p.isPartner && (

                            <Badge variant="outline" className="text-xs">
                              {p.parentAttendeeName ? `Sócio de ${p.parentAttendeeName.split(' ')[0]}` : 'Sócio'}
                            </Badge>
                          )}
                          {!p.isPartner && p.parentAttendeeId && 
                           !['contract_paid', 'completed', 'refunded', 'approved', 'rejected'].includes(p.status) && (
                            <Badge variant="outline" className="text-xs bg-orange-100 text-orange-700 border-orange-300 gap-1">
                              <ArrowRightLeft className="h-3 w-3" />
                              Remanejado
                            </Badge>
                          )}
                          {activeBU === 'consorcio' ? (
                            partnerData[p.id]?.isPartner && (
                              <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700 border-blue-300 gap-1">
                                <UserCircle className="h-3 w-3" />
                                Parceiro {partnerData[p.id]?.productLabel}
                              </Badge>
                            )
                          ) : (
                            outsideData[p.id]?.isOutside && (
                              <Badge variant="outline" className="text-xs bg-yellow-100 text-yellow-700 border-yellow-300 gap-1">
                                <DollarSign className="h-3 w-3" />
                                Outside {outsideData[p.id]?.contractDate && `- ${format(parseISO(outsideData[p.id].contractDate!), 'dd/MM')}`}
                              </Badge>
                            )
                          )}
                          {/* Individual Status Badge - contract_paid_at takes priority */}
                          {(() => {
                            // If contract_paid_at exists, always show "Contrato Pago" regardless of status field
                            const displayStatus = p.contractPaidAt ? 'contract_paid' : p.status;
                            if (!displayStatus || displayStatus === 'scheduled') return null;
                            return (
                              <Badge className={cn('text-xs text-white', STATUS_LABELS[displayStatus]?.color || 'bg-muted')}>
                                {STATUS_LABELS[displayStatus]?.label || displayStatus}
                              </Badge>
                            );
                          })()}
                          {/* Canal do lead */}
                          {(() => {
                            const ch = channelMap.get(p.id);
                            if (!ch) return null;
                            return (
                              <Badge variant="outline" className={cn('mcf-rotulo-neutro text-[11px] gap-1', CHANNEL_BADGE_CLASS[ch])}>
                                <span>{CHANNEL_EMOJI[ch]}</span>
                                {ch}
                              </Badge>
                            );
                          })()}
                          {selectedParticipant?.id === p.id && (
                            <Badge className="text-xs bg-primary">Selecionado</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {somenteLeitura ? (
                            <span className="text-xs text-muted-foreground">{p.phone || 'Sem telefone'}</span>
                          ) : editingPhoneId === p.id ? (
                            <>
                              <Input
                                value={editedPhone}
                                onChange={(e) => setEditedPhone(e.target.value)}
                                className="h-6 text-xs w-32"
                                placeholder="(XX) XXXXX-XXXX"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAttendeePhone.mutate({ attendeeId: p.id, phone: editedPhone }, {
                                    onSuccess: () => setEditingPhoneId(null)
                                  });
                                }}
                                disabled={updateAttendeePhone.isPending}
                              >
                                <Check className="h-3 w-3 text-green-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingPhoneId(null);
                                }}
                              >
                                <X className="h-3 w-3 text-muted-foreground" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <span className="text-xs text-muted-foreground">{p.phone || 'Sem telefone'}</span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditedPhone(p.phone || '');
                                  setEditingPhoneId(p.id);
                                }}
                              >
                                <Pencil className="h-3 w-3 text-muted-foreground" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {/* Botão Transferir - apenas para admins/managers/coordenadores */}
                      {!somenteLeitura && canTransfer && p.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedParticipantId(p.id!);
                            setShowMoveModal(true);
                          }}
                          title="Transferir participante"
                        >
                          <ArrowRightLeft className="h-4 w-4 text-purple-600" />
                        </Button>
                      )}
                      {p.phone && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSendLinkViaWhatsApp(p.phone!, p.name);
                          }}
                          title="Abrir WhatsApp"
                        >
                          <MessageCircle className="h-4 w-4 text-green-600" />
                        </Button>
                      )}
                      {!somenteLeitura && participants.length > 1 && p.id && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveAttendee(p.id!);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Add Partner Button - Only show if participant is selected and is NOT already a partner */}
              {!somenteLeitura && isPending && selectedParticipant && !selectedParticipant.isPartner && participants.length < 6 && (
                <>
                  {!showAddPartner ? (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                      onClick={() => setShowAddPartner(true)}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Adicionar Sócio de {selectedParticipant.name.split(' ')[0]}
                    </Button>
                  ) : (
                    <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Adicionando sócio vinculado a: <strong>{selectedParticipant.name}</strong>
                      </p>
                      <Input
                        placeholder="Nome do sócio"
                        value={partnerName}
                        onChange={(e) => setPartnerName(e.target.value)}
                      />
                      <Input
                        placeholder="Telefone (opcional)"
                        value={partnerPhone}
                        onChange={(e) => setPartnerPhone(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          onClick={handleAddPartner}
                          disabled={addAttendee.isPending}
                        >
                          Adicionar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => setShowAddPartner(false)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
              
              <p className="text-xs text-muted-foreground text-center">
                Clique em um participante para ver suas informações e notas específicas
              </p>
            </div>

            {(((selectedParticipant as any)?.dealId) || activeMeeting?.deal_id) && (
              <EncaminhamentoPosVendaCard dealId={(selectedParticipant as any)?.dealId || activeMeeting?.deal_id} />
            )}

            <MeetingBriefingSection
              participantes={participants.map((p, i) => ({ key: p.id || String(i), nome: p.name, dealId: p.dealId ?? null, contactId: p.contactId ?? null }))}
            />

            <Separator />

            {/* SDR Info Section - Based on Selected Participant */}
            {selectedParticipant && (
              <>
                <div className="bg-blue-500/10 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <UserCircle className="h-4 w-4 text-blue-600" />
                      <span className="font-medium text-sm text-blue-700 dark:text-blue-400">
                        SDR que Agendou {selectedParticipant.name.split(' ')[0]}
                      </span>
                    </div>
                    {selectedParticipant.isPartner && (
                      <Badge variant="outline" className="text-xs">Sócio</Badge>
                    )}
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground mt-1" />
                    {somenteLeitura ? (
                      <span>{selectedParticipant.bookedByProfile?.full_name || '—'}</span>
                    ) : (
                    <AgendadorEditor
                      attendeeId={selectedParticipant.id}
                      nomeAtual={selectedParticipant.bookedByProfile?.full_name || null}
                      bookedById={selectedParticipant.bookedBy || null}
                    />
                    )}
                  </div>
                  {selectedParticipant.bookedByProfile?.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{selectedParticipant.bookedByProfile.email}</span>
                    </div>
                  )}
                  
                  {/* Histórico de qualificação (Resumo IA da ligação ou questionário WhatsApp + print) */}
                  <QualificationHistorySection dealId={selectedParticipant.dealId} />

                  {/* All Notes Section - unified view including scheduling notes */}
                  <div className="pt-2 border-t border-blue-500/20">
                    <AttendeeNotesSection
                      attendeeId={selectedParticipant.id}
                      dealId={selectedParticipant.dealId}
                      participantName={selectedParticipant.name}
                      canAddNotes={!somenteLeitura}
                    />
                  </div>

                  {/* Notas do SDR sobre o lead (do deal) - show for participants linked to main contact */}
                  {sdrNotes && sdrNotes.length > 0 && (
                    <div className="pt-2 border-t border-blue-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <StickyNote className="h-4 w-4 text-blue-600" />
                        <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                          Notas do SDR sobre {selectedParticipant?.name?.split(' ')[0] || 'o Lead'} ({sdrNotes.length})
                        </span>
                      </div>
                      <ScrollArea className="max-h-[120px]">
                        <div className="space-y-2">
                          {sdrNotes.map((note) => (
                            <div key={note.id} className="bg-white/50 dark:bg-black/20 rounded p-2">
                              <p className="text-sm whitespace-pre-wrap">{note.description}</p>
                              <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(note.created_at!), { addSuffix: true, locale: ptBR })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </div>
                {/* Perfil do Lead (Anamnese) */}
                <LeadProfileSection contactId={selectedParticipant?.contactId} />
                <Separator />
              </>
            )}

            {/* Meeting Info Card */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="font-medium">
                  {format(parseISO(activeMeeting.scheduled_at), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <span>
                  {format(parseISO(activeMeeting.scheduled_at), 'HH:mm')} - {activeMeeting.duration_minutes}min
                </span>
                {isPending && !somenteLeitura && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 ml-auto"
                    onClick={() => onReschedule(activeMeeting)}
                  >
                    <Pencil className="h-3 w-3 text-muted-foreground hover:text-primary" />
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span>Closer: {activeMeeting.closer?.name}</span>
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: activeMeeting.closer?.color || '#3B82F6' }}
                />
              </div>
              <div className="flex items-center gap-2">
                <Badge className={cn('gap-1', statusInfo.color, 'text-white')}>
                  {statusInfo.label}
                </Badge>
              </div>
            </div>

            {/* Quick Actions - Per Participant - ALWAYS VISIBLE */}
            {!somenteLeitura && !selectedParticipant && participants.length > 1 && (
              <>
                <Separator />
                <div className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm text-yellow-700 dark:text-yellow-300 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <strong>Selecione um participante acima</strong> para alterar status (No-Show, Realizada, Contrato Pago).
                    Este horário tem {participants.length} convidados — é necessário escolher qual lead será afetado.
                  </div>
                </div>
              </>
            )}
            {selectedParticipant && (
              <>
                <Separator />
                {!somenteLeitura && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm text-muted-foreground">
                      Alterar status de: {selectedParticipant.name.split(' ')[0]}
                    </h4>
                    <Badge className={cn(
                      'text-xs',
                      STATUS_LABELS[selectedParticipant.status || 'scheduled']?.color || 'bg-muted',
                      'text-white'
                    )}>
                      {STATUS_LABELS[selectedParticipant.status || 'scheduled']?.label || 'Agendada'}
                    </Badge>
                  </div>
                  
                  {/* Status Flow Buttons - Bidirectional */}
                  <div className="grid grid-cols-2 gap-2">
                    {/* Agendada/Voltar */}
                    {(canManageAgenda || !isSdr) && selectedParticipant.status !== 'scheduled' && selectedParticipant.status !== 'contract_paid' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "flex-col h-14 gap-1",
                          selectedParticipant.status === 'scheduled' 
                            ? "bg-primary/10 border-primary text-primary" 
                            : "text-muted-foreground hover:text-primary hover:bg-primary/5"
                        )}
                        onClick={() => handleParticipantStatusChange(selectedParticipant.id, 'scheduled')}
                        disabled={updateAttendeeAndSlotStatus.isPending || selectedParticipant.status === 'scheduled'}
                      >
                        <Calendar className="h-4 w-4" />
                        <span className="text-xs">Voltar p/ Agendada</span>
                      </Button>
                    )}
                    
                    {/* No-Show */}
                    {selectedParticipant.status !== 'contract_paid' && (
                      <NoShowReasonPicker
                        loading={updateAttendeeAndSlotStatus.isPending}
                        align="center"
                        onConfirm={(payload) => {
                          if (skipNoShowConfirm) {
                            // Closer / Closer Sombra: marca direto, sem confirmação
                            handleParticipantStatusChange(selectedParticipant.id, 'no_show', payload);
                          } else {
                            // SDR (evidência + IA) ou liderança (confirmação simples)
                            setPendingNoShowReason(payload);
                            setShowNoShowConfirm(true);
                          }
                        }}
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "flex-col h-14 gap-1",
                            selectedParticipant.status === 'no_show' 
                              ? "bg-red-500/10 border-red-500 text-red-600" 
                              : "text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50 dark:hover:bg-yellow-950/20"
                          )}
                          disabled={updateAttendeeAndSlotStatus.isPending || selectedParticipant.status === 'no_show'}
                        >
                          <AlertTriangle className="h-4 w-4" />
                          <span className="text-xs">{selectedParticipant.status === 'no_show' ? 'No-Show ✓' : 'No-Show'}</span>
                        </Button>
                      </NoShowReasonPicker>
                    )}
                    
                    {/* Realizada */}
                    {(canManageAgenda || !isSdr) && selectedParticipant.status !== 'contract_paid' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "flex-col h-14 gap-1",
                          selectedParticipant.status === 'completed' 
                            ? "bg-green-500/10 border-green-500 text-green-600" 
                            : "text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-950/20"
                        )}
                        onClick={handleCompleted}
                        disabled={updateAttendeeAndSlotStatus.isPending || selectedParticipant.status === 'completed'}
                      >
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-xs">{selectedParticipant.status === 'completed' ? 'Realizada ✓' : 'Realizada'}</span>
                      </Button>
                    )}

                    {/* Follow-up Closer - destaque imediato após marcar R1 Realizada */}
                    {activeBU !== 'consorcio' && !isCredito && selectedParticipant.status === 'completed' && (selectedParticipant as any).dealId && (
                      <div className="col-span-2 animate-in fade-in slide-in-from-top-1 duration-300">
                        <Button
                          variant="default"
                          size="sm"
                          disabled={movingFollowup}
                          className="w-full h-14 gap-2 bg-amber-600 text-white hover:bg-amber-700 focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
                          onClick={async () => {
                            const dealId = (selectedParticipant as any).dealId as string;
                            try {
                              setMovingFollowup(true);
                              const { data: deal, error: dErr } = await supabase
                                .from('crm_deals')
                                .select('id, stage_id')
                                .eq('id', dealId)
                                .maybeSingle();
                              if (dErr) throw dErr;
                              if (!deal) throw new Error('Negócio não encontrado');
                              const fromStage = deal.stage_id;
                              await updateDeal.mutateAsync({ id: dealId, stage_id: FOLLOWUP_CLOSER_STAGE_ID } as any);
                              // stage_change é registrado pelo trigger
                              // trg_log_deal_stage_change em crm_deals — não duplicar aqui.
                              toast.success('Movido para Follow-up Closer');
                            } catch (e: any) {
                              console.error('[Follow-up] failed', e);
                              toast.error(e?.message || 'Falha ao mover para Follow-up');
                            } finally {
                              setMovingFollowup(false);
                            }
                          }}
                        >
                          <MessageSquareReply className="h-5 w-5" />
                          <div className="flex flex-col items-start leading-tight">
                            <span className="text-sm font-semibold">Mover para Follow-up Closer</span>
                            <span className="text-[10px] font-normal opacity-90">Não fechou contrato ainda? Continue acompanhando o lead</span>
                          </div>
                        </Button>
                      </div>
                    )}
                    
                    {/* Badge Contrato Pago (somente exibição - marcado via automação) */}
                    {selectedParticipant.status === 'contract_paid' && (
                      <div className="flex-col h-14 gap-1 px-3 flex items-center justify-center bg-emerald-500/10 border border-emerald-500 text-emerald-600 rounded-md">
                        <DollarSign className="h-4 w-4" />
                        <span className="text-xs font-medium">Contrato Pago ✓</span>
                      </div>
                    )}
                    
                    {/* Mover para outra reunião */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-col h-14 gap-1 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/20"
                      onClick={() => setShowMoveModal(true)}
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                      <span className="text-xs">Mover</span>
                    </Button>
                    
                    {/* Vincular Contrato - Show for completed status without contract_paid (not for Consórcio) */}
                    {(canLinkContract || !isSdr) && activeBU !== 'consorcio' && !isCredito && selectedParticipant.status === 'completed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-col h-14 gap-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                        onClick={() => setShowLinkContractDialog(true)}
                      >
                        <Link2 className="h-4 w-4" />
                        <span className="text-xs">Vincular Contrato</span>
                      </Button>
                    )}

                    {/* Vincular venda direta (A003 / A001) — NÃO é contrato pago; qualquer status */}
                    {(canLinkContract || !isSdr) && activeBU !== 'consorcio' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-col h-14 gap-1 text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-950/20"
                        onClick={() => setShowVendaDiretaDialog(true)}
                      >
                        <Tag className="h-4 w-4" />
                        <span className="text-xs">Vincular venda direta</span>
                      </Button>
                    )}

                    {/* War Room: vincular venda (conta como venda realizada, NÃO contrato pago) */}
                    {canLinkContract && activeBU === 'solar' && !selectedParticipant.isPartner && selectedParticipant.status !== 'canceled' && selectedParticipant.status !== 'cancelled' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-col h-14 gap-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                        onClick={() => setShowVincularVendaR1Dialog(true)}
                      >
                        <Link2 className="h-4 w-4" />
                        <span className="text-xs">Vincular venda</span>
                      </Button>
                    )}

                  </div>
                </div>
                )}

                {/* Esteira pós-R1 da BU Crédito */}
                {!somenteLeitura && isCredito && selectedParticipant.status === 'completed' && (selectedParticipant as any).dealId && (
                  <CreditoEsteiraActions dealId={(selectedParticipant as any).dealId} />
                )}

                {/* Detalhes do contrato vinculado */}
                {selectedParticipant.status === 'contract_paid' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Link2 className="h-4 w-4 text-emerald-600" />
                      <h4 className="font-medium text-sm">Contrato vinculado (A000 — contrato pago)</h4>
                    </div>
                    <LinkedContractCard
                      attendeeId={selectedParticipant.id}
                      canUnlink={!somenteLeitura && (canLinkContract || !isSdr)}
                    />
                  </div>
                )}

                {/* Venda direta vinculada (A003 / A001) — separada do contrato */}
                {activeBU !== 'consorcio' && (
                  <VendaDiretaVinculadaBlock
                    attendeeId={selectedParticipant.id}
                    canUnlink={!somenteLeitura && (canLinkContract || !isSdr)}
                  />
                )}

                {activeBU === 'solar' && (
                  <VendaVinculadaR1Block
                    attendeeId={selectedParticipant.id}
                    canUnlink={!somenteLeitura && canLinkContract}
                  />
                )}

                {/* Alerta Pós-Reunião para Consórcio */}
                {activeBU === 'consorcio' && selectedParticipant.status === 'completed' && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span className="font-medium text-sm text-amber-700 dark:text-amber-400">
                        Pendente: Definir resultado da reunião
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Envie uma proposta ou marque como Sem Sucesso na aba Venda Consórcio.
                    </p>
                    <Button size="sm" variant="outline" onClick={() => navigate('/consorcio/crm/venda-consorcio')}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Ir para Venda Consórcio
                    </Button>
                  </div>
                )}

              </>
            )}



            {/* Closer Notes - Per Participant */}
            {selectedParticipant && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground">
                    Notas da Closer para: {selectedParticipant.name.split(' ')[0]}
                  </h4>
                  {somenteLeitura ? (
                    <p className="text-sm whitespace-pre-wrap rounded-md bg-muted/50 p-3">
                      {selectedParticipant.closerNotes || 'Sem notas.'}
                    </p>
                  ) : (<>
                  <Textarea
                    value={closerNotes}
                    onChange={(e) => setCloserNotes(e.target.value)}
                    placeholder={`Escreva suas observações sobre ${selectedParticipant.name.split(' ')[0]}...`}
                    rows={4}
                  />
                  <Button 
                    size="sm" 
                    onClick={handleSaveCloserNotes}
                    disabled={
                      updateNotes.isPending || 
                      updateAttendeeNotes.isPending || 
                      closerNotes === (selectedParticipant.closerNotes || '')
                    }
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Salvar Notas
                  </Button>
                  </>)}
                </div>
              </>
            )}

            {/* Movement History Section */}
            {selectedParticipant && (
              <>
                <Separator />
                <MovementHistorySection attendeeId={selectedParticipant.id} />
                <Separator />
                <LeadNoShowEvidenceHistory dealId={activeMeeting?.deal_id || null} />
              </>
            )}

            {/* Gravação MeetGeek + Avaliação de aderência ao script */}
            <MeetingRecordingSection meetingSlotId={activeMeeting?.id || null} />



            {/* No-Show Confirmation Dialog */}
            {requiresEvidence ? (
              <NoShowEvidenceDialog
                open={showNoShowConfirm}
                onOpenChange={setShowNoShowConfirm}
                leadPhone={selectedParticipant?.phone || null}
                leadName={selectedParticipant?.name || null}
                dealId={selectedParticipant?.dealId || activeMeeting?.deal_id || null}
                meetingSlotId={activeMeeting?.id || null}
                attendeeId={selectedParticipant?.id || null}
                meetingScheduledAt={activeMeeting?.scheduled_at || null}
                buOriginId={(activeMeeting as any)?.origin_id || null}
                performedByRole={role}
                meetingType="R1"
                confirmLoading={updateAttendeeAndSlotStatus.isPending}
                onConfirm={async () => {
                  await new Promise<void>((resolve) => {
                    handleNoShowConfirm();
                    // mutation onSuccess fecha o dialog e reseta state
                    setTimeout(resolve, 0);
                  });
                }}
              />
            ) : (
            <AlertDialog open={showNoShowConfirm} onOpenChange={setShowNoShowConfirm}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-600" />
                    Confirmar No-Show
                  </AlertDialogTitle>
                  <AlertDialogDescription className="space-y-2">
                    <p>Ao marcar esta reunião como No-Show:</p>
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      <li>O status será alterado para "No-Show"</li>
                      <li>O SDR <strong>{selectedParticipant?.bookedByProfile?.full_name || 'responsável'}</strong> será alertado</li>
                      <li>O lead deverá ser reagendado pelo SDR</li>
                    </ul>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleNoShowConfirm}
                    className="bg-yellow-600 hover:bg-yellow-700"
                  >
                    Confirmar No-Show
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            )}

            {/* Delete button - Only visible for coordenador and above */}
            {!somenteLeitura && canDeleteMeeting && (
              <>
                <Separator />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="w-full"
                      disabled={deleteMeeting.isPending}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {deleteMeeting.isPending ? 'Excluindo...' : 'Excluir Permanentemente'}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir reunião?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação não pode ser desfeita. A reunião será excluída permanentemente do sistema.
                        {(activeMeeting?.attendees?.length ?? 0) > 1 && (
                          <span className="block mt-3 p-3 rounded-md bg-destructive/10 border border-destructive/30 text-destructive font-medium">
                            ⚠️ Atenção: este horário possui <strong>{activeMeeting.attendees.length} convidados</strong>. Ao excluir, <strong>TODOS</strong> serão removidos do slot — não apenas o lead que você está visualizando. Os outros leads voltarão para o estágio anterior sem reunião marcada.
                            <br /><br />
                            Tem certeza absoluta que deseja excluir a reunião inteira?
                          </span>
                        )}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Voltar</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handleDeleteMeeting}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}

            {/* Reschedule Entire Meeting Button */}
            {!somenteLeitura && (
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/20"
              onClick={() => onReschedule(activeMeeting)}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Reagendar Reunião Inteira
            </Button>
            )}

            {/* Move Entire Meeting (Coordenador+) */}
            {!somenteLeitura && canTransfer && (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/20"
                onClick={() => setShowMoveEntireModal(true)}
              >
                <ArrowRightLeft className="h-4 w-4 mr-2" />
                Mover Reunião Inteira
              </Button>
            )}

            {/* View Deal Button */}
            {meeting.deal_id && (
              <Button variant="secondary" className="w-full" onClick={handleViewDeal}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Ver Negócio Completo
              </Button>
            )}
          </div>
        </ScrollArea>

        {/* Move Attendee Modal */}
        {!somenteLeitura && (<>
        <MoveAttendeeModal
          attendee={selectedParticipant ? {
            id: selectedParticipant.id,
            name: selectedParticipant.name,
            isPartner: selectedParticipant.isPartner,
          } : null}
          currentMeetingId={activeMeeting?.id || null}
          currentMeetingDate={activeMeeting?.scheduled_at ? new Date(activeMeeting.scheduled_at) : undefined}
          currentAttendeeStatus={selectedParticipant?.status}
          currentCloserId={activeMeeting?.closer?.id}
          currentCloserName={activeMeeting?.closer?.name}
          open={showMoveModal}
          onOpenChange={setShowMoveModal}
        />

        <MoveEntireMeetingModal
          meeting={activeMeeting as any}
          open={showMoveEntireModal}
          onOpenChange={setShowMoveEntireModal}
        />
        </>)}
      </SheetContent>

      {/* R2 Scheduling Prompt Dialog */}
      <Dialog open={showR2PromptDialog && !somenteLeitura} onOpenChange={setShowR2PromptDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle className="h-5 w-5" />
              Contrato Pago Registrado!
            </DialogTitle>
            <DialogDescription className="pt-2">
              O lead <strong>{contractPaidParticipant?.name}</strong> teve o contrato marcado como pago.
              <br /><br />
              Deseja agendar a reunião R2 agora?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setShowR2PromptDialog(false)}
            >
              Depois
            </Button>
            <Button 
              className="bg-purple-600 hover:bg-purple-700"
              onClick={() => {
                setShowR2PromptDialog(false);
                onOpenChange(false);
                navigate('/crm/agenda-r2');
              }}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Agendar R2 Agora
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedParticipant && !somenteLeitura && activeBU === 'solar' && (
        <VincularVendaR2Dialog
          open={showVincularVendaR1Dialog}
          onOpenChange={setShowVincularVendaR1Dialog}
          attendeeId={selectedParticipant.id}
          attendeeName={selectedParticipant.name}
          meetingLabel="R1"
        />
      )}

      {selectedParticipant && !somenteLeitura && (
        <VincularVendaDiretaDialog
          open={showVendaDiretaDialog}
          onOpenChange={setShowVendaDiretaDialog}
          attendeeId={selectedParticipant.id}
          attendeeName={selectedParticipant.name}
        />
      )}

      {/* Link Contract Dialog */}
      {selectedParticipant && !somenteLeitura && (
        <LinkContractDialog
          open={showLinkContractDialog}
          onOpenChange={setShowLinkContractDialog}
          attendeeId={selectedParticipant.id}
          attendeeName={selectedParticipant.name}
          dealId={selectedParticipant.dealId}
        />
      )}

      {outcomeModalDeal && !somenteLeitura && (
        <OutcomeRequiredModal
          open={!!outcomeModalDeal}
          onOpenChange={(v) => !v && setOutcomeModalDeal(null)}
          dealId={outcomeModalDeal.dealId}
          dealName={outcomeModalDeal.dealName}
          contactName={outcomeModalDeal.contactName}
          originId={outcomeModalDeal.originId}
        />
      )}
    </Sheet>
  );
}

// ============================================================
// Seção de gravação MeetGeek + avaliação de aderência ao script
// ============================================================

const scoreClass = (valor: number | null | undefined, limites: [number, number]) => {
  if (valor === null || valor === undefined) return 'text-muted-foreground';
  if (valor < limites[0]) return 'text-destructive';
  if (valor <= limites[1]) return 'text-yellow-600 dark:text-yellow-500';
  return 'text-green-600 dark:text-green-500';
};

function EtapaStatusIcon({ cumpriu }: { cumpriu?: string }) {
  if (cumpriu === 'sim') return <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />;
  if (cumpriu === 'nao') return <XCircle className="h-4 w-4 text-destructive shrink-0" />;
  return <Minus className="h-4 w-4 text-muted-foreground shrink-0" />;
}

interface MeetGeekHighlight {
  label: string;
  highlightText: string;
}

// Links do MeetGeek abrem a transcricao no timestamp exato: forcamos nova aba.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.nodeName === 'A') {
    (node as Element).setAttribute('target', '_blank');
    (node as Element).setAttribute('rel', 'noopener noreferrer');
  }
});

function sanitizarHtmlMeetGeek(bruto: string | null | undefined): string | null {
  if (!bruto || !bruto.trim()) return null;
  const limpo = DOMPurify.sanitize(bruto, {
    ALLOWED_TAGS: ['strong', 'b', 'em', 'i', 'u', 'p', 'br', 'ul', 'ol', 'li', 'a', 'span'],
    ALLOWED_ATTR: ['href', 'title', 'style'],
  });
  return limpo.trim().length > 0 ? limpo : null;
}

const MG_RESUMO_CSS = `
.mg-resumo { font-size: 13px; line-height: 1.6; color: var(--text-primary, inherit); }
.mg-resumo p { margin: 4px 0; }
.mg-resumo ul, .mg-resumo ol { padding-left: 18px; margin: 4px 0; }
.mg-resumo ul { list-style: disc; }
.mg-resumo ol { list-style: decimal; }
.mg-resumo li { margin: 4px 0; }
.mg-resumo strong, .mg-resumo b { font-weight: 500; }
.mg-resumo a { color: var(--text-accent, hsl(var(--primary))); text-decoration: underline; }
.mg-destaque-label { font-size: 12px; font-weight: 500; }
.mg-destaque-texto { font-size: 13px; line-height: 1.6; color: var(--text-secondary, hsl(var(--muted-foreground))); }
`;


function MeetingRecordingSection({ meetingSlotId }: { meetingSlotId: string | null }) {
  const { data, isLoading } = useMeetingRecording(meetingSlotId);
  const [loadingLink, setLoadingLink] = useState(false);

  const recording = data?.recording || null;
  const review = data?.review || null;

  const etapas: MeetingAiReviewEtapa[] = useMemo(() => {
    const raw = Array.isArray(review?.etapas) ? (review!.etapas as MeetingAiReviewEtapa[]) : [];
    return [...raw].sort((a, b) => (a?.ordem ?? 0) - (b?.ordem ?? 0));
  }, [review]);

  const falas: TranscriptLine[] = useMemo(
    () => (Array.isArray(recording?.transcript) ? (recording!.transcript as TranscriptLine[]) : []),
    [recording],
  );

  const pontosFortes: string[] = Array.isArray(review?.pontos_fortes) ? (review!.pontos_fortes as string[]) : [];
  const pontosMelhoria: string[] = Array.isArray(review?.pontos_melhoria) ? (review!.pontos_melhoria as string[]) : [];

  const resumoHtml = useMemo(() => {
    const s: any = recording?.summary;
    const bruto = typeof s === 'string' ? s : typeof s?.summary === 'string' ? s.summary : null;
    return sanitizarHtmlMeetGeek(bruto);
  }, [recording]);

  const insightsHtml = useMemo(() => {
    const s: any = recording?.summary;
    return sanitizarHtmlMeetGeek(typeof s?.ai_insights === 'string' ? s.ai_insights : null);
  }, [recording]);

  const highlights: MeetGeekHighlight[] = useMemo(() => {
    const h: any = recording?.highlights;
    const lista = Array.isArray(h?.highlights) ? h.highlights : Array.isArray(h) ? h : [];
    return lista
      .map((item: any) => ({
        label: typeof item?.label === 'string' ? item.label : '',
        highlightText: typeof item?.highlightText === 'string' ? item.highlightText : '',
      }))
      .filter((item: MeetGeekHighlight) => item.label.trim().length > 0 || item.highlightText.trim().length > 0);
  }, [recording]);


  const handleAssistir = async () => {
    if (!recording?.id) return;
    setLoadingLink(true);
    try {
      const { data: resp, error } = await supabase.functions.invoke('meetgeek-gravacao', {
        body: { recording_id: recording.id },
      });

      if (error) {
        const status = (error as any)?.context?.status ?? (error as any)?.status;
        let corpo: any = null;
        try {
          corpo = await (error as any)?.context?.json?.();
        } catch {
          corpo = null;
        }
        const codigo = corpo?.erro;

        if (status === 410 || codigo === 'gravacao_expirada') {
          toast.error('Esta gravação não está mais disponível no MeetGeek');
        } else if (status === 429 || codigo === 'limite') {
          toast.error('Limite atingido, tente novamente em alguns minutos');
        } else if (status === 403) {
          toast.error('Você não tem permissão para ver esta gravação');
        } else {
          toast.error('Não foi possível abrir a gravação. Tente novamente.');
        }
        return;
      }

      const link = (resp as any)?.link;
      if (!link) {
        toast.error('Não foi possível abrir a gravação. Tente novamente.');
        return;
      }
      window.open(link, '_blank');
    } catch {
      toast.error('Não foi possível abrir a gravação. Tente novamente.');
    } finally {
      setLoadingLink(false);
    }
  };

  if (!meetingSlotId) return null;

  if (isLoading) {
    return (
      <>
        <Separator />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Carregando gravação...
        </div>
      </>
    );
  }

  if (!recording) {
    return (
      <>
        <Separator />
        <p className="text-xs text-muted-foreground">Sem gravação vinculada</p>
      </>
    );
  }

  return (
    <>
      <Separator />
      <style>{MG_RESUMO_CSS}</style>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-medium text-sm text-muted-foreground flex items-center gap-2">
            <Video className="h-4 w-4" />
            Gravação e avaliação
          </h4>
          {recording.duration_minutes ? (
            <span className="text-xs text-muted-foreground">{recording.duration_minutes} min</span>
          ) : null}
        </div>

        {recording.ingest_status === 'pendente' && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground rounded-md border bg-muted/40 p-3">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Gravação em processamento
          </div>
        )}

        {recording.ingest_status === 'sem_transcricao' && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground rounded-md border bg-muted/40 p-3">
            <AlertTriangle className="h-3.5 w-3.5" />
            Reunião sem transcrição disponível
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          {recording.meetgeek_meeting_id && (
            <Button size="sm" variant="outline" style={{ flex: 1 }} onClick={() => window.open(`https://app.meetgeek.ai/meeting/${recording.meetgeek_meeting_id}`, '_blank', 'noopener,noreferrer')}>
              <PlayCircle className="h-4 w-4 mr-2" />
              Assistir no MeetGeek
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={handleAssistir} disabled={loadingLink} title="Baixar áudio" aria-label="Baixar áudio">
            {loadingLink ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-secondary, hsl(var(--muted-foreground)))' }}>Requer acesso ao MeetGeek</p>

        {!review && recording.ingest_status === 'ingerido' && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground rounded-md border bg-muted/40 p-3">
            <Sparkles className="h-3.5 w-3.5" />
            Avaliação em andamento
          </div>
        )}

        {review && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3 text-center">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Nota</p>
                <p className={cn('text-3xl font-bold', scoreClass(Number(review.nota_geral), [5, 7]))}>
                  {review.nota_geral !== null && review.nota_geral !== undefined
                    ? Number(review.nota_geral).toFixed(1)
                    : '—'}
                </p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Aderência</p>
                <p className={cn('text-3xl font-bold', scoreClass(Number(review.aderencia_pct), [50, 75]))}>
                  {review.aderencia_pct !== null && review.aderencia_pct !== undefined
                    ? `${Math.round(Number(review.aderencia_pct))}%`
                    : '—'}
                </p>
              </div>
            </div>

            {review.resumo && (
              <p className="text-sm text-foreground/90 whitespace-pre-line">{review.resumo}</p>
            )}

            {etapas.length > 0 && (
              <div className="space-y-2">
                <h5 className="text-xs font-medium text-muted-foreground">Etapas do script</h5>
                <Accordion type="multiple" className="border rounded-md divide-y">
                  {etapas.map((etapa, idx) => (
                    <AccordionItem key={`${etapa.ordem ?? idx}-${etapa.etapa ?? idx}`} value={`etapa-${idx}`} className="border-b-0">
                      <AccordionTrigger className="px-3 py-2 hover:no-underline">
                        <div className="flex items-center gap-2 w-full text-left">
                          <EtapaStatusIcon cumpriu={etapa.cumpriu} />
                          <span className="text-sm flex-1">{etapa.etapa || `Etapa ${idx + 1}`}</span>
                          <span className={cn('text-sm font-semibold', scoreClass(etapa.nota ?? null, [5, 7]))}>
                            {etapa.nota !== undefined && etapa.nota !== null ? Number(etapa.nota).toFixed(1) : '—'}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-3 pb-3 space-y-2">
                        {etapa.comentario && <p className="text-sm text-muted-foreground">{etapa.comentario}</p>}
                        {etapa.evidencia && (
                          <blockquote className="border-l-2 border-primary/50 pl-3 text-sm italic text-foreground/80">
                            {etapa.evidencia}
                          </blockquote>
                        )}
                        {!etapa.comentario && !etapa.evidencia && (
                          <p className="text-xs text-muted-foreground">Sem detalhes registrados.</p>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )}

            {(pontosFortes.length > 0 || pontosMelhoria.length > 0) && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <h5 className="text-xs font-medium text-green-600 dark:text-green-500">Pontos fortes</h5>
                  <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground">
                    {pontosFortes.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1">
                  <h5 className="text-xs font-medium text-yellow-600 dark:text-yellow-500">Pontos de melhoria</h5>
                  <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground">
                    {pontosMelhoria.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {(resumoHtml || insightsHtml || highlights.length > 0 || falas.length > 0) && (
          <Accordion type="multiple" className="border rounded-md divide-y">
            {resumoHtml && (
              <AccordionItem value="resumo-meetgeek" className="border-b-0">
                <AccordionTrigger className="px-3 py-2 text-sm hover:no-underline">Resumo da reunião</AccordionTrigger>
                <AccordionContent className="px-3 pb-3">
                  <div className="mg-resumo" dangerouslySetInnerHTML={{ __html: resumoHtml }} />
                </AccordionContent>
              </AccordionItem>
            )}
            {insightsHtml && (
              <AccordionItem value="insights-meetgeek" className="border-b-0">
                <AccordionTrigger className="px-3 py-2 text-sm hover:no-underline">Percepções do MeetGeek</AccordionTrigger>
                <AccordionContent className="px-3 pb-3">
                  <div className="mg-resumo" dangerouslySetInnerHTML={{ __html: insightsHtml }} />
                </AccordionContent>
              </AccordionItem>
            )}
            {highlights.length > 0 && (
              <AccordionItem value="highlights-meetgeek" className="border-b-0">
                <AccordionTrigger className="px-3 py-2 text-sm hover:no-underline">Destaques</AccordionTrigger>
                <AccordionContent className="px-3 pb-3">
                  <div className="space-y-3">
                    {highlights.map((h, i) => (
                      <div key={i} className="space-y-0.5">
                        <p className="mg-destaque-label">{h.label}</p>
                        <p className="mg-destaque-texto">{h.highlightText}</p>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}
            {falas.length > 0 && (
              <AccordionItem value="transcricao-meetgeek" className="border-b-0">
                <AccordionTrigger className="px-3 py-2 text-sm hover:no-underline">
                  Transcrição {recording.transcript_chars ? `(${recording.transcript_chars.toLocaleString('pt-BR')} caracteres)` : ''}
                </AccordionTrigger>
                <AccordionContent className="px-3 pb-3">
                  <div className="max-h-72 overflow-y-auto space-y-2 pr-2">
                    {falas.map((fala, i) => (
                      <p key={i} className="text-xs leading-relaxed">
                        <span className="font-semibold">{fala.speaker || 'Participante'}:</span>{' '}
                        <span className="text-muted-foreground">{fala.transcript}</span>
                      </p>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>
        )}
      </div>
    </>
  );
}

/** War Room (R1): vendas vinculadas ao participante. Contam como venda realizada, NÃO contrato pago. */
function VendaVinculadaR1Block({ attendeeId, canUnlink }: { attendeeId: string; canUnlink: boolean }) {
  const { data: vendas = [] } = useVendasDoParticipante(attendeeId);
  const desvincular = useDesvincularVenda();
  if (vendas.length === 0) return null;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Link2 className="h-4 w-4 text-emerald-600" />
        <h4 className="font-medium text-sm">Vendas vinculadas ({vendas.length})</h4>
      </div>
      {vendas.map((v) => (
        <div key={v.id} className="rounded-lg border bg-muted/20 p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-medium truncate">{v.produto}</div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-bold">{formatCurrency(v.liquido)}</span>
                <span className="text-[10px] text-muted-foreground">líquido</span>
                <span className="text-[11px] text-muted-foreground">· bruto {formatCurrency(v.bruto)}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5 truncate">
                {v.gateway} · {format(parseISO(v.sale_date), 'dd/MM/yyyy', { locale: ptBR })}
                {v.comprador_nome ? ` · pago por ${v.comprador_nome}` : ''}
              </div>
              {v.vinculada_por && (
                <div className="text-[10px] text-muted-foreground">vinculado por {v.vinculada_por}</div>
              )}
            </div>
            {canUnlink && (
              <Button variant="ghost" size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                title="Desvincular"
                disabled={desvincular.isPending}
                onClick={() => {
                  if (confirm('Desvincular esta venda do participante? A etapa do Kanban NÃO volta sozinha.')) desvincular.mutate(v.id);
                }}>
                <Unlink className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Venda direta (A003 / A001) vinculada ao participante. NÃO é contrato pago. */
function VendaDiretaVinculadaBlock({ attendeeId, canUnlink }: { attendeeId: string; canUnlink: boolean }) {
  const { data: vendas = [] } = useVendasDiretasDoParticipante(attendeeId);
  const desvincular = useDesvincularVendaDireta();
  if (vendas.length === 0) return null;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        <h4 className="font-medium text-sm">Venda direta vinculada (A003 / A001 — não é contrato pago)</h4>
      </div>
      {vendas.map((v) => (
        <div key={v.id} className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-medium truncate">{v.produto}</div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-bold">{formatCurrency(v.liquido)}</span>
                <span className="text-[10px] text-muted-foreground">líquido</span>
                <span className="text-[11px] text-muted-foreground">· bruto {formatCurrency(v.bruto)}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5 truncate">
                {v.gateway} · {format(parseISO(v.sale_date), 'dd/MM/yyyy', { locale: ptBR })}
                {v.comprador_nome ? ` · pago por ${v.comprador_nome}` : ''}
              </div>
              {v.vinculada_por && (
                <div className="text-[10px] text-muted-foreground">vinculado por {v.vinculada_por}</div>
              )}
            </div>
            {canUnlink && (
              <Button variant="ghost" size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                title="Desvincular venda direta"
                disabled={desvincular.isPending}
                onClick={() => {
                  if (confirm('Desvincular esta venda direta do participante?')) desvincular.mutate(v.id);
                }}>
                <Unlink className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
