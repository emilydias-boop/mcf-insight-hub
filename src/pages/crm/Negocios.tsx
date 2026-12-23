import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, AlertCircle, RefreshCw, Settings, FileSpreadsheet, ExternalLink, X, User, CalendarDays, MoreHorizontal, Users as UsersIcon, UserCheck } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useCRMDeals, useCRMStages, useSyncClintData } from '@/hooks/useCRMData';
import { montarFiltrosKanban, useKanbanOrigemIds, useKanbanDonos, useKanbanCanaisEntrada, useKanbanProdutos, useKanbanContagem, useKanbanBuscaOutrasPipelines, buscarKanbanLista } from '@/hooks/useKanbanServidor';
import { DealKanbanBoard } from '@/components/crm/DealKanbanBoard';
import { OriginsSidebar } from '@/components/crm/OriginsSidebar';
import { DealFilters, DealFiltersState } from '@/components/crm/DealFilters';
import { DealFormDialog } from '@/components/crm/DealFormDialog';
import { BulkActionsBar } from '@/components/crm/BulkActionsBar';
import { BulkTransferDialog } from '@/components/crm/BulkTransferDialog';
import { BulkBUTransferDialog } from '@/components/crm/BulkBUTransferDialog';
import { useCRMPipelines } from '@/components/crm/PipelineSelector';
import { PipelineConfigModal } from '@/components/crm/PipelineConfigModal';
import { CreatePipelineWizard } from '@/components/crm/wizard/CreatePipelineWizard';
import { useCRMOriginsByPipeline } from '@/hooks/useCRMOriginsByPipeline';
import { useStagePermissions } from '@/hooks/useStagePermissions';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getDealStatusFromStage } from '@/lib/dealStatusHelper';
import { 
  isSdrRole, 
  getAuthorizedOriginsForRole,
  SDR_AUTHORIZED_ORIGIN_ID,
  SDR_ORIGIN_BY_BU,
  BU_DEFAULT_ORIGIN_MAP,
  SDR_MULTI_PIPELINE_BUS,
} from '@/components/auth/NegociosAccessGuard';
import { useBUPipelineMap } from '@/hooks/useBUPipelineMap';
import { useNewLeadNotifications } from '@/hooks/useNewLeadNotifications';
import { useBulkA010CheckRecent, detectSalesChannel, SalesChannel } from '@/hooks/useBulkA010Check';
import { useBatchDealActivitySummary } from '@/hooks/useDealActivitySummary';
import { useBulkTransfer } from '@/hooks/useBulkTransfer';
import { useActiveBU } from '@/hooks/useActiveBU';
import { useSDROriginOverride } from '@/hooks/useSDROriginOverride';
import { differenceInDays, format } from 'date-fns';
import { useDealOwnerOptions } from '@/hooks/useDealOwnerOptions';
import { useUniqueDealTags } from '@/hooks/useUniqueDealTags';
import { useOutsideDetectionForDeals } from '@/hooks/useOutsideDetectionForDeals';
import { useProductFilterData } from '@/hooks/useProductFilterData';
import { useIsR1SupportActive } from '@/hooks/useIsR1SupportActive';
import { useCloserFilterOptions } from '@/hooks/useCloserFilterOptions';
import { useMyCloser } from '@/hooks/useMyCloser';
import { useSendDealsToDialer } from '@/hooks/useSonaxDialer';
import { OutsideDistributionButton } from '@/components/crm/OutsideDistributionButton';
import { MovePartnersButton } from '@/components/crm/MovePartnersButton';
import { SpreadsheetCompareDialog } from '@/components/crm/SpreadsheetCompareDialog';
import { DealDetailsDrawer } from '@/components/crm/DealDetailsDrawer';
import { RadarNegociosExtras } from '@/components/crm/radar-leiloes/RadarNegociosExtras';
import { ExportDealsDialog } from '@/components/crm/ExportDealsDialog';
import { DeleteDealsConfirmDialog } from '@/components/crm/DeleteDealsConfirmDialog';
import { BulkMoveStageDialog } from '@/components/crm/BulkMoveStageDialog';
import { BulkMovePipelineDialog } from '@/components/crm/BulkMovePipelineDialog';
import { BulkAddTagDialog } from '@/components/crm/BulkAddTagDialog';
import { BulkDistributeSdrsDialog } from '@/components/crm/BulkDistributeSdrsDialog';
import { BulkSetTemperatureDialog } from '@/components/crm/BulkSetTemperatureDialog';
import { BulkBroadcastDialog } from '@/components/crm/BulkBroadcastDialog';
import { useMcfAtendimentoAccess } from '@/hooks/useMcfAtendimentoAccess';
import { useBulkDeleteDeals } from '@/hooks/useDeleteDeals';
import { isSemInteresseStageName, SEM_MOTIVO_FILTER_VALUE } from '@/lib/lossReasons';
import { Download } from 'lucide-react';

