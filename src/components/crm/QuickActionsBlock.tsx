import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MessageCircle, Loader2, XCircle, Calendar, CalendarClock, FolderInput, Trash2, ClipboardList, RotateCcw, Check, MoreHorizontal } from 'lucide-react';
import { useTotalCliente } from '@/hooks/useTotaisPorCliente';
import { contratoReembolsoInfo } from '@/components/crm/RefundedBadge';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTwilio } from '@/contexts/TwilioContext';
import { useAuth } from '@/contexts/AuthContext';
import { useUpdateCRMDeal, useCRMStages, useDeleteCRMDeal } from '@/hooks/useCRMData';
import { toast } from 'sonner';
import { extractPhoneFromDeal, findPhoneByEmail, normalizePhoneNumber, isValidPhoneNumber } from '@/lib/phoneUtils';
import { buildWhatsAppMessage } from '@/lib/whatsappTemplates';
import { format, parseISO } from 'date-fns';
import { useMcfAtendimentoAccess } from '@/hooks/useMcfAtendimentoAccess';
import { useAbrirConversa } from '@/hooks/wa/useWaLeadsSemConversa';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MarkAsLostModal } from './MarkAsLostModal';
import { InlineCallControls } from './InlineCallControls';
import { LeadCallButton } from './LeadCallButton';
import { SdrScheduleDialog } from './SdrScheduleDialog';
import { isPosVendaDeal } from '@/lib/posVenda';
import { EncaminharBuDialog } from '@/components/pos-venda/EncaminharBuDialog';
import { NovaReuniaoPosVendaDialog } from '@/components/pos-venda/NovaReuniaoPosVendaDialog';
import { MoveToPipelineModal } from './MoveToPipelineModal';
import { RefundModal } from './RefundModal';
import { useQualificationStatus } from '@/hooks/useQualificationStatus';
import { LossReasonDialog } from './LossReasonDialog';
import { isSemInteresseStageName, registrarMotivoSemInteresse } from '@/lib/lossReasons';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface QuickActionsBlockProps {
  deal: any;
  contact: any;
  onStageChange?: () => void;
  onQualify?: () => void;
  onDeleted?: () => void;
}

