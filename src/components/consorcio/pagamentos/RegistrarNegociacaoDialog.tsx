import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { CotaRecuperada } from '@/hooks/useConsorcioCobranca';
import { linhasNegociacao, novaNegociacao, validarNegociacao, parcelasSelecionadasPosterior } from '@/lib/consorcioNegociacao';
import { NegociacaoCobrancaCampos } from '../NegociacaoCobrancaCampos';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency } from '@/lib/consorcioCalculos';

const dia = (v: string) => v.slice(0,10).split('-').reverse().join('/');
export function RegistrarNegociacaoDialog({ cota, fechar }: { cota: CotaRecuperada; fechar: () => void }) {
  const qc = useQueryClient();
  const parcelas = cota.parcelas_sem_negociacao;
  const [ids, setIds] = useState(() => parcelas.filter(p => p.pode_registrar).map(p => p.id));
  const selecionadas = parcelasSelecionadasPosterior(parcelas, ids);
  const [form, setForm] = useState(() => novaNegociacao(selecionadas.length));
  const validacao = validarNegociacao(form);
  const salvar = useMutation({ mutationFn: async () => {
    if (!selecionadas.length || !validacao.success) throw new Error('Selecione parcelas e preencha a negociação.');
    const linhas = linhasNegociacao(selecionadas.map(p => ({ ...p, card_id: cota.card_id, tipo: 'cliente' })), validacao.data);
    const { error } = await supabase.from('consorcio_cobranca_negociacoes').insert(linhas);
    if (error) throw error;
  }, onSuccess: async () => {
    await qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] });
    toast.success('Negociação registrada'); fechar();
  }, onError: (e: Error) => toast.error(e.message), onSettled: () => qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] }) });
  const selecionar = (id: string, marcado: boolean) => {
    const proximos = marcado ? [...ids, id] : ids.filter(v => v !== id);
    setIds(proximos); setForm(f => ({ ...f, pagas: String(parcelasSelecionadasPosterior(parcelas, proximos).length) }));
  };
  return <Dialog open onOpenChange={o => { if (!o && !salvar.isPending) fechar(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
    <DialogHeader><DialogTitle>Registrar negociação</DialogTitle><DialogDescription>{cota.cliente} · Grupo {cota.grupo} / cota {cota.cota}</DialogDescription></DialogHeader>
    <div className="space-y-3">{parcelas.map(p => <label key={p.id} className="flex items-start gap-3 border-b pb-3 text-sm">
      <Checkbox aria-label={`Selecionar parcela ${p.numero_parcela}`} checked={ids.includes(p.id)} disabled={!p.pode_registrar || salvar.isPending} onCheckedChange={v => selecionar(p.id, v === true)} />
      <span className="min-w-0"><span className="block font-medium">Parcela {p.numero_parcela} · {formatCurrency(Number(p.valor_parcela))}</span><span className="block text-muted-foreground">Vencimento: {dia(p.data_vencimento)} · Baixa: {dia(p.data_baixa)} {p.data_baixa.slice(11,16)}</span>{!p.pode_registrar && <span className="block text-xs text-muted-foreground">Registro permitido somente ao confirmador da baixa ou à gestão.</span>}</span>
    </label>)}</div>
    {!selecionadas.length && <p role="status" className="text-sm text-destructive">Selecione ao menos uma parcela autorizada.</p>}
    <NegociacaoCobrancaCampos value={form} onChange={setForm} disabled={salvar.isPending} />
    <DialogFooter><Button variant="outline" disabled={salvar.isPending} onClick={fechar}>Cancelar</Button><Button disabled={salvar.isPending || !selecionadas.length || !validacao.success} onClick={() => salvar.mutate()}>{salvar.isPending ? 'Salvando...' : 'Salvar negociação'}</Button></DialogFooter>
  </DialogContent></Dialog>;
}