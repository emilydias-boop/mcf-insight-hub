import { contratoReembolsoInfo } from '@/components/crm/RefundedBadge';
import { HarveyOrigemCard } from '@/components/crm/pos-venda/HarveyOrigem';
import { AcessoVinculadoBadge } from '@/components/crm/pos-venda/AcessoVinculadoBadge';
import { LeadUtmCard } from '@/components/crm/LeadUtmCard';
import { JornadaClienteCard } from '@/components/crm/pos-venda/JornadaClienteCard';
import { EncaminhamentoPosVendaCard } from '@/components/crm/pos-venda/EncaminhamentoPosVendaCard';
import { PosVendaEntregaveisSection } from '@/components/crm/pos-venda/PosVendaEntregaveisSection';
import { isPosVendaDeal, POS_VENDA_NOVOS_LICENCIADOS_STAGE_ID } from '@/lib/posVenda';
import { isRadarLeiloesDeal } from '@/lib/radarLeiloes';
import { RadarImoveisSection } from '@/components/crm/radar-leiloes/RadarImoveisSection';
import { Badge } from '@/components/ui/badge';
import { useState, useMemo, useEffect } from 'react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCRMDeal, useCRMContact } from '@/hooks/useCRMData';
import { useQualificationNote } from '@/hooks/useQualificationNote';
import { useTwilio } from '@/contexts/TwilioContext';
import { DealTasksSection } from './DealTasksSection';
import { SdrCompactHeader } from './SdrCompactHeader';
import { SdrSummaryBlock } from './SdrSummaryBlock';
import { NextActionBlockCompact } from './NextActionBlockCompact';
import { RegistrarContatoFooter } from './drawer/RegistrarContatoFooter';
import { RetornoAgendadoCard } from './drawer/RetornoAgendadoCard';
import { A010JourneyCollapsible } from './A010JourneyCollapsible';
import { QuickActionsBlock } from './QuickActionsBlock';
import { LeadJourneyCard } from './LeadJourneyCard';
import { LeadFullTimeline } from './LeadFullTimeline';
import { SdrScheduleDialog } from './SdrScheduleDialog';
import { QualificationSummaryCard } from './qualification/QualificationSummaryCard';
import { QuizProfileCard } from './QuizProfileCard';
import { QualificationAndScheduleModal } from './QualificationAndScheduleModal';
import { LossReasonCard } from './LossReasonCard';
import { LeadProfileSection } from './LeadProfileSection';
import { CrossPipelineHistory } from './CrossPipelineHistory';
import { LeadTemperatureSelector, type LeadTemperature } from './LeadTemperatureSelector';
import { LeadTagsManager } from './LeadTagsManager';
import { LeadCallButton } from './LeadCallButton';
import { OutrosContatosLead } from './OutrosContatosLead';
import { AlertTriangle } from 'lucide-react';
import { useDealTasks } from '@/hooks/useDealTasks';
import { useTotalCliente } from '@/hooks/useTotaisPorCliente';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DealProdutosAdquiridosTab } from './DealProdutosAdquiridosTab';
import { CreditoEsteiraActions } from '@/components/crm/credito/CreditoEsteiraActions';
import { BriefingLeadCard } from '@/components/crm/briefing/BriefingLeadCard';
import { ResumoAnamneseCard } from '@/components/crm/briefing/ResumoAnamneseCard';
import { useAuth } from '@/contexts/AuthContext';
import { useBUContext } from '@/contexts/BUContext';
import { CONSORCIO_ORIGIN_IDS } from '@/hooks/useConsorcioPostMeeting';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DealDetailsDrawerProps {
  dealId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Linha do negócio já carregada (ex.: card do kanban), usada até a busca real chegar. */
  initialDeal?: any;
  /** Abre outro negócio no próprio painel (ex.: linha do histórico em outras pipelines). */
  onSelectDeal?: (id: string) => void;
}

type AbaDrawer = 'resumo' | 'atividade' | 'tarefas' | 'compras';
const ABAS: AbaDrawer[] = ['resumo', 'atividade', 'tarefas', 'compras'];
const ABA_KEY = 'deal-drawer-tab';
const TAB_TRIGGER =
  'rounded-none border-b-2 border-transparent bg-transparent px-0 py-2.5 text-[13.5px] font-normal text-muted-foreground shadow-none ' +
  'data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none';

const lerAba = (): AbaDrawer => {
  try {
    const v = localStorage.getItem(ABA_KEY) as AbaDrawer | null;
    return v && ABAS.includes(v) ? v : 'resumo';
  } catch { return 'resumo'; }
};

