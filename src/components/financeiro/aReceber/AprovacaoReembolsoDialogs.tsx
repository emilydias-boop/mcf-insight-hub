import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAprovarReembolso, useRecusarReembolso, type ArReembolsoWithTitulo } from '@/hooks/useArReembolsos';
import { getRefundWindow } from '@/lib/refundWindow';
import { ticketNumber } from '@/lib/arTicketNumber';

const brl = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
const dia = (s?: string | null) => (s ? String(s).slice(0, 10).split('-').reverse().join('/') : '—');

interface Props { reembolso: ArReembolsoWithTitulo | null; protocolo?: string; onClose: () => void }

/** Aprovação de um pedido vindo da Sala de crise: mesmo formulário do reembolso, já preenchido. A baixa do título só acontece aqui, no banco. */
export function AprovarReembolsoDialog({ reembolso: r, protocolo, onClose }: Props) {
  const [valor, setValor] = useState(''); const [prevista, setPrevista] = useState('');
  const aprovar = useAprovarReembolso();
  useEffect(() => { if (r) { setValor(Number(r.valor || 0).toFixed(2)); setPrevista(r.data_prevista_pagamento?.slice(0, 10) || ''); } }, [r]);
  const v = Number(valor); const ok = Number.isFinite(v) && v > 0;
  const w = r ? getRefundWindow(r.titulo?.sale_date, r.titulo?.payment_method, r.data_pedido) : null;
  return (
    <Dialog open={!!r} onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Aprovar pedido de reembolso</DialogTitle>
          <DialogDescription>
            Título {r?.titulo?.id ? ticketNumber(r.titulo.id) : ''} — <b>{r?.titulo?.customer_name}</b>{r?.titulo?.product_code ? ` · ${r.titulo.product_code}` : ''}
            {protocolo ? ` · Sala de crise ${protocolo}` : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {w && <p className={`rounded-md border p-3 text-xs ${w.allowed === false ? 'border-rose-500/40 bg-rose-500/10' : w.allowed ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-border bg-muted/40'}`}>
            Prazo de reembolso: {w.methodLabel}, {w.limitDays} dias a partir da venda ({dia(r?.titulo?.sale_date)}).{' '}
            {w.allowed === null ? 'Sem data de venda no título.' : w.allowed ? `Dentro do prazo (${w.daysLeft}d restantes no pedido).` : `Expirado há ${Math.abs(w.daysLeft ?? 0)}d no pedido — o estorno pelo gateway pode ser recusado.`}
          </p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><Label htmlFor="ap-valor">Valor do reembolso</Label><Input id="ap-valor" type="number" step="0.01" min="0" value={valor} onChange={(e) => setValor(e.target.value)} /></div>
            <div><Label htmlFor="ap-prev">Data prevista para pagamento</Label><Input id="ap-prev" type="date" value={prevista} onChange={(e) => setPrevista(e.target.value)} /></div>
          </div>
          <div className="rounded-md border bg-muted/40 p-3 text-xs space-y-1">
            <div><b>Pedido em:</b> {dia(r?.data_pedido)} · <b>Valor pedido:</b> {brl(Number(r?.valor || 0))}</div>
            <div className="break-words"><b>Motivo:</b> {r?.motivo || '—'}</div>
          </div>
          <p className="text-xs text-muted-foreground">
            Ao aprovar, os pagamentos já lançados deste título são estornados, as parcelas em aberto saem da cobrança, o título passa a constar como <b>Reembolsado</b> e o reembolso fica <b>A pagar</b>. Depois, use "Marcar pago" quando o valor for devolvido.
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Voltar</Button>
          <Button className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={!ok || aprovar.isPending}
            onClick={() => r && aprovar.mutate({ id: r.id, valor: v, data_prevista_pagamento: prevista || null }, {
              onSuccess: () => { toast.success('Pedido aprovado. Título baixado e reembolso "A pagar".'); onClose(); },
              onError: (e: Error) => toast.error(e.message || 'Erro ao aprovar o pedido.'),
            })}>
            {aprovar.isPending ? 'Aprovando…' : 'Aprovar e lançar reembolso'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Recusa de um pedido: exige motivo; o pedido vai para cancelado e a reclamação continua aberta. Nada muda no título. */
export function RecusarReembolsoDialog({ reembolso: r, protocolo, onClose }: Props) {
  const [motivo, setMotivo] = useState('');
  const recusar = useRecusarReembolso();
  useEffect(() => { if (r) setMotivo(''); }, [r]);
  const ok = motivo.trim().length >= 5;
  return (
    <Dialog open={!!r} onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><XCircle className="h-4 w-4 text-destructive" />Recusar pedido de reembolso</DialogTitle>
          <DialogDescription>
            <b>{r?.titulo?.customer_name}</b> · {brl(Number(r?.valor || 0))}{protocolo ? ` · Sala de crise ${protocolo}` : ''}. O título não é alterado e a reclamação continua aberta para o responsável tratar.
          </DialogDescription>
        </DialogHeader>
        <div>
          <Label htmlFor="rec-motivo">Motivo da recusa (obrigatório)</Label>
          <Textarea id="rec-motivo" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Explique por que o reembolso não será feito. O responsável pela reclamação verá este texto." />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Voltar</Button>
          <Button variant="destructive" disabled={!ok || recusar.isPending}
            onClick={() => r && recusar.mutate({ id: r.id, motivo: motivo.trim() }, {
              onSuccess: () => { toast.success('Pedido recusado. A reclamação segue aberta.'); onClose(); },
              onError: (e: Error) => toast.error(e.message || 'Erro ao recusar o pedido.'),
            })}>
            {recusar.isPending ? 'Recusando…' : 'Recusar pedido'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
