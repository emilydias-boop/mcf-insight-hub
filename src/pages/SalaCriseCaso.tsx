import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Link2, Paperclip, Undo2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SlaDelegacao, SlaSolucao } from '@/components/sala-crise/SlaBadge';
import { BUS_SC, CANAL, GRAVIDADE, REEMBOLSO_AGUARDANDO, STATUS_REEMBOLSO_SC, STATUS_SC, seloReembolso, brlSC, dtDia, dtHora, scdb, type CasoResumo, type ReembolsoCasoSC } from '@/lib/salaCrise';
import { SolicitarReembolsoDialog, VincularReembolsoDialog } from '@/components/sala-crise/ReembolsoCasoDialog';
import { classifyPaymentMethod } from '@/lib/refundWindow';
import { useAuth } from '@/contexts/AuthContext';
import { CHAVE_ALERTAS_SC } from '@/hooks/useSalaCriseAlertas';
import { JornadaCaso } from '@/components/sala-crise/JornadaCaso';
import { MetricasCaso } from '@/components/sala-crise/MetricasCaso';
import { FinalizarAtendimento } from '@/components/sala-crise/FinalizarAtendimento';
import { chaveMetricasSC, useMetricasCasoSC } from '@/hooks/useSalaCriseMetricas';
import { jornadaCaso, rotuloDesfecho, rotuloSatisfacao } from '@/lib/salaCriseJornada';

interface CasoDetalhe extends CasoResumo {
  limitado: boolean; descricao?: string; cpf?: string; telefone?: string; email?: string; eh_mod?: boolean;
  candidatos?: { id: string; name: string; email: string }[] | null;
  causa_raiz?: string; causa_raiz_detalhe?: string; solucao?: string; satisfeito?: string; desfecho?: string;
  interacoes?: { id: string; tipo: string; texto: string; autor: string; created_at: string }[];
  eventos?: { evento: string; de: string | null; para: string | null; autor: string | null; created_at: string; detalhe: Record<string, string> | null }[];
  anexos?: { id: string; path: string; nome: string; tamanho: number; created_at: string }[];
  reembolso?: ReembolsoCasoSC | null; pode_reembolso?: boolean;
}
const TIPO_INT: Record<string, string> = { nota: 'Nota', contato: 'Contato feito', acao: 'Ação tomada' };
const EVT: Record<string, string> = { aberto: 'Caso aberto', status: 'Status', delegacao: 'Delegação', vinculo: 'Vínculo de cliente', mesclado: 'Mesclado em', visualizado: 'Aberto pelo responsável', ciencia_autor: 'Ciência de quem abriu', tratativa_iniciada: 'Primeira tratativa do responsável',
  reembolso_solicitado: 'Reembolso solicitado', reembolso_vinculado: 'Reembolso existente vinculado', reembolso_pago: 'Reembolso pago', reembolso_estornado: 'Reembolso estornado/corrigido',
  reembolso_cancelado: 'Reembolso cancelado', reembolso_aprovado: 'Reembolso aprovado pelo Financeiro', reembolso_recusado: 'Reembolso recusado pelo Financeiro', ciencia_encerramento: 'Ciência do encerramento por quem abriu', ciencia_andamento: 'Autor ciente do andamento', ciencia_conclusao: 'Autor ciente da conclusão' };

