import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfDay, endOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { WEEK_STARTS_ON } from "@/lib/businessDays";
import { Calendar, AlertCircle, Filter, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { useSdrOriginsAndStages } from "@/hooks/useSdrMeetings";
import { useMinhasReunioesFromAgenda } from "@/hooks/useMinhasReunioesFromAgenda";
import { MeetingV2 } from "@/hooks/useSdrMetricsV2";
import { MeetingSummaryCards } from "@/components/sdr/MeetingSummaryCards";
import { MeetingsTable } from "@/components/sdr/MeetingsTable";
import { SdrMeetingActionsDrawer } from "@/components/sdr/SdrMeetingActionsDrawer";
import { ReviewRequestModal } from "@/components/sdr/ReviewRequestModal";
import { CallMetricsCards } from "@/components/sdr/CallMetricsCards";
import { SdrR2ConversionCard } from "@/components/sdr/SdrR2ConversionCard";
import { PendingActionsPanel } from "@/components/sdr/PendingActionsPanel";

import { useSdrCallMetrics } from "@/hooks/useSdrCallMetrics";
import { useSDRR2Metrics } from "@/hooks/useSDRR2Metrics";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type DatePreset = 'today' | 'week' | 'month' | 'custom';

export default function MinhasReunioes() {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [datePreset, setDatePreset] = useState<DatePreset>('month');
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>(undefined);
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [originFilter, setOriginFilter] = useState<string>('all');
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingV2 | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Fetch origins/stages separately (not affected by date filter)
  const { data: originsStagesData } = useSdrOriginsAndStages();

  // Calculate date range based on preset or custom
  const getDateRange = (): { startDate: Date | null; endDate: Date | null } => {
    const now = new Date();
    switch (datePreset) {
      case 'today':
        return { startDate: startOfDay(now), endDate: endOfDay(now) };
      case 'week':
        return { startDate: startOfWeek(now, { weekStartsOn: WEEK_STARTS_ON }), endDate: endOfWeek(now, { weekStartsOn: WEEK_STARTS_ON }) };
      case 'month':
        const [year, month] = selectedMonth.split('-').map(Number);
        const monthDate = new Date(year, month - 1);
        return { startDate: startOfMonth(monthDate), endDate: endOfMonth(monthDate) };
      case 'custom': {
        // Se só preencheu uma data, usar como filtro de dia único
        const start = customStartDate || customEndDate;
        const end = customEndDate || customStartDate;
        return {
          startDate: start ? startOfDay(start) : null,
          endDate: end ? endOfDay(end) : null,
        };
      }
      default:
        return { startDate: null, endDate: null };
    }
  };

  const { startDate, endDate } = getDateRange();
  
  // Buscar usuário logado
  const { user } = useAuth();
  
  // Usar dados da AGENDA (fonte de verdade) ao invés do Clint
  const { meetings, summary, segmentTotals, squad, isLoading, refetch } = useMinhasReunioesFromAgenda(startDate, endDate);
  
  // Buscar métricas de ligações do SDR
  const { data: callMetrics, isLoading: callsLoading } = useSdrCallMetrics(
    user?.email,
    startDate,
    endDate
  );
  
  // Buscar métricas de conversão R2 do SDR
  const { data: sdrR2Metrics, isLoading: r2MetricsLoading } = useSDRR2Metrics(
    startDate || new Date(),
    user?.email
  );
  
  // Pegar métricas do SDR logado
  const mySdrR2Metrics = useMemo(() => {
    if (!sdrR2Metrics || sdrR2Metrics.length === 0) {
      return { aprovados: 0, vendas: 0 };
    }
    const myMetrics = sdrR2Metrics[0]; // Filtrado pelo email, só terá 1
    return {
      aprovados: myMetrics?.leadsAprovados || 0,
      vendas: myMetrics?.vendasRealizadas || 0
    };
  }, [sdrR2Metrics]);

  // Filtrar reuniões localmente
  const filteredMeetings = meetings.filter(m => {
    if (statusFilter !== 'all' && m.status_atual !== statusFilter) return false;
    // Origin filter seria implementado se necessário
    return true;
  });

  // Use origins/stages from separate hook (not affected by date filter)
  const userOrigins = originsStagesData?.origins || [];
  
  // Status únicos das reuniões
  const uniqueStatuses = [...new Set(meetings.map(m => m.status_atual))];

  // Generate month options for selector
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy', { locale: ptBR })
    };
  });

  // Handle preset shortcuts
  const handlePresetClick = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset !== 'custom') {
      setCustomStartDate(undefined);
      setCustomEndDate(undefined);
    }
  };

  // Handle custom date selection
  const handleCustomStartDate = (date: Date | undefined) => {
    setCustomStartDate(date);
    setDatePreset('custom');
  };

  const handleCustomEndDate = (date: Date | undefined) => {
    setCustomEndDate(date);
    setDatePreset('custom');
  };

  const clearCustomDates = () => {
    setCustomStartDate(undefined);
    setCustomEndDate(undefined);
    setDatePreset('month');
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (!filteredMeetings.length) {
      toast.error('Nenhum dado para exportar');
      return;
    }

    const headers = ['Data', 'Tipo', 'Lead', 'Email', 'Telefone', 'Segmento', 'Origem', 'Status', 'Closer', 'Probabilidade'];
    const rows = filteredMeetings.map(m => [
      m.data_agendamento ? format(new Date(m.data_agendamento), 'dd/MM/yyyy HH:mm') : '',
      m.tipo,
      m.contact_name,
      m.contact_email || '',
      m.contact_phone || '',
      (m as any).icp_segment || 'Sem ICP',
      m.origin_name || '',
      m.status_atual,
      m.closer || '',
      m.probability ? `${m.probability}%` : ''
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows].map(r => r.map(c => `"${c}"`).join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `minhas-reunioes-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Arquivo exportado com sucesso');
  };

  return (
    <div className="md:h-[calc(100vh-56px)] flex flex-col p-3 sm:p-4 md:p-6 md:overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-3 flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Calendar className="h-5 w-5 sm:h-6 sm:w-6" />
              Minhas Reuniões
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 hidden sm:block">
              Resumo dos seus agendamentos e resultados
            </p>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Month Selector (for month preset) */}
            <Select value={selectedMonth} onValueChange={(v) => { setSelectedMonth(v); setDatePreset('month'); }}>
              <SelectTrigger className="w-[140px] sm:w-[180px] text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Review Request Button */}
            <Button 
              variant="outline" 
              onClick={() => setReviewModalOpen(true)}
              className="gap-2"
              size="sm"
            >
              <AlertCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Pedir revisão</span>
            </Button>
          </div>
        </div>
      </div>
      
      {/* Painel de Próximas Ações (topo, destaque) */}
      <div className="flex-shrink-0 mt-4">
        <PendingActionsPanel />
      </div>

      {/* Summary Cards */}
      <div className="flex-shrink-0 mt-4 sm:mt-6">
        <MeetingSummaryCards 
          summary={summary} 
          isLoading={isLoading}
          bu={squad}
          segmentTotals={segmentTotals}
        />
      </div>
      
      {/* R2 Conversion Card */}
      <div className="flex-shrink-0 mt-4">
        <SdrR2ConversionCard
          aprovados={mySdrR2Metrics.aprovados}
          vendas={mySdrR2Metrics.vendas}
          isLoading={r2MetricsLoading}
        />
      </div>
      
      {/* Call Metrics Cards */}
      <div className="flex-shrink-0 mt-4">
        <CallMetricsCards
          totalCalls={callMetrics?.totalCalls || 0}
          answered={callMetrics?.answered || 0}
          unanswered={callMetrics?.unanswered || 0}
          avgDurationSeconds={callMetrics?.avgDurationSeconds || 0}
          isLoading={callsLoading}
        />
      </div>
      
      {/* Filters */}
      <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg mt-4 sm:mt-6 flex-shrink-0">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <Filter className="h-4 w-4" />
          <span className="hidden sm:inline">Filtros:</span>
        </div>
        
        {/* Date Preset Shortcuts */}
        <div className="flex items-center gap-1">
          <Button 
            variant={datePreset === 'today' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => handlePresetClick('today')}
            className="text-xs px-2 sm:px-3"
          >
            Hoje
          </Button>
          <Button 
            variant={datePreset === 'week' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => handlePresetClick('week')}
            className="text-xs px-2 sm:px-3"
          >
            Semana
          </Button>
          <Button 
            variant={datePreset === 'month' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => handlePresetClick('month')}
            className="text-xs px-2 sm:px-3"
          >
            Mês
          </Button>
        </div>

        {/* Custom Date Pickers */}
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "w-[130px] justify-start text-left font-normal",
                  !customStartDate && "text-muted-foreground"
                )}
              >
                <Calendar className="mr-2 h-4 w-4" />
                {customStartDate ? format(customStartDate, "dd/MM/yyyy") : "Início"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={customStartDate}
                onSelect={handleCustomStartDate}
                initialFocus
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "w-[130px] justify-start text-left font-normal",
                  !customEndDate && "text-muted-foreground"
                )}
              >
                <Calendar className="mr-2 h-4 w-4" />
                {customEndDate ? format(customEndDate, "dd/MM/yyyy") : "Fim"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={customEndDate}
                onSelect={handleCustomEndDate}
                initialFocus
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>

          {(customStartDate || customEndDate) && (
            <Button variant="ghost" size="sm" onClick={clearCustomDates} className="h-8 w-8 p-0">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        
        {/* Status Filter */}
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Status</SelectItem>
            {uniqueStatuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        {/* Origin Filter - only user's origins */}
        <Select value={originFilter} onValueChange={setOriginFilter}>
          <SelectTrigger className="w-[160px] h-9">
            <SelectValue placeholder="Origem" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas Origens</SelectItem>
            {userOrigins.map((origin) => (
              <SelectItem key={origin.id} value={origin.id}>
                {origin.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Export Button */}
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleExportCSV}
          className="ml-auto"
        >
          <Download className="h-4 w-4 mr-2" />
          Exportar
        </Button>
      </div>
      
      {/* Meetings Table with internal scroll (no celular a página inteira rola, senão a lista fica com altura zero) */}
      <div className="md:flex-1 md:min-h-0 mt-6 md:overflow-hidden">
        <MeetingsTable 
          meetings={filteredMeetings} 
          isLoading={isLoading}
          onSelectMeeting={(m) => setSelectedMeeting(m as MeetingV2)}
        />
      </div>
      
      {/* Details Drawer with Actions */}
      {selectedMeeting && (
        <SdrMeetingActionsDrawer 
          meeting={selectedMeeting}
          onClose={() => setSelectedMeeting(null)}
          onRefresh={refetch}
        />
      )}
      
      {/* Review Request Modal */}
      <ReviewRequestModal 
        open={reviewModalOpen} 
        onOpenChange={setReviewModalOpen}
        defaultPeriod={selectedMonth}
      />
      
    </div>
  );
}
