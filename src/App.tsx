import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { BUProvider } from "@/contexts/BUContext";
import { RadarLeiloesGuard } from "@/components/auth/RadarLeiloesGuard";
import { AuthProvider } from "./contexts/AuthContext";
import { TwilioProvider } from "./contexts/TwilioContext";
import { AppearanceProvider } from "./contexts/AppearanceContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { ResourceGuard } from "./components/auth/ResourceGuard";
import { RoleGuard } from "./components/auth/RoleGuard";
import { McfAtendimentoGuard } from "./components/auth/McfAtendimentoGuard";
import { R2AccessGuard } from "./components/auth/R2AccessGuard";
import { ArAccessGuard } from "./components/auth/ArAccessGuard";
import { NegociosAccessGuard } from "./components/auth/NegociosAccessGuard";
import { MainLayout } from "./components/layout/MainLayout";
import { UpdateNotifier } from "./components/layout/UpdateNotifier";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { TelemetryTracker } from "./components/TelemetryTracker";
import { useProductPricesCache } from "./hooks/useProductPricesCache";
import { Loader2 } from "lucide-react";

// Componente que inicializa o cache de preços na startup
const PriceCacheInitializer = () => {
  useProductPricesCache();
  return null;
};

// Eager — auth/landing pages (small, always needed first)
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
const BIConsorcioPublic = lazy(() => import("./pages/public/BIConsorcioPublic"));
const BIIncorporadorPublic = lazy(() => import("./pages/public/BIIncorporadorPublic"));
const TVLauncher = lazy(() => import("./pages/public/TVLauncher"));
const BITVRotativo = lazy(() => import("./pages/public/BITVRotativo"));
const TVIncorporadorEquipe = lazy(() => import("./pages/public/TVIncorporadorEquipe"));
const TVConsorcioEquipe = lazy(() => import("./pages/public/TVConsorcioEquipe"));
const CheckinInbox = lazy(() => import("./pages/checkin/CheckinInbox"));
const CustomerRoom = lazy(() => import("./pages/checkin/CustomerRoom"));
const Disparos = lazy(() => import("./pages/checkin/Disparos"));
const DisparoDetalhe = lazy(() => import("./pages/checkin/DisparoDetalhe"));
const TermoAssinatura = lazy(() => import('./pages/public/TermoAssinatura'));
const McfAtendimentoAccess = lazy(() => import("./pages/settings/McfAtendimentoAccess"));