export default function SalaCriseCaso() {
  const { id } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['sc-caso', id], enabled: !!id, queryFn: async () => {
    const { data, error } = await scdb.rpc('sala_crise_caso', { _id: id }); if (error) throw error; return data as CasoDetalhe;
  } });
  const { user } = useAuth();
  const inval = () => { qc.invalidateQueries({ queryKey: ['sc-caso', id] }); qc.invalidateQueries({ queryKey: ['sc-lista'] }); qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_SC }); qc.invalidateQueries({ queryKey: chaveMetricasSC(id) }); };
  // Primeira abertura pelo responsável: fica registrada no caso (o banco ignora quem não é o responsável e repetições).
  const d = q.data;
  const marcar = !!d && !!user?.id && d.responsavel_id === user.id && !d.visualizado_pelo_responsavel_em && !['resolvido', 'encerrado', 'mesclado'].includes(d.status);
  const casoId = d?.id;
  useEffect(() => {
    if (!marcar || !casoId) return;
    let ativo = true;
    scdb.rpc('sala_crise_marcar_visualizado', { _caso: casoId }).then(({ error }: { error: unknown }) => {
      if (error || !ativo) return;
      qc.invalidateQueries({ queryKey: ['sc-caso', casoId] }); qc.invalidateQueries({ queryKey: ['sc-lista'] }); qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_SC });
    });
    return () => { ativo = false; };
  }, [marcar, casoId, qc]);
  const rpc = useMutation({
    mutationFn: async ({ fn, args }: { fn: string; args: Record<string, unknown> }) => { const { error } = await scdb.rpc(fn, args); if (error) throw error; },
    onSuccess: () => { toast.success('Salvo'); inval(); }, onError: (e: Error) => toast.error(e.message),
  });

  if (q.isLoading) return <Skeleton className="h-96" />;
  if (q.error) return <div className="p-6 text-destructive">{String((q.error as Error).message).replace(/^sem_permissao:\s*/, '')}</div>;
  const c = q.data!;
  const aberto = !['resolvido', 'encerrado', 'mesclado'].includes(c.status);
  return (
    <div className="mcf-area-crm space-y-4 max-w-5xl">
      <Link to="/sala-crise" className="text-sm text-muted-foreground inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" />Sala de crise</Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-semibold font-mono">{c.protocolo}</h1>
        <Badge variant="outline">{STATUS_SC[c.status]}</Badge><Badge variant="outline">{GRAVIDADE[c.gravidade]}</Badge>
        {aberto && (c.delegado_em ? null : <SlaDelegacao c={c} />)}{c.status !== 'mesclado' && <SlaSolucao c={c} />}
        {c.mesclado_em && <Badge variant="outline">Mesclado em {c.mesclado_em}</Badge>}
        {seloReembolso(c) && <Badge variant="outline" className={seloReembolso(c)!.cor}>{seloReembolso(c)!.rotulo}</Badge>}
      </div>
      <div className="text-sm text-muted-foreground break-words">
        {c.tipo ?? 'sem tipo'} · {c.bu ? BUS_SC.find((b) => b.v === c.bu)?.l ?? c.bu : 'sem BU'}{c.produto ? ` · ${c.produto}` : ''} · {CANAL[c.canal]} · aberto {dtHora(c.created_at)}{c.autor ? ` por ${c.autor}` : ''}
      </div>
      <JornadaCaso j={jornadaCaso(c, user?.id, !!c.eh_mod)} pendente={rpc.isPending} onRetomar={() => rpc.mutate({ fn: 'sala_crise_mudar_status', args: { _caso: c.id, _status: 'em_tratativa', p: {} } })} />
      {c.limitado ? <Card><CardContent className="p-4 text-sm">Você abriu este caso. O acompanhamento detalhado fica com a moderação e o responsável. Responsável atual: {c.responsavel ?? 'aguardando delegação'}.</CardContent></Card> : <>
        {(c.status === 'resolvido' || c.status === 'encerrado') && <Encerramento c={c} onRpc={(fn, args) => rpc.mutate({ fn, args })} pendente={rpc.isPending} />}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="md:col-span-2"><CardHeader><CardTitle className="text-base">Reclamação</CardTitle></CardHeader><CardContent className="text-sm space-y-2">
            <p className="whitespace-pre-wrap break-words">{c.descricao}</p>
            {(c.anexos ?? []).length > 0 && <div className="space-y-1 pt-2">{c.anexos!.map((a) => <AnexoLink key={a.id} a={a} />)}</div>}
          </CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Cliente</CardTitle></CardHeader><CardContent className="text-sm space-y-1 break-words">
            <div className="font-medium">{c.cliente ?? c.nome}</div>
            {c.cpf && <div>CPF {c.cpf}</div>}{c.telefone && <div>{c.telefone}</div>}{c.email && <div className="break-all">{c.email}</div>}
            {c.contact_id ? <Link className="text-primary underline" to={`/clientes/${c.contact_id}/360`}>Abrir Visão 360</Link>
              : <Badge variant="outline" className="border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))]">Sem vínculo com o CRM</Badge>}
            {c.eh_mod && <Vincular c={c} onVincular={(contact) => rpc.mutate({ fn: 'sala_crise_vincular', args: { _caso: c.id, _contact: contact } })} />}
          </CardContent></Card>
        </div>
        {(c.reembolso || c.pode_reembolso) && <Reembolso c={c} />}
        {c.eh_mod && c.status !== 'mesclado' && c.status !== 'encerrado' && <Moderacao c={c} onRpc={(fn, args) => rpc.mutate({ fn, args })} />}
        {c.pode_tratar && <Tratativa c={c} onRpc={(fn, args) => rpc.mutate({ fn, args })} pendente={rpc.isPending} />}
        <div className="grid gap-4 md:grid-cols-2">
          <Card><CardHeader><CardTitle className="text-base">Interações</CardTitle></CardHeader><CardContent className="text-sm space-y-2">
            {(c.interacoes ?? []).length === 0 ? <p className="text-muted-foreground">Nenhuma interação ainda.</p> : c.interacoes!.map((i) => (
              <div key={i.id} className="border-b pb-2 last:border-0"><div className="text-xs text-muted-foreground">{TIPO_INT[i.tipo]} · {i.autor ?? '—'} · {dtHora(i.created_at)}</div><p className="whitespace-pre-wrap break-words">{i.texto}</p></div>))}
          </CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Histórico (não editável)</CardTitle></CardHeader><CardContent className="text-sm space-y-1">
            {(c.eventos ?? []).map((e, k) => (
              <div key={k} className="break-words"><span className="text-xs text-muted-foreground">{dtHora(e.created_at)} · {e.autor ?? '—'}</span><br />
                {EVT[e.evento] ?? e.evento}{e.evento === 'status' ? `: ${STATUS_SC[e.de ?? ''] ?? e.de ?? '—'} → ${STATUS_SC[e.para ?? ''] ?? e.para}` : e.evento === 'delegacao' ? `: ${e.de ?? '—'} → ${e.para ?? '—'}${e.detalhe?.bu_para ? ` (${e.detalhe.bu_para})` : ''}` : e.evento.startsWith('reembolso_') && e.para ? ` — ${e.para}` : e.para && e.evento !== 'vinculo' && e.evento !== 'aberto' ? `: ${e.para}` : ''}
              </div>))}
          </CardContent></Card>
        </div>
      </>}
    </div>
  );
}

