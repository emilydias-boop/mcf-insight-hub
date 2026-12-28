import { useAcessoRevisita } from '@/hooks/useCreditoRevisita';
import { usePresencaConfig } from '@/hooks/usePresencaDia';
import mcfLogo from "@/assets/mcf-capital-logo-branco.png.asset.json";
import { useState } from "react";
import { CalendarDays, ExternalLink, FileSignature, Gauge, Siren } from "lucide-react";
import { useMinhasAprovacoes } from "@/hooks/useMinhasAprovacoes";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const CREDITO_IMOBILIARIO_ORIGIN_ID = 'c4ed1700-0000-4000-8000-000000000002';
/** Endereço publicado do app Centro de Controle (projeto Lovable Mcfcentrodecontrole). */
export const CENTRO_CONTROLE_URL = 'https://mcfcentrodecontrole.lovable.app';
import {
  Search,
  LayoutDashboard,
  DollarSign,
  FileText,
  Bell,
  Handshake,
  Settings,
  Users,
  LogOut,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  FolderOpen,
  BookOpen,
  Building2,
  Calendar,
  Receipt,
  ChevronUp,
  Shield,
  BarChart3,
  Calculator,
  Users2,
  ShoppingCart,
  Crown,
  Briefcase,
  Megaphone,
  Monitor,
  Laptop,
  Phone,
  Zap,
  ShieldAlert,
  MessageSquare,
} from "lucide-react";
import { DrawerArquivosUsuario } from "@/components/user-management/DrawerArquivosUsuario";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/contexts/AuthContext";
import { useMyPermissions } from "@/hooks/useMyPermissions";
import { useMyProducts } from "@/hooks/useMyProducts";
import { useMyBU, BusinessUnit } from "@/hooks/useMyBU";
import { usePendingApprovalsCount } from "@/hooks/useApprovalRequests";
import { useNoShowPendingReviewsCount } from "@/hooks/useNoShowReviews";
import { useCanManageAr } from "@/hooks/useArGestores";
import { useMcfAtendimentoAccess } from "@/hooks/useMcfAtendimentoAccess";
import { useSalaCriseSemDelegacao } from "@/hooks/useSalaCriseAlertas";
import { rotuloSemDelegacao, URL_SEM_DELEGACAO_SC } from "@/lib/salaCrise";

function PendingApprovalsBadge() {
  const { data: count = 0 } = usePendingApprovalsCount();
  if (!count) return null;
  return (
    <Badge variant="destructive" className="h-5 px-1.5 text-xs">
      {count}
    </Badge>
  );
}

function NoShowReviewsBadge() {
  const { data: count = 0 } = useNoShowPendingReviewsCount();
  if (!count) return null;
  return (
    <Badge variant="destructive" className="h-5 px-1.5 text-xs">
      {count}
    </Badge>
  );
}
import { useAutoDialer } from "@/contexts/AutoDialerContext";
import { useDialerLauncher } from "@/contexts/DialerLauncherContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation, useNavigate } from "react-router-dom";
import { ResourceType, ROLE_LABELS } from "@/types/user-management";
import { useWaEnvioStatus } from "@/hooks/wa/useWaEnvioStatus";

type AppRole = "admin" | "manager" | "viewer" | "sdr" | "closer" | "closer_sombra" | "coordenador" | "rh" | "financeiro" | "gr" | "assistente_administrativo" | "marketing" | "cobranca_consorcio" | "gerente_relacionamento";

// Sub-sub-item (3º nível)
interface SubSubItem {
  title: string;
  url: string;
  requiredRoles?: AppRole[];
}

// Sub-item (2º nível) - pode ter URL direta ou sub-subitens
interface SubMenuItem {
  title: string;
  url?: string;
  requiredRoles?: AppRole[];
  items?: SubSubItem[];
}

// Menu item principal (1º nível)
interface MenuItem {
  title: string;
  url?: string;
  icon: any;
  requiredRoles?: AppRole[];
  requiredProducts?: string[];
  requiredBU?: BusinessUnit[];
  /** Com requiredBU: administradores também veem o item, mesmo sem a BU no cadastro. */
  adminOuBU?: boolean;
  resource?: ResourceType;
  /** Ambiente bloqueado individualmente para este colaborador (user_access_restrictions). */
  blockedResource?: string;
  items?: SubMenuItem[];
  separator?: boolean;
  /** Link para outro app: abre em nova aba, fora das rotas deste app. */
  externo?: boolean;
}

// ============================
// ESTRUTURA REORGANIZADA POR BUs
// ============================