export const QuickActionsBlock = ({ deal, contact, onStageChange, onQualify, onDeleted }: QuickActionsBlockProps) => {
  const { role, hasAnyRole } = useAuth();
  const { makeCall, isTestPipeline, deviceStatus, initializeDevice, callStatus, currentCallDealId } = useTwilio();
  const navigate = useNavigate();
  const { hasAccess } = useMcfAtendimentoAccess();
  const abrirConversa = useAbrirConversa();
  const updateDeal = useUpdateCRMDeal();
  const { data: stages } = useCRMStages(deal?.origin_id);
  
  const deleteDeal = useDeleteCRMDeal();
  
  const [isSearchingPhone, setIsSearchingPhone] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<string>('');
  const [showLostModal, setShowLostModal] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  // O SdrScheduleDialog fecha a si mesmo e abre a agenda interna (estado próprio);
  // por isso fica montado depois da 1ª abertura, em vez de desmontar ao fechar.
  const [scheduleMontado, setScheduleMontado] = useState(false);
  useEffect(() => { if (showScheduleDialog) setScheduleMontado(true); }, [showScheduleDialog]);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showEncaminhar, setShowEncaminhar] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showLossReasonDialog, setShowLossReasonDialog] = useState(false);

  const isPosVenda = isPosVendaDeal(deal);
  const { data: qualStatus } = useQualificationStatus(isPosVenda ? undefined : deal?.id);
  const isQualified = qualStatus?.isQualified ?? false;
  
  const alreadyRefunded = deal?.custom_fields?.reembolso_solicitado === true;
  const { data: totaisCliente } = useTotalCliente(contact?.email);
  const temCompra = (totaisCliente?.qtd_pagamentos ?? 0) > 0 || !!contratoReembolsoInfo(deal?.custom_fields ?? null);
  const podeReembolsar = temCompra && !alreadyRefunded;
  
  const isTestDeal = deal ? isTestPipeline(deal.origin_id) : false;
  const currentStageOrder = deal?.crm_stages?.stage_order || 0;
  const stageName = deal?.crm_stages?.stage_name?.toLowerCase() || '';
  const isNoShowStage = stageName.includes('no-show') || stageName.includes('no_show') || stageName.includes('noshow');
  
  // Padrões de estágios que sempre devem estar disponíveis para mover
  const ALWAYS_AVAILABLE_PATTERNS = [
    'sem sucesso', 'sem interesse', 'não quer', 'perdido', 
    'desistente', 'cancelado', 'reembolsado', 'a reembolsar'
  ];

  const isAlwaysAvailable = (name: string) => {
    const lower = name.toLowerCase().trim();
    return ALWAYS_AVAILABLE_PATTERNS.some(p => lower.includes(p));
  };

  const futureStages = stages?.filter(s => 
    s.stage_order > currentStageOrder || isAlwaysAvailable(s.stage_name)
  ).filter(s => s.id !== deal?.stage_id) || [];
  
  // Check if there's an active call for THIS deal
  const isInCallWithThisDeal = 
    currentCallDealId === deal?.id && 
    callStatus !== 'idle' && 
    callStatus !== 'completed' && 
    callStatus !== 'failed';
  
  const handleCall = async () => {
    let phone = extractPhoneFromDeal(deal, contact);
    
    if (!phone && contact?.email) {
      setIsSearchingPhone(true);
      try {
        phone = await findPhoneByEmail(contact.email);
      } finally {
        setIsSearchingPhone(false);
      }
    }
    
    if (!phone) {
      toast.error('Contato não possui telefone cadastrado');
      return;
    }
    
    if (!isValidPhoneNumber(phone)) {
      toast.error('Número de telefone inválido');
      return;
    }
    
    const normalizedPhone = normalizePhoneNumber(phone);
    
    // If device is not ready, initialize and wait
    if (deviceStatus !== 'ready') {
      toast.info('Inicializando Twilio...');
      const success = await initializeDevice();
      if (!success) {
        toast.error('Erro ao inicializar Twilio');
        return;
      }
    }
    
    // Now device is ready, make the call
    await makeCall(normalizedPhone, deal?.id, contact?.id, deal?.origin_id);
  };
  
  // Fallback: abre o wa.me numa aba externa (comportamento original).
  // Preservado para usuários sem acesso ao MCF - Atendimento.
  const abrirWaMe = () => {
    let phone = extractPhoneFromDeal(deal, contact);
    
    if (!phone) {
      toast.error('Contato não possui telefone cadastrado');
      return;
    }
    
    const cleanPhone = phone.replace(/\D/g, '');
    const whatsappNumber = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    
    // Get contact name (first name only)
    const contactName = contact?.name?.split(' ')[0] || deal?.name?.split(' ')[0] || 'Cliente';
    
    // Get SDR name (first name only)
    const sdrName = deal?.custom_fields?.deal_user_name?.split(' ')[0] || '';
    
    // Get stage name for template selection
    const stageName = deal?.crm_stages?.stage_name || 'default';
    
    // Format next action date if available
    let actionDate = '';
    if (deal?.next_action_date) {
      try {
        actionDate = format(parseISO(deal.next_action_date), "dd/MM 'às' HH:mm");
      } catch {
        actionDate = '';
      }
    }
    
    // Build message using template
    const message = buildWhatsAppMessage(stageName, {
      nome: contactName,
      sdr: sdrName,
      data: actionDate,
      produto: deal?.product_name || ''
    });
    
    window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
  };

  // Abre a conversa dentro do MCF - Atendimento quando o usuário tem acesso.
  // Em caso de erro (telefone inválido, opt-out, conversa atribuída a outra
  // pessoa) o toast já é emitido pelo hook — não cair no wa.me, pois isso
  // furaria justamente as proteções da RPC.
  const handleWhatsApp = async () => {
    if (!hasAccess || !deal?.id) {
      abrirWaMe();
      return;
    }
    try {
      const conversationId = await abrirConversa.mutateAsync(deal.id);
      navigate(`/checkin?conversa=${conversationId}`);
    } catch {
      // Erro intencional e acionável — o toast já foi emitido pelo hook.
    }
  };
  
  const executeMoveStage = async () => {
    try {
      await updateDeal.mutateAsync({
        id: deal.id,
        stage_id: selectedStageId
      });
      
      toast.success('Estágio atualizado!');
      setSelectedStageId('');
      onStageChange?.();
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleMoveStage = async () => {
    if (!selectedStageId) {
      toast.error('Selecione um estágio');
      return;
    }

    const targetStage = stages?.find((s: any) => s.id === selectedStageId);
    const currentStage = stages?.find((s: any) => s.id === deal?.stage_id);
    if (isSemInteresseStageName(targetStage?.stage_name) && !isSemInteresseStageName(currentStage?.stage_name)) {
      setShowLossReasonDialog(true);
      return;
    }

    await executeMoveStage();
  };
  
  const handleDelete = async () => {
    try {
      await deleteDeal.mutateAsync(deal.id);
      setShowDeleteDialog(false);
      onDeleted?.();
      onStageChange?.();
    } catch (error) {
      // Error handled by hook
    }
  };

  const hasPhone = extractPhoneFromDeal(deal, contact);
  
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-border shrink-0">
        {/* Controles inline aparecem ACIMA durante a chamada */}
        {isInCallWithThisDeal && deal?.id && (
          <div className="w-full">
            <InlineCallControls dealId={deal.id} />
          </div>
        )}

        {/* Ligar — motor resolvido por usuário (Sonax ou Twilio) */}
        <LeadCallButton
          phone={hasPhone}
          dealId={deal?.id}
          size="sm"
          className="h-9 bg-primary text-primary-foreground border-transparent hover:bg-primary/90 hover:text-primary-foreground"
        />

        {/* WhatsApp — MCF - Atendimento quando há acesso; senão wa.me */}
        <Button
          size="sm"
          className="bg-emerald-600 hover:bg-emerald-700 text-white h-9"
          onClick={handleWhatsApp}
          disabled={!hasPhone || abrirConversa.isPending}
          title={hasAccess ? 'Abrir conversa no MCF - Atendimento' : undefined}
        >
          {abrirConversa.isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <MessageCircle className="h-3.5 w-3.5 mr-1.5" />
          )}
          WhatsApp
        </Button>

        {/* Agendar — bloqueado até qualificação */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  size="sm"
                  variant="outline"
                  className={`h-9 ${isNoShowStage ? 'border-amber-500/50 text-amber-600 hover:bg-amber-50' : 'mcf-acao-neutra border-blue-500/50 text-blue-600 hover:bg-blue-50'}`}
                  onClick={() => setShowScheduleDialog(true)}
                  disabled={!isPosVenda && !isQualified && !isNoShowStage}
                >
                  {isNoShowStage ? <CalendarClock className="h-3.5 w-3.5 mr-1.5" /> : <Calendar className="h-3.5 w-3.5 mr-1.5" />}
                  {isNoShowStage && !isPosVenda ? 'Reagendar' : 'Agendar'}
                </Button>
              </span>
            </TooltipTrigger>
            {!isPosVenda && !isQualified && !isNoShowStage && (
              <TooltipContent side="bottom" className="max-w-xs">
                {qualStatus?.reason || 'Qualifique o lead antes de agendar R1 (ligação com resumo IA ou WhatsApp com print).'}
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>

        {/* Qualificar */}
        {onQualify && !isPosVenda && (
          <Button
            size="sm"
            variant="outline"
            className={`h-9 ${isQualified ? 'border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10' : 'mcf-acao-neutra border-purple-500/50 text-purple-600 hover:bg-purple-50'}`}
            onClick={onQualify}
          >
            {isQualified ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <ClipboardList className="h-3.5 w-3.5 mr-1.5" />}
            {isQualified ? 'Qualificado' : 'Qualificar'}
          </Button>
        )}

        <div className="flex-1" />

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="outline" className="h-9 w-9" aria-label="Mais ações">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isPosVenda && hasAnyRole('gerente_relacionamento', 'admin') && (
              <DropdownMenuItem onSelect={() => setShowEncaminhar(true)}>
                <Calendar className="h-3.5 w-3.5 mr-2" />
                Agendar em outra BU
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => setShowMoveModal(true)}>
              <FolderInput className="h-3.5 w-3.5 mr-2" />
              Mover para outra pipeline
            </DropdownMenuItem>
            {podeReembolsar && (
              <DropdownMenuItem onSelect={() => setShowRefundModal(true)}>
                <RotateCcw className="h-3.5 w-3.5 mr-2" />
                Registrar reembolso
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => setShowLostModal(true)}>
              <XCircle className="h-3.5 w-3.5 mr-2" />
              Marcar como perdido
            </DropdownMenuItem>
            {['admin', 'manager', 'coordenador'].includes(role || '') && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => setShowDeleteDialog(true)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-2" />
                  Excluir lead
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Modal de Perda */}
      {showLostModal && (
        <MarkAsLostModal
          open
          onOpenChange={setShowLostModal}
          dealId={deal?.id}
          dealName={deal?.name || 'Lead'}
          originId={deal?.origin_id}
          currentCustomFields={deal?.custom_fields || {}}
          onSuccess={onStageChange}
        />
      )}

      
      {/* Modal de Agendamento — Pós-venda usa a agenda própria (pos_venda_reunioes) */}
      {isPosVenda ? (
        showScheduleDialog && (
          <NovaReuniaoPosVendaDialog
            dealId={deal.id}
            dealNome={contact?.name || deal?.name}
            onClose={() => setShowScheduleDialog(false)}
            onSalvo={onStageChange}
          />
        )
      ) : (
        scheduleMontado && (
          <SdrScheduleDialog
            open={showScheduleDialog}
            onOpenChange={setShowScheduleDialog}
            dealId={deal?.id}
            contactName={contact?.name || deal?.name}
            isReschedule={isNoShowStage}
            onScheduled={onStageChange}
          />
        )
      )}

      
      {showEncaminhar && deal?.id && (
        <EncaminharBuDialog dealId={deal.id} clienteNome={contact?.name || deal?.name} onClose={() => setShowEncaminhar(false)} onConcluido={onStageChange} />
      )}

      {/* Modal Mover Pipeline */}
      {showMoveModal && (
        <MoveToPipelineModal
          open
          onOpenChange={setShowMoveModal}
          dealId={deal?.id}
          dealName={deal?.name || 'Lead'}
          currentOriginId={deal?.origin_id}
          currentStageName={deal?.crm_stages?.stage_name}
          onSuccess={onStageChange}
        />
      )}

      
      {/* Modal Reembolso */}
      {showRefundModal && (
        <RefundModal
          open
          onOpenChange={setShowRefundModal}
          dealId={deal?.id}
          dealName={deal?.name || 'Lead'}
          originId={deal?.origin_id}
          currentCustomFields={deal?.custom_fields || {}}
          onSuccess={onStageChange}
        />
      )}

      
      {/* AlertDialog Excluir */}
      {showDeleteDialog && (
        <AlertDialog open onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir lead</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir <strong>{deal?.name || 'este lead'}</strong>? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteDeal.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {showLossReasonDialog && (
        <LossReasonDialog
          open
          onOpenChange={setShowLossReasonDialog}
          dealCount={1}
          dealName={deal?.name}
          onConfirm={async (motivo, justificativa) => {
            await registrarMotivoSemInteresse([deal.id], motivo, justificativa);
            setShowLossReasonDialog(false);
            await executeMoveStage();
          }}
        />
      )}

    </>
  );
};
