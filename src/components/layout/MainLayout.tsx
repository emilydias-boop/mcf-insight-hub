import { lazy, Suspense, useEffect, useState, useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { PageFallback } from "./PageFallback";
import { AppSidebar } from "./AppSidebar";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { RealTimeAlerts } from "@/components/dashboard/RealTimeAlerts";
import { TwilioSoftphone } from "@/components/crm/TwilioSoftphone";
import { QuickDialerLauncher } from "@/components/crm/QuickDialerLauncher";
import { SonaxWebphoneWidget } from "@/components/crm/SonaxWebphoneWidget";
import { QualificationAndScheduleModal } from "@/components/crm/QualificationAndScheduleModal";
import { OverdueAlertOverlay } from "@/components/sdr/OverdueAlertOverlay";
import { AceiteDocumentosObrigatorios } from "@/components/avisos/AceiteDocumentosObrigatorios";
import { AvisosGeraisOverlay } from "@/components/avisos/AvisosGeraisOverlay";
import { CloserPendingDocsAlert } from "@/components/closer/CloserPendingDocsAlert";
import { useTwilio } from "@/contexts/TwilioContext";
import { AutoDialerProvider } from "@/contexts/AutoDialerContext";
import { DialerLauncherProvider } from "@/contexts/DialerLauncherContext";
import { AutoDialerInCallBanner } from "@/components/sdr/AutoDialerInCallBanner";
import { AutoDialerOutcomeBanner } from "@/components/sdr/AutoDialerOutcomeBanner";
import { AutoDialerDealDrawer } from "@/components/sdr/AutoDialerDealDrawer";
import { Menu } from "lucide-react";
import { PresencaAvisoBanner } from "@/components/presenca/PresencaAvisoBanner";
import { SalaCriseAlerta } from "@/components/sala-crise/SalaCriseAlerta";
import { RadarAlertaNovoCliente } from "@/components/crm/radar-leiloes/RadarAlertaNovoCliente";
import { useAuth } from "@/contexts/AuthContext";

import { usePageAccessLog } from "@/hooks/usePageAccessLog";
import { useDensidade } from "@/lib/densidade";
import { ehAreaPaineis } from "@/lib/areaMcf";

// O download do efeito começa só após a página suspensa ter sido montada e pintada.
const AnoNovo = lazy(() => import('./AnoNovo'));
function AnoNovoDepoisDaTela() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let frame = 0, timer = 0;
    const first = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => { timer = window.setTimeout(() => setReady(true), 300); });
    });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(frame); clearTimeout(timer); };
  }, []);
  return ready ? <Suspense fallback={null}><AnoNovo /></Suspense> : null;
}

// Componente à parte para que a troca de rota não re-renderize o layout inteiro.
function MarcaArea() {
  const painel = ehAreaPaineis(useLocation().pathname);
  useLayoutEffect(() => {
    if (!painel) return;
    document.documentElement.setAttribute("data-mcf-area", "paineis");
    return () => document.documentElement.removeAttribute("data-mcf-area");
  }, [painel]);
  return null;
}

function GlobalQualificationModal() {
  const { 
    qualificationModalOpen, 
    qualificationDealId, 
    qualificationContactName,
    closeQualificationModal 
  } = useTwilio();
  
  if (!qualificationDealId) return null;
  
  return (
    <QualificationAndScheduleModal
      open={qualificationModalOpen}
      onOpenChange={(open) => !open && closeQualificationModal()}
      dealId={qualificationDealId}
      contactName={qualificationContactName || undefined}
      autoFocus="qualification"
    />
  );
}

export function MainLayout() {
  const { allRoles } = useAuth();
  usePageAccessLog();
  // Theme lifetime follows the logged-in layout, including body portals; public routes stay unchanged.
  useLayoutEffect(() => {
    document.documentElement.classList.add("tema-mcf");
    return () => document.documentElement.classList.remove("tema-mcf");
  }, []);
  // Densidade (Confortável / Compacta) vale para a área logada inteira e sai junto com o tema.
  const densidade = useDensidade();
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-density", densidade);
    return () => document.documentElement.removeAttribute("data-density");
  }, [densidade]);
  // Quem tem papel operacional de telefone (SDR, closer, closer sombra e cobrança do consórcio) recebe softphone e discador. Admin e manager não ligam pelo sistema.
  const roles = (allRoles as string[] | undefined) ?? [];
  const podeDiscar =
    roles.includes("sdr") ||
    roles.includes("closer") ||
    roles.includes("closer_sombra") ||
    roles.includes("cobranca_consorcio");
  return (
      <SidebarProvider defaultOpen={false}>
        <AutoDialerProvider>
        <DialerLauncherProvider>
        <div className="min-h-screen flex w-full bg-background">
          <MarcaArea />
          <AppSidebar />
          <SidebarInset className="mcf-inset flex-1 overflow-hidden">
            <header className="mcf-cabecalho flex h-14 items-center justify-between gap-4 border-b border-border bg-background px-4 md:px-6">
              <SidebarTrigger className="mcf-gatilho md:hidden p-2 hover:bg-muted rounded-md">
                <Menu className="h-5 w-5" />
              </SidebarTrigger>
              <div className="flex-1" />
              <RealTimeAlerts />
            </header>
            <SalaCriseAlerta />
            <PresencaAvisoBanner />
            <div className="flex-1 overflow-auto p-2 sm:p-4 md:p-5">
              <Suspense fallback={<PageFallback />}>
                <Outlet />
                <AnoNovoDepoisDaTela />
              </Suspense>
            </div>
          </SidebarInset>
          {podeDiscar && (
            <>
              <TwilioSoftphone />
              <QuickDialerLauncher />
              <AutoDialerDealDrawer />
              <AutoDialerInCallBanner />
              <AutoDialerOutcomeBanner />
            </>
          )}
          <SonaxWebphoneWidget />
          <OverdueAlertOverlay />
          <AceiteDocumentosObrigatorios />
          <AvisosGeraisOverlay />
          <RadarAlertaNovoCliente />{/* BU Radar de Leilões: cliente novo na pipeline (admin e BU) */}
          <CloserPendingDocsAlert />
          <GlobalQualificationModal />
        </div>
        </DialerLauncherProvider>
        </AutoDialerProvider>
      </SidebarProvider>
  );
}