export const menuItems: MenuItem[] = [
  // ===== DASHBOARD =====
  {
    title: "MCF - Atendimento",
    url: "/checkin",
    icon: MessageSquare,
  },
  {
    title: "Visão Diária",
    url: "/diretoria/visao-diaria",
    icon: LayoutDashboard,
    requiredRoles: ["admin", "manager", "coordenador"],
  },
  {
    title: "Painel do CEO",
    url: "/ceo",
    icon: Crown,
    requiredRoles: ["admin"],
  },

  // Centro de Controle: outro app (Mcfcentrodecontrole), abre em nova aba; só administradores
  {
    title: "Centro de Controle",
    url: CENTRO_CONTROLE_URL,
    icon: Gauge,
    requiredRoles: ["admin"],
    externo: true,
  },

  // Consulta da Visão 360: leitura para qualquer usuário ativo; fica acima de todas as BUs
  {
    title: "Cliente 360 - Consulta",
    url: "/cliente-360/consulta",
    icon: Search,
  },

  // Sala de crise: qualquer usuário ativo registra reclamações
  {
    title: "Sala de crise",
    url: "/sala-crise",
    icon: Siren,
  },

  // ===== BUSINESS UNITS =====
  // Ordem FIXA por uso (telemetria de 28/11 a 28/12/2026): Incorporador, Consórcio, Pós Venda,
  // War Room, Crédito Imobiliário, Radar de Leilões. Não reordenar automaticamente.

  // BU - INCORPORADOR MCF
  {
    title: "BU - Incorporador MCF",
    icon: Building2,
    requiredRoles: ["admin", "manager", "coordenador"],
    requiredProducts: ["incorporador"],
    separator: true,
    items: [
      { title: "BI Comercial", url: "/bu-incorporador/bi-comercial" },
      { title: "Painel Comercial", url: "/crm/reunioes-equipe" },
      // [REMOVIDO 2026-09-22] Tela "Movimentações por Estágio" desativada — preservado para rollback.
      // { title: "Movimentações por Estágio", url: "/crm/movimentacoes" },
      { title: "Fechamento Equipe", url: "/fechamento-sdr?bu=incorporador" },
       { title: "Vendas", url: "/bu-incorporador/transacoes" },
       { title: "CRM", url: "/crm" },
      // [REMOVIDO 2026-09-22] Tela "Funil e Ciclo de Vendas" desativada — preservado para rollback.
      // { title: "Funil e Ciclo de Vendas", url: "/bu-incorporador/funil-ciclo-vendas" },
      { title: "Relatórios", url: "/bu-incorporador/relatorios" },
      // Removido em 2026-06-24 a pedido — funcionalidade não utilizada na BU Incorporador.
      // Rota /bu-incorporador/documentos-estrategicos continua registrada em App.tsx para rollback rápido.
      // { title: "Documentos Estratégicos", url: "/bu-incorporador/documentos-estrategicos", requiredRoles: ["admin", "manager", "coordenador"] },
    ],
  },

  // BU - CONSÓRCIO (unificado com filtro de categoria)
  {
    title: "BU - Consórcio",
    icon: Handshake,
    requiredRoles: ["admin", "manager", "coordenador", "assistente_administrativo", "cobranca_consorcio"],
    requiredProducts: ["consorcio"],
    items: [
      { title: "BI Consórcio", url: "/consorcio/bi-consorcio" },
      { title: "Painel Comercial", url: "/consorcio/painel-equipe" },
      { title: "Fechamento", url: "/consorcio/fechamento", requiredRoles: ["admin", "manager", "coordenador"] },
      { title: "CRM", url: "/consorcio/crm" },
      { title: "Pagamentos", url: "/consorcio/pagamentos", requiredRoles: ["admin", "manager", "coordenador", "assistente_administrativo", "cobranca_consorcio"] },
      { title: "Correções de atribuição", url: "/consorcio/auditoria-vinculos", requiredRoles: ["admin", "manager", "coordenador"] },
    ],
  },

  // BU - PÓS VENDA (criada 2026-10-08)
  {
    title: "BU - Pós Venda",
    icon: Building2,
    requiredRoles: ["admin", "gerente_relacionamento"],
    items: [
      { title: "CRM", url: "/pos-venda/crm" },
      { title: "Materiais do processo", url: "/pos-venda/materiais" },
      { title: "Distribuição de novos licenciados", url: "/pos-venda/distribuicao" },
      { title: "Etapas da Jornada", url: "/pos-venda/etapas-jornada", requiredRoles: ["admin"] },
      { title: "Mapa de estágios da Jornada", url: "/pos-venda/mapa-jornada", requiredRoles: ["admin"] },
    ],
  },

  // BU - MARKETING (seção inteira removida do menu — rotas mantidas comentadas em App.tsx para rollback)
  // BU - MCF SOLAR
  {
    title: "BU - WAR ROOM",
    icon: Building2,
    requiredRoles: ["admin", "manager", "coordenador"],
    items: [
      { title: "CRM", url: "/solar/crm" },
      { title: "Painel Comercial", url: "/solar/painel-comercial" },
    ],
  },

  // BU - CRÉDITO IMOBILIÁRIO (criada 2026-09-23)
  {
    title: "BU - Crédito Imobiliário",
    icon: Building2,
    requiredRoles: ["admin", "manager", "coordenador"],
    items: [
      { title: "Painel Comercial", url: "/credito/painel-comercial" },
      { title: "CRM", url: "/credito/crm" },
      { title: "Crédito 360", url: "/credito/360" },
      { title: "Revisita de Clientes", url: "/credito/revisita" },
    ],
  },

  // BU - RADAR DE LEILÕES (criada 2026-12-23) — admin ou quem tem a BU no cadastro
  {
    title: "BU - Radar de Leilões",
    icon: Building2,
    requiredBU: ["radar_leiloes"],
    adminOuBU: true,
    items: [
      { title: "Negócios", url: "/radar-leiloes/crm/negocios" },
      { title: "Contatos", url: "/radar-leiloes/crm/contatos" },
    ],
  },

  // Google Agenda incorporado: só administradores (decisão do Thobson em 28/12/2026)
  {
    title: "Agenda MCF",
    url: "/agenda",
    icon: CalendarDays,
    requiredRoles: ["admin"],
  },

  // ACADEMIA MCF (criada 2026-09-24) — visível para todos; o conteúdo depende do cadastro na Academia
  {
    title: "Academia MCF",
    url: "/academia",
    icon: BookOpen,
  },

  // ===== DEMAIS ITENS (depois da Academia, mesmas permissões de antes) =====

  {
    title: "Marketing MCF",
    url: "/marketing",
    icon: Megaphone,
    requiredRoles: ["admin", "manager", "coordenador", "marketing", "financeiro"],
  },
  // Visão Chairman - desativada (manter comentado para rollback)
  // {
  //   title: "Visão Chairman",
  //   url: "/chairman",
  //   icon: Crown,
  //   requiredRoles: ["admin", "manager"],
  // },
  //
  // Visão Diretor - desativada (rota /dashboard segue ativa pois é compartilhada)
  // {
  //   title: "Visão Diretor",
  //   url: "/dashboard",
  //   icon: LayoutDashboard,
  //   requiredRoles: ["admin", "manager", "coordenador"],
  // },

  // Crédito 360 para membros da BU Crédito
  {
    title: "Crédito 360",
    url: "/credito/360",
    icon: BarChart3,
    requiredBU: ["credito"],
  },


  // {
  //   title: "BU - Marketing",
  //   icon: Megaphone,
  //   requiredRoles: ["admin", "manager", "coordenador"],
  //   items: [
  //     { title: "Dashboard Ads", url: "/bu-marketing" },
  //     { title: "Campanhas", url: "/bu-marketing/campanhas" },
  //     { title: "Aquisição A010", url: "/bu-marketing/aquisicao-a010" },
  //     { title: "Config Links A010", url: "/bu-marketing/a010-links-config" },
  //     { title: "Documentos Estratégicos", url: "/bu-marketing/documentos-estrategicos", requiredRoles: ["admin", "manager", "coordenador"] },
  //   ],
  // },

  // ===== OPERACIONAL =====

  // Financeiro — novo módulo "À Receber" (2026-07-07)
  {
    title: "Financeiro",
    icon: DollarSign,
    separator: true,
    requiredRoles: ["admin", "manager", "coordenador", "financeiro"],
    items: [
      { title: "À Receber", url: "/financeiro/a-receber", requiredRoles: ["admin"] },
      { title: "Oportunidades de Renovação", url: "/financeiro/renovacoes", requiredRoles: ["admin", "manager", "coordenador", "financeiro"] },
    ],
  },

  // [REMOVIDO 2026-06-24] Seção Financeiro antiga desativada do menu — preservado para rollback.
  // {
  //   title: "Financeiro",
  //   icon: DollarSign,
  //   resource: "financeiro",
  //   separator: true,
  //   items: [
  //     { title: "Receita", url: "/receita" },
  //     { title: "Transações", url: "/financeiro?tab=transacoes" },
  //     { title: "Pagamentos", url: "/financeiro", requiredRoles: ["admin", "financeiro"] },
  //     { title: "Cobranças", url: "/cobrancas", requiredRoles: ["admin", "financeiro"] },
  //   ],
  // },


  // RH
  {
    title: "RH",
    icon: Users,
    resource: "rh" as any,
    requiredRoles: ["admin", "rh"],
    items: [
      { title: "Colaboradores", url: "/rh/colaboradores" },
      { title: "Estrutura Organizacional", url: "/rh/estrutura" },
      { title: "Requisições de contratação", url: "/rh/requisicoes" },
      { title: "Desligamentos", url: "/rh/desligamentos" },
      { title: "Contratos PJ", url: "/rh/contratos" },
      { title: "Modelos de PDI", url: "/rh/pdi-modelos" },
      { title: "1:1 mensal", url: "/rh/one-on-one" },
      { title: "Prova Equipe", url: "/rh/prova-equipe" },
      { title: "Triagem de candidatos", url: "/rh/triagem" },
      { title: "Configurações", url: "/rh/configuracoes" },
    ],
  },
  // Metas de agendamento (manager/coordenador não veem o grupo RH; admin/rh acessam por RH > Configurações)
  {
    title: "Metas de agendamento",
    icon: Users,
    requiredRoles: ["manager", "coordenador"],
    items: [
      { title: "Estrutura Organizacional", url: "/rh/estrutura" },
      { title: "Requisições de contratação", url: "/rh/requisicoes" },
      { title: "Desligamentos", url: "/rh/desligamentos" },
      { title: "Metas de agendamento", url: "/rh/configuracoes" },
    ],
  },


  // PATRIMÔNIO
  {
    title: "Patrimônio",
    icon: Monitor,
    resource: "patrimonio" as any,
    items: [
      { title: "Central de Patrimônio", url: "/patrimonio", requiredRoles: ["admin", "manager", "rh"] },
      { title: "Relatórios", url: "/patrimonio/relatorios", requiredRoles: ["admin", "manager", "rh"] },
      
    ],
  },


  // ===== ITENS AVULSOS PARA SDR/CLOSER =====
  // NOTA: Os itens "Agenda" e "Negócios" para SDR/Closer são gerados dinamicamente
  // dentro do componente AppSidebar para suportar rotas baseadas na BU do usuário.
  // Veja a variável `dynamicSDRCloserItems` no componente.

  // Minhas Reuniões (apenas SDR)
  {
    title: "Minhas Reuniões",
    url: "/sdr/minhas-reunioes",
    icon: Calendar,
    resource: "crm",
    requiredRoles: ["sdr"],
    separator: true,
  },

  // Meu Desempenho (apenas Closer)
  {
    title: "Meu Desempenho",
    url: "/closer/meu-desempenho",
    icon: BarChart3,
    resource: "crm",
    requiredRoles: ["closer"],
    separator: true,
  },

  // Painel Comercial (SDRs, Closers e Closer Sombra da BU Incorporador)
  {
    title: "Painel Comercial",
    url: "/crm/reunioes-equipe",
    icon: BarChart3,
    resource: "crm",
    requiredRoles: ["sdr", "closer", "closer_sombra"],
    requiredBU: ["incorporador"],
  },

  // Painel Comercial de Crédito (SDRs, Closers e Closer Sombra da BU Crédito)
  {
    title: "Painel Comercial",
    url: "/credito/painel-comercial",
    icon: BarChart3,
    resource: "crm",
    requiredRoles: ["sdr", "closer", "closer_sombra"],
    requiredBU: ["credito"],
  },

  // Painel Comercial do Consórcio (SDRs, Closers e Closer Sombra da BU Consórcio)
  {
    title: "Painel Comercial",
    url: "/consorcio/painel-equipe",
    icon: BarChart3,
    resource: "crm",
    requiredRoles: ["sdr", "closer", "closer_sombra"],
    requiredBU: ["consorcio"],
  },

  // ===== CONFIGURAÇÕES =====

  {
    title: "Configurações",
    url: "/configuracoes",
    icon: Settings,
    blockedResource: "configuracoes",
  },

  // ===== ADMINISTRAÇÃO =====

  {
    title: "Administração",
    icon: Shield,
    requiredRoles: ["admin", "manager"],
    items: [
      { title: "Usuários", url: "/usuarios", requiredRoles: ["admin"] },
      { title: "Closers", url: "/crm/configurar-closers", requiredRoles: ["admin"] },
      { title: "Automações", url: "/admin/automacoes", requiredRoles: ["admin"] },
      { title: "Enviar aviso", url: "/admin/enviar-aviso", requiredRoles: ["admin"] },
      { title: "Integração HARVEY — Crédito", url: "/admin/integracoes/harvey-credito", requiredRoles: ["admin"] },
      { title: "Cargos", url: "/admin/roles", requiredRoles: ["admin"] },
      { title: "Permissões", url: "/admin/permissoes", requiredRoles: ["admin"] },
      { title: "Produtos", url: "/admin/produtos", requiredRoles: ["admin"] },
      
      { title: "Configuração BU", url: "/admin/configuracao-bu", requiredRoles: ["admin", "manager"] },
      { title: "Travas de Fechamento", url: "/admin/travas-fechamento", requiredRoles: ["admin", "manager", "coordenador"] },
      { title: "Alterações Tardias", url: "/admin/alteracoes-tardias", requiredRoles: ["admin", "manager", "coordenador"] },
      { title: "Regras de Processo", url: "/admin/regras-processo", requiredRoles: ["admin", "manager", "coordenador"] },
      { title: "Faixas de Ligações", url: "/admin/faixas-ligacoes", requiredRoles: ["admin", "manager"] },
      { title: "Documentação QA", url: "/admin/documentacao-qa", requiredRoles: ["admin", "manager"] },
      { title: "Revisão de No-Shows", url: "/crm/revisao-no-shows", requiredRoles: ["admin", "manager", "coordenador"] },
      { title: "Integração MCF Pay", url: "/admin/integracao-mcf-pay", requiredRoles: ["admin"] },
    ],
  },
];