const FORMA_REEMBOLSO: Record<string, string> = { cartao: 'Cartão de crédito', pix: 'PIX' };
const COR_REEMBOLSO: Record<string, string> = { solicitado: REEMBOLSO_AGUARDANDO.cor, pendente: REEMBOLSO_AGUARDANDO.cor, pago: 'border-primary/40 text-primary bg-primary/10', cancelado: 'border-border text-muted-foreground bg-muted' };

/** Resumo do reembolso para quem vê o caso; pedir e vincular só para o responsável e a moderação. Pagar, editar e cancelar ficam no Financeiro. */
function Reembolso({ c }: { c: CasoDetalhe }) {
  const [dlg, setDlg] = useState<'solicitar' | 'vincular' | null>(null);
  const r = c.reembolso;
  const alvo = { id: c.id, protocolo: c.protocolo, cliente: c.cliente ?? c.nome, cpf: c.cpf, telefone: c.telefone, email: c.email, eh_mod: c.eh_mod };
  const forma = r?.forma ? FORMA_REEMBOLSO[classifyPaymentMethod(r.forma)] ?? r.forma : null;
  return (
    <Card className="t-ambar"><CardHeader><CardTitle className="text-base flex flex-wrap items-center gap-2">
      <Undo2 className="h-4 w-4 text-[hsl(var(--warning))]" aria-hidden />Reembolso
      {r && <Badge variant="outline" className={COR_REEMBOLSO[r.status]}>{r.status === 'cancelado' && r.recusa_motivo ? 'Recusado pelo Financeiro' : STATUS_REEMBOLSO_SC[r.status]}</Badge>}
    </CardTitle></CardHeader><CardContent className="text-sm space-y-2 break-words">
      {r ? <>
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          <div><b>Valor:</b> {brlSC(r.valor)}</div>
          <div><b>Forma:</b> {forma ?? '—'}{r.produto ? ` · ${r.produto}` : ''}</div>
          <div><b>Pedido em:</b> {dtDia(r.data_pedido)}{r.solicitante ? ` por ${r.solicitante}` : ''}</div>
          <div><b>Previsto para:</b> {dtDia(r.data_prevista_pagamento)}</div>
          {r.status === 'pago' && <div><b>Pago em:</b> {dtDia(r.data_pagamento)}</div>}
        </div>
        {r.motivo && <p className="text-muted-foreground">{r.motivo}</p>}
        <p className="text-muted-foreground">
          {r.status === 'solicitado' ? 'Aguardando aprovação do Financeiro. O título do cliente só é baixado se o pedido for aprovado; se for recusado, o caso volta a pedir tratativa.'
            : r.status === 'pendente' ? 'Aprovado pelo Financeiro. Aguardando pagamento do reembolso pelo Financeiro. Quando a baixa for dada, a reclamação é encerrada automaticamente.'
            : r.status === 'pago' ? 'Reembolso pago. Se o Financeiro corrigir o pagamento, o caso é reaberto.'
            : r.recusa_motivo ? `Pedido recusado pelo Financeiro — motivo: ${r.recusa_motivo}. O caso segue em tratativa.`
            : 'Este reembolso foi cancelado no Financeiro. O caso segue em tratativa.'}
          {' '}Aprovar, recusar, pagar, editar e cancelar são feitos em Financeiro → A Receber → Reembolsos.
        </p>
      </> : <p className="text-muted-foreground">Nenhum reembolso ligado a este caso.</p>}
      {c.pode_reembolso && <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" onClick={() => setDlg('solicitar')}><Undo2 className="mr-1 h-4 w-4" />Solicitar reembolso</Button>
        <Button size="sm" variant="outline" onClick={() => setDlg('vincular')}><Link2 className="mr-1 h-4 w-4" />Vincular reembolso existente</Button>
      </div>}
      <SolicitarReembolsoDialog caso={alvo} open={dlg === 'solicitar'} onOpenChange={(v) => setDlg(v ? 'solicitar' : null)} />
      <VincularReembolsoDialog caso={alvo} open={dlg === 'vincular'} onOpenChange={(v) => setDlg(v ? 'vincular' : null)} />
    </CardContent></Card>
  );
}

