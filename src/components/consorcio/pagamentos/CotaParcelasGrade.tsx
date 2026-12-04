import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, CheckCheck, Copy, Barcode, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmPaymentDateDialog } from '@/components/consorcio/ConfirmPaymentDateDialog';
import { usePayInstallment } from '@/hooks/useConsorcio';
import { useConsorcioParcelasBloco, type ResumoCota } from '@/hooks/useConsorcioCotasPagamentos';
import { inicioBlocoParcelas, numerosBlocoParcelas, situacaoParcelaGrade, marcaConfirmacao, valorBoletoDiferente, copiarCodigoBoleto, type ParcelaGrade } from '@/lib/consorcioPagamentoGrade';
import { formatCurrency } from '@/lib/consorcioCalculos';
import { cn } from '@/lib/utils';
import { BoletoAgrupadoDialog } from './BoletoAgrupadoDialog';

const situacoes = {
  paga: 'Paga', vencida: 'Vencida', a_vencer: 'A vencer', prevista: 'Prevista', nao_gerada: 'Não gerada',
};
const dataFormatada = (data: string) => format(new Date(`${data}T00:00:00`), 'dd/MM/yyyy');

export function CotaParcelasGrade({ cota }: { cota: ResumoCota }) {
  const prazo = cota.prazo || 0;
  const [inicio, setInicio] = useState(() => inicioBlocoParcelas(cota.bloco_atual, prazo));
  const [confirmar, setConfirmar] = useState<ParcelaGrade | null>(null);
  const [copiaManual, setCopiaManual] = useState<{ numero: number; texto: string; label: string } | null>(null);
  const [abrindoPdf, setAbrindoPdf] = useState<string | null>(null);
  const [agrupado, setAgrupado] = useState<string | null>(null);
  const numeros = numerosBlocoParcelas(inicio, prazo);
  const fim = Math.min(inicio + 11, prazo);
  const parcelas = useConsorcioParcelasBloco(cota.card_id, inicio, fim);
  const pagamento = usePayInstallment();
  const porNumero = new Map((parcelas.data || []).map(p => [p.numero_parcela, p]));
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  const copiar = async (numero: number, texto: string, label: string) => {
    const sucesso = await copiarCodigoBoleto(texto, valor => navigator.clipboard.writeText(valor));
    if (sucesso) { setCopiaManual(null); toast.success('Linha copiada'); }
    else { setCopiaManual({ numero, texto, label }); toast.error('Não foi possível copiar automaticamente'); }
  };

  const abrirPdf = async (parcela: ParcelaGrade) => {
    if (!parcela.boleto_storage_path || !parcela.boleto_id) return;
    // Open inside the click to avoid popup blockers; never expose an opener.
    const janela = window.open('about:blank', '_blank');
    if (janela) janela.opener = null;
    setAbrindoPdf(parcela.boleto_id);
    try {
      const { data, error } = await supabase.storage.from('consorcio-boletos').createSignedUrl(parcela.boleto_storage_path, 60);
      if (error || !data?.signedUrl) throw new Error('PDF indisponível');
      if (janela) janela.location.replace(data.signedUrl);
      else toast.error('Não foi possível abrir a nova aba');
    } catch { janela?.close(); toast.error('Não foi possível abrir o PDF do boleto'); }
    finally { setAbrindoPdf(null); }
  };

  return (
    <div className="w-full max-w-[calc(100vw-5rem)] space-y-4 py-4 lg:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted-foreground">
          {cota.parcelas_geradas} de {prazo} parcelas geradas · {cota.mcf_aberto} MCF em aberto
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" title="Bloco anterior" aria-label="Bloco anterior" disabled={inicio <= 1 || parcelas.isFetching} onClick={() => setInicio(v => v - 12)}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="min-w-32 text-center text-sm">{prazo ? `${inicio}–${fim} de ${prazo}` : 'Prazo não informado'}</span>
          <Button variant="outline" size="icon" title="Bloco seguinte" aria-label="Bloco seguinte" disabled={fim >= prazo || parcelas.isFetching} onClick={() => setInicio(v => v + 12)}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
      {parcelas.isError ? (
        <div role="alert" className="flex items-center gap-3 text-sm text-destructive">Não foi possível consultar as parcelas.<Button variant="outline" size="sm" onClick={() => parcelas.refetch()}>Tentar novamente</Button></div>
      ) : (
        <TooltipProvider>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {numeros.map(numero => {
              if (parcelas.isLoading) return <Skeleton key={numero} className="h-40" />;
              const parcela = porNumero.get(numero);
              const situacao = situacaoParcelaGrade(parcela, hoje);
              const marca = parcela ? marcaConfirmacao(parcela) : null;
              return (
                <div key={numero} className={cn('flex min-h-40 min-w-0 flex-col overflow-hidden rounded-md border bg-background', situacao === 'vencida' && 'border-destructive/50', situacao === 'paga' && 'bg-accent/40')}>
                <Button variant="ghost" className="h-auto min-h-40 w-full flex-1 flex-col items-start justify-start gap-2 whitespace-normal rounded-none p-3 text-left font-normal tracking-normal" disabled={!parcela || pagamento.isPending} aria-disabled={situacao === 'paga'} onClick={() => { if (parcela && situacao !== 'paga') setConfirmar(parcela); }} aria-label={`Parcela ${numero}, ${situacoes[situacao]}`}>
                  <div className="flex w-full flex-wrap items-center justify-between gap-1"><span className="font-semibold">#{numero}</span>{parcela && <Badge variant={parcela.tipo === 'empresa' ? 'default' : 'secondary'}>{parcela.tipo === 'empresa' ? 'MCF' : 'Cliente'}</Badge>}</div>
                  <span className="text-xs text-muted-foreground">{parcela ? dataFormatada(parcela.data_vencimento) : '—'}</span>
                  <span className="font-semibold">{parcela ? formatCurrency(Number(parcela.valor_parcela)) : '—'}</span>
                  {parcela?.valor_estimado && <span className="text-xs text-muted-foreground">Estimado</span>}
                  {parcela?.boleto_id && valorBoletoDiferente(parcela) && <span className="text-xs text-muted-foreground">Boleto: {formatCurrency(Number(parcela.boleto_valor))}</span>}
                  <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-1">
                    <span className={cn('text-xs', situacao === 'vencida' && 'text-destructive')}>{situacoes[situacao]}</span>
                    {marca && parcela && <Tooltip><TooltipTrigger asChild><span tabIndex={0} aria-label={marca === 'embracon' ? 'Conferida Embracon' : 'Confirmação manual'}>{marca === 'embracon' ? <CheckCheck className="h-4 w-4" /> : <Check className="h-4 w-4" />}</span></TooltipTrigger><TooltipContent>{marca === 'embracon' ? `Conferida Embracon: ${dataFormatada(parcela.conferido_embracon_em || hoje)}${parcela.conferido_embracon_ref ? ` · ${parcela.conferido_embracon_ref}` : ''}` : `Manual · ${parcela.pagamento_confirmado_nome || parcela.pagamento_confirmado_por || 'Responsável não registrado'}${parcela.pagamento_confirmado_em ? ` · ${new Date(parcela.pagamento_confirmado_em).toLocaleString('pt-BR')}` : ''}`}</TooltipContent></Tooltip>}
                  </div>
                </Button>
                {parcela?.boleto_id && (
                  <div className="space-y-1 border-t px-2 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      {parcela.boleto_agrupado
                        ? <Button variant="outline" size="sm" className="h-6 px-2 text-[10px]" onClick={() => setAgrupado(parcela.boleto_id!)}>Boleto agrupado ({parcela.boleto_qtd_itens ?? '?'} cotas)</Button>
                        : <Badge variant="outline" className="text-[10px]">{parcela.boleto_status === 'sent' ? 'Enviado' : 'Boleto'}</Badge>}
                      <div className="flex shrink-0 items-center">
                        {parcela.boleto_linha_digitavel && <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Copiar linha digitável" onClick={() => copiar(numero, parcela.boleto_linha_digitavel || '', 'Linha digitável')}><Copy className="h-3.5 w-3.5" /></Button></TooltipTrigger><TooltipContent>Copiar linha digitável</TooltipContent></Tooltip>}
                        {parcela.boleto_codigo_barras && <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Copiar código de barras" onClick={() => copiar(numero, parcela.boleto_codigo_barras || '', 'Código de barras')}><Barcode className="h-3.5 w-3.5" /></Button></TooltipTrigger><TooltipContent>Copiar código de barras</TooltipContent></Tooltip>}
                        {parcela.boleto_storage_path && <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Abrir PDF" disabled={abrindoPdf === parcela.boleto_id} onClick={() => abrirPdf(parcela)}><FileText className="h-3.5 w-3.5" /></Button></TooltipTrigger><TooltipContent>Abrir PDF</TooltipContent></Tooltip>}
                      </div>
                    </div>
                    {copiaManual?.numero === numero && <Input readOnly autoFocus aria-label={copiaManual.label} value={copiaManual.texto} className="h-8 min-w-0 text-xs" onFocus={evento => evento.currentTarget.select()} onClick={evento => evento.currentTarget.select()} />}
                  </div>
                )}
                </div>
              );
            })}
          </div>
        </TooltipProvider>
      )}
      <BoletoAgrupadoDialog boletoId={agrupado} onOpenChange={aberto => { if (!aberto) setAgrupado(null); }} />
      <ConfirmPaymentDateDialog parcelas={confirmar ? [confirmar] : []} open={!!confirmar} onOpenChange={aberto => { if (!aberto) setConfirmar(null); }} numeroParcela={confirmar?.numero_parcela} dataVencimento={confirmar?.data_vencimento} cliente={cota.cliente} isSaving={pagamento.isPending} onConfirm={async dataPagamento => {
        if (!confirmar) return;
        try {
          await pagamento.mutateAsync({ installmentId: confirmar.id, dataPagamento });
          setConfirmar(null);
        } catch (error) { throw error; /* Não registrar negociação quando a baixa falha. */ }
      }} />
    </div>
  );
}