import { useState, useMemo, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useUpdateCRMDeal, useCRMStages } from '@/hooks/useCRMData';
import { toast } from 'sonner';
import { POS_VENDA_ORIGIN_ID } from '@/lib/posVenda';
import { getDealStatusFromStage } from '@/lib/dealStatusHelper';
import { useStagePermissions } from '@/hooks/useStagePermissions';
import { DealKanbanCard } from './DealKanbanCard';
import { DealDetailsDrawer } from './DealDetailsDrawer';
import { StageChangeModal } from './StageChangeModal';
import { LossReasonDialog } from './LossReasonDialog';
import { isSemInteresseStageName, registrarMotivoSemInteresse, isMotivoObrigatorioError } from '@/lib/lossReasons';
import { StageSelectionControls } from './StageSelectionControls';
import { StageSortDropdown, SortOption } from './StageSortDropdown';
import { useAuth } from '@/contexts/AuthContext';
import { useBatchDealActivitySummary, ActivitySummary } from '@/hooks/useDealActivitySummary';
import { useWaResumoDeals } from '@/hooks/useWaResumoDeals';
import { SalesChannel } from '@/hooks/useBulkA010Check';
import { Inbox, ChevronDown, ClipboardCopy, Phone, Mail, Table2, Settings2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CopyLeadsFormatDialog, buildCopyLeadData, CopyLeadData } from './CopyLeadsFormatDialog';
import { useTotaisPorCliente, normalizarEmail } from '@/hooks/useTotaisPorCliente';
import { KanbanColunaServidor } from './KanbanColunaServidor';
import { useKanbanContagem, invalidarKanban } from '@/hooks/useKanbanServidor';
import { PosVendaDestinoDialog } from './pos-venda/PosVendaDestinoDialog';
import { NovosLicenciadosSaidaDialog } from './pos-venda/NovosLicenciadosSaidaDialog';
import { isPosVendaDeal, POS_VENDA_CONCLUIDA_STAGE_ID, POS_VENDA_NOVOS_LICENCIADOS_STAGE_ID } from '@/lib/posVenda';

interface Deal {
  id: string;
  name: string;
  value: number;
  stage_id: string;
  stage: string;
  probability?: number;
  expected_close_date?: string;
  contact_id?: string;
  owner_id?: string;
  origin_id?: string;
}

interface DealKanbanBoardProps {
  deals: Deal[];
  originId?: string;
  showLostDeals?: boolean;
  selectedDealIds?: Set<string>;
  onSelectionChange?: (dealId: string, selected: boolean) => void;
  onSelectByCountInStage?: (dealIds: string[], count: number) => void;
  onSelectAllInStage?: (dealIds: string[]) => void;
  onClearStageSelection?: (dealIds: string[]) => void;
  channelMap?: Map<string, SalesChannel>;
  outsideMap?: Map<string, { isOutside: boolean; productName: string | null }>;
  servidor?: { originIds: string[]; filtros: Record<string, unknown> };
}

const INITIAL_VISIBLE_COUNT = 50;