/** Resumo do atendimento finalizado com os indicadores gravados. Resolvido: a moderação encerra ou reabre daqui (quem pode não mudou). */
function Encerramento({ c, onRpc, pendente }: { c: CasoDetalhe; onRpc: (fn: string, args: Record<string, unknown>) => void; pendente: boolean }) {
  const met = useMetricasCasoSC(c.id);
  const aguardaMod = c.status === 'resolvido';
  return (
    <Card className={aguardaMod && c.eh_mod ? 'border-primary/50 ring-1 ring-primary/30' : ''}><CardHeader><CardTitle className="text-base">{aguardaMod ? 'Atendimento finalizado — aguardando a moderação encerrar' : 'Encerramento'}</CardTitle></CardHeader>
      <CardContent className="text-sm space-y-3 break-words">
        <div className="space-y-1">
          <div><b>Causa raiz:</b> {c.causa_raiz}{c.causa_raiz_detalhe ? ` — ${c.causa_raiz_detalhe}` : ''}</div><div><b>Solução:</b> {c.solucao}</div>
          <div><b>Cliente satisfeito:</b> {rotuloSatisfacao(c.satisfeito)} · <b>Desfecho:</b> {rotuloDesfecho(c.desfecho)}</div>
          <div className="text-muted-foreground">Resolvido {dtHora(c.resolvido_em)}{c.encerrado_em ? ` · encerrado ${dtHora(c.encerrado_em)}` : ''}</div>
        </div>
        <MetricasCaso m={met.data} carregando={met.isLoading} erro={!!met.error} reembolso={c.reembolso} />
        {aguardaMod && c.eh_mod && <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="basis-full text-muted-foreground sm:basis-auto sm:flex-1">Moderação: confira o resumo e encerre o caso, ou reabra para o responsável continuar.</span>
          <Button disabled={pendente} onClick={() => onRpc('sala_crise_mudar_status', { _caso: c.id, _status: 'encerrado', p: {} })}>Encerrar caso</Button>
          <Button variant="outline" disabled={pendente} onClick={() => onRpc('sala_crise_mudar_status', { _caso: c.id, _status: 'reaberto', p: {} })}>Reabrir</Button>
        </div>}
      </CardContent></Card>
  );
}