// Itens pessoais do usuário (movidos para o menu do footer)
interface PersonalMenuItem {
  title: string;
  url: string;
  icon: any;
  requiredRoles?: AppRole[];
  /** Ambiente bloqueado individualmente para este colaborador (user_access_restrictions). */
  blockedResource?: string;
  /** Só para quem a RLS de presenca_config_bu devolve linhas (líder da BU ou admin). */
  presencaLider?: boolean;
}

const personalMenuItems: PersonalMenuItem[] = [
  { title: "Meu RH", url: "/meu-rh", icon: UserCircle },
  { title: "Minhas aprovações", url: "/aprovacoes", icon: FileSignature },
  { title: "Documentos Internos", url: "/documentos-internos", icon: FolderOpen },
  { title: "Meu Playbook", url: "/playbook", icon: BookOpen, blockedResource: "playbook" },
  { title: "Meu Fechamento", url: "/meu-fechamento", icon: Receipt },
  { title: "Meus Equipamentos", url: "/patrimonio/meus-equipamentos", icon: Laptop, blockedResource: "patrimonio" },
  { title: "Presença do dia", url: "/presenca-do-dia", icon: UserCircle, presencaLider: true },
  
];

// Mapa de base paths do CRM por BU
const BU_CRM_BASE_PATH: Partial<Record<BusinessUnit, string>> = {
  incorporador: '/crm',
  consorcio: '/consorcio/crm',
  marketing: '/bu-marketing',
  solar: '/solar/crm',
  credito: '/credito/crm',
};

