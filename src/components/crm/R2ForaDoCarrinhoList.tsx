import { RefundedBadge } from '@/components/crm/RefundedBadge';
import { useAttendeesRefundedAt } from '@/hooks/useAttendeesRefundedAt';
import { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ShoppingCart, Phone, User, Bell, Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { R2ForaDoCarrinhoAttendee } from '@/hooks/useR2ForaDoCarrinhoData';
import { useR2LeadsChannelMap, R2LeadInput } from '@/hooks/useR2LeadsChannelMap';
import { R2LeadBadges } from './R2LeadBadges';

interface R2ForaDoCarrinhoListProps {
  attendees: R2ForaDoCarrinhoAttendee[];
  isLoading?: boolean;
  /** Início da safra (Qui 00:00). Usado para marcar "Sem. Anterior" nos itens. */
  weekStart?: Date;
}

const STATUS_FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'Reembolso', label: 'Reembolso' },
  { value: 'Desistente', label: 'Desistente' },
  { value: 'Reprovado', label: 'Reprovado' },
  { value: 'Próxima Semana', label: 'Próxima Semana' },
  { value: 'Cancelado', label: 'Cancelado' },
];

export function R2ForaDoCarrinhoList({ attendees, isLoading, weekStart }: R2ForaDoCarrinhoListProps) {
  const [statusFilter, setStatusFilter] = useState('all');
  const safraStartTs = weekStart
    ? (() => { const d = new Date(weekStart); d.setHours(0,0,0,0); return d.getTime(); })()
    : null;
  const isFromPreviousWeek = (att: R2ForaDoCarrinhoAttendee) => {
    if (safraStartTs === null) return false;
    if (!att.contract_paid_at) return false;
    return new Date(att.contract_paid_at).getTime() < safraStartTs;
  };

  const filteredAttendees = statusFilter === 'all' 
    ? attendees 
    : attendees.filter(a => a.r2_status_name === statusFilter);

  const channelInputs: R2LeadInput[] = useMemo(() => filteredAttendees.map((a) => ({
    key: a.id,
    email: null,
    phone: a.attendee_phone || a.contact_phone,
    dealId: null,
    scheduledAt: a.scheduled_at,
  })), [filteredAttendees]);
  const channelMap = useR2LeadsChannelMap(channelInputs);
  const refundedMap = useAttendeesRefundedAt(attendees.map(a => a.id));

  if (isLoading) {
    return <div className="flex justify-center py-8">Carregando...</div>;
  }

  if (attendees.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <ShoppingCart className="h-12 w-12 mb-4 opacity-50" />
        <p>Nenhum lead fora do carrinho na semana</p>
      </div>
    );
  }

  // Count by status
  const statusCounts = attendees.reduce((acc, att) => {
    acc[att.r2_status_name] = (acc[att.r2_status_name] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-4">
      {/* Status Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {STATUS_FILTERS.map((filter) => {
          const count = filter.value === 'all' 
            ? attendees.length 
            : statusCounts[filter.value] || 0;

          if (filter.value !== 'all' && count === 0) return null;

          return (
            <Button
              key={filter.value}
              variant={statusFilter === filter.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(filter.value)}
              className="flex items-center gap-1"
            >
              {filter.label}
              <span className="text-xs bg-background/20 px-1.5 py-0.5 rounded-full">
                {count}
              </span>
            </Button>
          );
        })}
      </div>

      <div className="border rounded-lg">
        <Table cartoes>
          <TableHeader>
            <TableRow>
              <TableHead>Data R2</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Closer</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAttendees.map((att) => (
              <TableRow 
                key={att.id}
                className={att.r2_status_name === 'Próxima Semana' ? 'bg-orange-50 dark:bg-orange-950/20' : ''}
              >
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {format(new Date(att.scheduled_at), 'dd/MM/yyyy', { locale: ptBR })}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(att.scheduled_at), 'HH:mm', { locale: ptBR })}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">
                      {att.attendee_name || att.deal_name || 'Sem nome'}
                    </span>
                    <RefundedBadge date={refundedMap.get(att.id)} />
                    {isFromPreviousWeek(att) && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0 h-4 bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-700"
                        title={`Contrato pago em ${format(new Date(att.contract_paid_at!), 'dd/MM')} (semana anterior)`}
                      >
                        Sem. Anterior
                      </Badge>
                    )}
                    <R2LeadBadges
                      channel={channelMap.get(att.id)?.channel}
                      r1CloserName={null}
                      isContractPaid={!!att.contract_paid_at}
                      scheduledAt={att.scheduled_at}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2 font-mono text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    {att.attendee_phone || att.contact_phone || '-'}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge 
                      style={{ 
                        backgroundColor: att.r2_status_color,
                        color: 'white'
                      }}
                      className={att.r2_status_name === 'Próxima Semana' ? 'animate-pulse' : ''}
                    >
                      {att.r2_status_name === 'Próxima Semana' && (
                        <Bell className="h-3 w-3 mr-1" />
                      )}
                      {att.r2_status_name}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground max-w-[200px] truncate block">
                    {att.motivo || '-'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {att.closer_color && (
                      <div 
                        className="w-3 h-3 rounded-full flex-shrink-0" 
                        style={{ backgroundColor: att.closer_color }}
                      />
                    )}
                    <span className="truncate">{att.closer_name || '-'}</span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {filteredAttendees.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          Nenhum lead encontrado com esse filtro
        </div>
      )}
    </div>
  );
}
