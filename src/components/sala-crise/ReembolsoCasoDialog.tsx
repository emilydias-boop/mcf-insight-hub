import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Link2, Undo2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { STATUS_REEMBOLSO_SC, brlSC, dtDia } from '@/lib/salaCrise';
import { getRefundWindow } from '@/lib/refundWindow';
import { useReembolsoCandidatosSC, useReembolsoTitulosSC, useSolicitarReembolsoSC, useVincularReembolsoSC, type TituloReembolsoSC } from '@/hooks/useSalaCriseReembolso';

export interface CasoParaReembolso { id: string; protocolo: string; cliente: string; cpf?: string; telefone?: string; email?: string; eh_mod?: boolean }
const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const STATUS_TITULO: Record<string, string> = { aberto: 'Em aberto', quitado: 'Quitado', reembolsado: 'Reembolsado', cancelado: 'Cancelado' };

function Cabecalho({ icone: I, eyebrow, titulo, children }: { icone: typeof Undo2; eyebrow: string; titulo: string; children: React.ReactNode }) {
  return (
    <DialogHeader>
      <div className="flex items-start gap-3">
        <span className="mcf-icone inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))]"><I className="h-5 w-5" aria-hidden /></span>
        <div className="min-w-0 space-y-1 text-left">
          <p className="mcf-eyebrow text-xs font-bold uppercase tracking-widest text-[hsl(var(--warning))]">{eyebrow}</p>
          <DialogTitle className="text-lg leading-snug">{titulo}</DialogTitle>
          <DialogDescription>{children}</DialogDescription>
        </div>
      </div>
    </DialogHeader>
  );
}

function DadosCliente({ c }: { c: CasoParaReembolso }) {
  return (
    <div className="rounded-lg border bg-muted/40 p-3 text-sm break-words">
      <span className="font-medium">{c.cliente}</span>
      {c.cpf ? ` · CPF ${c.cpf}` : ''}{c.telefone ? ` · ${c.telefone}` : ''}{c.email ? <> · <span className="break-all">{c.email}</span></> : ''}
    </div>
  );
}