function AnexoLink({ a }: { a: { path: string; nome: string } }) {
  const abrir = async () => {
    const { data, error } = await scdb.storage.from('sala-crise').createSignedUrl(a.path, 300);
    if (error || !data?.signedUrl) return toast.error('Não foi possível abrir o anexo');
    window.open(data.signedUrl, '_blank', 'noopener');
  };
  return <button onClick={abrir} className="flex items-center gap-1 text-primary underline text-sm break-all"><Paperclip className="h-3 w-3 shrink-0" />{a.nome}</button>;
}

function Vincular({ c, onVincular }: { c: CasoDetalhe; onVincular: (id: string) => void }) {
  const [q, setQ] = useState('');
  const r = useQuery({ queryKey: ['sc-busca-cli', q], enabled: q.trim().length >= 3, queryFn: async () => {
    const { data, error } = await scdb.rpc('c360_buscar', { _q: q.trim() }); if (error) throw error; return data as { id: string; name: string; email: string }[];
  } });
  return (
    <div className="pt-2 space-y-1">
      {(c.candidatos ?? []).length > 0 && <div className="text-xs text-muted-foreground">Vários contatos com este CPF:</div>}
      {(c.candidatos ?? []).map((x) => <Button key={x.id} size="sm" variant="outline" className="w-full h-auto whitespace-normal text-left justify-start" onClick={() => onVincular(x.id)}>Vincular a {x.name} · {x.email}</Button>)}
      <Input placeholder={c.contact_id ? 'Trocar vínculo: nome, CPF, e-mail' : 'Vincular: nome, CPF, e-mail ou telefone'} value={q} onChange={(e) => setQ(e.target.value)} />
      {(r.data ?? []).slice(0, 6).map((x) => <Button key={x.id} size="sm" variant="ghost" className="w-full h-auto whitespace-normal text-left justify-start" onClick={() => { onVincular(x.id); setQ(''); }}>{x.name} · {x.email}</Button>)}
    </div>
  );
}