// Lazy — all other routes (split into per-route chunks)
const Dashboard = lazy(() => import("./pages/Dashboard"));
const VisaoDiaria = lazy(() => import("./pages/diretoria/VisaoDiaria"));
const PainelCEO = lazy(() => import("./pages/diretoria/PainelCEO"));
const MarketingMCF = lazy(() => import("./pages/marketing/MarketingMCF"));
const PainelComercialCredito = lazy(() => import("./pages/bu-credito/PainelComercialCredito"));
const PainelComercialSolar = lazy(() => import("./pages/bu-solar/PainelComercialSolar"));
const MeuDesempenhoCloser = lazy(() => import("./pages/closer/MeuDesempenhoCloser"));
// [REMOVIDO 2026-06-24] Seção Financeiro desativada — preservado para rollback.
// const Receita = lazy(() => import("./pages/receita/Index"));
// const A010 = lazy(() => import("./pages/receita/A010"));
// const ReceitaTransacoes = lazy(() => import("./pages/receita/Transacoes"));
// const ImportarHubla = lazy(() => import("./pages/receita/ImportarHubla"));
// const ReceitaAuditoria = lazy(() => import("./pages/receita/Auditoria"));
// [REMOVIDO 2026-09-29] Página Relatorios.tsx era mockup com dados fixos de 2024 — preservado para rollback.
// const Relatorios = lazy(() => import("./pages/Relatorios"));
// [REMOVIDO 2026-09-29] Tela LeadsSemTag (eventos do Clint, sem acessos desde 05/04/2026) desativada — preservado para rollback.
// const LeadsSemTag = lazy(() => import("./pages/relatorios/LeadsSemTag"));
const Configuracoes = lazy(() => import("./pages/Configuracoes"));
const GerenciamentoUsuarios = lazy(() => import("./pages/GerenciamentoUsuarios"));
const CRM = lazy(() => import("./pages/CRM"));
const CRMOverview = lazy(() => import("./pages/crm/Overview"));
const Contatos = lazy(() => import("./pages/crm/Contatos"));
const Negocios = lazy(() => import("./pages/crm/Negocios"));
const AgendaPosVenda = lazy(() => import("./pages/pos-venda/AgendaPosVenda"));
const ProvisionarPosVenda = lazy(() => import("./pages/pos-venda/ProvisionarUsuarios"));
const EtapasJornada = lazy(() => import("./pages/pos-venda/EtapasJornada"));
const MapaJornada = lazy(() => import("./pages/pos-venda/MapaJornada"));
const ImportarHarvey = lazy(() => import("./pages/pos-venda/ImportarHarvey"));
const DistribuicaoPosVenda = lazy(() => import("./pages/pos-venda/DistribuicaoNovosLicenciados"));
const FluxoPosVenda = lazy(() => import("./pages/FluxoPosVenda"));
const MateriaisProcesso = lazy(() => import("./pages/pos-venda/MateriaisProcesso"));
const Discador = lazy(() => import("./pages/crm/Discador"));
const Origens = lazy(() => import("./pages/crm/Origens"));
const Grupos = lazy(() => import("./pages/crm/Grupos"));
const Tags = lazy(() => import("./pages/crm/Tags"));
const ConfiguracoesCRM = lazy(() => import("./pages/crm/Configuracoes"));
const ConfigurarClosers = lazy(() => import("./pages/crm/ConfigurarClosers"));
const ImportarContatos = lazy(() => import("./pages/crm/ImportarContatos"));
const ImportarNegocios = lazy(() => import("./pages/crm/ImportarNegocios"));
const ImportarHistorico = lazy(() => import("./pages/crm/ImportarHistorico"));
const AuditoriaAgendamentos = lazy(() => import("./pages/crm/AuditoriaAgendamentos"));
const RevisaoNoShows = lazy(() => import("./pages/crm/RevisaoNoShows"));
const MeusNoShows = lazy(() => import("./pages/crm/MeusNoShows"));
const MeuHistorico = lazy(() => import("./pages/crm/MeuHistorico"));
const Ligacoes = lazy(() => import("./pages/crm/Ligacoes"));
const WhatsAppEspelho = lazy(() => import("./pages/crm/WhatsAppEspelho"));
const Agenda = lazy(() => import("./pages/crm/Agenda"));
// Academia MCF
const AcademiaLayout = lazy(() => import("./pages/academia/AcademiaLayout"));
const AcademiaMinhaTrilha = lazy(() => import("./pages/academia/MinhaTrilha"));
const AcademiaFase = lazy(() => import("./pages/academia/FaseDetalhe"));
const AcademiaQuiz = lazy(() => import("./pages/academia/Quiz"));
const AcademiaEstante = lazy(() => import("./pages/academia/Estante"));
const AcademiaBiblioteca = lazy(() => import("./pages/academia/Biblioteca"));
const AcademiaCombinadoPJ = lazy(() => import("./pages/academia/CombinadoPJ"));
const AcademiaValidacoes = lazy(() => import("./pages/academia/Validacoes"));
const AcademiaPainelGestor = lazy(() => import("./pages/academia/PainelGestor"));
const AcademiaColaborador = lazy(() => import("./pages/academia/ColaboradorDetalhe"));
const AcademiaAdmin = lazy(() => import("./pages/academia/Admin"));
const LeadsLimbo = lazy(() => import("./pages/crm/LeadsLimbo"));
const RetornosParceiros = lazy(() => import("./pages/crm/RetornosParceiros"));
const RecuperacaoA010 = lazy(() => import("./pages/crm/RecuperacaoA010"));
const AgendaMetricas = lazy(() => import("./pages/crm/AgendaMetricas"));
const AgendaR2 = lazy(() => import("./pages/crm/AgendaR2"));
const R2Carrinho = lazy(() => import("./pages/crm/R2Carrinho"));
const PosReuniao = lazy(() => import("./pages/crm/PosReuniao"));
const ConsorcioConsultas = lazy(() => import("./pages/crm/Consultas"));
const RelatorioLead = lazy(() => import("./pages/crm/RelatorioLead"));
const ConfigurarClosersR2 = lazy(() => import("./pages/crm/ConfigurarClosersR2"));
const FechamentoSDRList = lazy(() => import("./pages/fechamento-sdr/Index"));
const FechamentoSDRDetail = lazy(() => import("./pages/fechamento-sdr/Detail"));
const FechamentoSDRConfiguracoes = lazy(() => import("./pages/fechamento-sdr/Configuracoes"));
const MeuFechamento = lazy(() => import("./pages/fechamento-sdr/MeuFechamento"));
const MeuPlaybook = lazy(() => import("./pages/playbook/MeuPlaybook"));
const TransacoesIncorp = lazy(() => import("./pages/bu-incorporador/TransacoesIncorp"));
const Clientes = lazy(() => import("./pages/Clientes"));
const Cliente360 = lazy(() => import("./pages/Cliente360"));
const Credito360 = lazy(() => import("./pages/Credito360"));
const RevisitaClientes = lazy(() => import("./pages/credito/RevisitaClientes"));
const Cliente360Ajuda = lazy(() => import("./pages/Cliente360Ajuda"));
const SalaCrise = lazy(() => import("./pages/SalaCrise"));
const SalaCriseCaso = lazy(() => import("./pages/SalaCriseCaso"));
const ReclamacaoPublica = lazy(() => import("./pages/public/ReclamacaoPublica"));
const AgendaMCF = lazy(() => import("./pages/AgendaMCF"));
import { CrmOuBuCreditoGuard } from "@/components/auth/CrmOuBuCreditoGuard";
const IncorporadorRelatorios = lazy(() => import("./pages/bu-incorporador/Relatorios"));
// [REMOVIDO 2026-09-22] Tela "Funil e Ciclo de Vendas" desativada — preservado para rollback.
// const IncorporadorFunilCiclo = lazy(() => import("./pages/bu-incorporador/FunilCicloVendas"));
const RHColaboradores = lazy(() => import("./pages/rh/Colaboradores"));
const ColaboradorProfile = lazy(() => import("./pages/rh/ColaboradorProfile"));
const ConfiguracoesRH = lazy(() => import("./pages/rh/Configuracoes"));
const RequisicoesRH = lazy(() => import("./pages/rh/Requisicoes"));
const MinhasAprovacoes = lazy(() => import("./pages/governanca/MinhasAprovacoes"));
const VerificacaoAssinatura = lazy(() => import("./pages/governanca/VerificacaoAssinatura"));
const DesligamentosRH = lazy(() => import("./pages/rh/Desligamentos"));
const ContratosPJ = lazy(() => import("./pages/rh/ContratosPJ"));
const PdiModelos = lazy(() => import("./pages/rh/PdiModelos"));
const OneOnOneAderencia = lazy(() => import("./pages/rh/OneOnOneAderencia"));
const EstruturaOrganizacional = lazy(() => import("./pages/rh/EstruturaOrganizacional"));
const ProvaEquipe = lazy(() => import("./pages/rh/ProvaEquipe"));
const TriagemCandidatos = lazy(() => import("./pages/rh/TriagemCandidatos"));
const ExamDetail = lazy(() => import("./pages/rh/ExamDetail"));
// [REMOVIDO 2026-06-24] Seção Financeiro desativada — preservado para rollback.
// const Financeiro = lazy(() => import("./pages/Financeiro"));
// const Cobrancas = lazy(() => import("./pages/Cobrancas"));
const FinanceiroAReceber = lazy(() => import("./pages/financeiro/AReceber"));
const FinanceiroAReceberDetalhe = lazy(() => import("./pages/financeiro/AReceberDetalhe"));
const RenovacaoOportunidades = lazy(() => import("./pages/financeiro/RenovacaoOportunidades"));
const MeuRH = lazy(() => import("./pages/MeuRH"));
const DocumentosInternos = lazy(() => import("./pages/DocumentosInternos"));
const EnviarAviso = lazy(() => import("./pages/admin/EnviarAviso"));
const PresencaDoDia = lazy(() => import("./pages/PresencaDoDia"));
const MinhasReunioes = lazy(() => import("./pages/sdr/MinhasReunioes"));
const ReunioesEquipe = lazy(() => import("./pages/crm/ReunioesEquipe"));
const SdrMeetingsDetailPage = lazy(() => import("./pages/crm/SdrMeetingsDetailPage"));
const CloserMeetingsDetailPage = lazy(() => import("./pages/crm/CloserMeetingsDetailPage"));
const MeuPainelComercialRedirect = lazy(() => import("./pages/crm/MeuPainelComercialRedirect"));
// [REMOVIDO 2026-09-22] Tela "Movimentações por Estágio" desativada — preservado para rollback.
// const MovimentacoesEstagio = lazy(() => import("./pages/crm/MovimentacoesEstagio"));
const Webhooks = lazy(() => import("./pages/crm/Webhooks"));
const WebhookAnalytics = lazy(() => import("./pages/crm/WebhookAnalytics"));
const KiwifyReconcile = lazy(() => import("./pages/crm/KiwifyReconcile"));
const ScriptVendas = lazy(() => import("./pages/crm/ScriptVendas"));
const DesempenhoClosers = lazy(() => import("./pages/crm/DesempenhoClosers"));
const AdminPermissoes = lazy(() => import("./pages/admin/Permissoes"));
const AdminRoles = lazy(() => import("./pages/admin/Roles"));
const ConfiguracaoProdutos = lazy(() => import("./pages/admin/ConfiguracaoProdutos"));
const Automacoes = lazy(() => import("./pages/admin/Automacoes"));
const ConfiguracaoBU = lazy(() => import("./pages/admin/ConfiguracaoBU"));
const AdminMonthLocks = lazy(() => import("./pages/admin/MonthLocks"));
const AdminLateStatusAttempts = lazy(() => import("./pages/admin/LateStatusAttempts"));
const IntegracaoHarveyCredito = lazy(() => import("./pages/admin/IntegracaoHarveyCredito"));
const AdminAuditoriaTranscricoes = lazy(() => import("./pages/admin/AuditoriaTranscricoes"));
const AdminRegrasProcesso = lazy(() => import("./pages/admin/RegrasProcesso"));
const CallThresholdsConfig = lazy(() => import("./pages/admin/CallThresholdsConfig"));
const QaDocsViewer = lazy(() => import("./pages/admin/QaDocsViewer"));
const OutsideDetectionDiff = lazy(() => import("./pages/admin/OutsideDetectionDiff"));
const IntegracaoMcfPay = lazy(() => import("./pages/admin/IntegracaoMcfPay"));
const AdminTelemetria = lazy(() => import("./pages/admin/Telemetria"));
const ConsorcioFechamento = lazy(() => import("./pages/bu-consorcio/Fechamento"));
const ConsorcioFechamentoDetail = lazy(() => import("./pages/bu-consorcio/FechamentoDetail"));
const ConsorcioFechamentoConfig = lazy(() => import("./pages/bu-consorcio/FechamentoConfig"));
const ConsorcioPainelEquipe = lazy(() => import("./pages/bu-consorcio/PainelEquipe"));
const ConsorcioCloserDetalhe = lazy(() => import("./pages/bu-consorcio/CloserDetalheConsorcio"));
const ConsorcioSdrDetalhe = lazy(() => import("./pages/bu-consorcio/SdrDetalheConsorcio"));