/** Mesmo formulário do Financeiro (título, valor, datas e motivo), já com o cliente do caso. A gravação e as permissões ficam no banco. */
export function SolicitarReembolsoDialog({ caso, open, onOpenChange }: { caso: CasoParaReembolso; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [busca, setBusca] = useState(''); const [buscaAplicada, setBuscaAplicada] = useState('');
  const titulos = useReembolsoTitulosSC(caso.id, buscaAplicada, open);
  const [tit, setTit] = useState<TituloReembolsoSC | null>(null);
  const [valor, setValor] = useState(''); const [pedido, setPedido] = useState(hojeSP()); const [prevista, setPrevista] = useState(''); const [motivo, setMotivo] = useState('');
  const solicitar = useSolicitarReembolsoSC(caso.id);
  useEffect(() => { if (open) { setTit(null); setValor(''); setPedido(hojeSP()); setPrevista(''); setMotivo(`Reclamação ${caso.protocolo} da Sala de crise`); setBusca(''); setBuscaAplicada(''); } }, [open, caso.protocolo]);
  useEffect(() => { const t = setTimeout(() => setBuscaAplicada(busca.trim().length >= 3 ? busca.trim() : ''), 400); return () => clearTimeout(t); }, [busca]);
  const escolher = (t: TituloReembolsoSC) => { setTit(t); setValor(Number(t.valor_total || 0).toFixed(2)); };
  const v = Number(valor); const ok = !!tit && Number.isFinite(v) && v > 0 && !!pedido;
  const janela = tit ? getRefundWindow(tit.sale_date, tit.payment_method, pedido) : null;
  const enviar = () => tit && solicitar.mutate({ titulo_id: tit.id, valor: v, motivo: motivo.trim(), data_pedido: pedido, data_prevista_pagamento: prevista || null }, {
    onSuccess: () => { toast.success('Pedido enviado. Aguardando aprovação do Financeiro.'); onOpenChange(false); },
    onError: (e: Error) => toast.error(e.message),
  });
  const lista = titulos.data ?? [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="t-ambar max-h-[90vh] max-w-2xl overflow-y-auto">
        <Cabecalho icone={Undo2} eyebrow={`Sala de crise · ${caso.protocolo}`} titulo="Solicitar reembolso">
          O pedido entra em Financeiro → A Receber → Reembolsos como "Aguardando aprovação". O Financeiro aprova ou recusa; depois de aprovado e pago, esta reclamação é encerrada sozinha.
        </Cabecalho>
        <div className="space-y-4">
          <DadosCliente c={caso} />
          <div className="space-y-2">
            <Label>Título do cliente no A Receber</Label>
            {caso.eh_mod && <Input placeholder="Moderação: buscar outro título por nome, e-mail ou CPF" value={busca} onChange={(e) => setBusca(e.target.value)} />}
            {titulos.isLoading ? <Skeleton className="h-20" /> : titulos.error ? <p className="text-sm text-destructive">{(titulos.error as Error).message}</p>
              : lista.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum título encontrado para o CPF, e-mail ou telefone deste caso.{caso.eh_mod ? ' Use a busca acima.' : ' Peça à moderação para localizar o título ou ao Financeiro para lançar o reembolso.'}</p>
              : <ul className="max-h-56 space-y-2 overflow-y-auto">{lista.map((t) => (
                <li key={t.id}>
                  <button type="button" disabled={t.reembolso_ativo} onClick={() => escolher(t)} aria-pressed={tit?.id === t.id}
                    className={`w-full rounded-lg border p-3 text-left text-sm disabled:opacity-60 ${tit?.id === t.id ? 'border-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)]' : 'hover:bg-muted'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="break-words font-medium">{t.product_code ?? t.product_name} · {brlSC(t.valor_total)}</span>
                      <span className="flex flex-wrap gap-1">
                        <Badge variant="outline">{STATUS_TITULO[t.status] ?? t.status}</Badge>
                        {!t.do_cliente && <Badge variant="outline">Outro cadastro</Badge>}
                        {t.reembolso_ativo && <Badge variant="outline" className="border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))]">Já tem reembolso</Badge>}
                      </span>
                    </div>
                    <div className="break-words text-muted-foreground">{t.customer_name}{t.customer_email ? ` · ${t.customer_email}` : ''} · venda {t.sale_date ? dtDia(t.sale_date) : 'sem data'}</div>
                  </button>
                </li>))}</ul>}
          </div>
          {tit && janela && <p className={`rounded-lg border p-3 text-sm ${janela.allowed === false ? 'border-destructive/40 text-destructive' : 'text-muted-foreground'}`}>
            Prazo de reembolso: {janela.methodLabel}, {janela.limitDays} dias a partir da venda.{' '}
            {janela.allowed === null ? 'Sem data de venda no título, não dá para calcular.' : janela.allowed ? `Faltam ${janela.daysLeft} dias.` : `Expirado há ${Math.abs(janela.daysLeft ?? 0)} dias — o estorno pode ser recusado.`}
          </p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="sc-re-valor">Valor do reembolso</Label><Input id="sc-re-valor" type="number" step="0.01" min="0" value={valor} onChange={(e) => setValor(e.target.value)} /></div>
            <div><Label htmlFor="sc-re-pedido">Data do pedido</Label><Input id="sc-re-pedido" type="date" value={pedido} onChange={(e) => setPedido(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label htmlFor="sc-re-prev">Data prevista para pagamento</Label><Input id="sc-re-prev" type="date" value={prevista} onChange={(e) => setPrevista(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label htmlFor="sc-re-motivo">Motivo</Label><Textarea id="sc-re-motivo" rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>
          </div>
          <p className="text-sm text-muted-foreground">Este pedido só registra a solicitação: nada muda no título nem nas parcelas do cliente até o Financeiro aprovar. O valor e a data prevista podem ser ajustados na aprovação.</p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!ok || solicitar.isPending} onClick={enviar}>{solicitar.isPending ? 'Enviando…' : 'Enviar pedido ao Financeiro'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Liga ao caso um reembolso que o Financeiro já tinha lançado para o mesmo cliente. */
export function VincularReembolsoDialog({ caso, open, onOpenChange }: { caso: CasoParaReembolso; open: boolean; onOpenChange: (v: boolean) => void }) {
  const cand = useReembolsoCandidatosSC(caso.id, open);
  const vincular = useVincularReembolsoSC(caso.id);
  const lista = cand.data ?? [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="t-ambar max-h-[90vh] max-w-xl overflow-y-auto">
        <Cabecalho icone={Link2} eyebrow={`Sala de crise · ${caso.protocolo}`} titulo="Vincular reembolso existente">
          Reembolsos do mesmo cliente (CPF, e-mail ou telefone) que ainda não estão ligados a nenhuma reclamação.
        </Cabecalho>
        <DadosCliente c={caso} />
        {cand.isLoading ? <Skeleton className="h-20" /> : cand.error ? <p className="text-sm text-destructive">{(cand.error as Error).message}</p>
          : lista.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum reembolso deste cliente disponível para vincular.</p>
          : <ul className="space-y-2">{lista.map((r) => (
            <li key={r.id} className="rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-words font-medium">{r.product_code ?? r.product_name} · {brlSC(r.valor)}</span>
                <Badge variant="outline">{STATUS_REEMBOLSO_SC[r.status]}</Badge>
              </div>
              <div className="break-words text-muted-foreground">{r.customer_name} · pedido em {dtDia(r.data_pedido)}{r.data_pagamento ? ` · pago em ${dtDia(r.data_pagamento)}` : r.data_prevista_pagamento ? ` · previsto para ${dtDia(r.data_prevista_pagamento)}` : ''}</div>
              {r.motivo && <div className="break-words text-muted-foreground">{r.motivo}</div>}
              {r.status === 'pago' && <p className="mt-1 text-[hsl(var(--warning))]">Já está pago: ao vincular, a reclamação é encerrada na hora.</p>}
              <div className="mt-2 flex justify-end">
                <Button size="sm" disabled={vincular.isPending} onClick={() => vincular.mutate(r.id, {
                  onSuccess: () => { toast.success('Reembolso vinculado ao caso'); onOpenChange(false); }, onError: (e: Error) => toast.error(e.message),
                })}>Vincular</Button>
              </div>
            </li>))}</ul>}
      </DialogContent>
    </Dialog>
  );
}
