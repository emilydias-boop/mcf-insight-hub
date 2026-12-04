import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmPaymentDateDialog } from '@/components/consorcio/ConfirmPaymentDateDialog';
import { dadosConfirmacaoManual } from '@/lib/consorcioPagamentoGrade';
import { formatCurrency } from '@/lib/consorcioCalculos';

const dataBR = (d?: string | null) => (d ? format(new Date(`${d}T00:00:00`), 'dd/MM/yyyy') : '—');

/** Shows the installments covered by a grouped Newcon boleto and lets staff settle all of them at once (manual, with confirmation). */
export function BoletoAgrupadoDialog({ boletoId, onOpenChange }: { boletoId: string | null; onOpenChange: (open: boolean) => void }) {
  const qc = useQueryClient();
  const [pedirData, setPedirData] = useState(false);

  const q = useQuery({
    queryKey: ['consorcio-boleto-agrupado', boletoId],
    enabled: !!boletoId,
    queryFn: async () => {
      if (!boletoId) throw new Error('Boleto não selecionado');
      const { data: boleto, error } = await supabase.from('consorcio_boletos')
        .select('id, valor_extraido, vencimento_extraido, storage_path, pagador_nome, qtd_itens').eq('id', boletoId).single();
      if (error) throw error;
      const { data: itens, error: e2 } = await supabase.from('consorcio_boleto_itens')
        .select('id, valor, installment_id, card_id, consortium_installments(numero_parcela, valor_parcela, status, tipo, data_vencimento), consortium_cards(grupo, cota)')
        .eq('boleto_id', boletoId);
      if (e2) throw e2;
      return { boleto, itens: (itens || []) as any[] };
    },
  });

  const baixa = useMutation({
    mutationFn: async (dataPagamento: string) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Faça login para confirmar o pagamento');
      const ids = (q.data?.itens || []).filter(it => it.consortium_installments?.status !== 'pago').map(it => it.installment_id).filter(Boolean);
      if (!ids.length) throw new Error('Todas as parcelas já estão pagas');
      const { data: atualizadas, error } = await supabase.from('consortium_installments')
        .update(dadosConfirmacaoManual(dataPagamento, session.user.id, new Date().toISOString()))
        .in('id', ids).neq('status', 'pago').select('id');
      if (error) throw error;
      return (atualizadas ?? []).map(p => p.id);
    },
    onSuccess: ids => {
      toast.success(`${ids.length} parcela(s) marcada(s) como paga(s)`);
      setPedirData(false);
      ['consorcio-boleto-agrupado', 'consorcio-parcelas-cota', 'consorcio-resumo-cotas', 'consorcio-pagamentos-all', 'consortium-card-details', 'consortium-summary']
        .forEach(k => qc.invalidateQueries({ queryKey: [k] }));
    },
    onError: (e: any) => toast.error(e.message || 'Erro ao dar baixa'),
  });

  const abrirPdf = async () => {
    const path = q.data?.boleto?.storage_path;
    if (!path) return;
    const janela = window.open('about:blank', '_blank');
    if (janela) janela.opener = null;
    const { data } = await supabase.storage.from('consorcio-boletos').createSignedUrl(path, 60);
    if (data?.signedUrl && janela) janela.location.replace(data.signedUrl);
    else { janela?.close(); toast.error('Não foi possível abrir o PDF'); }
  };

  const itens = q.data?.itens || [];
  const pendentes = itens.filter(it => it.consortium_installments?.status !== 'pago').length;

  return (
    <>
      <Dialog open={!!boletoId} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Boleto agrupado ({itens.length || q.data?.boleto?.qtd_itens || 0} cotas)</DialogTitle>
            <DialogDescription>
              {q.data?.boleto?.pagador_nome ? `${q.data.boleto.pagador_nome} · ` : ''}Vencimento {dataBR(q.data?.boleto?.vencimento_extraido)} · Total {formatCurrency(Number(q.data?.boleto?.valor_extraido || 0))}
            </DialogDescription>
          </DialogHeader>
          {q.isLoading ? <Skeleton className="h-32" /> : (
            <div className="max-h-72 space-y-1 overflow-auto">
              {itens.map(it => (
                <div key={it.id} className="flex items-center justify-between gap-2 rounded border px-3 py-2 text-sm">
                  <span>{it.consortium_cards?.grupo}/{it.consortium_cards?.cota} · parcela {it.consortium_installments?.numero_parcela}</span>
                  <span className="flex items-center gap-2">
                    {formatCurrency(Number(it.valor ?? it.consortium_installments?.valor_parcela ?? 0))}
                    {it.consortium_installments?.status === 'pago' && <Badge variant="secondary">Paga</Badge>}
                  </span>
                </div>
              ))}
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            {q.data?.boleto?.storage_path && <Button variant="outline" onClick={abrirPdf}><FileText className="mr-2 h-4 w-4" />Abrir PDF</Button>}
            <Button disabled={!pendentes || baixa.isPending} onClick={() => setPedirData(true)}>Dar baixa em todas as parcelas</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmPaymentDateDialog
        parcelas={itens.filter(it => it.consortium_installments?.status !== 'pago').map(it => ({ id: it.installment_id, card_id: it.card_id, tipo: it.consortium_installments?.tipo, data_vencimento: it.consortium_installments?.data_vencimento }))}
        open={pedirData}
        onOpenChange={setPedirData}
        dataVencimento={q.data?.boleto?.vencimento_extraido}
        cliente={`${pendentes} parcela(s) do boleto agrupado`}
        isSaving={baixa.isPending}
        onConfirm={d => baixa.mutateAsync(d)}
      />
    </>
  );
}