const ConsorcioAuditoriaVinculos = lazy(() => import("./pages/bu-consorcio/AuditoriaVinculos"));
const ConsorcioPagamentos = lazy(() => import("./pages/bu-consorcio/Pagamentos"));
// Visão Chairman - desativada (item de menu/rota comentados abaixo). Mantida para rollback.
// const Chairman = lazy(() => import("./pages/Chairman"));
const Home = lazy(() => import("./pages/Home"));
// BU - Marketing (desativado — rotas comentadas abaixo, manter para rollback)
// const MarketingDashboard = lazy(() => import("./pages/bu-marketing/MarketingDashboard"));
// const CampanhasDashboard = lazy(() => import("./pages/bu-marketing/CampanhasDashboard"));
// const A010AcquisitionDashboard = lazy(() => import("./pages/bu-marketing/A010AcquisitionDashboard"));
// const A010LinkMappingsConfig = lazy(() => import("./pages/bu-marketing/A010LinkMappingsConfig"));
const PatrimonioIndex = lazy(() => import("./pages/patrimonio/Index"));
const AssetDetailsPage = lazy(() => import("./pages/patrimonio/AssetDetailsPage"));
const MyEquipmentPage = lazy(() => import("./pages/patrimonio/MyEquipmentPage"));
const PatrimonioRelatorios = lazy(() => import("./pages/patrimonio/PatrimonioRelatorios"));
const BUCRMLayout = lazy(() => import("./pages/crm/BUCRMLayout"));
const BIConsorcio = lazy(() => import("./pages/crm/BIConsorcio"));
const BIComercial = lazy(() => import("./pages/crm/BIComercial"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // 1 min — most data is fine for a minute
      gcTime: 5 * 60_000, // GC after 5 min unused
      refetchOnWindowFocus: false, // do not refetch on tab focus
      refetchOnReconnect: 'always',
      refetchIntervalInBackground: false, // pause polling when tab hidden
      retry: 1,
      retryDelay: 1000,
    },
  },
});