const Negocios = () => {
  // Ativar notificações em tempo real para novos leads
  useNewLeadNotifications();
  
  
  const { role, user, allRoles } = useAuth();
  const [selectedPipelineId, setSelectedPipelineId] = useState<string | null>(null);
  const [selectedOriginId, setSelectedOriginId] = useState<string | null>(null);
  // Persistência da seleção da barra lateral (pipeline + sub-origem) por BU.
  // Sem isso, ao recarregar a tela a seleção voltava ao padrão e o "Novo Negócio"
  // mostrava "Pipeline selecionada" — nascendo na origem errada, que é justo o
  // que define quem entra em fluxo automático de mensagem.
  const seletorStorageKey = (bu?: string | null) => `crm:negocios:selecao:${bu || '__global__'}`;
  const [filters, setFilters] = useState<DealFiltersState>({
    search: '',
    dateRange: undefined,
    owner: null,
    closerEmail: null,
    dealStatus: 'all',
    inactivityDays: null,
    salesChannel: 'all',
    canalEntrada: 'all',
    attemptsRange: null,
    selectedTags: [],
    tagFilters: [],
    tagOperator: 'and',
    productFilters: [],
    productOperator: 'and',
    activityPriority: 'all',
    outsideFilter: 'all',
    temperature: 'all',
    lossReasons: [],
    resgate: 'all',
  });
  
  // Estado para seleção e transferência em massa
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(new Set());
  const [broadcastDialogOpen, setBroadcastDialogOpen] = useState(false);
  // o botão de disparo só aparece para quem tem acesso ao MCF - Atendimento
  const { hasAccess: temAcessoAtendimento } = useMcfAtendimentoAccess();
  const sendToDialer = useSendDealsToDialer();
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [spreadsheetDialogOpen, setSpreadsheetDialogOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [moveStageDialogOpen, setMoveStageDialogOpen] = useState(false);
  const [movePipelineDialogOpen, setMovePipelineDialogOpen] = useState(false);
  const [buTransferDialogOpen, setBuTransferDialogOpen] = useState(false);
  const [addTagDialogOpen, setAddTagDialogOpen] = useState(false);
  const [distributeSdrsDialogOpen, setDistributeSdrsDialogOpen] = useState(false);
  const [setTemperatureDialogOpen, setSetTemperatureDialogOpen] = useState(false);
  const [exportSelectedOnly, setExportSelectedOnly] = useState(false);
  const bulkTransfer = useBulkTransfer();
  const bulkDelete = useBulkDeleteDeals();
  const isPrivilegedDeleter = ['admin', 'manager', 'coordenador'].includes(role || '');
  const isOwnerDeleter = role === 'sdr' || role === 'closer';
  const canDelete = isPrivilegedDeleter || isOwnerDeleter;
  
  // Usar BU ativa (do contexto da rota ou do perfil do usuário)
  const activeBU = useActiveBU();
  const isLoadingBU = false; // useActiveBU é síncrono
  
  // Buscar override individual de pipelines do SDR (se configurado)
  const { data: sdrOriginOverride } = useSDROriginOverride();
  
  // Verificar se é SDR (acesso restrito ao Pipeline Inside Sales)
  // Usa allRoles para suportar usuários com múltiplas roles (ex: SDR + Closer)
  const isSdr = isSdrRole(role, allRoles);
  const authorizedOrigins = getAuthorizedOriginsForRole(role);
  
  // Verificar se é SDR ou Closer (veem apenas próprios deals)
  // Movido para cima para usar no hook useCRMDeals
  // Closer R2 em modo "Apoio R1" passa a enxergar pipeline da BU como SDR
  // enquanto tiver pelo menos 1 dia de apoio liberado (data >= hoje).
  const { isActive: isR1SupportActive } = useIsR1SupportActive();
  const isRestrictedRole = (role === 'sdr' || role === 'closer') && !isR1SupportActive;
  
  // Buscar mapeamento dinâmico da BU do banco de dados
  const { data: buMapping, isLoading: isBuMappingLoading } = useBUPipelineMap(activeBU);
  
  // Origens autorizadas baseadas na BU ativa (rota ou perfil)
  // CORREÇÃO: Combinar grupos E origens (não excludente)
  const buAuthorizedOrigins = useMemo(() => {
    if (!activeBU || !buMapping) return []; // Sem BU ou carregando = vê tudo (admin)
    // Combinar grupos E origens para permitir filtro completo
    return [...buMapping.groups, ...buMapping.origins];
  }, [activeBU, buMapping]);
  
  // Grupos permitidos no dropdown de funis baseados na BU ativa
  const buAllowedGroups = useMemo(() => {
    if (!activeBU || !buMapping) return []; // Sem BU ou carregando = vê tudo (admin)
    return buMapping.groups;
  }, [activeBU, buMapping]);
  
  // Override individual do SDR (allowed_origin_ids) RESTRITO à BU ativa.
  // Sem essa intersecção, um SDR multi-BU acabava vendo os mesmos negócios
  // em todas as BUs (o override é uma união plana de origens de várias BUs).
  // Se a intersecção for vazia, tratamos como "sem override" (cai no default da BU).
  const sdrScopedOverride = useMemo(() => {
    if (!sdrOriginOverride || sdrOriginOverride.length === 0) return [];
    // Sem BU ativa (ou mapeamento ainda carregando) não há como restringir
    if (!activeBU || !buMapping) return sdrOriginOverride;
    const allowed = new Set(buAuthorizedOrigins);
    return sdrOriginOverride.filter(id => allowed.has(id));
  }, [sdrOriginOverride, activeBU, buMapping, buAuthorizedOrigins]);

  // Ref para garantir que só define o default UMA VEZ **por BU ativa**
  const defaultSetForBU = useRef<string | null>(null);
  
  // Buscar pipelines para definir o default
  // Se tem BU ativa, pula deduplicação para garantir que os IDs mapeados apareçam
  const { data: pipelines } = useCRMPipelines(!!activeBU);
  
  // Buscar origens do pipeline selecionado
  const { data: pipelineOrigins } = useCRMOriginsByPipeline(selectedPipelineId);
  
  // Calcular o originId correto para usar nas queries
  const effectiveOriginId = useMemo(() => {
    // Para SDRs
    if (isSdr) {
      // Prioridade 0: override individual do SDR restrito à BU ativa
      if (sdrScopedOverride.length > 0) {
        if (selectedOriginId && sdrScopedOverride.includes(selectedOriginId)) {
          return selectedOriginId;
        }
        return sdrScopedOverride[0];
      }
      
      // SDRs de BUs com multi-pipeline podem navegar manualmente
      if (activeBU && SDR_MULTI_PIPELINE_BUS.includes(activeBU)) {
        if (selectedOriginId) return selectedOriginId;
      }
      
      // Prioridade 1: usar defaultOrigin do banco (configurado pelo admin)
      if (buMapping?.defaultOrigin) {
        return buMapping.defaultOrigin;
      }
      
      // Prioridade 2: fallback hardcoded por BU
      if (activeBU && SDR_ORIGIN_BY_BU[activeBU]) {
        return SDR_ORIGIN_BY_BU[activeBU];
      }
      // Fallback para Incorporador se não tem BU definida
      return SDR_AUTHORIZED_ORIGIN_ID;
    }
    
    // Se já tem uma origem selecionada manualmente, usar ela
    if (selectedOriginId) return selectedOriginId;
    
    // Se tem um pipeline selecionado, verificar o que o hook retornou
    if (selectedPipelineId && pipelineOrigins && Array.isArray(pipelineOrigins)) {
      // pipelineOrigins pode ser uma lista flat de origens
      if (pipelineOrigins.length > 0 && !('children' in pipelineOrigins[0])) {
        // É uma lista flat de origens
        // Se só tem uma origem (caso selectedPipelineId seja um originId), usar ela
        if (pipelineOrigins.length === 1) {
          return (pipelineOrigins[0] as any).id;
        }
        // Se tem múltiplas origens, pegar a primeira como default
        return (pipelineOrigins[0] as any).id;
      }
    }
    
    // CORREÇÃO: Se pipelineOrigins ainda está carregando (undefined ou array vazio),
    // NÃO usar selectedPipelineId como fallback pois pode ser um Group ID
    // que não possui estágios diretamente vinculados. Retornar undefined para aguardar.
    if (selectedPipelineId && (!pipelineOrigins || (Array.isArray(pipelineOrigins) && pipelineOrigins.length === 0))) {
      // Não retornar selectedPipelineId aqui - pode ser um grupo sem etapas
      return undefined;
    }
    
    return undefined;
  }, [selectedOriginId, selectedPipelineId, pipelineOrigins, isSdr, buMapping, activeBU, sdrScopedOverride]);
  
  // Detecta se o `selectedPipelineId` é um GRUPO (funil com várias origens filhas).
  // `useCRMOriginsByPipeline` devolve, para uma origem, uma lista com ela mesma;
  // para um grupo, devolve as origens filhas (ids diferentes do id selecionado).
  const selectedPipelineIsGroup = useMemo(() => {
    if (!selectedPipelineId || !Array.isArray(pipelineOrigins) || pipelineOrigins.length === 0) {
      return false;
    }
    if ('children' in (pipelineOrigins[0] as any)) return false; // árvore agrupada (sem pipeline selecionado)
    return !(pipelineOrigins as any[]).some((o: any) => o.id === selectedPipelineId);
  }, [selectedPipelineId, pipelineOrigins]);
  
  // Escopo usado para BUSCAR dados (deals, estágios, tags).
  // Quando um grupo está selecionado e o usuário não escolheu uma sub-origem,
  // passamos o próprio group_id — `useCRMDeals`/`useCRMStages`/`useUniqueDealTags`
  // expandem o grupo para TODAS as origens filhas. Antes colapsávamos na primeira
  // origem em ordem alfabética, o que escondia deals das demais origens do funil.
  const dealsScopeId = useMemo(() => {
    if (isSdr || selectedOriginId) return effectiveOriginId;
    if (selectedPipelineIsGroup && selectedPipelineId) return selectedPipelineId;
    return effectiveOriginId;
  }, [isSdr, selectedOriginId, selectedPipelineIsGroup, selectedPipelineId, effectiveOriginId]);
  
  // Definir pipeline padrão APENAS na primeira montagem
  // Prioridade: defaultOrigin do banco > grupo único > SDR origin > BU_DEFAULT_ORIGIN_MAP > fallback
  useEffect(() => {
    const buKey = activeBU || '__global__';
    if (pipelines && pipelines.length > 0 && defaultSetForBU.current !== buKey && !isLoadingBU && !isBuMappingLoading) {
      defaultSetForBU.current = buKey;
      setSelectedOriginId(null);

      // 0a. Restaurar a última seleção salva desta BU, se a pipeline ainda existe.
      try {
        const salvo = localStorage.getItem(seletorStorageKey(activeBU));
        if (salvo) {
          const { pipelineId, originId } = JSON.parse(salvo) as {
            pipelineId?: string | null;
            originId?: string | null;
          };
          const pipelineValida =
            !!pipelineId &&
            (pipelines.some((p: any) => p.id === pipelineId) ||
              buAllowedGroups.includes(pipelineId) ||
              (isSdr && sdrScopedOverride.includes(pipelineId)));
          if (pipelineValida) {
            setSelectedPipelineId(pipelineId!);
            if (originId) setSelectedOriginId(originId);
            return;
          }
        }
      } catch {
        // storage indisponível: segue para os padrões abaixo
      }
      
      // 0. Se SDR tem override individual válido NA BU ATIVA, usar o primeiro dele
      if (isSdr && sdrScopedOverride.length > 0) {
        setSelectedPipelineId(sdrScopedOverride[0]);
        return;
      }
      
      // 1. Se buMapping tem um defaultOrigin definido no banco, usar ele
      if (buMapping?.defaultOrigin) {
        setSelectedPipelineId(buMapping.defaultOrigin);
        return;
      }
      
      // 2. Se há apenas 1 grupo permitido, auto-selecionar
      if (buAllowedGroups.length === 1) {
        setSelectedPipelineId(buAllowedGroups[0]);
        return;
      }
      
      // 2b. Se não há grupos mas há apenas 1 origem mapeada, auto-selecionar
      if (buAllowedGroups.length === 0 && buMapping?.origins?.length === 1) {
        setSelectedPipelineId(buMapping.origins[0]);
        return;
      }
      
      // 3. Se for SDR, pré-selecionar a origem da BU ativa
      if (isSdr) {
        if (activeBU && SDR_ORIGIN_BY_BU[activeBU]) {
          setSelectedPipelineId(SDR_ORIGIN_BY_BU[activeBU]);
        } else {
          setSelectedPipelineId(SDR_AUTHORIZED_ORIGIN_ID);
        }
        return;
      }
      
      // 4. Se tem BU ativa, usar a origem padrão hardcoded da BU
      if (activeBU && BU_DEFAULT_ORIGIN_MAP[activeBU]) {
        setSelectedPipelineId(BU_DEFAULT_ORIGIN_MAP[activeBU]);
        return;
      }
      
      // 5. Fallback: Tentar encontrar PIPELINE INSIDE SALES ou usar o primeiro
      const insideSales = pipelines.find(p => 
        p.name === 'PIPELINE INSIDE SALES' || 
        p.display_name?.includes('Inside Sales')
      );
      if (insideSales) {
        setSelectedPipelineId(insideSales.id);
      } else {
        setSelectedPipelineId(pipelines[0].id);
      }
    }
  }, [pipelines, isSdr, activeBU, isLoadingBU, isBuMappingLoading, buMapping, buAllowedGroups, sdrScopedOverride]);
  
  // Salvar a seleção corrente para restaurar no próximo carregamento.
  useEffect(() => {
    if (!selectedPipelineId) return;
    try {
      localStorage.setItem(
        seletorStorageKey(activeBU),
        JSON.stringify({ pipelineId: selectedPipelineId, originId: selectedOriginId }),
      );
    } catch {
      // storage indisponível: apenas não persiste
    }
  }, [selectedPipelineId, selectedOriginId, activeBU]);

  // Buscar email do usuário logado
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', user?.id)
        .single();
      return data;
    },
    enabled: !!user?.id
  });
  
  // Usar o effectiveOriginId calculado para buscar deals
  // CORREÇÃO: Passar ownerProfileId para SDRs/Closers para filtrar no BACKEND
  // Isso elimina a race condition onde todos os deals ficavam visíveis momentaneamente
  // CORREÇÃO 2: Closer não é dono dos deals (o SDR é). Para a role closer o corte
  // no servidor passa a ser OR: sou dono OU sou closer da R1/R2.
  const { data: myCloser } = useMyCloser(activeBU);
  const isCloserRole = role === 'closer' || (allRoles || []).includes('closer');
  // Visão completa individual (sdr.full_view_origin_ids): nessas pipelines o SDR vê todos os negócios.
  const { data: fullViewOrigins = [] } = useQuery({
    queryKey: ['sdr-full-view', user?.id],
    enabled: !!user?.id && isSdr,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<string[]> => {
      const { data } = await supabase.from('sdr').select('full_view_origin_ids').eq('user_id', user!.id).maybeSingle();
      return ((data as any)?.full_view_origin_ids as string[] | null) ?? [];
    },
  });
  const visaoCompleta = isSdr && !!dealsScopeId && fullViewOrigins.includes(dealsScopeId);
  const restringirDono = isRestrictedRole && !visaoCompleta;
  const meetingCloserEmail = restringirDono && isCloserRole
    ? (myCloser?.email || userProfile?.email || undefined)
    : undefined;
  
  // Debounce da busca: o input digita em filters.search (instantâneo),
  // mas a busca no servidor só dispara 350 ms depois da última tecla.
  const [buscaDebounced, setBuscaDebounced] = useState(filters.search);
  useEffect(() => {
    const t = setTimeout(() => setBuscaDebounced(filters.search), 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  const {
    data: dealsData,
    isLoading,
    error,
  } = useCRMDeals({
    originId: dealsScopeId,
    searchTerm: filters.search || undefined,
    limit: 10000,
    // legado: kanban e busca rodam no servidor (kanban_*); remover na limpeza
    enabled: false,
    // Se for SDR/Closer, filtrar por owner_profile_id no backend
    ownerProfileId: restringirDono ? user?.id : undefined,
    // Closer (inclui dual role sdr+closer): união com r1/r2_closer_email
    meetingCloserEmail,
  });

  // Kanban no servidor: contagem real + páginas de 50 por coluna
  const { data: kanbanOrigemIds = [] } = useKanbanOrigemIds(dealsScopeId || undefined);
  const restricaoKanban = useMemo(() => {
    const r: Record<string, string> = {};
    if (restringirDono && user?.id) r.restrictOwnerProfileId = user.id;
    if (meetingCloserEmail) r.restrictCloserEmail = meetingCloserEmail;
    return r;
  }, [restringirDono, user?.id, meetingCloserEmail]);
  const filtrosKanban = useMemo(
    () => montarFiltrosKanban({ ...filters, search: buscaDebounced }, restricaoKanban),
    [filters, buscaDebounced, restricaoKanban],
  );
  const { data: outrasPipelines } = useKanbanBuscaOutrasPipelines(kanbanOrigemIds, filtrosKanban);
  const { data: donosKanban } = useKanbanDonos(kanbanOrigemIds, restricaoKanban);
  const { data: canaisEntrada } = useKanbanCanaisEntrada(kanbanOrigemIds, restricaoKanban);
  const { data: produtosKanban, isLoading: isLoadingProdutosKanban } = useKanbanProdutos(kanbanOrigemIds, restricaoKanban, true);
  const { getVisibleStages } = useStagePermissions();
  const syncMutation = useSyncClintData();
  const visibleStages = getVisibleStages();
  
  // Buscar stages da pipeline atual para detectar deals cross-pipeline
  const { data: currentPipelineStages } = useCRMStages(dealsScopeId);
  const colunasCabecalho = useMemo(
    () => (currentPipelineStages || []).map((s: any) => ({ id: s.id as string, name: s.stage_name as string })),
    [currentPipelineStages],
  );
  const { data: contagemCabecalho } = useKanbanContagem({
    originIds: kanbanOrigemIds,
    filtros: filtrosKanban,
    colunas: colunasCabecalho,
    enabled: true,
  });
  const totalServidor = useMemo(
    () => (contagemCabecalho ? Array.from(contagemCabecalho.values()).reduce((a, b) => a + Number(b || 0), 0) : undefined),
    [contagemCabecalho],
  );

  // Exportação e exclusão em massa no modo servidor (busca inativa)
  const [dealsExportacao, setDealsExportacao] = useState<any[] | null>(null);
  useEffect(() => {
    if (!exportDialogOpen || kanbanOrigemIds.length === 0) {
      setDealsExportacao(null);
      return;
    }
    let cancelado = false;
    const t = toast.loading('Carregando negócios para exportar...');
    buscarKanbanLista({ originIds: kanbanOrigemIds, filtros: filtrosKanban, ordem: 'stage_newest' })
      .then((lista) => { if (!cancelado) setDealsExportacao(lista); })
      .catch(() => { if (!cancelado) toast.error('Erro ao carregar negócios para exportar'); })
      .finally(() => toast.dismiss(t));
    return () => { cancelado = true; };
  }, [exportDialogOpen, kanbanOrigemIds, filtrosKanban]);
  const channelMapExportacao = useMemo(() => {
    const m = new Map<string, SalesChannel>();
    (dealsExportacao || []).forEach((d: any) => {
      const email = d.crm_contacts?.email?.toLowerCase().trim();
      if (email && d.kanban_canal) m.set(email, d.kanban_canal);
    });
    return m;
  }, [dealsExportacao]);

  const [idsPropriosSelecionados, setIdsPropriosSelecionados] = useState<string[] | null>(null);
  useEffect(() => {
    if (!deleteDialogOpen || !(isOwnerDeleter && !isPrivilegedDeleter) || !user?.id) {
      setIdsPropriosSelecionados(null);
      return;
    }
    let cancelado = false;
    (async () => {
      const ids = Array.from(selectedDealIds);
      const proprios: string[] = [];
      for (let i = 0; i < ids.length; i += 200) {
        const { data } = await supabase
          .from('crm_deals')
          .select('id')
          .in('id', ids.slice(i, i + 200))
          .eq('owner_profile_id', user.id);
        (data || []).forEach((r: any) => proprios.push(r.id));
      }
      if (!cancelado) setIdsPropriosSelecionados(proprios);
    })();
    return () => { cancelado = true; };
  }, [deleteDialogOpen, isOwnerDeleter, isPrivilegedDeleter, selectedDealIds, user?.id]);

  // State para abrir drawer de deal cross-pipeline
  const [crossPipelineDealId, setCrossPipelineDealId] = useState<string | null>(null);
  const [crossPipelineDrawerOpen, setCrossPipelineDrawerOpen] = useState(false);

  // Deep link: /crm/negocios?deal=<uuid> abre o drawer do negócio
  useEffect(() => {
    const dealParam = new URLSearchParams(window.location.search).get('deal');
    if (dealParam) {
      setCrossPipelineDealId(dealParam);
      setCrossPipelineDrawerOpen(true);
    }
  }, []);
  
  // BU Radar de Leilões: o alerta de cliente novo pede a abertura do detalhe do card nesta tela.
  const abrirCardRadar = useCallback((id: string) => {
    setCrossPipelineDealId(id);
    setCrossPipelineDrawerOpen(true);
  }, []);

  // Derivar opções de owners a partir dos deals carregados
  const { ownerOptions } = useDealOwnerOptions(donosKanban as any, activeBU);
  const { data: closerFilterOptions } = useCloserFilterOptions(activeBU);
  
  // Buscar tags únicas para o filtro
  const { data: availableTags, isLoading: isLoadingTags } = useUniqueDealTags({
    originId: dealsScopeId,
    enabled: !!dealsScopeId,
  });
  
  // Extrair deal IDs e stage IDs para buscar atividades em batch
  const dealIds = useMemo(() => (dealsData || []).map((d: any) => d.id), [dealsData]);
  const stageIdsMap = useMemo(() => {
    const map = new Map<string, string>();
    (dealsData || []).forEach((d: any) => {
      if (d.stage_id) map.set(d.id, d.stage_id);
    });
    return map;
  }, [dealsData]);
  
  // Buscar activity summaries para filtro de inatividade
  const { data: activitySummaries } = useBatchDealActivitySummary(dealIds, stageIdsMap);
  
  // Extrair emails para verificação de A010 em batch
  const dealEmails = useMemo(() => 
    (dealsData || [])
      .map((d: any) => d.crm_contacts?.email)
      .filter(Boolean) as string[],
    [dealsData]
  );
  
  // Verificar A010 em batch — janela de 30 dias (mesma regra do R1/R2),
  // para não rotular como A010 leads que compraram há muito tempo.
  const { data: a010StatusMap } = useBulkA010CheckRecent(dealEmails);
  
  // Criar mapa de canais (email -> SalesChannel) para passar ao board
  const channelMap = useMemo(() => {
    if (!a010StatusMap || !dealsData) return new Map<string, SalesChannel>();
    
    const map = new Map<string, SalesChannel>();
    
    // Criar set de emails A010
    const a010Emails = new Set(
      Array.from(a010StatusMap.entries())
        .filter(([_, isA010]) => isA010)
        .map(([email]) => email)
    );
    
    // Mapear cada deal para seu canal
    (dealsData as any[]).forEach((deal: any) => {
      const email = deal.crm_contacts?.email?.toLowerCase();
      if (email) {
        const channel = detectSalesChannel(email, a010Emails, {
          tags: deal.tags,
          customFields: deal.custom_fields,
        });
        map.set(email, channel);
      }
    });
    
    return map;
  }, [a010StatusMap, dealsData]);
  
  // Detectar Outside em batch para todos os deals carregados
  const { data: outsideMap } = useOutsideDetectionForDeals(dealsData || []);
  
  // Buscar produtos adquiridos para filtro por produto
  const { productMap, availableProducts, isLoading: isLoadingProducts } = useProductFilterData(dealEmails);
  
  // isRestrictedRole já definido no topo do componente (linha 77)
  const handleSync = () => {
    toast.info('Sincronizando dados do Clint...');
    syncMutation.mutate(undefined, {
      onSuccess: () => toast.success('Dados sincronizados com sucesso!'),
      onError: () => toast.error('Erro ao sincronizar dados'),
    });
  };
  
  // Handlers de seleção
  const handleSelectionChange = (dealId: string, selected: boolean) => {
    setSelectedDealIds(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(dealId);
      } else {
        newSet.delete(dealId);
      }
      return newSet;
    });
  };
  
  const handleClearSelection = () => {
    setSelectedDealIds(new Set());
  };

  // Handler para selecionar todos os leads de um estágio
  const handleSelectAllInStage = (dealIds: string[]) => {
    setSelectedDealIds(prev => {
      const newSet = new Set(prev);
      dealIds.forEach(id => newSet.add(id));
      return newSet;
    });
  };
  
  // Handler para limpar seleção de um estágio
  const handleClearStageSelection = (dealIds: string[]) => {
    setSelectedDealIds(prev => {
      const newSet = new Set(prev);
      dealIds.forEach(id => newSet.delete(id));
      return newSet;
    });
  };
  
  // Handler para selecionar por quantidade em um estágio específico
  const handleSelectByCountInStage = (dealIds: string[], count: number) => {
    setSelectedDealIds(prev => {
      const newSet = new Set(prev);
      // Primeiro: remover todos os deals deste estágio
      dealIds.forEach(id => newSet.delete(id));
      // Depois: adicionar apenas os primeiros N
      dealIds.slice(0, count).forEach(id => newSet.add(id));
      return newSet;
    });
  };
  
  
  // Pipelines dos cartões selecionados: effectiveOriginId é só a 1ª pipeline do grupo
  const selectedOriginIds = useMemo(() => {
    const ids = new Set<string>();
    (dealsData || []).forEach((d: any) => { if (selectedDealIds.has(d.id) && d.origin_id) ids.add(d.origin_id); });
    if (ids.size === 0 && selectedPipelineId) ids.add(selectedPipelineId); // grupo/pipeline como fallback
    return Array.from(ids);
  }, [dealsData, selectedDealIds, selectedPipelineId]);

  const filteredDeals = useMemo(() => {
    return (dealsData || []).filter((deal: any) => {
      if (!deal || !deal.id || !deal.name) return false;
      
      // Filtro por role removido - backend já filtra por owner_profile_id
      
      // Search is now handled server-side in useCRMDeals
      
      // Filtro por data de criação (ou criação/atualização quando tags ativas)
      if (filters.dateRange?.from) {
        const fromDate = new Date(filters.dateRange.from);
        fromDate.setHours(0, 0, 0, 0);
        const toDate = filters.dateRange.to
          ? new Date(filters.dateRange.to)
          : new Date(filters.dateRange.from);
        toDate.setHours(23, 59, 59, 999);

        const inRange = (d: Date) => d >= fromDate && d <= toDate;

        if (filters.selectedTags && filters.selectedTags.length > 0) {
          // Com tags ativas: deal criado OU atualizado no período
          const dealCreated = new Date(deal.created_at);
          const dealUpdated = new Date(deal.updated_at);
          if (!inRange(dealCreated) && !inRange(dealUpdated)) return false;
        } else {
          // Sem tags: filtro padrão por created_at
          const dealDate = new Date(deal.created_at);
          if (!inRange(dealDate)) return false;
        }
      }
      
      // Filtro de responsável: suporta UUID e email legado (prefixo "email:")
      if (filters.owner) {
        if (filters.owner === '__no_owner__') {
          if (deal.owner_id || deal.owner_profile_id) return false;
        } else if (filters.owner.startsWith('email:')) {
          const emailFilter = filters.owner.replace('email:', '');
          if (deal.owner_id !== emailFilter) return false;
        } else {
          if (deal.owner_profile_id !== filters.owner) return false;
        }
      }
      
      // Filtro de Closer (R1/R2): casa r1_closer_email OU r2_closer_email
      if (filters.closerEmail) {
        const target = filters.closerEmail.toLowerCase();
        const r1 = (deal.r1_closer_email || '').toLowerCase();
        const r2 = (deal.r2_closer_email || '').toLowerCase();
        if (r1 !== target && r2 !== target) return false;
      }
      
      // Filtro por status do negócio (baseado no estágio)
      if (filters.dealStatus !== 'all') {
        const stageName = deal.crm_stages?.stage_name;
        const dealStatus = getDealStatusFromStage(stageName);
        if (dealStatus !== filters.dealStatus) return false;
      }
      
      // Filtro por inatividade
      if (filters.inactivityDays !== null) {
        const summary = activitySummaries?.get(deal.id.toLowerCase().trim());
        const lastActivity = summary?.lastContactAttempt;
        
        if (!lastActivity) {
          // Sem atividade = muito tempo inativo (sempre passa no filtro)
        } else {
          const daysSince = differenceInDays(new Date(), new Date(lastActivity));
          if (daysSince < filters.inactivityDays) return false;
        }
      }
      
      // Filtro por canal de entrada (A010 vs BIO vs LIVE)
      if (filters.salesChannel !== 'all') {
        const email = deal.crm_contacts?.email?.toLowerCase();
        const isA010 = email ? (a010StatusMap?.get(email) ?? false) : false;
        
        // Detectar canal completo usando tags e custom_fields
        const a010Emails = new Set(
          Array.from(a010StatusMap?.entries() || [])
            .filter(([_, isA010]) => isA010)
            .map(([email]) => email)
        );
        
        const channel = detectSalesChannel(email, a010Emails, {
          tags: deal.tags,
          customFields: deal.custom_fields,
        });
        
        if (filters.salesChannel !== channel) return false;
      }
      
      // Filtro por quantidade de tentativas (range)
      // Só aplica se activitySummaries já carregou (evita filtrar erroneamente com 0)
      if (filters.attemptsRange && activitySummaries) {
        const summary = activitySummaries.get(deal.id.toLowerCase().trim());
        const totalCalls = summary?.totalCalls ?? 0;
        
        if (totalCalls < filters.attemptsRange.min || 
            totalCalls > filters.attemptsRange.max) {
          return false;
        }
      }
      
      // Filtro avançado por tags (AND/OR com has/not_has)
      if (filters.tagFilters.length > 0) {
        const dealTags = Array.isArray(deal.tags) ? deal.tags : [];
        
        const normalizeTag = (t: unknown): string => {
          if (typeof t !== 'string') return '';
          return t
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '-')
            .trim()
            .toLowerCase();
        };
        
        const normalizedDealTags = dealTags.map(normalizeTag).filter(Boolean);
        
        const evaluateRule = (rule: { tag: string; mode: 'has' | 'not_has' }) => {
          const normalizedRuleTag = normalizeTag(rule.tag);
          const hasTag = normalizedDealTags.includes(normalizedRuleTag);
          return rule.mode === 'has' ? hasTag : !hasTag;
        };
        
        if (filters.tagOperator === 'and') {
          if (!filters.tagFilters.every(evaluateRule)) return false;
        } else {
          if (!filters.tagFilters.some(evaluateRule)) return false;
        }
      }
      
      // Legacy: filtro por tags simples (backward compat)
      if (filters.tagFilters.length === 0 && filters.selectedTags.length > 0) {
        const dealTags = Array.isArray(deal.tags) ? deal.tags : [];
        const normalizeTag = (t: unknown): string => {
          if (typeof t !== 'string') return '';
          return t
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '-')
            .trim()
            .toLowerCase();
        };
        const normalizedSelectedTags = filters.selectedTags.map(normalizeTag).filter(Boolean);
        const normalizedDealTags = dealTags.map(normalizeTag).filter(Boolean);
        if (normalizedSelectedTags.length > 0) {
          const hasMatchingTag = normalizedSelectedTags.some(selectedTag => 
            normalizedDealTags.includes(selectedTag)
          );
          if (!hasMatchingTag) return false;
        }
      }
      
      // Filtro por produtos adquiridos (hubla_transactions)
      if (filters.productFilters.length > 0) {
        const email = deal.crm_contacts?.email?.toLowerCase().trim();
        const dealProducts = email ? productMap.get(email) : undefined;
        
        const evaluateProductRule = (rule: { product: string; mode: 'has' | 'not_has' }) => {
          const hasProduct = dealProducts?.has(rule.product) ?? false;
          return rule.mode === 'has' ? hasProduct : !hasProduct;
        };
        
        if (filters.productOperator === 'and') {
          if (!filters.productFilters.every(evaluateProductRule)) return false;
        } else {
          if (!filters.productFilters.some(evaluateProductRule)) return false;
        }
      }
      
      // Filtro por prioridade de atividade
      if (filters.activityPriority !== 'all' && activitySummaries) {
        const summary = activitySummaries.get(deal.id.toLowerCase().trim());
        const totalActivities = summary?.totalActivities ?? 0;
        
        switch (filters.activityPriority) {
          case 'high': // 0 atividades
            if (totalActivities !== 0) return false;
            break;
          case 'medium': // 1-3 atividades
            if (totalActivities < 1 || totalActivities > 3) return false;
            break;
          case 'low': // 4+ atividades
            if (totalActivities < 4) return false;
            break;
        }
      }
      // Filtro Temperatura do Lead
      if (filters.temperature !== 'all') {
        const t = (deal as any).lead_temperature ?? null;
        if (filters.temperature === 'none') {
          if (t) return false;
        } else if (t !== filters.temperature) {
          return false;
        }
      }
      // Filtro Motivo (Sem Interesse)
      const lossSel = filters.lossReasons ?? [];
      if (lossSel.length > 0) {
        if (!isSemInteresseStageName((deal as any).crm_stages?.stage_name)) return false;
        const motivo = String(((deal as any).custom_fields as Record<string, unknown> | null)?.motivo_sem_interesse ?? '').trim();
        const ok = motivo ? lossSel.includes(motivo) : lossSel.includes(SEM_MOTIVO_FILTER_VALUE);
        if (!ok) return false;
      }
      // Filtro Resgate (selo à parte do A/B/C)
      const resgateSel = filters.resgate ?? 'all';
      if (resgateSel !== 'all') {
        const emResgate = !!(deal as any).resgate_em;
        if (resgateSel === 'only' && !emResgate) return false;
        if (resgateSel === 'none' && emResgate) return false;
      }
      // Filtro Projeto (Admissão)
      const projetoSel = filters.projeto ?? 'all';
      if (projetoSel !== 'all') {
        const st = (((deal as any).custom_fields as any)?.admissao?.projeto_status ?? null) as string | null;
        const cat = st === 'quer_pre_analise' ? 'sem_projeto' : st === 'aprovado' ? 'aprovado' : st === 'nenhum' ? 'nenhum' : 'sem_info';
        if (cat !== projetoSel) return false;
      }
      // Filtro Outside
      if (filters.outsideFilter !== 'all') {
        if (!outsideMap) return false;
        const isOutside = outsideMap.get(deal.id)?.isOutside || false;
        if (filters.outsideFilter === 'outside_only' && !isOutside) return false;
        if (filters.outsideFilter === 'not_outside' && isOutside) return false;
        if (filters.outsideFilter === 'outside_worked') {
          if (!isOutside) return false;
          const stageName = (deal as any).crm_stages?.stage_name?.toLowerCase() || '';
          const autoStages = ['novo lead', 'contrato pago'];
          const isInAutoStage = autoStages.some(s => stageName.includes(s));
          const summary = activitySummaries?.get(deal.id.toLowerCase().trim());
          const hasActivity = (summary?.totalActivities ?? 0) > 0;
          // Trabalhado = tem atividades reais OU está em estágio que implica trabalho SDR
          if (isInAutoStage && !hasActivity) return false;
        }
        if (filters.outsideFilter === 'outside_not_worked') {
          if (!isOutside) return false;
          const stageName = (deal as any).crm_stages?.stage_name?.toLowerCase() || '';
          const autoStages = ['novo lead', 'contrato pago'];
          const isInAutoStage = autoStages.some(s => stageName.includes(s));
          const summary = activitySummaries?.get(deal.id.toLowerCase().trim());
          const hasActivity = (summary?.totalActivities ?? 0) > 0;
          // Não Trabalhado = está em estágio automático E sem atividades
          if (!isInAutoStage || hasActivity) return false;
        }
      }
      
      return true;
    });
  }, [dealsData, isRestrictedRole, userProfile?.email, filters, activitySummaries, a010StatusMap, outsideMap]);
  
  const clearFilters = () => {
    setFilters({
      search: '',
      dateRange: undefined,
      owner: null,
      closerEmail: null,
      dealStatus: 'all',
      inactivityDays: null,
      salesChannel: 'all',
      canalEntrada: 'all',
      attemptsRange: null,
      selectedTags: [],
      tagFilters: [],
      tagOperator: 'and',
      productFilters: [],
      productOperator: 'and',
      activityPriority: 'all',
      outsideFilter: 'all',
      temperature: 'all',
      lossReasons: [],
      resgate: 'all',
      projeto: 'all',
    });
  };
  
  // Limpar sub-origem ao trocar de pipeline
  const handlePipelineChange = (pipelineId: string | null) => {
    setSelectedPipelineId(pipelineId);
    setSelectedOriginId(null); // Reset sub-origem ao trocar pipeline
  };
  
  // Determinar se deve mostrar a sidebar
  // SDRs com override individual: esconder sidebar se só tem 1 pipeline no override
  const sdrHasOverride = isSdr && sdrScopedOverride.length > 0;
  const sdrOverrideSingle = sdrHasOverride && sdrScopedOverride.length === 1;
  // SDRs de BUs com multi-pipeline podem ver a sidebar e navegar
  const sdrCanSeeSidebar = (isSdr && activeBU && SDR_MULTI_PIPELINE_BUS.includes(activeBU)) || (sdrHasOverride && !sdrOverrideSingle);
  const totalMappedPipelines = buAllowedGroups.length + (buMapping?.origins?.length || 0);
  const hasSinglePipeline = totalMappedPipelines === 1;
  const showSidebar = (!isSdr || sdrCanSeeSidebar) && !hasSinglePipeline && !sdrOverrideSingle;
  
  // Auto-seleção de single pipeline agora está integrada no useEffect principal de default (linha 156+)
  
  // Estado do modal de configuração inline (para single pipeline)
  const [configModalOpen, setConfigModalOpen] = useState(false);
  
  // Resolver nome da pipeline selecionada
  const selectedPipelineName = useMemo(() => {
    if (!selectedPipelineId || !pipelines) return '';
    const p = pipelines.find(p => p.id === selectedPipelineId);
    return p?.display_name || p?.name || '';
  }, [selectedPipelineId, pipelines]);
  
  const canGerenciarAcoes = role === 'admin' || role === 'manager' || role === 'coordenador';
  const [outsideDialogOpen, setOutsideDialogOpen] = useState(false);
  const [movePartnersDialogOpen, setMovePartnersDialogOpen] = useState(false);

  // Chips de filtros ativos para exibir acima do Kanban
  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; value: string; icon?: React.ReactNode; onRemove: () => void }[] = [];
    
    if (filters.owner) {
      const opt = ownerOptions?.find(o => o.value === filters.owner);
      const label = opt?.label || filters.owner;
      chips.push({
        key: 'owner',
        label: 'Dono',
        value: label,
        icon: <User className="h-3 w-3" />,
        onRemove: () => setFilters(f => ({ ...f, owner: null })),
      });
    }
    
    if (filters.closerEmail) {
      const opt = closerFilterOptions?.find(c => c.email === filters.closerEmail);
      const label = opt?.label || filters.closerEmail;
      chips.push({
        key: 'closer',
        label: 'Closer',
        value: label,
        icon: <CalendarDays className="h-3 w-3" />,
        onRemove: () => setFilters(f => ({ ...f, closerEmail: null })),
      });
    }
    
    if (filters.dateRange?.from) {
      const from = format(filters.dateRange.from, 'dd/MM/yyyy');
      const to = filters.dateRange.to ? format(filters.dateRange.to, 'dd/MM/yyyy') : '';
      chips.push({
        key: 'dateRange',
        label: 'Período',
        value: to ? `${from} - ${to}` : from,
        onRemove: () => setFilters(f => ({ ...f, dateRange: undefined })),
      });
    }
    
    if (filters.dealStatus !== 'all') {
      const statusMap: Record<string, string> = { open: 'Abertos', won: 'Ganhos', lost: 'Perdidos' };
      chips.push({
        key: 'dealStatus',
        label: 'Status',
        value: statusMap[filters.dealStatus] || filters.dealStatus,
        onRemove: () => setFilters(f => ({ ...f, dealStatus: 'all' })),
      });
    }
    
    if (filters.inactivityDays !== null) {
      chips.push({
        key: 'inactivity',
        label: 'Sem contato',
        value: `há ${filters.inactivityDays}+ ${filters.inactivityDays === 1 ? 'dia' : 'dias'}`,
        onRemove: () => setFilters(f => ({ ...f, inactivityDays: null })),
      });
    }
    
    if (filters.salesChannel !== 'all') {
      const channelMap: Record<string, string> = { a010: 'A010', bio: 'BIO', live: 'LIVE' };
      chips.push({
        key: 'salesChannel',
        label: 'Canal',
        value: channelMap[filters.salesChannel] || filters.salesChannel,
        onRemove: () => setFilters(f => ({ ...f, salesChannel: 'all' })),
      });
    }

    if (filters.canalEntrada && filters.canalEntrada !== 'all') {
      const canal = canaisEntrada?.find((item) => item.codigo === filters.canalEntrada);
      chips.push({
        key: 'canalEntrada',
        label: 'Canal',
        value: canal?.rotulo || filters.canalEntrada,
        onRemove: () => setFilters(f => ({ ...f, canalEntrada: 'all' })),
      });
    }
    
    if (filters.attemptsRange) {
      chips.push({
        key: 'attempts',
        label: 'Tentativas',
        value: `${filters.attemptsRange.min}-${filters.attemptsRange.max}`,
        onRemove: () => setFilters(f => ({ ...f, attemptsRange: null })),
      });
    }
    
    if (filters.selectedTags.length > 0) {
      filters.selectedTags.forEach(tag => {
        chips.push({
          key: `tag-${tag}`,
          label: 'Tag',
          value: tag,
          onRemove: () => setFilters(f => ({ ...f, selectedTags: f.selectedTags.filter(t => t !== tag) })),
        });
      });
    }
    
    if (filters.productFilters.length > 0) {
      filters.productFilters.forEach((rule, idx) => {
        chips.push({
          key: `product-${idx}`,
          label: 'Produto',
          value: rule.product,
          onRemove: () => setFilters(f => ({ ...f, productFilters: f.productFilters.filter((_, i) => i !== idx) })),
        });
      });
    }
    
    if (filters.activityPriority !== 'all') {
      const priorityMap: Record<string, string> = { high: 'Alta', medium: 'Média', low: 'Baixa' };
      chips.push({
        key: 'priority',
        label: 'Prioridade',
        value: priorityMap[filters.activityPriority] || filters.activityPriority,
        onRemove: () => setFilters(f => ({ ...f, activityPriority: 'all' })),
      });
    }
    
    if (filters.outsideFilter !== 'all') {
      const outsideMap: Record<string, string> = {
        outside_only: 'Outside',
        outside_worked: 'Outside trabalhado',
        outside_not_worked: 'Outside não trabalhado',
        not_outside: 'Não outside',
      };
      chips.push({
        key: 'outside',
        label: 'Outside',
        value: outsideMap[filters.outsideFilter] || filters.outsideFilter,
        onRemove: () => setFilters(f => ({ ...f, outsideFilter: 'all' })),
      });
    }
    
    if (filters.temperature !== 'all') {
      const temperaturaMap: Record<string, string> = {
        quente: 'Quente',
        morno: 'Morno',
        frio: 'Frio',
        none: 'Sem classificação',
      };
      chips.push({
        key: 'temperature',
        label: 'Temperatura',
        value: temperaturaMap[filters.temperature] || filters.temperature,
        onRemove: () => setFilters(f => ({ ...f, temperature: 'all' })),
      });
    }
    
    if (filters.lossReasons?.length) {
      chips.push({
        key: 'lossReasons',
        label: 'Motivo',
        value: filters.lossReasons
          .map((v) => (v === SEM_MOTIVO_FILTER_VALUE ? 'Sem motivo' : v))
          .join(', '),
        onRemove: () => setFilters(f => ({ ...f, lossReasons: [] })),
      });
    }

    if ((filters.resgate ?? 'all') !== 'all') {
      chips.push({
        key: 'resgate',
        label: 'Resgate',
        value: filters.resgate === 'only' ? 'Só Resgate' : 'Sem Resgate',
        onRemove: () => setFilters(f => ({ ...f, resgate: 'all' })),
      });
    }

    filters.tagFilters.forEach((rule, idx) => {
      chips.push({
        key: `tagFilter-${idx}-${rule.tag}`,
        label: rule.mode === 'not_has' ? 'Sem tag' : 'Tag',
        value: rule.tag,
        onRemove: () => setFilters(f => ({ ...f, tagFilters: f.tagFilters.filter((_, i) => i !== idx) })),
      });
    });

    if ((filters.projeto ?? 'all') !== 'all') {
      const projetoMap: Record<string, string> = {
        sem_projeto: 'Sem projeto',
        aprovado: 'Projeto aprovado',
        nenhum: 'Sem interesse',
        sem_info: 'Sem informação',
      };
      chips.push({
        key: 'projeto',
        label: 'Projeto',
        value: projetoMap[filters.projeto as string] || String(filters.projeto),
        onRemove: () => setFilters(f => ({ ...f, projeto: 'all' })),
      });
    }

    return chips;
  }, [filters, ownerOptions, closerFilterOptions, canaisEntrada]);
  
  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-56px)] overflow-hidden">
      {/* Sidebar - hidden on mobile, hidden for SDRs */}
      {showSidebar && (
        <div className="hidden md:block">
          <OriginsSidebar
            pipelineId={
              (!!buAllowedGroups && buAllowedGroups.length > 0) || activeBU === 'incorporador'
                ? null
                : selectedPipelineId
            }
            selectedOriginId={selectedOriginId}
            onSelectOrigin={setSelectedOriginId}
            onSelectPipeline={handlePipelineChange}
            allowedOriginIds={buAuthorizedOrigins}
            allowedGroupIds={buAllowedGroups}
            hideFilters={(!!buAllowedGroups && buAllowedGroups.length > 0) || activeBU === 'incorporador'}
          />
        </div>
      )}
      
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 sm:p-4 border-b gap-3">
          <div className="flex items-center gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                {restringirDono ? 'Meus Negócios' : (() => {
                  const origem = selectedOriginId && Array.isArray(pipelineOrigins)
                    ? (pipelineOrigins as any[]).find((o: any) => o.id === selectedOriginId)
                    : null;
                  return (origem && (origem.display_name || origem.name)) || selectedPipelineName || 'Pipeline de Vendas';
                })()}
                {hasSinglePipeline && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setConfigModalOpen(true)}
                    title="Configurações da Pipeline"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" />
                  </Button>
                )}
                {activeBU === 'radar_leiloes' && <RadarNegociosExtras onAbrirCard={abrirCardRadar} />}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {(() => {
                  const n = totalServidor ?? 0;
                  return `${n.toLocaleString('pt-BR')} oportunidade${n !== 1 ? 's' : ''}`;
                })()}
                {(outrasPipelines?.total ?? 0) > 0 && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="ml-1 text-primary font-medium hover:underline cursor-pointer">
                        (+ {outrasPipelines!.total} em outras pipelines)
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-3" align="start">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Encontrados em outras pipelines:</p>
                      <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                        {outrasPipelines!.itens.map((deal: any) => (
                          <div
                            key={deal.id}
                            className="flex items-center justify-between gap-2 p-1.5 rounded-md hover:bg-accent cursor-pointer transition-colors"
                            onClick={() => {
                              setCrossPipelineDealId(deal.id);
                              setCrossPipelineDrawerOpen(true);
                            }}
                          >
                            <span className="text-sm truncate">{deal.crm_contacts?.name || deal.name}</span>
                            <Badge variant="outline" className="text-[10px] shrink-0">
                              {deal.crm_origins?.name || 'Outra pipeline'}
                            </Badge>
                          </div>
                        ))}
                        {outrasPipelines!.total > outrasPipelines!.itens.length && (
                          <p className="text-[11px] text-muted-foreground pt-1">Mostrando os {outrasPipelines!.itens.length} mais recentes</p>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </p>
            </div>
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto">
            {canGerenciarAcoes && (
              <>
                <OutsideDistributionButton open={outsideDialogOpen} onOpenChange={setOutsideDialogOpen} />
                <MovePartnersButton open={movePartnersDialogOpen} onOpenChange={setMovePartnersDialogOpen} />
              </>
            )}
            {/* modal={false}: os itens abrem Dialogs do Radix; com menu modal,
                o pointer-events: none do body pode ficar preso após fechar o diálogo */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1 sm:flex-none">
                  <MoreHorizontal className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Ações</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {canGerenciarAcoes && (
                  <>
                    <DropdownMenuItem onSelect={() => setOutsideDialogOpen(true)}>
                      <UsersIcon className="h-4 w-4 mr-2" />
                      Distribuir outsides
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setMovePartnersDialogOpen(true)}>
                      <UserCheck className="h-4 w-4 mr-2" />
                      Mover parceiros
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setSpreadsheetDialogOpen(true)}>
                      <FileSpreadsheet className="h-4 w-4 mr-2" />
                      Importar planilha
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setExportDialogOpen(true)}>
                      <Download className="h-4 w-4 mr-2" />
                      Exportar
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem
                  disabled={syncMutation.isPending}
                  onSelect={() => handleSync()}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                  {syncMutation.isPending ? 'Sincronizando...' : 'Sincronizar'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DealFormDialog
              defaultOriginId={effectiveOriginId}
              defaultOriginName={
                selectedOriginId 
                  ? (pipelineOrigins as any[])?.find((o: any) => o.id === selectedOriginId)?.name 
                  : pipelines?.find(p => p.id === selectedPipelineId)?.display_name || pipelines?.find(p => p.id === selectedPipelineId)?.name
              }
              trigger={
                <Button size="sm" className="flex-1 sm:flex-none">
                  <Plus className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Novo Negócio</span>
                  <span className="sm:hidden">Novo</span>
                </Button>
              }
            />
          </div>
        </div>
        
        <DealFilters 
          filters={filters} 
          onChange={setFilters} 
          activeBU={activeBU}
          canaisEntrada={canaisEntrada ?? []}
          onClear={clearFilters}
          ownerOptions={ownerOptions}
          availableTags={availableTags || []}
          isLoadingTags={isLoadingTags}
          availableProducts={produtosKanban ?? []}
          isLoadingProducts={isLoadingProdutosKanban}
        />
        
        {activeFilterChips.length > 0 && (
          <div className="px-4 pt-2 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1">Filtros ativos:</span>
              {activeFilterChips.map(chip => (
                <Badge
                  key={chip.key}
                  variant="secondary"
                  className="flex items-center gap-1.5 pl-2 pr-1 py-1 text-xs"
                >
                  {chip.icon && <span className="text-muted-foreground">{chip.icon}</span>}
                  <span className="font-medium">{chip.label}:</span>
                  <span className="max-w-[180px] truncate">{chip.value}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    className="ml-1 rounded-full p-0.5 hover:bg-muted-foreground/20"
                    aria-label={`Remover filtro ${chip.label}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                Limpar todos
              </Button>
            </div>
          </div>
        )}
        
        <div className="flex-1 overflow-hidden p-2 sm:p-4">
          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div>
                  <strong className="block mb-2">Erro ao carregar negócios da API Clint</strong>
                  <p className="text-sm mb-1">
                    {error instanceof Error && error.message.includes('504') 
                      ? 'A API não respondeu a tempo (timeout 504). O servidor pode estar sobrecarregado.'
                      : 'Ocorreu um erro ao buscar os dados.'}
                  </p>
                  <p className="text-sm text-muted-foreground mb-3">
                    Tente recarregar a página ou aguarde alguns minutos.
                  </p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.location.reload()}
                  >
                    Recarregar Página
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              <div className="text-center">
                <p className="text-lg font-semibold">Carregando negócios...</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Isso pode levar alguns segundos
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full overflow-hidden">
              
              
              <div className="flex-1 overflow-hidden">
                <DealKanbanBoard
                  deals={[]}
                  originId={dealsScopeId}
                  showLostDeals={filters.dealStatus === 'lost'}
                  selectedDealIds={selectedDealIds}
                  onSelectionChange={handleSelectionChange}
                  onSelectByCountInStage={handleSelectByCountInStage}
                  onSelectAllInStage={handleSelectAllInStage}
                  onClearStageSelection={handleClearStageSelection}
                  channelMap={channelMap}
                  outsideMap={outsideMap}
                  servidor={{ originIds: kanbanOrigemIds, filtros: filtrosKanban }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Barra de ações em massa */}
      <BulkActionsBar
        selectedCount={selectedDealIds.size}
        onTransfer={() => setTransferDialogOpen(true)}
        onClearSelection={handleClearSelection}
        isTransferring={bulkTransfer.isPending}
        onDelete={canDelete ? () => setDeleteDialogOpen(true) : undefined}
        isDeleting={bulkDelete.isPending}
        onMoveStage={() => setMoveStageDialogOpen(true)}
        onMovePipeline={() => setMovePipelineDialogOpen(true)}
        onTransferToBU={() => setBuTransferDialogOpen(true)}
        onAddTag={() => setAddTagDialogOpen(true)}
        onDistributeSdrs={() => setDistributeSdrsDialogOpen(true)}
        onSetTemperature={() => setSetTemperatureDialogOpen(true)}
        onSendToDialer={() =>
          sendToDialer.mutate(Array.from(selectedDealIds), {
            onSuccess: () => handleClearSelection(),
          })
        }
        isSendingToDialer={sendToDialer.isPending}
        onSendToBroadcast={
          temAcessoAtendimento ? () => setBroadcastDialogOpen(true) : undefined
        }
        onExportSelected={() => {
          setExportSelectedOnly(true);
          setExportDialogOpen(true);
        }}
      />
      
      {/* Dialog de confirmação de exclusão em massa */}
      <DeleteDealsConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        count={
          isOwnerDeleter && !isPrivilegedDeleter
            ? (idsPropriosSelecionados?.length ?? 0)
            : selectedDealIds.size
        }
        isDeleting={bulkDelete.isPending}
        onConfirm={() => {
          let ids = Array.from(selectedDealIds);
          if (isOwnerDeleter && !isPrivilegedDeleter) {
            ids = idsPropriosSelecionados ?? [];
          }
          bulkDelete.mutate(ids, {
            onSuccess: () => {
              setDeleteDialogOpen(false);
              handleClearSelection();
            },
          });
        }}
      />
      
      {/* Dialog de transferência em massa */}
      <BulkTransferDialog
        open={transferDialogOpen}
        onOpenChange={setTransferDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        onSuccess={handleClearSelection}
        originId={effectiveOriginId}
      />

      {/* Dialog de transferência entre BUs */}
      <BulkBUTransferDialog
        open={buTransferDialogOpen}
        onOpenChange={setBuTransferDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        onSuccess={handleClearSelection}
      />
      
      {/* Dialog de mover estágio em massa */}
      <BulkMoveStageDialog
        open={moveStageDialogOpen}
        onOpenChange={setMoveStageDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        originId={effectiveOriginId}
        onSuccess={handleClearSelection}
      />
      
      {/* Dialog de mover pipeline em massa */}
      <BulkMovePipelineDialog
        open={movePipelineDialogOpen}
        onOpenChange={setMovePipelineDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        onSuccess={handleClearSelection}
      />

      {/* Dialog de adicionar tag em massa */}
      <BulkAddTagDialog
        open={addTagDialogOpen}
        onOpenChange={setAddTagDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        originId={effectiveOriginId}
        onSuccess={handleClearSelection}
      />

      {/* Dialog de distribuir entre SDRs em massa */}
      <BulkDistributeSdrsDialog
        open={distributeSdrsDialogOpen}
        onOpenChange={setDistributeSdrsDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        originId={effectiveOriginId}
        originIds={selectedOriginIds}
        onSuccess={handleClearSelection}
      />

      {/* Dialog de criar disparo por template a partir da seleção */}
      <BulkBroadcastDialog
        open={broadcastDialogOpen}
        onOpenChange={setBroadcastDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        originId={effectiveOriginId}
        onSuccess={handleClearSelection}
      />

      {/* Dialog de definir temperatura em massa */}
      <BulkSetTemperatureDialog
        open={setTemperatureDialogOpen}
        onOpenChange={setSetTemperatureDialogOpen}
        selectedDealIds={Array.from(selectedDealIds)}
        onSuccess={handleClearSelection}
      />
      
      {/* Modal de configuração inline para single pipeline */}
      {hasSinglePipeline && (buAllowedGroups[0] || buMapping?.origins?.[0]) && (
        <PipelineConfigModal
          open={configModalOpen}
          onOpenChange={setConfigModalOpen}
          targetType={buAllowedGroups.length === 1 ? "group" : "origin"}
          targetId={buAllowedGroups[0] || buMapping?.origins?.[0] || ''}
          preferredOriginId={selectedPipelineId || undefined}
        />
      )}
      {/* Dialog de importação de planilha */}
      <SpreadsheetCompareDialog
        open={spreadsheetDialogOpen}
        onOpenChange={setSpreadsheetDialogOpen}
        deals={dealsData || []}
        originId={effectiveOriginId}
        activeBU={activeBU}
      />
      
      
      {/* Dialog de exportação */}
      <ExportDealsDialog
        open={exportDialogOpen}
        onOpenChange={(o) => {
          setExportDialogOpen(o);
          if (!o) setExportSelectedOnly(false);
        }}
        deals={
          exportSelectedOnly
            ? (dealsExportacao || []).filter((d: any) => selectedDealIds.has(d.id))
            : (dealsExportacao || [])
        }
        stages={(currentPipelineStages || []).map((s: any) => ({
          id: s.id,
          stage_name: s.stage_name,
          stage_order: s.stage_order,
        }))}
        channelMap={channelMapExportacao}
      />
      
      {/* Drawer para deals cross-pipeline */}
      <DealDetailsDrawer
        dealId={crossPipelineDealId}
        open={crossPipelineDrawerOpen}
        onOpenChange={(open) => {
          setCrossPipelineDrawerOpen(open);
          if (!open) {
            const url = new URL(window.location.href);
            if (url.searchParams.has('deal')) {
              url.searchParams.delete('deal');
              window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
            }
          }
        }}
      />
    </div>
  );
};

export default Negocios;