// Helper para resolver o base path do CRM baseado nas BUs do usuário
const getCRMBasePath = (userBUs: BusinessUnit[]): string => {
  const buPriority: BusinessUnit[] = ['consorcio', 'solar', 'credito', 'marketing'];
  
  for (const bu of buPriority) {
    if (userBUs.includes(bu)) {
      return BU_CRM_BASE_PATH[bu] || '/crm';
    }
  }
  
  return '/crm';
};

const hasBU = (userBUs: BusinessUnit[], bu: BusinessUnit) => userBUs.includes(bu);

export function AppSidebar() {
  const { user, role, allRoles, signOut, loading: authLoading } = useAuth();
  const { canAccessResource, isAdmin, isBlocked } = useMyPermissions();
  const { data: myProducts = [] } = useMyProducts();
  const { data: myBUs = [] } = useMyBU();
  const { canManage: canManageAr } = useCanManageAr();
  const { hasAccess: hasMcfAtendimento } = useMcfAtendimentoAccess();
  const { state, toggleSidebar, isMobile } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const isCollapsed = state === "collapsed";
  const { pausado: waPausado } = useWaEnvioStatus();
  const scSemDelegacao = useSalaCriseSemDelegacao(); // só quem modera recebe número; os demais ficam em 0
  const showText = isMobile || !isCollapsed;
  const [myFilesOpen, setMyFilesOpen] = useState(false);
  // Pipelines com visão completa liberadas individualmente (sdr.full_view_origin_ids)
  const { data: fullViewOrigins = [] } = useQuery({
    queryKey: ['sdr-full-view', user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<string[]> => {
      const { data } = await supabase.from('sdr').select('full_view_origin_ids').eq('user_id', user!.id).maybeSingle();
      return ((data as any)?.full_view_origin_ids as string[] | null) ?? [];
    },
  });

  
  // Dialer (visível para SDRs e para o time de cobrança do consórcio —
  // closers e admins não fazem ligação ativa por aqui)
  const dialer = useDialerLauncher();
  const autoDialer = useAutoDialer();
  const dialerRoles = new Set(['sdr', 'cobranca_consorcio']);
  const showDialerSection = (allRoles as string[]).some(r => dialerRoles.has(r));

  // === ITENS DINÂMICOS PARA SDR/CLOSER ===
  // Estes itens precisam de URLs dinâmicas baseadas na BU do usuário
  const crmBasePath = getCRMBasePath(myBUs);
  // BUs do usuário que possuem CRM próprio (para exibir uma entrada por BU)
  const BU_CRM_LABEL: Partial<Record<BusinessUnit, string>> = {
    incorporador: 'Inside',
    consorcio: 'Consórcio',
    solar: 'War Room',
    credito: 'Crédito',
  };
  const crmBUs = (['incorporador', 'consorcio', 'solar', 'credito'] as BusinessUnit[]).filter(bu => myBUs.includes(bu));
  const isSdrAndCloser = (allRoles as string[]).includes('sdr') && (allRoles as string[]).includes('closer');
  const shouldSplitInsideAndConsorcio = isSdrAndCloser && hasBU(myBUs, 'incorporador') && hasBU(myBUs, 'consorcio');
  
  const dynamicSDRCloserItems: MenuItem[] = shouldSplitInsideAndConsorcio
    ? [
        {
          title: "Agenda Inside",
          url: "/crm/agenda",
          icon: Calendar,
          resource: "crm",
          requiredRoles: ["sdr"],
        },
        {
          title: "Negócios Inside",
          url: "/crm/negocios",
          icon: Briefcase,
          resource: "crm",
          requiredRoles: ["sdr"],
        },
        {
          title: "Agenda Consórcio",
          url: "/consorcio/crm/agenda",
          icon: Calendar,
          resource: "crm",
          requiredRoles: ["closer", "closer_sombra"],
        },
        {
          title: "Negócios Consórcio",
          url: "/consorcio/crm/negocios",
          icon: Briefcase,
          resource: "crm",
          requiredRoles: ["closer", "closer_sombra"],
        },
      ]
    : crmBUs.length > 1
    ? crmBUs.flatMap((bu): MenuItem[] => {
        const base = BU_CRM_BASE_PATH[bu] || '/crm';
        const label = BU_CRM_LABEL[bu] || '';
        return [
          {
            title: `Agenda ${label}`,
            url: `${base}/agenda`,
            icon: Calendar,
            resource: "crm",
            requiredRoles: ["sdr", "closer", "closer_sombra"],
          },
          {
            title: `Negócios ${label}`,
            url: `${base}/negocios`,
            icon: Briefcase,
            resource: "crm",
            requiredRoles: ["sdr", "closer"],
          },
        ];
      })
    : [
        // Agenda (SDR, Closer e Closer Sombra) - URL dinâmica por BU
        {
          title: "Agenda",
          url: `${crmBasePath}/agenda`,
          icon: Calendar,
          resource: "crm",
          requiredRoles: ["sdr", "closer", "closer_sombra"],
        },
        // Negócios (SDR, Closer) - URL dinâmica por BU  
        {
          title: "Negócios",
          url: `${crmBasePath}/negocios`,
          icon: Briefcase,
          resource: "crm",
          requiredRoles: ["sdr", "closer"],
        },
        // Discador automático Sonax (SDR, Closer)
        {
          title: "Discador",
          url: `${crmBasePath}/discador`,
          icon: Phone,
          resource: "crm",
          requiredRoles: ["sdr", "closer"],
        },
      ];

  const getRoleBadgeVariant = (userRole: AppRole | null, isLoading: boolean) => {
    if (isLoading) return "outline";
    if (userRole === "admin") return "default";
    if (userRole === "manager") return "secondary";
    return "outline";
  };

  const getRoleLabel = (userRole: AppRole | null, isLoading: boolean) => {
    if (isLoading) return "Carregando...";
    if (!userRole) return "Viewer";
    const mapped = ROLE_LABELS[userRole];
    return mapped ? mapped.label : userRole;
  };

  // Combinar menu items estáticos com itens dinâmicos de SDR/Closer
  const acessoRevisita = useAcessoRevisita();
  const allMenuItems = [...menuItems, ...dynamicSDRCloserItems, ...(acessoRevisita.data && !['admin','manager','coordenador'].some(r => (allRoles as string[]).includes(r)) ? [{title:'Revisita de Clientes',url:'/credito/revisita',icon:Building2}] : [])];

  // Filtragem de menu items
  const filteredMenuItems = allMenuItems.filter((item) => {
    // MCF - Atendimento: apenas quem tem acesso ao módulo
    if (item.url === '/checkin') return hasMcfAtendimento;
    // À Receber: admin OU gestor delegado
    const isArItem = item.items?.some(s => s.url?.startsWith('/financeiro/a-receber'));
    if (isArItem && canManageAr) return true;
    // Verificação de roles
    // Exceção individual: quem tem visão completa da pipeline Crédito Imobiliário vê o grupo da BU Crédito
    const isGrupoCredito = item.items?.some(s => s.url === '/credito/crm');
    const liberadoCredito = isGrupoCredito && fullViewOrigins.includes(CREDITO_IMOBILIARIO_ORIGIN_ID);
    // Cobrança abre somente Pagamentos, sem exigir vínculo comercial ao produto.
    if (item.items?.some(s => s.url === '/consorcio/pagamentos') && allRoles.includes('cobranca_consorcio')) return true;
    if (!liberadoCredito && item.requiredRoles && role && !item.requiredRoles.some(r => (allRoles as string[]).includes(r))) {
      return false;
    }

    // Verificação de produtos (aplica SEMPRE, não só como fallback)
    if (item.requiredProducts && item.requiredProducts.length > 0) {
      if (!myProducts || !item.requiredProducts.some(p => myProducts.includes(p))) {
        // Admin/Manager/Coordenador ignoram filtro de produto
        if (!isAdmin && role !== 'manager' && role !== 'coordenador' && (role as string) !== 'assistente_administrativo') {
          return false;
        }
      }
    }

    // Verificação de BU - ATUALIZADO PARA ARRAY
    if (item.requiredBU && item.requiredBU.length > 0 && !(item.adminOuBU && isAdmin)) {
      if (!myBUs || myBUs.length === 0) return false;
      if (!myBUs.some(bu => item.requiredBU!.includes(bu))) return false;
    }

    // Bloqueio individual do colaborador: esconde a tela antes de qualquer liberação
    if (item.blockedResource && isBlocked(item.blockedResource)) return false;
    if (item.resource && isBlocked(item.resource)) return false;

    if (isAdmin) return true;
    if (item.resource && !canAccessResource(item.resource)) {
      return false;
    }
    return true;
  });

  // Filtragem de sub-items baseado em roles (1º nível de subitens)
  const getFilteredSubItems = (items: SubMenuItem[]) => {
    if (items.some(s => s.url === '/consorcio/pagamentos') && allRoles.includes('cobranca_consorcio') && !allRoles.some(r => ['admin', 'manager', 'coordenador', 'assistente_administrativo'].includes(r))) {
      return items.filter(s => s.url === '/consorcio/pagamentos');
    }
    return items.filter((subItem) => {
      if (!subItem.requiredRoles) return true;
      if (isAdmin) return true;
      return role && subItem.requiredRoles.some(r => (allRoles as string[]).includes(r));
    });
  };

  // Filtragem de sub-sub-items (2º nível de subitens)
  const getFilteredSubSubItems = (items: SubSubItem[]) => {
    return items.filter((subItem) => {
      if (!subItem.requiredRoles) return true;
      if (isAdmin) return true;
      return role && subItem.requiredRoles.some(r => (allRoles as string[]).includes(r));
    });
  };

  const { data: presencaConfigs } = usePresencaConfig();

  // Filtragem de itens pessoais
  const minhasAprovacoes = useMinhasAprovacoes();
  const qtdAprovacoes = minhasAprovacoes.data?.length ?? 0;
  const filteredPersonalItems = personalMenuItems.filter((item) => {
    if (item.presencaLider) return !!presencaConfigs?.length;
    if (item.blockedResource && isBlocked(item.blockedResource)) return false;
    if (!item.requiredRoles) return true;
    if (isAdmin) return true;
    return role && item.requiredRoles.some(r => (allRoles as string[]).includes(r));
  });

  // Verifica se uma rota está ativa (suporta 3 níveis)
  const isRouteActive = (item: MenuItem) => {
    if (item.url) return location.pathname === item.url;
    if (item.items) {
      return item.items.some((sub) => {
        if (sub.url) {
          return location.pathname === sub.url || (sub.url !== "/" && location.pathname.startsWith(sub.url + "/"));
        }
        if (sub.items) {
          return sub.items.some(
            (subSub) =>
              location.pathname === subSub.url ||
              (subSub.url !== "/" && location.pathname.startsWith(subSub.url + "/")),
          );
        }
        return false;
      });
    }
    return false;
  };

  // Verifica se submenu está ativo
  const isSubMenuActive = (subItem: SubMenuItem) => {
    if (subItem.url) {
      return location.pathname === subItem.url;
    }
    if (subItem.items) {
      return subItem.items.some(
        (item) => location.pathname === item.url || (item.url !== "/" && location.pathname.startsWith(item.url + "/")),
      );
    }
    return false;
  };

  const isPersonalRouteActive = () => {
    return personalMenuItems.some((item) => location.pathname === item.url);
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarContent className="relative isolate">
        <div data-ano-novo-sidebar aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" />
        {/* Logo e toggle sempre visíveis; no celular o menu aberto usa a mesma marca. */}
        <div className="flex items-center justify-center px-2 py-3 border-b border-sidebar-border">
          <div className={`flex w-full ${isCollapsed && !isMobile ? "flex-col items-center gap-2" : "items-center justify-between gap-2"}`}>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className={`mcf-logo-link flex items-center rounded-md transition-opacity hover:opacity-80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${
                isCollapsed && !isMobile ? "w-10 justify-center" : "min-w-0 flex-1 justify-start"
              }`}
              title="MCF Gestão"
              aria-label="MCF Gestão"
            >
              <img
                src={mcfLogo.url}
                alt="MCF Capital"
                className={`mcf-logo block h-auto max-w-full shrink-0 object-contain ${isCollapsed && !isMobile ? "w-10" : "w-36"}`}
              />
            </button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className={`${isCollapsed && !isMobile ? "h-9 w-9" : "h-7 w-7"} ${isMobile ? "mr-10" : ""} flex-shrink-0 hover:bg-sidebar-accent`}
              title={isCollapsed && !isMobile ? "Expandir sidebar" : "Colapsar sidebar"}
              aria-label={isCollapsed && !isMobile ? "Expandir sidebar" : "Colapsar sidebar"}
            >
              {isCollapsed && !isMobile ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredMenuItems.map((item, index) => {
                const isActive = isRouteActive(item);
                const showSeparator = item.separator && index > 0;

                const menuElement = item.items ? (
                  <Collapsible key={item.title} asChild defaultOpen={isActive} className="group/collapsible">
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          tooltip={item.title}
                          className={isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : ""}
                          onClick={(e) => {
                            // Apenas no desktop com sidebar colapsado, expande o sidebar primeiro
                            if (isCollapsed && !isMobile) {
                              e.preventDefault();
                              toggleSidebar();
                            }
                            // No mobile ou com sidebar expandido, deixa o Collapsible funcionar
                          }}
                        >
                          <item.icon className="h-5 w-5" />
                          {showText && (
                            <>
                              <span>{item.title}</span>
                              <ChevronDown className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                            </>
                          )}
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {getFilteredSubItems(item.items).map((subItem) =>
                            // Se o subItem tem items próprios, renderiza um Collapsible aninhado (3º nível)
                            subItem.items ? (
                              <Collapsible
                                key={subItem.title}
                                asChild
                                defaultOpen={isSubMenuActive(subItem)}
                                className="group/nested"
                              >
                                <SidebarMenuSubItem>
                                  <CollapsibleTrigger asChild>
                                    <SidebarMenuSubButton
                                      className={`justify-between cursor-pointer ${isSubMenuActive(subItem) ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : ""}`}
                                    >
                                      <span>{subItem.title}</span>
                                      <ChevronDown className="h-3 w-3 transition-transform duration-200 group-data-[state=open]/nested:rotate-180" />
                                    </SidebarMenuSubButton>
                                  </CollapsibleTrigger>
                                  <CollapsibleContent>
                                    <SidebarMenuSub className="ml-2 border-l border-sidebar-border">
                                      {getFilteredSubSubItems(subItem.items).map((subSubItem) => (
                                        <SidebarMenuSubItem key={subSubItem.url}>
                                          <SidebarMenuSubButton asChild>
                                            <NavLink
                                              to={subSubItem.url}
                                              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sm"
                                              activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                                            >
                                              <span>{subSubItem.title}</span>
                                            </NavLink>
                                          </SidebarMenuSubButton>
                                        </SidebarMenuSubItem>
                                      ))}
                                    </SidebarMenuSub>
                                  </CollapsibleContent>
                                </SidebarMenuSubItem>
                              </Collapsible>
                            ) : (
                              // Item simples (sem sub-subitens)
                              <SidebarMenuSubItem key={subItem.url}>
                                <SidebarMenuSubButton asChild>
                                  <NavLink
                                    to={subItem.url!}
                                    className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                                  >
                                    <span className="flex items-center justify-between w-full">
                                      <span>{subItem.title}</span>
                                      {subItem.url === "/admin/regras-processo" && <PendingApprovalsBadge />}
                                      {subItem.url === "/crm/revisao-no-shows" && <NoShowReviewsBadge />}
                                    </span>
                                  </NavLink>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ),
                          )}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                ) : item.externo ? (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild tooltip={`${item.title} (abre em nova aba)`}>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${item.title} (abre em nova aba)`}
                        className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      >
                        <item.icon className="h-5 w-5" />
                        {showText && (
                          <>
                            <span>{item.title}</span>
                            <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                          </>
                        )}
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ) : (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild tooltip={item.url === "/sala-crise" && scSemDelegacao > 0 ? rotuloSemDelegacao(scSemDelegacao) : item.title}>
                      <NavLink
                        to={item.url === "/sala-crise" && scSemDelegacao > 0 ? URL_SEM_DELEGACAO_SC : item.url!}
                        end={item.url === "/"}
                        className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      >
                        <item.icon className={item.url === "/sala-crise" && scSemDelegacao > 0 ? "h-5 w-5 text-destructive motion-safe:animate-pulse" : "h-5 w-5"} />
                        {showText && <span>{item.title}</span>}
                        {showText && item.url === "/sala-crise" && scSemDelegacao > 0 && (
                          <Badge variant="destructive" className="ml-auto h-5 min-w-5 justify-center px-1.5 text-xs" aria-label={rotuloSemDelegacao(scSemDelegacao)}>
                            {scSemDelegacao}
                          </Badge>
                        )}
                        {showText && item.url === '/checkin' && waPausado && (
                          <Badge variant="outline" className="ml-auto h-5 px-1.5 text-[10px] border-amber-500/60 text-amber-600">
                            Pausado
                          </Badge>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );

                // Se não há sub-items após filtro, não mostra o grupo
                if (item.items) {
                  const filteredSubItems = getFilteredSubItems(item.items);
                  if (filteredSubItems.length === 0) return null;
                }

                return (
                  <div key={item.title}>
                    {showSeparator && showText && <div className="my-3 mx-3 border-t border-sidebar-border" />}
                    {menuElement}
                  </div>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {showDialerSection && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>

                  <SidebarMenuButton
                    tooltip="Discador rápido (Ctrl+Shift+D)"
                    onClick={() => dialer.setQuickOpen(true)}
                    className="text-green-600 hover:text-green-700 hover:bg-green-500/10"
                  >
                    <Phone className="h-5 w-5" />
                    {showText && <span>Discador rápido</span>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Auto-Discador (Ctrl+Shift+A)"
                    onClick={() => dialer.setAutoOpen(true)}
                  >
                    <Zap className="h-5 w-5" />
                    {showText && <span>Auto-Discador</span>}
                    {autoDialer.queue.length > 0 && (
                      <Badge className="ml-auto h-5 min-w-5 px-1 text-xs rounded-full">
                        {autoDialer.stats.called}/{autoDialer.stats.total}
                      </Badge>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={`w-full justify-start gap-2 h-auto py-2 px-2 hover:bg-sidebar-accent ${isPersonalRouteActive() ? "bg-sidebar-accent" : ""}`}
            >
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="bg-primary/10 text-primary text-sm">
                  {user?.email?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              {showText && (
                <>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-sidebar-foreground truncate">{user?.email || "Usuário"}</p>
                    <Badge variant={getRoleBadgeVariant(role, authLoading)} className="text-xs px-1.5 py-0 h-5 mt-0.5">
                      {getRoleLabel(role, authLoading)}
                    </Badge>
                  </div>
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56 bg-popover border border-border shadow-lg">
            {filteredPersonalItems.map((item) => (
              <DropdownMenuItem
                key={item.url}
                onClick={() => navigate(item.url)}
                className={`cursor-pointer ${location.pathname === item.url ? "bg-accent" : ""}`}
              >
                <item.icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
                {item.url === "/aprovacoes" && qtdAprovacoes > 0 && <Badge variant="destructive" className="ml-auto h-5 px-1.5">{qtdAprovacoes}</Badge>}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setMyFilesOpen(true)} className="cursor-pointer">
              <FolderOpen className="mr-2 h-4 w-4" />
              <span>Meus Arquivos</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="cursor-pointer text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sair</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>

      {/* Drawer de Meus Arquivos */}
      <DrawerArquivosUsuario open={myFilesOpen} onOpenChange={setMyFilesOpen} mode="pessoal" />
    </Sidebar>
  );
}