function Moderacao({ c, onRpc }: { c: CasoDetalhe; onRpc: (fn: string, args: Record<string, unknown>) => void }) {
  const usuarios = useQuery({ queryKey: ['sc-usuarios'], queryFn: async () => { const { data, error } = await scdb.rpc('sala_crise_usuarios'); if (error) throw error; return data as { id: string; nome: string; email: string; squad: string[] | null }[]; } });
  const fila = useQuery({ queryKey: ['sc-lista', 'fila'], queryFn: async () => { const { data, error } = await scdb.rpc('sala_crise_lista', { _escopo: 'fila' }); if (error) throw error; return data as CasoResumo[]; } });
  const [resp, setResp] = useState(c.responsavel_id ?? ''); const [bu, setBu] = useState(c.responsavel_bu ?? ''); const [motivo, setMotivo] = useState(''); const [busca, setBusca] = useState('');
  const [prot, setProt] = useState('');
  const lista = (usuarios.data ?? []).filter((u) => busca.length < 2 || `${u.nome} ${u.email}`.toLowerCase().includes(busca.toLowerCase())).slice(0, 50);
  const redelegar = !!c.delegado_em;
  const principal = (fila.data ?? []).find((x) => x.protocolo.toUpperCase() === prot.trim().toUpperCase());
  return (
    <Card><CardHeader><CardTitle className="text-base">Moderação</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2 text-sm">
      <div className="space-y-2">
        <Label>{redelegar ? 'Redelegar' : 'Delegar'} para</Label>
        <Input placeholder="Filtrar pessoas" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select value={resp} onValueChange={(v) => { setResp(v); const u = usuarios.data?.find((x) => x.id === v); if (u?.squad?.[0] && !bu) setBu(u.squad[0]); }}>
          <SelectTrigger><SelectValue placeholder="Responsável" /></SelectTrigger>
          <SelectContent>{lista.map((u) => <SelectItem key={u.id} value={u.id}><span className="whitespace-normal break-words">{u.nome}{u.squad?.length ? ` · ${u.squad.join(', ')}` : ''}</span></SelectItem>)}</SelectContent></Select>
        <Select value={bu} onValueChange={setBu}><SelectTrigger><SelectValue placeholder="BU do responsável" /></SelectTrigger>
          <SelectContent>{BUS_SC.map((b) => <SelectItem key={b.v} value={b.v}>{b.l}</SelectItem>)}</SelectContent></Select>
        {redelegar && <Input placeholder="Motivo da redelegação (obrigatório)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />}
        <Button disabled={!resp || !bu || (redelegar && motivo.trim().length < 3)} onClick={() => onRpc('sala_crise_delegar', { _caso: c.id, _resp: resp, _bu: bu, _motivo: motivo || null })}>{redelegar ? 'Redelegar' : 'Delegar'}</Button>
      </div>
      <div className="space-y-2">
        <Label>Mesclar em outro caso (duplicado)</Label>
        <Input placeholder="Protocolo do caso principal, ex.: SC-2026-000001" value={prot} onChange={(e) => setProt(e.target.value)} />
        {prot.length > 5 && <p className="text-xs text-muted-foreground">{principal ? `Principal: ${principal.cliente ?? principal.nome} · ${STATUS_SC[principal.status]}` : 'Protocolo não encontrado'}</p>}
        <Button variant="outline" disabled={!principal || principal.id === c.id} onClick={() => principal && onRpc('sala_crise_mesclar', { _caso: c.id, _principal: principal.id })}>Mesclar</Button>
      </div>
    </CardContent></Card>
  );
}

function Tratativa({ c, onRpc, pendente }: { c: CasoDetalhe; onRpc: (fn: string, args: Record<string, unknown>) => void; pendente: boolean }) {
  const qc = useQueryClient();
  const [tipo, setTipo] = useState('nota'); const [texto, setTexto] = useState(''); const [arq, setArq] = useState<File | null>(null);
  const podeMudar = ['delegado', 'em_tratativa', 'aguardando_cliente', 'reaberto'].includes(c.status);
  const enc = c.status === 'encerrado' && c.eh_mod;
  const interagir = useMutation({
    mutationFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_interagir', { _caso: c.id, _tipo: tipo, _texto: texto }); if (error) throw error;
      if (arq) {
        const path = `${c.id}/${crypto.randomUUID()}-${arq.name.replace(/[^\w.-]+/g, '_')}`;
        const up = await scdb.storage.from('sala-crise').upload(path, arq, { contentType: arq.type || 'application/octet-stream' });
        if (up.error) toast.warning('A interação foi salva, mas o anexo não foi enviado');
        else await scdb.rpc('sala_crise_anexar', { _caso: c.id, _interacao: data, _path: path, _nome: arq.name, _tamanho: arq.size });
      }
    },
    onSuccess: () => { setTexto(''); setArq(null); toast.success('Interação registrada'); qc.invalidateQueries({ queryKey: ['sc-caso', c.id] }); qc.invalidateQueries({ queryKey: ['sc-lista'] }); qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_SC }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Card><CardHeader><CardTitle className="text-base">Tratativa</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2 text-sm">
      <div className="space-y-2">
        <Label>Registrar interação</Label>
        <Select value={tipo} onValueChange={setTipo}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(TIPO_INT).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
        <Textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Input type="file" onChange={(e) => setArq(e.target.files?.[0] ?? null)} />
        <Button disabled={texto.trim().length < 3 || interagir.isPending || c.status === 'mesclado'} onClick={() => interagir.mutate()}>Registrar</Button>
        {podeMudar && <div className="flex flex-wrap gap-2 pt-2">
          {c.status !== 'em_tratativa' && <Button size="sm" variant="outline" disabled={pendente} onClick={() => onRpc('sala_crise_mudar_status', { _caso: c.id, _status: 'em_tratativa', p: {} })}>{c.status === 'aguardando_cliente' ? 'Retomar tratativa' : 'Em tratativa'}</Button>}
          {c.status !== 'aguardando_cliente' && <Button size="sm" variant="outline" disabled={pendente} onClick={() => onRpc('sala_crise_mudar_status', { _caso: c.id, _status: 'aguardando_cliente', p: {} })}>Aguardando cliente (pausa o prazo)</Button>}
        </div>}
        {enc && <Button size="sm" variant="outline" onClick={() => onRpc('sala_crise_mudar_status', { _caso: c.id, _status: 'reaberto', p: {} })}>Reabrir caso encerrado</Button>}
      </div>
      {podeMudar && <FinalizarAtendimento casoId={c.id} protocolo={c.protocolo} reembolso={c.reembolso} pendente={pendente} onConfirmar={(r) => onRpc('sala_crise_mudar_status', { _caso: c.id, _status: 'resolvido', p: r })} />}
    </CardContent></Card>
  );
}