export const DealKanbanBoard = ({ 
  deals, 
  originId, 
  showLostDeals = false,
  selectedDealIds = new Set(),
  onSelectionChange,
  onSelectByCountInStage,
  onSelectAllInStage,
  onClearStageSelection,
  channelMap,
  outsideMap,
  servidor,
}: DealKanbanBoardProps) => {
  const { canMoveFromStage, canMoveToStage, canViewStage } = useStagePermissions();
  const updateDealMutation = useUpdateCRMDeal();
  const [posVendaDestino, setPosVendaDestino] = useState<{ dealId: string; dealName: string } | null>(null);
  const [saidaNovos, setSaidaNovos] = useState<{ dealId: string; newStageId: string; oldStageId: string; dealName: string } | null>(null);
  const [pendingLossMove, setPendingLossMove] = useState<{
    dealId: string; newStageId: string; oldStageId: string; dealName: string;
  } | null>(null);
  const { data: stages, isLoading: isLoadingStages } = useCRMStages(originId);
  const { user, role } = useAuth();
  
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [selectedDealRow, setSelectedDealRow] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  
  // State para virtualização por coluna - quantos cards mostrar por estágio
  const [visibleCountByStage, setVisibleCountByStage] = useState<Record<string, number>>({});
  
  // State para ordenação por coluna - default: mais novo primeiro
  const [stageSorts, setStageSorts] = useState<Record<string, SortOption>>({});
  
  // State para modal de mudança de estágio
  const [stageChangeModal, setStageChangeModal] = useState<{
    open: boolean;
    dealId: string;
    dealName: string;
    newStageName: string;
  }>({ open: false, dealId: '', dealName: '', newStageName: '' });

  // State para dialog de cópia personalizada
  const [copyDialogData, setCopyDialogData] = useState<{ open: boolean; leads: CopyLeadData[] }>({ open: false, leads: [] });

  // stage_permissions is the sole source of truth for visibility
  const visibleStages = useMemo(() => {
    const activeStages = (stages || []).filter((s: any) => s.is_active);
    const permitted = activeStages.filter((s: any) => canViewStage(s.id));
    // Pós-venda: a etapa "Perdido" só aparece com o filtro de status "Perdidos"
    if (originId === POS_VENDA_ORIGIN_ID && !showLostDeals) {
      return permitted.filter((s: any) => getDealStatusFromStage(s.stage_name) !== 'lost');
    }
    return permitted;
  }, [stages, canViewStage, originId, showLostDeals]);

  const queryClient = useQueryClient();
  const colunasServidor = useMemo(
    () => visibleStages.map((s: any) => ({ id: s.id as string, name: s.stage_name as string })),
    [visibleStages],
  );
  const { data: contagemServidor } = useKanbanContagem({
    originIds: servidor?.originIds ?? [],
    filtros: servidor?.filtros ?? {},
    colunas: colunasServidor,
    enabled: !!servidor,
  });
  const dealsServidorRef = useRef(new Map<string, any>());
  const registrarDealsServidor = useCallback((lista: any[]) => {
    for (const d of lista) dealsServidorRef.current.set(d.id, d);
  }, []);

  // Função de ordenação por critério selecionado
  const sortDeals = useCallback((
    stageDeals: Deal[], 
    sort: SortOption, 
    summaries?: Map<string, ActivitySummary>
  ): Deal[] => {
    return [...stageDeals].sort((a, b) => {
      const summaryA = summaries?.get(a.id.toLowerCase().trim());
      const summaryB = summaries?.get(b.id.toLowerCase().trim());
      
      switch (sort) {
        case 'stage_newest':
          return new Date((b as any).stage_moved_at || (b as any).created_at || 0).getTime() - new Date((a as any).stage_moved_at || (a as any).created_at || 0).getTime();
        case 'stage_oldest':
          return new Date((a as any).stage_moved_at || (a as any).created_at || 0).getTime() - new Date((b as any).stage_moved_at || (b as any).created_at || 0).getTime();
        case 'newest':
          return new Date((b as any).created_at || 0).getTime() - new Date((a as any).created_at || 0).getTime();
        case 'oldest':
          return new Date((a as any).created_at || 0).getTime() - new Date((b as any).created_at || 0).getTime();
        case 'most_activities':
          return (summaryB?.totalActivities || 0) - (summaryA?.totalActivities || 0);
        case 'least_activities':
          return (summaryA?.totalActivities || 0) - (summaryB?.totalActivities || 0);
        case 'most_calls':
          return (summaryB?.totalCalls || 0) - (summaryA?.totalCalls || 0);
        case 'least_calls':
          return (summaryA?.totalCalls || 0) - (summaryB?.totalCalls || 0);
        default:
          return 0;
      }
    });
  }, []);
  
  // Handler para mudar ordenação de um estágio
  const handleSortChange = useCallback((stageId: string, sort: SortOption) => {
    setStageSorts(prev => ({ ...prev, [stageId]: sort }));
  }, []);
  
  // Buscar atividades de todos os deals de uma vez para performance
  // Incluir stageIds para buscar limites corretos por estágio
  const dealIds = useMemo(() => deals.map(d => d.id), [deals]);
  const stageIdsMap = useMemo(() => {
    const map = new Map<string, string>();
    deals.forEach(d => {
      if (d.stage_id) map.set(d.id, d.stage_id);
    });
    return map;
  }, [deals]);
  const { data: activitySummaries } = useBatchDealActivitySummary(dealIds, stageIdsMap);
  // Selos do WhatsApp espelhado (somente leitura) — uma consulta para o board inteiro.
  const { data: waResumos } = useWaResumoDeals(dealIds);

  // Total já comprado (líquido, todas as BUs) — UMA chamada em lote para o board inteiro.
  const boardEmails = useMemo(
    () => deals.map((d: any) => d.crm_contacts?.email as string | undefined),
    [deals],
  );
  const { data: totaisPorCliente } = useTotaisPorCliente(boardEmails);
  
  // Memoize deals por estágio COM ordenação aplicada
  const dealsByStage = useMemo(() => {
    const map: Record<string, typeof deals> = {};
    const norm = (v?: string | null) => (v || '').trim().toLowerCase();
    // Quando o escopo é um GRUPO, as colunas são deduplicadas por nome, mas os deals
    // das demais origens do grupo têm stage_id diferente com o MESMO nome de estágio.
    // Por isso casamos por stage_id OU por nome do estágio (normalizado).
    visibleStages.forEach((stage: any) => {
      const stageName = norm(stage.stage_name);
      const stageDeals = deals.filter(deal => {
        if (!deal || !deal.id || !deal.name) return false;
        if (deal.stage_id === stage.id) return true;
        // Só usa o nome quando o stage_id do deal não pertence a nenhuma coluna visível,
        // evitando duplicar cards entre colunas.
        const dealStageName = norm((deal as any).stage);
        if (!dealStageName || dealStageName !== stageName) return false;
        return !visibleStages.some((s: any) => s.id === deal.stage_id);
      });
      const sortOption = stageSorts[stage.id] || 'stage_newest'; // Default: recente na stage primeiro
      map[stage.id] = sortDeals(stageDeals, sortOption, activitySummaries);
    });
    return map;
  }, [deals, visibleStages, stageSorts, activitySummaries, sortDeals]);
  
  const getVisibleCountForStage = (stageId: string) => 
    visibleCountByStage[stageId] || INITIAL_VISIBLE_COUNT;
  
  const loadMoreForStage = (stageId: string) => {
    setVisibleCountByStage(prev => ({
      ...prev,
      [stageId]: (prev[stageId] || INITIAL_VISIBLE_COUNT) + 50
    }));
  };

  // Seleção always enabled - checkboxes aparecem quando há handlers
  const selectionEnabled = !!(onSelectionChange && onSelectAllInStage);

  const handleDealClick = (dealId: string) => {
    // Linha já carregada no kanban: o painel abre com ela enquanto busca o dado completo.
    setSelectedDealRow(deals.find(d => d.id === dealId) ?? dealsServidorRef.current.get(dealId) ?? null);
    setSelectedDealId(dealId);
    setDrawerOpen(true);
  };

  // Loading state enquanto etapas carregam
  if (isLoadingStages) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!stages || stages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Inbox className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Nenhum estágio configurado</h3>
        <p className="text-sm text-muted-foreground">
          Configure os estágios do pipeline nas configurações do CRM.
        </p>
      </div>
    );
  }

  const onDragEnd = (result: any) => {
    if (!result.destination) return;

    const dealId = result.draggableId;
    const oldStageId = result.source.droppableId;
    const newStageId = result.destination.droppableId;

    if (oldStageId === newStageId) return;

    if (!canMoveFromStage(oldStageId)) {
      toast.error('Você não tem permissão para mover deste estágio');
      return;
    }

    if (!canMoveToStage(newStageId)) {
      toast.error('Você não tem permissão para mover para este estágio');
      return;
    }
    
    const deal = deals.find(d => d.id === dealId) ?? dealsServidorRef.current.get(dealId);
    const newStage = visibleStages.find((s: any) => s.id === newStageId);
    const oldStage = visibleStages.find((s: any) => s.id === oldStageId);

    // Crédito: etapas da esteira só via botões (o banco também bloqueia)
    if (
      (deal as any)?.origin_id === 'c4ed1700-0000-4000-8000-000000000002' &&
      ['12', '13', '14', '07', '08', '15', '16', '09'].some(
        (n) => newStageId === `c4ed1701-0000-4000-8000-0000000000${n}`
      )
    ) {
      toast.info('Use os botões da esteira no painel do negócio para avançar esta etapa.');
      return;
    }

    // Pós Venda: sair de "Novos licenciados" exige nota do contato e destino
    if (isPosVendaDeal(deal) && oldStageId === POS_VENDA_NOVOS_LICENCIADOS_STAGE_ID) {
      setSaidaNovos({ dealId, newStageId, oldStageId, dealName: deal?.name || '' });
      return;
    }

    // Pós Venda: concluir viabilidade exige escolher o destino (Crédito/Consórcio)
    if (isPosVendaDeal(deal) && newStageId === POS_VENDA_CONCLUIDA_STAGE_ID) {
      setPosVendaDestino({ dealId, dealName: deal?.name || '' });
      return;
    }

    if (isSemInteresseStageName(newStage?.stage_name) && !isSemInteresseStageName(oldStage?.stage_name)) {
      setPendingLossMove({ dealId, newStageId, oldStageId, dealName: deal?.name || '' });
      return;
    }

    executeMove(dealId, newStageId, oldStageId);
  };

  const executeMove = (dealId: string, newStageId: string, oldStageId: string) => {
    const deal = deals.find(d => d.id === dealId) ?? dealsServidorRef.current.get(dealId);
    const newStage = visibleStages.find((s: any) => s.id === newStageId);
    
    updateDealMutation.mutate(
      { id: dealId, stage_id: newStageId, previousStageId: oldStageId },
      {
        onSuccess: () => {
          if (servidor) invalidarKanban(queryClient);
          // O registro em deal_activities (stage_change) é feito pelo trigger
          // trg_log_deal_stage_change em crm_deals — não duplicar aqui.

          // Tasks are now generated automatically in useUpdateCRMDeal hook
          
          // Abrir modal para definir próxima ação
          if (deal && newStage) {
            setStageChangeModal({
              open: true,
              dealId: dealId,
              dealName: deal.name,
              newStageName: newStage.stage_name,
            });
          }
        },
        onError: (err: any) => {
          if (isMotivoObrigatorioError(err)) {
            toast.error('Informe o motivo para mover para Sem Interesse.');
          } else {
            toast.error(err?.message || 'Erro ao mover negócio');
          }
        },
      }
    );
  };
  
  return (
    <>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="mcf-kanban flex gap-3 h-full overflow-x-auto pb-4">
          {visibleStages.map((stage: any) => {
            if (servidor) {
              return (
                <KanbanColunaServidor
                  key={stage.id}
                  stage={stage}
                  originIds={servidor.originIds}
                  filtros={servidor.filtros}
                  colunasIds={colunasServidor.map((c) => c.id)}
                  total={contagemServidor?.get(stage.id)}
                  ordem={stageSorts[stage.id] || 'stage_newest'}
                  onOrdemChange={(sort) => handleSortChange(stage.id, sort)}
                  selectionEnabled={selectionEnabled}
                  selectedDealIds={selectedDealIds}
                  onSelectionChange={onSelectionChange}
                  onSelectAllInStage={onSelectAllInStage}
                  onClearStageSelection={onClearStageSelection}
                  onSelectByCountInStage={onSelectByCountInStage}
                  onDealClick={handleDealClick}
                  onDealsCarregados={registrarDealsServidor}
                  onAbrirCopiaPersonalizada={(leads) => setCopyDialogData({ open: true, leads })}
                />
              );
            }
            const stageDeals = dealsByStage[stage.id] || [];
            const visibleCount = getVisibleCountForStage(stage.id);
            const visibleDeals = stageDeals.slice(0, visibleCount);
            const remainingCount = stageDeals.length - visibleCount;
            
            return (
              <div key={stage.id} className="mcf-kanban-col flex-shrink-0 w-[280px] h-full">
                <Card className="mcf-kanban-quadro h-full flex flex-col">
                  <CardHeader className={`mcf-kanban-cab flex-shrink-0 py-3 ${stage.color || 'bg-muted'}`}>
                    <CardTitle className="text-sm font-medium">
                      <div className="flex items-center justify-between">
                        <span>{stage.stage_name}</span>
                        <div className="flex items-center gap-1">
                          <StageSortDropdown
                            currentSort={stageSorts[stage.id] || 'newest'}
                            onSortChange={(sort) => handleSortChange(stage.id, sort)}
                          />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-6 w-6" title="Copiar leads">
                                <ClipboardCopy className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                              <DropdownMenuItem onClick={() => {
                                if (stageDeals.length === 0) { toast.info('Nenhum lead neste estágio'); return; }
                                const text = stageDeals.map((d: any) => d.crm_contacts?.phone || '(sem telefone)').join('\n');
                                navigator.clipboard.writeText(text).then(() => toast.success(`${stageDeals.length} telefone(s) copiado(s)`));
                              }}>
                                <Phone className="h-4 w-4 mr-2" /> Só telefone
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                if (stageDeals.length === 0) { toast.info('Nenhum lead neste estágio'); return; }
                                const text = stageDeals.map((d: any) => {
                                  const name = d.crm_contacts?.name || d.name || 'Sem nome';
                                  const phone = d.crm_contacts?.phone || '(sem telefone)';
                                  return `${name} - ${phone}`;
                                }).join('\n');
                                navigator.clipboard.writeText(text).then(() => toast.success(`${stageDeals.length} lead(s) copiado(s)`));
                              }}>
                                <ClipboardCopy className="h-4 w-4 mr-2" /> Nome + Telefone
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                if (stageDeals.length === 0) { toast.info('Nenhum lead neste estágio'); return; }
                                const text = stageDeals.map((d: any) => {
                                  const name = d.crm_contacts?.name || d.name || 'Sem nome';
                                  const phone = d.crm_contacts?.phone || '(sem telefone)';
                                  const email = d.crm_contacts?.email || '(sem email)';
                                  return `${name} - ${phone} - ${email}`;
                                }).join('\n');
                                navigator.clipboard.writeText(text).then(() => toast.success(`${stageDeals.length} lead(s) copiado(s)`));
                              }}>
                                <Mail className="h-4 w-4 mr-2" /> Nome + Telefone + Email
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                if (stageDeals.length === 0) { toast.info('Nenhum lead neste estágio'); return; }
                                const header = 'Nome\tTelefone\tEmail\tEstágio\tData entrada\tLigações';
                                const rows = stageDeals.map((d: any) => {
                                  const name = d.crm_contacts?.name || d.name || 'Sem nome';
                                  const phone = d.crm_contacts?.phone || '';
                                  const email = d.crm_contacts?.email || '';
                                  const date = d.created_at ? new Date(d.created_at).toLocaleDateString('pt-BR') : '-';
                                  const act = activitySummaries?.get(d.id?.toLowerCase?.()?.trim?.());
                                  const calls = act?.totalCalls ?? 0;
                                  return `${name}\t${phone}\t${email}\t${stage.stage_name}\t${date}\t${calls}`;
                                }).join('\n');
                                navigator.clipboard.writeText(`${header}\n${rows}`).then(() => toast.success(`${stageDeals.length} lead(s) copiado(s) (tabulado)`));
                              }}>
                                <Table2 className="h-4 w-4 mr-2" /> Completo (planilha)
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => {
                                if (stageDeals.length === 0) { toast.info('Nenhum lead neste estágio'); return; }
                                const leads = buildCopyLeadData(stageDeals, stage.stage_name, activitySummaries, channelMap);
                                setCopyDialogData({ open: true, leads });
                              }}>
                                <Settings2 className="h-4 w-4 mr-2" /> Personalizado...
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <Badge variant="secondary">{stageDeals.length}</Badge>
                        </div>
                      </div>
                      {/* Controles de seleção por estágio */}
                      {selectionEnabled && stageDeals.length > 0 && (
                        <StageSelectionControls
                          stageDeals={stageDeals}
                          selectedDealIds={selectedDealIds}
                          onSelectByCount={(dealIds, count) => onSelectByCountInStage?.(dealIds, count)}
                          onSelectAll={(dealIds) => onSelectAllInStage?.(dealIds)}
                          onClearStage={(dealIds) => onClearStageSelection?.(dealIds)}
                        />
                      )}
                    </CardTitle>
                  </CardHeader>
                  
                  <Droppable droppableId={stage.id}>
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className="mcf-kanban-lista flex-1 overflow-y-auto p-3 space-y-2"
                      >
                        {stageDeals.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-8 text-center">
                            <Inbox className="h-8 w-8 text-muted-foreground/50 mb-2" />
                            <p className="text-sm text-muted-foreground">
                              Nenhum negócio neste estágio
                            </p>
                          </div>
                        ) : (
                          <>
                            {visibleDeals.map((deal, index) => {
                              const email = (deal as any).crm_contacts?.email?.toLowerCase();
                              const salesChannel = email ? (channelMap?.get(email) || 'live') : 'live';
                              
                              return (
                                <Draggable key={deal.id} draggableId={deal.id} index={index}>
                                  {(provided, snapshot) => (
                                <DealKanbanCard
                                      deal={deal}
                                      isDragging={snapshot.isDragging}
                                      provided={provided}
                                      onClick={() => handleDealClick(deal.id)}
                                      activitySummary={activitySummaries?.get(deal.id.toLowerCase().trim())}
                                      waResumo={waResumos?.get(deal.id.toLowerCase().trim())}
                                      selectionMode={selectionEnabled}
                                      isSelected={selectedDealIds.has(deal.id)}
                                      onSelect={onSelectionChange}
                                      salesChannel={salesChannel}
                                      outsideInfo={outsideMap?.get(deal.id)}
                                      totaisCliente={
                                        email ? totaisPorCliente?.get(normalizarEmail(email)) : undefined
                                      }
                                    />
                                  )}
                                </Draggable>
                              );
                            })}
                            {remainingCount > 0 && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="w-full text-muted-foreground"
                                onClick={() => loadMoreForStage(stage.id)}
                              >
                                <ChevronDown className="h-4 w-4 mr-1" />
                                Carregar mais ({remainingCount})
                              </Button>
                            )}
                          </>
                        )}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </Card>
              </div>
            );
          })}
        </div>
      </DragDropContext>
      
      <DealDetailsDrawer
        key={selectedDealId}
        dealId={selectedDealId}
        initialDeal={selectedDealRow}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSelectDeal={(id) => { setSelectedDealRow(null); setSelectedDealId(id); }}
      />
      
      <StageChangeModal
        open={stageChangeModal.open}
        onOpenChange={(open) => setStageChangeModal(prev => ({ ...prev, open }))}
        dealId={stageChangeModal.dealId}
        dealName={stageChangeModal.dealName}
        newStageName={stageChangeModal.newStageName}
      />

      <PosVendaDestinoDialog
        open={!!posVendaDestino}
        dealId={posVendaDestino?.dealId ?? null}
        dealName={posVendaDestino?.dealName}
        onOpenChange={(o) => { if (!o) setPosVendaDestino(null); }}
      />
      <NovosLicenciadosSaidaDialog
        open={!!saidaNovos}
        dealId={saidaNovos?.dealId ?? null}
        dealName={saidaNovos?.dealName}
        targetStageName={visibleStages.find((s: any) => s.id === saidaNovos?.newStageId)?.stage_name}
        onOpenChange={(o) => { if (!o) setSaidaNovos(null); }}
        onNotaRegistrada={() => {
          if (!saidaNovos) return;
          const { dealId, newStageId, oldStageId } = saidaNovos;
          if (newStageId === POS_VENDA_CONCLUIDA_STAGE_ID) {
            setPosVendaDestino({ dealId, dealName: saidaNovos.dealName });
          } else {
            executeMove(dealId, newStageId, oldStageId);
          }
        }}
      />
      <LossReasonDialog
        open={!!pendingLossMove}
        onOpenChange={(open) => { if (!open) setPendingLossMove(null); }}
        dealCount={1}
        dealName={pendingLossMove?.dealName}
        onConfirm={async (motivo, justificativa) => {
          if (!pendingLossMove) return;
          const { dealId, newStageId, oldStageId } = pendingLossMove;
          await registrarMotivoSemInteresse([dealId], motivo, justificativa);
          executeMove(dealId, newStageId, oldStageId);
          setPendingLossMove(null);
        }}
      />



      <CopyLeadsFormatDialog
        open={copyDialogData.open}
        onOpenChange={(open) => setCopyDialogData(prev => ({ ...prev, open }))}
        leads={copyDialogData.leads}
      />
    </>
  );
};
