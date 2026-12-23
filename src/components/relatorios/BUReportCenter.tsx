import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText } from 'lucide-react';
import { ReportTypeSelector, ReportType } from './ReportTypeSelector';
import { ContractReportPanel } from './ContractReportPanel';
import { SalesReportPanel } from './SalesReportPanel';
// [REMOVIDO 2026-09-29] Painéis sem uso (não habilitados em nenhum lugar) — preservados para rollback.
// import { PerformanceReportPanel } from './PerformanceReportPanel';
import { AcquisitionReportPanel } from './AcquisitionReportPanel';
import { CarrinhoReportPanel } from './CarrinhoReportPanel';
// import { ProductsReportPanel } from './ProductsReportPanel';
import { InvestigationReportPanel } from './InvestigationReportPanel';
import { NaoComprouReportPanel } from './NaoComprouReportPanel';
// import { CrossBUReportPanel } from './CrossBUReportPanel';
import { ControleDiegoPanel } from './ControleDiegoPanel';
import { CarrinhoAnalysisReportPanel } from './CarrinhoAnalysisReportPanel';
import { DailyViewPanel } from './DailyViewPanel';
import { BusinessUnit } from '@/hooks/useMyBU';
import { BUProvider } from '@/contexts/BUContext';

// BU display names
const BU_NAMES: Record<BusinessUnit, string> = {
  incorporador: 'BU - Incorporador MCF',
  consorcio: 'BU - Consórcio',
  credito: 'BU - Crédito',
  projetos: 'BU - Projetos',
  leilao: 'BU - Leilão',
  marketing: 'BU - Marketing',
  solar: 'BU - War Room',
  pos_venda: 'BU - Pós Venda',
  radar_leiloes: 'BU - Radar de Leilões',
};

interface BUReportCenterProps {
  bu: BusinessUnit;
  availableReports?: ReportType[];
}

export function BUReportCenter({ 
  bu, 
  availableReports = ['contracts', 'sales', 'performance'] 
}: BUReportCenterProps) {
  const [selectedReport, setSelectedReport] = useState<ReportType | null>(null);
  
  const buName = BU_NAMES[bu];
  
  return (
    <BUProvider bu={bu} basePath={`/bu-${bu}/relatorios`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <FileText className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Relatórios - {buName}</h1>
            <p className="text-muted-foreground">
              Gere relatórios personalizados da sua equipe
            </p>
          </div>
        </div>
        
        {/* Report Type Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Central de Relatórios</CardTitle>
            <CardDescription>
              Escolha o tipo de relatório que deseja gerar e configure os filtros
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ReportTypeSelector
              selected={selectedReport}
              onSelect={setSelectedReport}
              availableReports={availableReports}
            />
          </CardContent>
        </Card>
        
        {/* Selected Report Panel */}
        {selectedReport === 'contracts' && (
          <ContractReportPanel bu={bu} />
        )}
        
        {selectedReport === 'sales' && (
          <SalesReportPanel bu={bu} />
        )}
        
        {/* [REMOVIDO 2026-09-29] Painel de Desempenho sem uso (não habilitado em nenhum lugar) — preservado para rollback.
        {selectedReport === 'performance' && (
          <PerformanceReportPanel bu={bu} />
        )}
        */}
        
        {selectedReport === 'acquisition' && (
          <AcquisitionReportPanel bu={bu} />
        )}
        
        {/* [REMOVIDO 2026-09-29] Painel de Produtos Adquiridos sem uso (não habilitado em nenhum lugar) — preservado para rollback.
        {selectedReport === 'products' && (
          <ProductsReportPanel bu={bu} />
        )}
        */}
        
        {selectedReport === 'investigation' && (
          <InvestigationReportPanel bu={bu} />
        )}
        
        {selectedReport === 'nao_comprou' && (
          <NaoComprouReportPanel bu={bu} />
        )}
        
        {selectedReport === 'carrinho' && (
          <CarrinhoReportPanel bu={bu} />
        )}
        
        {/* [REMOVIDO 2026-09-29] Painel Cross-BU sem uso (não habilitado em nenhum lugar) — preservado para rollback.
        {selectedReport === 'cross_bu' && (
          <CrossBUReportPanel bu={bu} />
        )}
        */}
        
        {selectedReport === 'controle_diego' && (
          <ControleDiegoPanel bu={bu} />
        )}
        
        {selectedReport === 'carrinho_analysis' && (
          <CarrinhoAnalysisReportPanel bu={bu} />
        )}
        
        {selectedReport === 'daily_view' && (
          <DailyViewPanel bu={bu} />
        )}
        
        {/* Empty State */}
        {!selectedReport && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Selecione um tipo de relatório acima para começar</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </BUProvider>
  );
}