export const DealDetailsDrawer = ({ dealId, open, onOpenChange, initialDeal, onSelectDeal }: DealDetailsDrawerProps) => {
  const { role } = useAuth();
  const { activeBU } = useBUContext();
  const { setDrawerState } = useTwilio();
  const { data: deal, isFetching: dealFetching, refetch: refetchDeal } = useCRMDeal(dealId || '', initialDeal);
  const { data: contactData } = useCRMContact(deal?.contact_id || '');
  // Enquanto o contato completo carrega, usa o contato que já vem junto do negócio.
  const contact = contactData ?? ((deal as any)?.crm_contacts || undefined);
  const { data: qualificationNote } = useQualificationNote(dealId || '');
  const { data: tarefas } = useDealTasks(dealId || '');
  const tarefasAbertas = tarefas?.filter(t => t.status === 'pending').length || 0;
  const { data: totalCliente } = useTotalCliente(contact?.email);
  const qtdPagamentos = totalCliente?.qtd_pagamentos || 0;

  const [aba, setAba] = useState<AbaDrawer>(lerAba);
  const trocarAba = (v: string) => {
    setAba(v as AbaDrawer);
    try { localStorage.setItem(ABA_KEY, v); } catch { /* ignora */ }
  };
  
  // State para modal de agendamento
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  // O SdrScheduleDialog fecha a si mesmo e abre a agenda interna (estado próprio);
  // por isso fica montado depois da 1ª abertura, em vez de desmontar ao fechar.
  const [scheduleMontado, setScheduleMontado] = useState(false);
  useEffect(() => { if (showScheduleDialog) setScheduleMontado(true); }, [showScheduleDialog]);
  const [leadSummaryForSchedule, setLeadSummaryForSchedule] = useState('');
  const [showQualification, setShowQualification] = useState(false);
  
  // Skeleton só enquanto não há negócio (nem o do card).
  const isLoading = !deal && dealFetching;

  // Relatório do Lead é um documento de consórcio — não faz sentido em outras BUs.
  const isConsorcioDeal = useMemo(() => {
    if (activeBU === 'consorcio') return true;
    // Fora do CRM da BU, o vínculo é pelo id da origem — os nomes reais são
    // "Viver de Aluguel" e "Efeito Alavanca", que não contêm "consórcio".
    const originId = (deal as any)?.origin_id || null;
    return !!originId && CONSORCIO_ORIGIN_IDS.includes(originId);
  }, [activeBU, deal]);
  
  // Notify TwilioContext when drawer opens/closes
  useEffect(() => {
    setDrawerState(open, open ? dealId : null);
  }, [open, dealId, setDrawerState]);
  
  // Determinar comportamento baseado no stage
  const stageInfo = useMemo(() => {
    const stageName = (deal?.crm_stages as any)?.stage_name?.toLowerCase() || '';
    
    const isLostStage = ['sem interesse', 'não quer', 'perdido', 'desistente', 'cancelado'].some(
      s => stageName.includes(s)
    );
    
    const isAdvancedStage = ['qualificado', 'reunião', 'agendada', 'realizada', 'contrato'].some(
      s => stageName.includes(s)
    );
    
    return { isLostStage, isAdvancedStage, stageName };
  }, [deal?.crm_stages]);
  
  const handleScheduleFromQualification = (summary: string) => {
    setLeadSummaryForSchedule(summary);
    setShowScheduleDialog(true);
  };
  
  if (!dealId) return null;
  
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="bg-card border-border w-full sm:max-w-2xl overflow-hidden p-0 flex flex-col"
        onInteractOutside={(e) => {
          // Não fechar quando o usuário interage com o banner do auto-discador
          // (que renderiza acima do Sheet com z-[120]).
          const target = e.target as HTMLElement | null;
          if (target?.closest('[data-autodialer-banner]')) {
            e.preventDefault();
          }
        }}
      >
        {isLoading ? (
          <div className="space-y-4 p-4">
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-5 w-32" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : deal ? (
          <div className="flex flex-col h-full">
            {/* ===== 1. CABEÇALHO FIXO ===== */}
            <SdrCompactHeader deal={deal} contact={contact} onChanged={() => refetchDeal()} />
            {isPosVendaDeal(deal) && (
              <div className="px-4"><AcessoVinculadoBadge deal={deal} /></div>
            )}

            {/* ===== 2. BARRA DE AÇÕES FIXA ===== */}
            <QuickActionsBlock 
              deal={deal} 
              contact={contact}
              onStageChange={() => refetchDeal()}
              onQualify={isPosVendaDeal(deal) ? undefined : () => setShowQualification(true)}
              onDeleted={() => onOpenChange(false)}
            />
            
            {/* ===== CONTEÚDO PRINCIPAL (abas) ===== */}
            <div className="flex-1 overflow-y-auto min-h-0">
              <Tabs value={aba} onValueChange={trocarAba}>
                <div className="sticky top-0 z-10 bg-card border-b border-border px-4">
                  <TabsList className="h-auto bg-transparent p-0 gap-5 rounded-none">
                    <TabsTrigger value="resumo" className={TAB_TRIGGER}>Resumo</TabsTrigger>
                    <TabsTrigger value="atividade" className={TAB_TRIGGER}>Atividade</TabsTrigger>
                    <TabsTrigger value="tarefas" className={TAB_TRIGGER}>{`Tarefas${tarefasAbertas ? ` (${tarefasAbertas})` : ''}`}</TabsTrigger>
                    <TabsTrigger value="compras" className={TAB_TRIGGER}>{`Compras${qtdPagamentos ? ` (${qtdPagamentos})` : ''}`}</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="resumo" className="mt-0 p-4 space-y-3">
              {/* ===== IMÓVEIS DO RADAR — só pipeline Radar de Leilões ===== */}
              {isRadarLeiloesDeal(deal) && (
                <RadarImoveisSection dealId={deal.id} customFields={deal.custom_fields} onChanged={() => refetchDeal()} />
              )}
              {!isPosVendaDeal(deal) && <EncaminhamentoPosVendaCard dealId={deal.id} />}
              {/* ===== BRIEFING IA (só aparece se existir linha em deal_briefing_ia) ===== */}
              <BriefingLeadCard dealId={deal.id} />
              <ResumoAnamneseCard dealId={deal.id} contactId={deal.contact_id} />
              {/* ===== ORIGEM HARVEY (custom_fields.stage_harvey) ===== */}
              <HarveyOrigemCard customFields={deal.custom_fields as Record<string, unknown> | null} />
              <LeadUtmCard deal={deal as any} />
              {isPosVendaDeal(deal) && (
                <JornadaClienteCard dealId={deal.id} customFields={deal.custom_fields as Record<string, unknown> | null} />
              )}

              {/* ===== CONTRATO REEMBOLSADO (custom_fields.contrato_reembolsado_em) ===== */}
              {(() => {
                const info = contratoReembolsoInfo(deal.custom_fields as Record<string, unknown> | null);
                if (!info) return null;
                return (
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      title={info.tooltip}
                      className="text-[10px] px-1.5 py-0 bg-red-100 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-400 dark:border-red-700"
                    >
                      Reembolso
                    </Badge>
                    <span className="text-xs text-muted-foreground">{info.tooltip}</span>
                  </div>
                );
              })()}

              {/* ===== ALERTA DE REEMBOLSO ===== */}
              {(deal.custom_fields as any)?.reembolso_solicitado && (
                <Alert className="bg-orange-50 border-orange-300 dark:bg-orange-950 dark:border-orange-800">
                  <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  <AlertDescription className="text-orange-700 dark:text-orange-300 text-sm">
                    <strong>⚠️ Lead solicitou REEMBOLSO</strong>
                    {(deal.custom_fields as any)?.reembolso_em && (
                      <span className="block text-xs mt-1">
                        Em: {format(new Date((deal.custom_fields as any).reembolso_em), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </span>
                    )}
                    {(deal.custom_fields as any)?.motivo_reembolso && (
                      <span className="block text-xs">
                        Motivo: {(deal.custom_fields as any).motivo_reembolso}
                      </span>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              {/* ===== ESTEIRA DO CRÉDITO (somente BU Crédito) ===== */}
              {(deal.origin_id === 'c4ed1700-0000-4000-8000-000000000002' || activeBU === 'credito') && (
                <CreditoEsteiraActions dealId={deal.id} />
              )}

              {/* ===== 5d. ENTREGÁVEIS — só pipeline Relacionamento - Pós venda ===== */}
              {isPosVendaDeal(deal) && (
                <PosVendaEntregaveisSection dealId={deal.id} stageId={(deal as any).stage_id} />
              )}

              {/* ===== MOTIVO DE PERDA (apenas para stages de perda) ===== */}
              {stageInfo.isLostStage && (
                <LossReasonCard
                  stageName={(deal.crm_stages as any)?.stage_name}
                  reason={(deal.custom_fields as any)?.motivo_sem_interesse}
                />
              )}

              {/* ===== QUALIFICAÇÃO RESUMO (qualquer etapa, quando existir) ===== */}
              {qualificationNote && (
                <QualificationSummaryCard
                  data={(qualificationNote.metadata as any)?.qualification_data || {}}
                  summary={qualificationNote.description || ''}
                  sdrName={(qualificationNote.metadata as any)?.sdr_name}
                  qualifiedAt={(qualificationNote.metadata as any)?.qualified_at}
                  compact
                />
              )}

              {/* ===== PRÓXIMA AÇÃO: substituída pelo rodapé, exceto Pós Venda "Novos licenciados" (encaminhar área) ===== */}
              {isPosVendaDeal(deal) && deal.stage_id === POS_VENDA_NOVOS_LICENCIADOS_STAGE_ID && (
                <NextActionBlockCompact
                  dealId={dealId}
                  currentType={deal.next_action_type}
                  currentDate={deal.next_action_date}
                  currentNote={deal.next_action_note}
                  onSaved={() => refetchDeal()}
                  encaminharArea={{ dealName: deal.name }}
                />
              )}

              {/* ===== 4. JORNADA DO LEAD (SDR, R1, R2) ===== */}
              <LeadJourneyCard dealId={dealId} dealCreatedAt={deal.created_at} />

              {/* ===== PERFIL DO QUIZ (respostas do quiz-mapa) — aparece em qualquer etapa ===== */}
              <QuizProfileCard customFields={deal.custom_fields as Record<string, unknown> | null} />

              {/* ===== TAGS DO LEAD ===== */}
              <LeadTagsManager
                dealId={deal.id}
                originId={deal.origin_id}
                tags={(deal as any).tags}
                customFields={deal.custom_fields as any}
                onChanged={() => refetchDeal()}
              />

              {/* ===== OUTROS CONTATOS (aliases) ===== */}
              <OutrosContatosLead contactId={deal.contact_id || undefined} />

              {/* ===== HISTÓRICO CROSS-PIPELINE ===== */}
              <CrossPipelineHistory contactId={deal.contact_id} currentDealId={deal.id} dealName={deal.name} onSelectDeal={onSelectDeal} />

              {/* ===== 5. RESUMO (contato + negócio unificado) ===== */}
              <SdrSummaryBlock deal={deal} contact={contact} />
              
              {/* ===== 5b. PERFIL DO LEAD (dados do webhook) ===== */}
              <div id="perfil-do-lead"><LeadProfileSection contactId={deal?.contact_id} /></div>

              {/* ===== 5c. RELATÓRIO DO LEAD (documento imprimível) — só Consórcio ===== */}
              {isConsorcioDeal && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => window.open(`/consorcio/crm/relatorio-lead/${deal.id}`, '_blank')}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Relatório do Lead
                </Button>
              )}
                </TabsContent>

                <TabsContent value="atividade" className="mt-0 p-4">
                  <LeadFullTimeline
                    dealId={deal.id}
                    dealUuid={deal.id}
                    contactEmail={contact?.email}
                    contactId={deal.contact_id}
                  />
                </TabsContent>

                <TabsContent value="tarefas" className="mt-0 p-4 space-y-3">
                  {deal.next_action_date && (
                    <RetornoAgendadoCard
                      dealId={deal.id}
                      tipo={deal.next_action_type}
                      data={deal.next_action_date}
                      nota={deal.next_action_note}
                      onChanged={() => refetchDeal()}
                    />
                  )}
                  <div className="border rounded-lg min-h-[300px]">
                    <DealTasksSection
                      dealId={deal.id}
                      originId={deal.origin_id || undefined}
                      stageId={deal.stage_id || undefined}
                      ownerId={deal.owner_id || undefined}
                      contactPhone={contact?.phone}
                      contactEmail={contact?.email}
                      contactName={contact?.name}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="compras" className="mt-0 p-4 space-y-3">
                  <div className="border rounded-lg min-h-[300px]">
                    <DealProdutosAdquiridosTab dealId={deal.id} email={contact?.email} />
                  </div>
                  {/* Sem e-mail, a jornada A010 é o único caminho que acha compras (busca por telefone). */}
                  {!contact?.email && (
                    <A010JourneyCollapsible email={contact?.email} phone={contact?.phone} />
                  )}
                </TabsContent>
              </Tabs>
            </div>

            {/* ===== 3. RODAPÉ FIXO: REGISTRAR CONTATO ===== */}
            <RegistrarContatoFooter
              key={deal.id}
              dealId={deal.id}
              isNoShow={(deal.crm_stages as any)?.stage_name === 'No-Show'}
              onRegistrado={(comResultado) => {
                refetchDeal();
                if (comResultado && aba === 'resumo') trocarAba('atividade');
              }}
            />
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <p>Negócio não encontrado</p>
          </div>
        )}
      </SheetContent>
      
      {/* Modal de qualificação manual */}
      {dealId && showQualification && (
        <QualificationAndScheduleModal
          open
          onOpenChange={(open) => {
            setShowQualification(open);
            if (!open) refetchDeal();
          }}
          dealId={dealId}
          contactName={contact?.name}
        />
      )}
      
      {/* Modal de agendamento para SDR */}
      {dealId && scheduleMontado && (
        <SdrScheduleDialog
          open={showScheduleDialog}
          onOpenChange={setShowScheduleDialog}
          dealId={dealId}
          contactName={contact?.name}
          initialNotes={leadSummaryForSchedule}
          onScheduled={() => refetchDeal()}
        />
      )}
    </Sheet>
  );
};
