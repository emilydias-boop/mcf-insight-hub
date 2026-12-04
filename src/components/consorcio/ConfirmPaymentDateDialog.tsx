import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarIcon, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { parseDateWithoutTimezone, formatDateForDB } from '@/lib/dateHelpers';
import { NegociacaoCobrancaCampos } from './NegociacaoCobrancaCampos';
import { novaNegociacao, validarNegociacao, parcelasVencidasNegociacao, dataInicialPagamento, dataPagamentoValida, hojeSaoPaulo, type ParcelaNegociacao } from '@/lib/consorcioNegociacao';
import { useRegistrarNegociacaoConsorcio } from '@/hooks/useRegistrarNegociacaoConsorcio';

interface ConfirmPaymentDateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Reference info to help the user pick the right date */
  numeroParcela?: number;
  dataVencimento?: string | null;
  cliente?: string | null;
  isSaving?: boolean;
  /** Called with the date the user confirmed (YYYY-MM-DD) */
  onConfirm: (dataPagamento: string) => Promise<void | string[]> | void;
  parcelas?: ParcelaNegociacao[];
}

/**
 * Diálogo obrigatório antes de marcar uma parcela como paga.
 * Pede explicitamente a data em que o pagamento ocorreu — evita carregar
 * `data_pagamento = hoje` por engano e inflar a previsão de comissões.
 */
export function ConfirmPaymentDateDialog({
  open,
  onOpenChange,
  numeroParcela,
  dataVencimento,
  cliente,
  isSaving,
  onConfirm,
  parcelas = [],
}: ConfirmPaymentDateDialogProps) {
  const [dataPagamento, setDataPagamento] = useState<Date | undefined>(undefined);
  const vencidas = parcelasVencidasNegociacao(parcelas);
  const [negociacao, setNegociacao] = useState(() => novaNegociacao(0));
  const [registrando, setRegistrando] = useState(false);
  const registrar = useRegistrarNegociacaoConsorcio();
  const validacao = validarNegociacao(negociacao);
  const salvando = isSaving || registrando;
  const hoje = hojeSaoPaulo();
  const dataValida = dataPagamentoValida(dataPagamento ? formatDateForDB(dataPagamento) : '', hoje);
  useEffect(() => { if (open) setNegociacao(novaNegociacao(vencidas.length)); }, [open, vencidas.length]);

  useEffect(() => {
    if (open) {
      // Cliente vencida exige a data real; demais casos preservam o padrão.
      const inicial = dataInicialPagamento(parcelas, dataVencimento || formatDateForDB(new Date()), hoje);
      setDataPagamento(inicial ? parseDateWithoutTimezone(inicial) : undefined);
    }
  }, [open, dataVencimento, vencidas.length, hoje]);

  const handleConfirm = async () => {
    if (!dataPagamento || !dataValida || salvando || (vencidas.length > 0 && !validacao.success)) return;
    setRegistrando(true);
    try {
      const ids = await onConfirm(formatDateForDB(dataPagamento));
      if (vencidas.length && validacao.success) await registrar(Array.isArray(ids) ? vencidas.filter(p => ids.includes(p.id)) : vencidas, validacao.data);
    } catch { /* A baixa mantém seu tratamento de erro; não registrar se falhou. */ }
    finally { setRegistrando(false); }
  };

  const isFuture = dataPagamento ? formatDateForDB(dataPagamento) > hoje : false;
  const venc = dataVencimento ? parseDateWithoutTimezone(dataVencimento) : null;
  const diasDelta =
    dataPagamento && venc
      ? Math.round((dataPagamento.getTime() - venc.getTime()) / 86400000)
      : null;
  const muitoLonge = diasDelta !== null && Math.abs(diasDelta) > 60;

  return (
    <Dialog open={open} onOpenChange={o => { if (!salvando) onOpenChange(o); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Confirmar data do pagamento</DialogTitle>
          <DialogDescription>
            Informe a data <strong>real</strong> em que esta parcela foi paga. Este
            valor é usado para calcular a previsão semanal e mensal de comissões.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {(cliente || numeroParcela || dataVencimento) && (
            <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-1">
              {cliente && (
                <div>
                  <span className="text-muted-foreground">Cliente: </span>
                  <span className="font-medium">{cliente}</span>
                </div>
              )}
              {numeroParcela !== undefined && (
                <div>
                  <span className="text-muted-foreground">Parcela: </span>
                  <span className="font-medium">#{numeroParcela}</span>
                </div>
              )}
              {dataVencimento && (
                <div>
                  <span className="text-muted-foreground">Vencimento: </span>
                  <span className="font-medium">
                    {format(parseDateWithoutTimezone(dataVencimento), 'dd/MM/yyyy')}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="confirmar-data-pagamento">Data do pagamento</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  id="confirmar-data-pagamento"
                  aria-label="Data do pagamento"
                  aria-required={vencidas.length > 0}
                  aria-describedby={vencidas.length > 0 && !dataPagamento ? 'data-pagamento-obrigatoria' : undefined}
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !dataPagamento && 'text-muted-foreground',
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataPagamento ? format(dataPagamento, 'dd/MM/yyyy') : vencidas.length > 0 ? 'Informe a data em que o cliente pagou' : 'Selecione'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dataPagamento}
                  onSelect={setDataPagamento}
                  locale={ptBR}
                  disabled={(d) => formatDateForDB(d) > hoje}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {vencidas.length > 0 && !dataPagamento && <p id="data-pagamento-obrigatoria" role="status" className="text-xs text-destructive">Informe a data em que o cliente pagou para confirmar o pagamento.</p>}
          </div>

          {isFuture && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>A data do pagamento não pode ser no futuro.</span>
            </div>
          )}

          {!isFuture && muitoLonge && (
            <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-2 text-xs text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>
                Atenção: a data informada está a {Math.abs(diasDelta ?? 0)} dias do
                vencimento. Confirme se está correta antes de salvar.
              </span>
            </div>
          )}
          {vencidas.length > 0 && <NegociacaoCobrancaCampos value={negociacao} onChange={setNegociacao} disabled={salvando} />}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={salvando || !dataValida || (vencidas.length > 0 && !validacao.success)}
          >
            {salvando ? 'Salvando...' : 'Confirmar pagamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
