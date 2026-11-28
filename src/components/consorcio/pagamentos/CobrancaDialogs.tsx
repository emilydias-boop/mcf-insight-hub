import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { MessageCircle, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useDetalheCobranca, useGradeResumoCobranca, type CotaCobranca } from '@/hooks/useConsorcioCobranca';
import { useUpdateCobrancaStatus } from '@/hooks/useUpdateCobrancaStatus';
import { resultadosContato, statusAposContato, textoCobranca, linkWhatsApp, type ResultadoContato } from '@/lib/consorcioCobranca';
import { hojeSP } from '@/lib/arCobrancaCalc';
import { formatCurrency } from '@/lib/consorcioCalculos';
import { CotaParcelasGrade } from './CotaParcelasGrade';

export const dataCobranca = (s: string | null) => s ? s.slice(0, 10).split('-').reverse().join('/') : '—';
const horaContato = (s: string) => new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
export function GradeCobranca({ cardId }: { cardId: string }) {
  const grade = useGradeResumoCobranca(cardId);
  if (grade.isError) return <div role="alert">Não foi possível abrir as parcelas.<Button variant="outline" onClick={() => grade.refetch()}>Tentar novamente</Button></div>;
  if (grade.isLoading) return <p className="py-4 text-muted-foreground">Carregando parcelas…</p>;
  return grade.data ? <CotaParcelasGrade cota={grade.data} /> : <p>Resumo da cota indisponível.</p>;
}
export function WhatsAppCobrancaDialog({ cota, cancelada, fechar }: { cota: CotaCobranca; cancelada: boolean; fechar: () => void }) {
  const detalhe = useDetalheCobranca(cota.card_id);
  const [texto, setTexto] = useState('');
  const [editado, setEditado] = useState(false);
  useEffect(() => {
    if (!editado && detalhe.data) setTexto(textoCobranca(cota, detalhe.data.parcelas.flatMap(p => p.linha_digitavel ? [`Parcela #${p.numero_parcela}: ${p.linha_digitavel}`] : []), cancelada));
  }, [cota, cancelada, detalhe.data, editado]);
  const url = linkWhatsApp(cota.telefone, texto);
  return <Dialog open onOpenChange={v => { if (!v) fechar(); }}><DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto"><DialogHeader><DialogTitle>WhatsApp · {cota.cliente}</DialogTitle><DialogDescription>Grupo {cota.grupo} / cota {cota.cota} · {cota.telefone || 'Sem telefone'}</DialogDescription></DialogHeader>
    {detalhe.isError ? <div role="alert">Não foi possível consultar os boletos.<Button variant="outline" onClick={() => detalhe.refetch()}>Tentar novamente</Button></div> : <><Label htmlFor="cobranca-mensagem">Mensagem</Label><Textarea id="cobranca-mensagem" rows={10} value={texto} disabled={detalhe.isLoading} onChange={e => { setTexto(e.target.value); setEditado(true); }} /></>}
    <DialogFooter><Button variant="outline" onClick={fechar}>Voltar</Button><Button disabled={!url || !texto.trim() || detalhe.isLoading || detalhe.isError} onClick={() => { if (url) window.open(url, '_blank', 'noopener,noreferrer'); }}><MessageCircle className="mr-2 h-4 w-4" />Abrir WhatsApp</Button></DialogFooter>
  </DialogContent></Dialog>;
}
export function ContatoCobrancaDialog({ cota, cancelada, fechar }: { cota: CotaCobranca; cancelada: boolean; fechar: () => void }) {
  const detalhe = useDetalheCobranca(cota.card_id);
  const qc = useQueryClient();
  const situacao = useUpdateCobrancaStatus();
  const [canal, setCanal] = useState('whatsapp');
  const [resultado, setResultado] = useState<ResultadoContato>('sem_resposta');
  const [observacao, setObservacao] = useState('');
  const [promessa, setPromessa] = useState('');
  const [proxima, setProxima] = useState('');
  const [valor, setValor] = useState('');
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [atualizarSituacao, setAtualizarSituacao] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const novoStatus = statusAposContato(resultado);
  const parcelas = detalhe.data?.parcelas || [];
  const salvar = async () => {
    if (salvando || salvo || !detalhe.data) return;
    if (resultado === 'promessa_pagamento' && (!promessa || promessa < hojeSP())) { toast.error('Informe uma data válida para a promessa'); return; }
    if (atualizarSituacao && novoStatus && !selecionadas.length) { toast.error('Selecione as parcelas para atualizar a situação'); return; }
    setSalvando(true);
    try {
      const { error } = await supabase.from('consorcio_cobranca_contatos').insert({
        card_id: cota.card_id, installment_ids: cancelada ? [] : selecionadas, canal, resultado,
        observacao: observacao.trim() || null, data_promessa: resultado === 'promessa_pagamento' ? promessa : null,
        proxima_acao_em: proxima || null, valor_prometido: resultado === 'promessa_pagamento' && valor ? Number(valor) : null,
      });
      if (error) throw error;
      setSalvo(true);
      if (!cancelada && atualizarSituacao && novoStatus) {
        const resultados = await Promise.allSettled(selecionadas.map(installmentId => situacao.mutateAsync({ installmentId, status: novoStatus })));
        const falhas = resultados.filter(r => r.status === 'rejected').length;
        if (falhas) toast.warning(`Contato salvo; ${falhas} parcela(s) não tiveram a situação atualizada. Confira na aba Cliente.`);
        else toast.success('Contato e situação registrados');
      } else toast.success('Contato registrado');
      await qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] });
      fechar();
    } catch { toast.error('Não foi possível registrar o contato; nenhuma situação foi atualizada'); }
    finally { setSalvando(false); }
  };
  return <Dialog open onOpenChange={v => { if (!v && !salvando) fechar(); }}><DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>Registrar contato · {cota.cliente}</DialogTitle><DialogDescription>Grupo {cota.grupo} / cota {cota.cota}{cancelada ? ' · Cancelada' : ''}</DialogDescription></DialogHeader>
    {detalhe.isError ? <div role="alert">Não foi possível consultar o histórico.<Button variant="outline" onClick={() => detalhe.refetch()}>Tentar novamente</Button></div> : <>
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><Label>Canal</Label><Select value={canal} onValueChange={setCanal}><SelectTrigger aria-label="Canal"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="whatsapp">WhatsApp</SelectItem><SelectItem value="ligacao">Ligação</SelectItem><SelectItem value="email">E-mail</SelectItem></SelectContent></Select></div><div className="space-y-1.5"><Label>Resultado</Label><Select value={resultado} onValueChange={v => setResultado(v as ResultadoContato)}><SelectTrigger aria-label="Resultado"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(resultadosContato).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div></div>
    <div className="space-y-1.5"><Label htmlFor="contato-observacao">Observação</Label><Textarea id="contato-observacao" value={observacao} onChange={e => setObservacao(e.target.value)} /></div>
    <div className="grid gap-3 sm:grid-cols-2">{resultado === 'promessa_pagamento' && <><div className="space-y-1.5"><Label htmlFor="contato-promessa">Data da promessa</Label><Input id="contato-promessa" type="date" min={hojeSP()} value={promessa} onChange={e => setPromessa(e.target.value)} required /></div><div className="space-y-1.5"><Label htmlFor="contato-valor">Valor prometido (opcional)</Label><Input id="contato-valor" type="number" min="0" step="0.01" value={valor} onChange={e => setValor(e.target.value)} /></div></>}<div className="space-y-1.5"><Label htmlFor="contato-proxima">Próxima ação</Label><Input id="contato-proxima" type="date" value={proxima} onChange={e => setProxima(e.target.value)} /></div></div>
    {!cancelada && parcelas.length > 0 && <fieldset className="space-y-2 border-t pt-3"><legend className="text-sm font-medium">Parcelas do contato</legend><div className="flex max-h-36 flex-wrap gap-3 overflow-y-auto">{parcelas.map(p => <Label key={p.id} className="flex items-center gap-2"><Checkbox checked={selecionadas.includes(p.id)} onCheckedChange={v => setSelecionadas(s => v ? [...s, p.id] : s.filter(id => id !== p.id))} />#{p.numero_parcela} · {formatCurrency(Number(p.valor_parcela))}</Label>)}</div>{novoStatus && <Label className="flex items-start gap-2 pt-2"><Checkbox checked={atualizarSituacao} onCheckedChange={v => setAtualizarSituacao(v === true)} />Atualizar situação das parcelas selecionadas para {novoStatus === 'sem_resposta' ? 'Sem resposta' : novoStatus === 'cobrada' ? 'Cobrada' : 'Aguardando retorno'}</Label>}</fieldset>}
    <section className="space-y-2 border-t pt-3"><h3 className="text-sm font-semibold">Últimos contatos</h3>{detalhe.isLoading ? <p>Carregando…</p> : !detalhe.data?.contatos.length ? <p className="text-sm text-muted-foreground">Nenhum contato registrado.</p> : detalhe.data.contatos.map(c => <div key={c.id} className="space-y-1 border-b py-2 text-sm"><div className="font-medium">{resultadosContato[c.resultado]} · {c.canal === 'ligacao' ? 'Ligação' : c.canal === 'email' ? 'E-mail' : 'WhatsApp'}</div><div className="text-muted-foreground">{horaContato(c.criado_em)} · {c.criado_nome}</div>{c.observacao && <p className="whitespace-pre-wrap break-words">{c.observacao}</p>}{c.data_promessa && <p>Promessa: {dataCobranca(c.data_promessa)}{c.valor_prometido !== null ? ` · ${formatCurrency(Number(c.valor_prometido))}` : ''}</p>}{c.proxima_acao_em && <p>Próxima ação: {dataCobranca(c.proxima_acao_em)}</p>}</div>)}</section></>}
    <DialogFooter><Button variant="outline" disabled={salvando} onClick={fechar}>Voltar</Button><Button onClick={salvar} disabled={salvando || salvo || detalhe.isLoading || detalhe.isError}>{salvando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Salvar contato</Button></DialogFooter>
  </DialogContent></Dialog>;
}