const PageFallback = () => (
  <div className="flex h-[60vh] w-full items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppearanceProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <UpdateNotifier />
        <PriceCacheInitializer />
        <BrowserRouter>
          <TelemetryTracker />
          <AuthProvider>
            <TwilioProvider>
            <Suspense fallback={<PageFallback />}>
            <Routes>
            {/* Public routes */}
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
<Route path="/bi/consorcio" element={<BIConsorcioPublic />} />
            <Route path="/bi/incorporador" element={<BIIncorporadorPublic />} />
            <Route path="/bi/tv" element={<BITVRotativo />} />
            <Route path="/tv" element={<TVLauncher />} />
            <Route path="/tv/incorporador" element={<TVIncorporadorEquipe />} />
            <Route path="/tv/consorcio" element={<TVConsorcioEquipe />} />
            <Route path="/checkin/sala/:token" element={<CustomerRoom />} />
            <Route path="/termo/:token" element={<TermoAssinatura />} />
            <Route path="/reclamacao" element={<ReclamacaoPublica />} />
            
            {/* Protected routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <ErrorBoundary>
                    <MainLayout />
                  </ErrorBoundary>
                </ProtectedRoute>
              }
            >
              <Route path="home" element={<Home />} />
              <Route path="checkin" element={<McfAtendimentoGuard><CheckinInbox /></McfAtendimentoGuard>} />
              <Route path="checkin/disparos" element={<McfAtendimentoGuard><Disparos /></McfAtendimentoGuard>} />
              <Route path="checkin/disparos/:id" element={<McfAtendimentoGuard><DisparoDetalhe /></McfAtendimentoGuard>} />
              <Route path="checkin/acesso" element={<RoleGuard allowedRoles={['admin', 'manager']}><McfAtendimentoAccess /></RoleGuard>} />
              <Route path="diretoria/visao-diaria" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><VisaoDiaria /></RoleGuard>} />
              <Route path="ceo" element={<RoleGuard allowedRoles={['admin']}><PainelCEO /></RoleGuard>} />
              <Route path="marketing" element={<RoleGuard allowedRoles={['admin','manager','coordenador','marketing','financeiro']} matchAnyRole><MarketingMCF /></RoleGuard>} />
              {/* Visão Chairman - rota desativada (manter para rollback) */}
              {/* <Route path="chairman" element={<RoleGuard allowedRoles={['admin', 'manager']}><Chairman /></RoleGuard>} /> */}
              <Route index element={<Navigate to="/home" replace />} />
              <Route path="dashboard" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><Dashboard /></RoleGuard>} />
              
              {/* [REMOVIDO 2026-06-24] Rotas /receita desativadas — preservado para rollback.
              <Route path="receita" element={<ResourceGuard resource="receita"><Receita /></ResourceGuard>}>
                <Route index element={<Navigate to="a010" replace />} />
                <Route path="a010" element={<A010 />} />
                <Route path="transacoes" element={<ReceitaTransacoes />} />
                <Route path="importar-hubla" element={<ImportarHubla />} />
                <Route path="auditoria" element={<ReceitaAuditoria />} />
              </Route>
              */}
              {/* [REMOVIDO 2026-09-29] Rotas /relatorios e /relatorios/leads-sem-tag desativadas — redirecionam para /bu-incorporador/relatorios. */}
              <Route path="relatorios" element={<Navigate to="/bu-incorporador/relatorios" replace />} />
              <Route path="relatorios/leads-sem-tag" element={<Navigate to="/bu-incorporador/relatorios" replace />} />
              
              {/* BU Consórcio */}
              <Route path="consorcio/bi-consorcio" element={<ResourceGuard resource="crm"><BIConsorcio /></ResourceGuard>} />
              <Route path="consorcio" element={<Navigate to="/consorcio/crm/venda-consorcio" replace />} />
              <Route path="consorcio/fechamento" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ConsorcioFechamento /></RoleGuard>} />
              <Route path="consorcio/fechamento/configuracoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ConsorcioFechamentoConfig /></RoleGuard>} />
              <Route path="consorcio/fechamento/:payoutId" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ConsorcioFechamentoDetail /></RoleGuard>} />
              <Route path="consorcio/painel-equipe" element={<ResourceGuard resource="crm"><ConsorcioPainelEquipe /></ResourceGuard>} />
              <Route path="consorcio/painel-equipe/closer/:closerId" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'closer']}><BUProvider bu="consorcio" basePath="/consorcio/crm"><ConsorcioCloserDetalhe /></BUProvider></RoleGuard>} />
              <Route path="consorcio/painel-equipe/sdr/:sdrEmail" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer_sombra']}><BUProvider bu="consorcio" basePath="/consorcio/crm"><ConsorcioSdrDetalhe /></BUProvider></RoleGuard>} />

              <Route path="consorcio/pagamentos" element={<ResourceGuard resource="crm" allowedRoles={['admin', 'manager', 'cobranca_consorcio']}><ConsorcioPagamentos /></ResourceGuard>} />
              <Route path="consorcio/auditoria-vinculos" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ConsorcioAuditoriaVinculos /></RoleGuard>} />
              
              <Route path="consorcio/crm" element={<ResourceGuard resource="crm"><BUCRMLayout bu="consorcio" basePath="/consorcio/crm" /></ResourceGuard>}>
                <Route index element={<CRMOverview />} />
                <Route path="contatos" element={<Contatos />} />
                <Route path="negocios" element={<Negocios />} />
                <Route path="agenda" element={<Agenda />} />
                <Route path="discador" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer']}><Discador /></RoleGuard>} />
                <Route path="meus-no-shows" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeusNoShows /></RoleGuard>} />
                {/* Rota nova; a antiga "pos-reuniao" segue válida (links compartilhados com query string). */}
                <Route path="venda-consorcio" element={<PosReuniao />} />
                <Route path="pos-reuniao" element={<PosReuniao />} />
                <Route path="consultas" element={<ConsorcioConsultas />} />
                {/* Gate único: avaliado dentro do componente (liderança + SDR/Closer dono). */}
                <Route path="relatorio-lead/:dealId" element={<RelatorioLead />} />
                <Route path="meu-historico" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeuHistorico /></RoleGuard>} />
                <Route path="configuracoes" element={<ConfiguracoesCRM />} />
              </Route>
              
              {/* BU Marketing — desativado (rollback: descomentar imports acima + estas rotas) */}
              {/* BU MCF Solar */}
              <Route path="solar/crm" element={<ResourceGuard resource="crm"><BUCRMLayout bu="solar" basePath="/solar/crm" /></ResourceGuard>}>
                <Route index element={<CRMOverview />} />
                <Route path="contatos" element={<Contatos />} />
                <Route path="negocios" element={<Negocios />} />
                <Route path="agenda" element={<Agenda />} />
                <Route path="meus-no-shows" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeusNoShows /></RoleGuard>} />
                <Route path="discador" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer']}><Discador /></RoleGuard>} />
                <Route path="meu-historico" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeuHistorico /></RoleGuard>} />
                <Route path="configuracoes" element={<ConfiguracoesCRM />} />
              </Route>

              {/* BU Radar de Leilões — criada 2026-12-23. Acesso: admin ou BU radar_leiloes no cadastro (o banco aplica a mesma regra). */}
              <Route path="radar-leiloes/crm" element={<RadarLeiloesGuard><BUCRMLayout bu="radar_leiloes" basePath="/radar-leiloes/crm" /></RadarLeiloesGuard>}>
                <Route index element={<Navigate to="negocios" replace />} />
                <Route path="negocios" element={<Negocios />} />
                <Route path="contatos" element={<Contatos />} />
              </Route>

              {/* BU Pós Venda — criada 2026-10-08. Acesso: admin e gerente_relacionamento. */}
              <Route path="pos-venda/crm" element={<RoleGuard allowedRoles={['admin', 'gerente_relacionamento']} matchAnyRole><BUCRMLayout bu="pos_venda" basePath="/pos-venda/crm" /></RoleGuard>}>
                <Route index element={<CRMOverview />} />
                <Route path="contatos" element={<Contatos />} />
                <Route path="negocios" element={<Negocios />} />
                <Route path="agenda" element={<AgendaPosVenda />} />
                <Route path="discador" element={<Discador />} />
              </Route>

              {/* BU Crédito Imobiliário — criada 2026-09-23. Pipeline resolvida via bu_origin_mapping (bu='credito'). */}
              <Route path="solar/painel-comercial" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><BUProvider bu="solar" basePath="/solar/crm"><PainelComercialSolar /></BUProvider></RoleGuard>} />
              <Route path="pos-venda/provisionar-usuarios" element={<RoleGuard allowedRoles={['admin']}><ProvisionarPosVenda /></RoleGuard>} />
              <Route path="pos-venda/importar-harvey" element={<RoleGuard allowedRoles={['admin']}><ImportarHarvey /></RoleGuard>} />
              <Route path="pos-venda/etapas-jornada" element={<RoleGuard allowedRoles={['admin']}><EtapasJornada /></RoleGuard>} />
              <Route path="pos-venda/mapa-jornada" element={<RoleGuard allowedRoles={['admin']}><MapaJornada /></RoleGuard>} />
              <Route path="pos-venda/distribuicao" element={<RoleGuard allowedRoles={['admin', 'gerente_relacionamento']} matchAnyRole><DistribuicaoPosVenda /></RoleGuard>} />
              <Route path="pos-venda/painel-comercial" element={<Navigate to="/pos-venda/crm" replace />} />
              {/* Fluxo do Pós-venda — tela só de exibição; qualquer usuário logado pode abrir (sem item no menu). */}
              <Route path="pos-venda/fluxo" element={<FluxoPosVenda />} />
              <Route path="pos-venda/materiais" element={<MateriaisProcesso />} />
              <Route path="credito/painel-comercial" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><BUProvider bu="credito" basePath="/credito/crm"><PainelComercialCredito /></BUProvider></RoleGuard>} />
              <Route path="credito/crm" element={<ResourceGuard resource="crm"><BUCRMLayout bu="credito" basePath="/credito/crm" /></ResourceGuard>}>
                <Route index element={<CRMOverview />} />
                <Route path="contatos" element={<Contatos />} />
                <Route path="negocios" element={<Negocios />} />
                <Route path="agenda" element={<Agenda />} />
                <Route path="discador" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer']}><Discador /></RoleGuard>} />
                <Route path="meus-no-shows" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeusNoShows /></RoleGuard>} />
                <Route path="meu-historico" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeuHistorico /></RoleGuard>} />
                <Route path="configuracoes" element={<ConfiguracoesCRM />} />
              </Route>

              {/* Academia MCF — universidade corporativa, criada 2026-09-24 */}
              <Route path="academia" element={<AcademiaLayout />}>
                <Route index element={<AcademiaMinhaTrilha />} />
                <Route path="fase/:phaseId" element={<AcademiaFase />} />
                <Route path="quiz/:quizId" element={<AcademiaQuiz />} />
                <Route path="estante" element={<AcademiaEstante />} />
                <Route path="biblioteca" element={<AcademiaBiblioteca />} />
                <Route path="biblioteca/:slug" element={<AcademiaBiblioteca />} />
                <Route path="combinado-pj" element={<AcademiaCombinadoPJ />} />
                <Route path="validacoes" element={<AcademiaValidacoes />} />
                <Route path="equipe" element={<AcademiaPainelGestor />} />
                <Route path="equipe/:userId" element={<AcademiaColaborador />} />
                <Route path="admin" element={<RoleGuard allowedRoles={['admin', 'rh']}><AcademiaAdmin /></RoleGuard>} />
              </Route>

              {/* <Route path="bu-marketing" element={<ResourceGuard resource="dashboard"><MarketingDashboard /></ResourceGuard>} /> */}
              {/* <Route path="bu-marketing/campanhas" element={<ResourceGuard resource="dashboard"><CampanhasDashboard /></ResourceGuard>} /> */}
              {/* <Route path="bu-marketing/aquisicao-a010" element={<ResourceGuard resource="dashboard"><A010AcquisitionDashboard /></ResourceGuard>} /> */}
              {/* <Route path="bu-marketing/a010-links-config" element={<ResourceGuard resource="dashboard" requiredLevel="edit"><A010LinkMappingsConfig /></ResourceGuard>} /> */}
              <Route path="configuracoes" element={<ResourceGuard resource="configuracoes"><Configuracoes /></ResourceGuard>} />
              <Route path="usuarios" element={<ResourceGuard resource="usuarios"><GerenciamentoUsuarios /></ResourceGuard>} />
              <Route path="admin/permissoes" element={<RoleGuard allowedRoles={['admin']}><AdminPermissoes /></RoleGuard>} />
              <Route path="admin/roles" element={<RoleGuard allowedRoles={['admin']}><AdminRoles /></RoleGuard>} />
              <Route path="admin/produtos" element={<RoleGuard allowedRoles={['admin']}><ConfiguracaoProdutos /></RoleGuard>} />
              <Route path="admin/telemetria" element={<RoleGuard allowedRoles={['admin']}><AdminTelemetria /></RoleGuard>} />
              <Route path="admin/automacoes" element={<RoleGuard allowedRoles={['admin']}><Automacoes /></RoleGuard>} />
              <Route path="admin/configuracao-bu" element={<RoleGuard allowedRoles={['admin', 'manager']}><ConfiguracaoBU /></RoleGuard>} />
              <Route path="admin/travas-fechamento" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><AdminMonthLocks /></RoleGuard>} />
              <Route path="admin/alteracoes-tardias" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><AdminLateStatusAttempts /></RoleGuard>} />
              <Route path="admin/auditoria-transcricoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><AdminAuditoriaTranscricoes /></RoleGuard>} />
              <Route path="admin/regras-processo" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><AdminRegrasProcesso /></RoleGuard>} />
              <Route path="admin/faixas-ligacoes" element={<RoleGuard allowedRoles={['admin', 'manager']}><CallThresholdsConfig /></RoleGuard>} />
              <Route path="admin/documentacao-qa" element={<RoleGuard allowedRoles={['admin', 'manager']}><QaDocsViewer /></RoleGuard>} />
              <Route path="admin/outside-detection-diff" element={<RoleGuard allowedRoles={['admin']}><OutsideDetectionDiff /></RoleGuard>} />
              <Route path="admin/integracao-mcf-pay" element={<RoleGuard allowedRoles={['admin']}><IntegracaoMcfPay /></RoleGuard>} />
              
              <Route path="fechamento-sdr" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ResourceGuard resource="fechamento_sdr"><FechamentoSDRList /></ResourceGuard></RoleGuard>} />
              <Route path="fechamento-sdr/configuracoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ResourceGuard resource="fechamento_sdr"><FechamentoSDRConfiguracoes /></ResourceGuard></RoleGuard>} />
              <Route path="fechamento-sdr/:payoutId" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ResourceGuard resource="fechamento_sdr"><FechamentoSDRDetail /></ResourceGuard></RoleGuard>} />
              <Route path="meu-fechamento" element={<MeuFechamento />} />
              
              {/* BU Incorporador */}
              <Route path="bu-incorporador/transacoes" element={<ResourceGuard resource="crm"><TransacoesIncorp /></ResourceGuard>} />
              <Route path="clientes" element={<ResourceGuard resource="crm"><Clientes /></ResourceGuard>} />
              <Route path="clientes/360" element={<Cliente360 />} />
              <Route path="clientes/:contactId/360" element={<Cliente360 />} />
              <Route path="cliente-360/consulta" element={<Cliente360 />} />
              <Route path="cliente-360/ajuda" element={<Cliente360Ajuda />} />
              <Route path="agenda" element={<RoleGuard allowedRoles={['admin']} matchAnyRole><AgendaMCF /></RoleGuard>} />
              <Route path="sala-crise" element={<SalaCrise />} />
              <Route path="sala-crise/caso/:id" element={<SalaCriseCaso />} />
              <Route path="credito/revisita" element={<RevisitaClientes />} />
              <Route path="credito/360" element={<CrmOuBuCreditoGuard><Credito360 /></CrmOuBuCreditoGuard>} />
              <Route path="bu-incorporador/relatorios" element={<ResourceGuard resource="relatorios"><IncorporadorRelatorios /></ResourceGuard>} />
              {/* [REMOVIDO 2026-09-22] Tela "Funil e Ciclo de Vendas" desativada — preservado para rollback. */}
              {/* <Route path="bu-incorporador/funil-ciclo-vendas" element={<ResourceGuard resource="crm"><IncorporadorFunilCiclo /></ResourceGuard>} /> */}
              <Route path="bu-incorporador/bi-comercial" element={<ResourceGuard resource="crm"><BIComercial /></ResourceGuard>} />
              
              <Route path="playbook" element={<MeuPlaybook />} />
              <Route path="rh/colaboradores" element={<ResourceGuard resource={"rh" as any}><RHColaboradores /></ResourceGuard>} />
              <Route path="rh/colaboradores/:id" element={<ResourceGuard resource={"rh" as any}><ColaboradorProfile /></ResourceGuard>} />
              <Route path="rh/prova-equipe" element={<RoleGuard allowedRoles={['admin', 'rh']}><ProvaEquipe /></RoleGuard>} />
              <Route path="rh/triagem" element={<RoleGuard allowedRoles={['admin', 'rh']}><TriagemCandidatos /></RoleGuard>} />
              <Route path="rh/prova-equipe/:id" element={<RoleGuard allowedRoles={['admin', 'rh']}><ExamDetail /></RoleGuard>} />
              <Route path="rh/configuracoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'rh', 'coordenador']}><ConfiguracoesRH /></RoleGuard>} />
              <Route path="rh/estrutura" element={<EstruturaOrganizacional />} />
              <Route path="rh/requisicoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'rh', 'coordenador']} matchAnyRole><RequisicoesRH /></RoleGuard>} />
              <Route path="rh/desligamentos" element={<DesligamentosRH />} />
              <Route path="rh/contratos" element={<RoleGuard allowedRoles={['admin', 'rh']} matchAnyRole><ContratosPJ /></RoleGuard>} />
              <Route path="rh/pdi-modelos" element={<RoleGuard allowedRoles={['admin', 'rh']} matchAnyRole><PdiModelos /></RoleGuard>} />
              <Route path="rh/one-on-one" element={<RoleGuard allowedRoles={['admin', 'rh']} matchAnyRole><OneOnOneAderencia /></RoleGuard>} />
              {/* [REMOVIDO 2026-06-24] Rotas /financeiro e /cobrancas desativadas — preservado para rollback.
              <Route path="financeiro" element={<ResourceGuard resource={"financeiro" as any}><Financeiro /></ResourceGuard>} />
              <Route path="cobrancas" element={<RoleGuard allowedRoles={['admin', 'financeiro']}><Cobrancas /></RoleGuard>} />
              */}
              <Route path="financeiro/a-receber" element={<ArAccessGuard><FinanceiroAReceber /></ArAccessGuard>} />
              <Route path="financeiro/a-receber/:id" element={<ArAccessGuard><FinanceiroAReceberDetalhe /></ArAccessGuard>} />
              <Route path="financeiro/renovacoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'financeiro']} matchAnyRole><RenovacaoOportunidades /></RoleGuard>} />
              
              <Route path="meu-rh" element={<MeuRH />} />
              <Route path="documentos-internos" element={<DocumentosInternos />} />
              <Route path="aprovacoes" element={<MinhasAprovacoes />} />
              <Route path="governanca/verificacao/:tipo/:id" element={<VerificacaoAssinatura />} />
              <Route path="admin/enviar-aviso" element={<RoleGuard allowedRoles={['admin']}><EnviarAviso /></RoleGuard>} />
              <Route path="admin/integracoes/harvey-credito" element={<RoleGuard allowedRoles={['admin']}><IntegracaoHarveyCredito /></RoleGuard>} />
              <Route path="presenca-do-dia" element={<PresencaDoDia />} />
              <Route path="patrimonio" element={<ResourceGuard resource="patrimonio"><PatrimonioIndex /></ResourceGuard>} />
              <Route path="patrimonio/meus-equipamentos" element={<MyEquipmentPage />} />
              <Route path="patrimonio/relatorios" element={<ResourceGuard resource="patrimonio"><PatrimonioRelatorios /></ResourceGuard>} />
              <Route path="patrimonio/:id" element={<ResourceGuard resource="patrimonio"><AssetDetailsPage /></ResourceGuard>} />
              <Route path="sdr/minhas-reunioes" element={<RoleGuard allowedRoles={['sdr', 'closer']}><MinhasReunioes /></RoleGuard>} />
              <Route path="closer/meu-desempenho" element={<RoleGuard allowedRoles={['closer']}><MeuDesempenhoCloser /></RoleGuard>} />
              <Route path="crm/reunioes-equipe" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><ReunioesEquipe /></RoleGuard>} />
              <Route path="crm/meu-painel-comercial" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeuPainelComercialRedirect /></RoleGuard>} />
              <Route path="crm/reunioes-equipe/:sdrEmail" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer_sombra']}><SdrMeetingsDetailPage /></RoleGuard>} />
              <Route path="crm/reunioes-equipe/closer/:closerId" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'closer']}><CloserMeetingsDetailPage /></RoleGuard>} />
              {/* [REMOVIDO 2026-09-22] Tela "Movimentações por Estágio" desativada — preservado para rollback. */}
              {/* <Route path="crm/movimentacoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><MovimentacoesEstagio /></RoleGuard>} /> */}
              <Route path="crm/configurar-closers" element={<ResourceGuard resource="configuracoes"><ConfigurarClosers /></ResourceGuard>} />
              <Route path="crm" element={<ResourceGuard resource="crm"><CRM /></ResourceGuard>}>
                <Route index element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><CRMOverview /></RoleGuard>} />
                <Route path="contatos" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><Contatos /></RoleGuard>} />
                <Route path="negocios" element={<NegociosAccessGuard><Negocios /></NegociosAccessGuard>} />
                <Route path="agenda" element={<Agenda />} />
                <Route path="discador" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer']}><Discador /></RoleGuard>} />
                <Route path="agenda/metricas" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><AgendaMetricas /></RoleGuard>} />
                <Route path="agenda-r2" element={<R2AccessGuard><AgendaR2 /></R2AccessGuard>} />
                <Route path="r2-carrinho" element={<R2AccessGuard><R2Carrinho /></R2AccessGuard>} />
                <Route path="configurar-closers-r2" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ConfigurarClosersR2 /></RoleGuard>} />
                <Route path="origens" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><Origens /></RoleGuard>} />
                <Route path="grupos" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><Grupos /></RoleGuard>} />
                <Route path="tags" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><Tags /></RoleGuard>} />
                <Route path="importar-contatos" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ImportarContatos /></RoleGuard>} />
                <Route path="importar-negocios" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ImportarNegocios /></RoleGuard>} />
                <Route path="importar-historico" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ImportarHistorico /></RoleGuard>} />
                <Route path="leads-limbo" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><LeadsLimbo /></RoleGuard>} />
                <Route path="retornos-parceiros" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><RetornosParceiros /></RoleGuard>} />
                <Route path="recuperacao-a010" element={<RoleGuard allowedRoles={['admin', 'coordenador']}><RecuperacaoA010 /></RoleGuard>} />
                <Route path="auditoria-agendamentos" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><AuditoriaAgendamentos /></RoleGuard>} />
                <Route path="revisao-no-shows" element={<RoleGuard allowedRoles={['admin', 'coordenador', 'manager']}><RevisaoNoShows /></RoleGuard>} />
                <Route path="meus-no-shows" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><MeusNoShows /></RoleGuard>} />
                <Route path="webhooks" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><Webhooks /></RoleGuard>} />
                <Route path="ligacoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr', 'closer', 'closer_sombra']}><Ligacoes /></RoleGuard>} />
                <Route path="whatsapp" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador', 'sdr']}><WhatsAppEspelho /></RoleGuard>} />
                <Route path="webhook-analytics" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><WebhookAnalytics /></RoleGuard>} />
                <Route path="script-vendas" element={<RoleGuard allowedRoles={['admin', 'manager']}><ScriptVendas /></RoleGuard>} />
                <Route path="desempenho-closers" element={<RoleGuard allowedRoles={['admin', 'manager']}><DesempenhoClosers /></RoleGuard>} />
                <Route path="kiwify-reconcile" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><KiwifyReconcile /></RoleGuard>} />
                <Route path="configuracoes" element={<RoleGuard allowedRoles={['admin', 'manager', 'coordenador']}><ConfiguracoesCRM /></RoleGuard>} />
              </Route>
            </Route>
            
            <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
            </TwilioProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AppearanceProvider>
  </QueryClientProvider>
);

export default App;
