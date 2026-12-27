import { useState } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ConsorcioPagamentosTab } from '@/components/consorcio/pagamentos/ConsorcioPagamentosTab';
import { BoletoUploadDialog } from '@/components/consorcio/pagamentos/BoletoUploadDialog';
import { BoletoReviewDialog } from '@/components/consorcio/pagamentos/BoletoReviewDialog';
import { useBoletosReview } from '@/hooks/useConsorcioBoletos';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, User, Building2, Gauge } from 'lucide-react';
import { IndicesClassTab } from '@/components/consorcio/pagamentos/class/IndicesClassTab';
import { PorCotaTab } from '@/components/consorcio/pagamentos/PorCotaTab';
import { CobrancaConsorcioTab } from '@/components/consorcio/pagamentos/CobrancaConsorcioTab';
import { CobrancaConsorcioCarteira } from '@/components/consorcio/pagamentos/CobrancaConsorcioCarteira';
import { BoletosMesTab } from '@/components/consorcio/pagamentos/BoletosMesTab';
import { useAuth } from '@/contexts/AuthContext';

// 12 meses futuros + mês atual + 11 anteriores (futuro/mais recente primeiro)
const MONTH_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const offset = 12 - i; // +12 (futuro) ... -11 (passado)
  const date = offset >= 0 ? addMonths(new Date(), offset) : subMonths(new Date(), -offset);
  return {
    value: String(-offset), // '0' = mês atual, positivo = passado, negativo = futuro
    label: format(date, 'MMMM yyyy', { locale: ptBR }),
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
});

export default function ConsorcioPagamentosPage() {
  const { hasAnyRole } = useAuth();
  const acessoCobranca = hasAnyRole('admin', 'manager', 'cobranca_consorcio');
  const [monthOffset, setMonthOffset] = useState<string>('0');
  const [reviewOpen, setReviewOpen] = useState(false);
  const selectedMonth =
    MONTH_OPTIONS.find((o) => o.value === monthOffset) ||
    MONTH_OPTIONS.find((o) => o.value === '0') ||
    MONTH_OPTIONS[0];
  const { data: reviewBoletos = [] } = useBoletosReview();

  const monthRange = {
    start: format(selectedMonth.start, 'yyyy-MM-dd'),
    end: format(selectedMonth.end, 'yyyy-MM-dd'),
  };

  return (
    <div className="mcf-area-neutra min-w-0 space-y-6 p-3 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">💳 Pagamentos Consórcio</h1>
          <p className="text-muted-foreground">
            Controle de parcelas e boletos das cartas de consórcio
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <BoletoUploadDialog />
          {reviewBoletos.length > 0 && (
            <Button variant="outline" className="border-amber-500 text-amber-600 hover:bg-amber-50" onClick={() => setReviewOpen(true)}>
              <AlertTriangle className="h-4 w-4 mr-1" />
              Revisar Boletos
              <Badge variant="destructive" className="ml-1.5 text-xs">{reviewBoletos.length}</Badge>
            </Button>
          )}
          <Select value={monthOffset} onValueChange={setMonthOffset}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTH_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="cliente" className="w-full">
        <TabsList className="mb-4 flex h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="cota" className="gap-1.5">Por cota</TabsTrigger>
          <TabsTrigger value="boletos-mes">Boletos do mês</TabsTrigger>
          <TabsTrigger value="cliente" className="gap-1.5">
            <User className="h-4 w-4" />
            Cliente
          </TabsTrigger>
          <TabsTrigger value="empresa" className="gap-1.5">
            <Building2 className="h-4 w-4" />
            Empresa
          </TabsTrigger>
          {acessoCobranca && <TabsTrigger value="inadimplentes">Inadimplentes</TabsTrigger>}
          {acessoCobranca && <TabsTrigger value="carteira">Carteira</TabsTrigger>}
          {acessoCobranca && <TabsTrigger value="cancelados">Cancelados</TabsTrigger>}
          <TabsTrigger value="class" className="gap-1.5">
            <Gauge className="h-4 w-4" />
            Índices Class
          </TabsTrigger>
        </TabsList>
        <TabsContent value="boletos-mes">
          <BoletosMesTab />
        </TabsContent>
        <TabsContent value="cota">
          <PorCotaTab />
        </TabsContent>
        <TabsContent value="cliente">
          <ConsorcioPagamentosTab selectedMonth={monthRange} tipoFilter="cliente" />
        </TabsContent>
        <TabsContent value="empresa">
          <ConsorcioPagamentosTab selectedMonth={monthRange} tipoFilter="empresa" />
        </TabsContent>
        {acessoCobranca && <TabsContent value="inadimplentes"><CobrancaConsorcioTab aba="inadimplentes" /></TabsContent>}
        {acessoCobranca && <TabsContent value="carteira"><CobrancaConsorcioCarteira /></TabsContent>}
        {acessoCobranca && <TabsContent value="cancelados"><CobrancaConsorcioTab aba="cancelados" /></TabsContent>}
        <TabsContent value="class">
          <IndicesClassTab />
        </TabsContent>
      </Tabs>

      <BoletoReviewDialog open={reviewOpen} onOpenChange={setReviewOpen} />
    </div>
  );
}
