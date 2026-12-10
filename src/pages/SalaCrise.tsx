import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Siren, Plus, Copy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RegistrarReclamacaoDialog, useTiposSC } from '@/components/sala-crise/RegistrarReclamacaoDialog';
import { SlaDelegacao, SlaSolucao } from '@/components/sala-crise/SlaBadge';
import { BUS_SC, GRAVIDADE, REEMBOLSO_AGUARDANDO, aguardandoReembolso, estagioTexto, STATUS_SC, CANAL, dtHora, estagioCaso, fmtDecorrido, scdb, semDelegacao, situacaoSla, type CasoResumo } from '@/lib/salaCrise';

export function usePapelSC() {
  return useQuery({ queryKey: ['sc-papel'], staleTime: 300_000, queryFn: async () => {
    const { data, error } = await scdb.rpc('sala_crise_meu_papel'); if (error) throw error;
    return data as { moderador: boolean; admin: boolean; gestor: boolean };
  } });
}

function useLista(escopo: 'fila' | 'minhas', enabled = true) {
  return useQuery({ queryKey: ['sc-lista', escopo], enabled, queryFn: async () => {
    const { data, error } = await scdb.rpc('sala_crise_lista', { _escopo: escopo }); if (error) throw error;
    return data as CasoResumo[];
  } });
}

function TabelaCasos({ casos, filtros = false }: { casos: CasoResumo[]; filtros?: boolean }) {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const fs = sp.get('st') ?? 'abertos'; const fb = sp.get('bu') ?? 'todas'; const fg = sp.get('gr') ?? 'todas'; const fsla = sp.get('sla') ?? 'todos';
  const setP = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); n.set(k, v); return n; });
  const lista = useMemo(() => casos.filter((c) => {
    if (fs === 'abertos' && ['resolvido', 'encerrado', 'mesclado'].includes(c.status)) return false;
    if (fs === 'sem_vinculo' && !c.sem_vinculo) return false;
    if (fs === 'sem_delegacao' && !semDelegacao(c)) return false;
    if (!['abertos', 'todos', 'sem_vinculo', 'sem_delegacao'].includes(fs) && c.status !== fs) return false;
    if (fb !== 'todas' && (c.responsavel_bu ?? c.bu) !== fb) return false;
    if (fg !== 'todas' && c.gravidade !== fg) return false;
    if (fsla === 'vencido') {
      const d = situacaoSla(c.created_at, c.prazo_delegacao, c.delegado_em).cor; const s = situacaoSla(c.created_at, c.prazo_solucao, c.resolvido_em, c.pausado_desde).cor;
      if (!(d === 'vermelho' || s === 'vermelho')) return false;
    }
    return true;
  }), [casos, fs, fb, fg, fsla]);
  return (
    <div className="space-y-3">
      {filtros && <div className="flex flex-wrap gap-2">
        <Select value={fs} onValueChange={(v) => setP('st', v)}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="abertos">Em aberto</SelectItem><SelectItem value="todos">Todos</SelectItem><SelectItem value="sem_delegacao">Sem delegação</SelectItem><SelectItem value="sem_vinculo">Sem vínculo</SelectItem>
          {Object.entries(STATUS_SC).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
        <Select value={fb} onValueChange={(v) => setP('bu', v)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todas">Todas as BUs</SelectItem>{BUS_SC.map((b) => <SelectItem key={b.v} value={b.v}>{b.l}</SelectItem>)}</SelectContent></Select>
        <Select value={fg} onValueChange={(v) => setP('gr', v)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todas">Toda gravidade</SelectItem>{Object.entries(GRAVIDADE).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
        <Select value={fsla} onValueChange={(v) => setP('sla', v)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todos">Todo SLA</SelectItem><SelectItem value="vencido">SLA vencido</SelectItem></SelectContent></Select>
      </div>}
      {lista.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum caso.</p> : lista.map((c) => { const est = filtros ? estagioCaso(c) : null; return (
        <button key={c.id} onClick={() => nav(`/sala-crise/caso/${c.id}`)} className="w-full text-left rounded-lg border p-3 hover:bg-muted space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm">{c.protocolo}</span><Badge variant="outline">{STATUS_SC[c.status]}</Badge>
            <Badge variant="outline" className={c.gravidade === 'critica' || c.gravidade === 'alta' ? 'border-destructive/40 text-destructive' : ''}>{GRAVIDADE[c.gravidade]}</Badge>
            {c.sem_vinculo && <Badge variant="outline" className="border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))]">Sem vínculo</Badge>}
            {!['resolvido', 'encerrado', 'mesclado'].includes(c.status) && (c.delegado_em ? <SlaSolucao c={c} /> : <SlaDelegacao c={c} />)}
            {est && <Badge variant="outline" className={estagioTexto(est).cor} title={`Estágio do responsável desde ${dtHora(est.desde)}`}>{estagioTexto(est).rotulo} há {fmtDecorrido(est.desde)}</Badge>}
            {!est?.aguardandoReembolso && aguardandoReembolso(c) && <Badge variant="outline" className={REEMBOLSO_AGUARDANDO.cor}>{REEMBOLSO_AGUARDANDO.rotulo}</Badge>}
          </div>
          <div className="text-sm break-words"><span className="font-medium">{c.cliente ?? c.nome}</span> · {c.tipo ?? 'sem tipo'} · {c.bu ? BUS_SC.find((b) => b.v === c.bu)?.l ?? c.bu : 'sem BU'} · {CANAL[c.canal]}</div>
          <div className="text-xs text-muted-foreground break-words">Aberto {dtHora(c.created_at)} · Responsável: {c.responsavel ?? 'não delegado'}{c.responsavel_bu ? ` (${c.responsavel_bu})` : ''}</div>
        </button>
      ); })}
    </div>
  );
}

function Indicadores() {
  const hoje = new Date(); const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const [de, setDe] = useState(ini.toISOString().slice(0, 10)); const [ate, setAte] = useState(hoje.toISOString().slice(0, 10));
  const q = useQuery({ queryKey: ['sc-ind', de, ate], queryFn: async () => {
    const { data, error } = await scdb.rpc('sala_crise_indicadores', { _de: de, _ate: ate }); if (error) throw error; return data;
  } });
  const d = q.data as Record<string, unknown> | undefined;
  const Kpi = ({ t, v, s }: { t: string; v: unknown; s?: string }) => <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">{t}</div><div className="text-2xl font-semibold">{v == null ? 'sem dado' : String(v)}{v != null && s ? s : ''}</div></CardContent></Card>;
  const Lista = ({ t, k }: { t: string; k: string }) => <Card><CardHeader><CardTitle className="text-sm">{t}</CardTitle></CardHeader><CardContent className="text-sm space-y-1">
    {((d?.[k] as { chave: string; n: number }[]) ?? []).length === 0 ? <p className="text-muted-foreground">Sem casos.</p> : (d?.[k] as { chave: string; n: number }[]).map((x) => <div key={x.chave} className="flex justify-between"><span>{GRAVIDADE[x.chave] ?? x.chave}</span><span>{x.n}</span></div>)}</CardContent></Card>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center"><span className="text-sm">De</span><Input type="date" className="w-40" value={de} onChange={(e) => setDe(e.target.value)} /><span className="text-sm">até</span><Input type="date" className="w-40" value={ate} onChange={(e) => setAte(e.target.value)} /></div>
      {q.isLoading ? <Skeleton className="h-32" /> : q.error ? <p className="text-destructive text-sm">{(q.error as Error).message}</p> : <>
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <Kpi t="Casos no período" v={d?.total} /><Kpi t="Taxa de resolução" v={d?.taxa_resolucao} s="%" />
          <Kpi t="Tempo médio para delegar" v={d?.horas_media_delegar} s=" h" /><Kpi t="Tempo médio para resolver (sem pausas)" v={d?.horas_media_resolver} s=" h" />
          <Kpi t="% delegados no prazo" v={d?.pct_sla_delegacao} s="%" /><Kpi t="% resolvidos no prazo" v={d?.pct_sla_solucao} s="%" />
          <Kpi t="Clientes reincidentes (90 dias)" v={d?.reincidentes} /><Kpi t="Resolvidos" v={d?.resolvidos} />
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4"><Lista t="Por BU" k="por_bu" /><Lista t="Por tipo" k="por_tipo" /><Lista t="Por gravidade" k="por_gravidade" /><Lista t="Desfecho" k="por_desfecho" /></div>
      </>}
    </div>
  );
}

function Configuracao() {
  const qc = useQueryClient(); const tipos = useTiposSC();
  const [novo, setNovo] = useState('');
  const salvar = useMutation({
    mutationFn: async (t: { id: string | null; nome: string; sla_delegacao_horas: number; sla_solucao_horas: number; ativo: boolean }) => {
      const { error } = await scdb.rpc('sala_crise_salvar_tipo', { _id: t.id, _nome: t.nome, _sla_del: t.sla_delegacao_horas, _sla_sol: t.sla_solucao_horas, _ativo: t.ativo }); if (error) throw error;
    },
    onSuccess: () => { toast.success('Tipo salvo'); qc.invalidateQueries({ queryKey: ['sc-tipos'] }); setNovo(''); },
    onError: (e: Error) => toast.error(e.message),
  });
  const usuarios = useQuery({ queryKey: ['sc-usuarios'], queryFn: async () => { const { data, error } = await scdb.rpc('sala_crise_usuarios'); if (error) throw error; return data as { id: string; nome: string; email: string; moderador: boolean; admin: boolean }[]; } });
  const [busca, setBusca] = useState('');
  const mod = useMutation({
    mutationFn: async (v: { id: string; ativo: boolean }) => { const { error } = await scdb.rpc('sala_crise_set_moderador', { _user: v.id, _ativo: v.ativo }); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sc-usuarios'] }), onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardHeader><CardTitle className="text-base">Tipos e prazos (horas)</CardTitle></CardHeader><CardContent className="space-y-2">
        {(tipos.data ?? []).map((t) => <LinhaTipo key={t.id} t={t} onSalvar={(x) => salvar.mutate(x)} />)}
        <div className="flex gap-2 pt-2"><Input placeholder="Novo tipo" value={novo} onChange={(e) => setNovo(e.target.value)} />
          <Button disabled={novo.trim().length < 3} onClick={() => salvar.mutate({ id: null, nome: novo, sla_delegacao_horas: 24, sla_solucao_horas: 72, ativo: true })}><Plus className="h-4 w-4" /></Button></div>
        <p className="text-xs text-muted-foreground">Mudanças valem para casos abertos depois de salvar.</p>
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Moderadores da sala de crise</CardTitle></CardHeader><CardContent className="space-y-2">
        <Input placeholder="Buscar pessoa" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="max-h-96 overflow-y-auto space-y-1">
          {(usuarios.data ?? []).filter((u) => u.moderador || u.admin || (busca.length >= 2 && `${u.nome} ${u.email}`.toLowerCase().includes(busca.toLowerCase()))).map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-2 border-b py-1">
              <div className="min-w-0"><div className="text-sm break-words">{u.nome}</div><div className="text-xs text-muted-foreground break-all">{u.email}</div></div>
              {u.admin ? <Badge variant="outline">Admin (sempre modera)</Badge> : <Switch checked={u.moderador} onCheckedChange={(v) => mod.mutate({ id: u.id, ativo: v })} />}
            </div>))}
        </div>
      </CardContent></Card>
    </div>
  );
}

function LinhaTipo({ t, onSalvar }: { t: { id: string; nome: string; ativo: boolean; sla_delegacao_horas: number; sla_solucao_horas: number }; onSalvar: (x: typeof t) => void }) {
  const [x, setX] = useState(t);
  const mudou = JSON.stringify(x) !== JSON.stringify(t);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input className="flex-1 min-w-[8rem]" value={x.nome} onChange={(e) => setX({ ...x, nome: e.target.value })} />
      <Input className="w-20" type="number" min={1} title="Delegar em (h)" value={x.sla_delegacao_horas} onChange={(e) => setX({ ...x, sla_delegacao_horas: Number(e.target.value) })} />
      <Input className="w-20" type="number" min={1} title="Resolver em (h)" value={x.sla_solucao_horas} onChange={(e) => setX({ ...x, sla_solucao_horas: Number(e.target.value) })} />
      <Switch checked={x.ativo} onCheckedChange={(v) => setX({ ...x, ativo: v })} />
      <Button size="sm" variant="outline" disabled={!mudou} onClick={() => onSalvar(x)}>Salvar</Button>
    </div>
  );
}

export default function SalaCrise() {
  const [sp, setSp] = useSearchParams();
  const papel = usePapelSC();
  const pode = papel.data?.moderador || papel.data?.gestor;
  const aba = sp.get('aba') ?? (pode ? 'fila' : 'minhas');
  const fila = useLista('fila', !!pode);
  const minhas = useLista('minhas');
  const [abrir, setAbrir] = useState(false);
  const novos = (fila.data ?? []).filter((c) => c.status === 'novo').length;
  const vencidos = (fila.data ?? []).filter((c) => c.status === 'novo' && situacaoSla(c.created_at, c.prazo_delegacao, null).cor === 'vermelho').length;
  const link = `${window.location.origin}/reclamacao`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-semibold flex items-center gap-2"><Siren className="h-6 w-6 text-primary" />Sala de crise</h1>
          <p className="text-sm text-muted-foreground">Reclamações de clientes de todas as BUs, com prazo para delegar e para resolver.</p></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(link); toast.success('Link público copiado'); }}><Copy className="h-4 w-4 mr-1" />Link para o cliente</Button>
          <Button onClick={() => setAbrir(true)}><Plus className="h-4 w-4 mr-1" />Registrar reclamação</Button>
        </div>
      </div>
      {pode && <div className="flex flex-wrap gap-2"><Badge variant="outline">{novos} novos aguardando delegação</Badge>{vencidos > 0 && <Badge variant="outline" className="border-destructive/40 text-destructive">{vencidos} com prazo de delegação vencido</Badge>}</div>}
      <Tabs value={aba} onValueChange={(v) => setSp((p) => { const n = new URLSearchParams(p); n.set('aba', v); return n; })}>
        <TabsList className="flex-wrap h-auto">
          {pode && <TabsTrigger value="fila">Fila</TabsTrigger>}
          <TabsTrigger value="minhas">Meus casos</TabsTrigger>
          {pode && <TabsTrigger value="indicadores">Indicadores</TabsTrigger>}
          {papel.data?.admin && <TabsTrigger value="config">Configuração</TabsTrigger>}
        </TabsList>
        {pode && <TabsContent value="fila">{fila.isLoading ? <Skeleton className="h-40" /> : fila.error ? <p className="text-destructive text-sm">{(fila.error as Error).message}</p> : <TabelaCasos casos={fila.data ?? []} filtros />}</TabsContent>}
        <TabsContent value="minhas">
          <p className="text-xs text-muted-foreground mb-2">Casos que você abriu, que foram delegados a você ou à sua BU. <Link to="/cliente-360/ajuda" className="underline">Ajuda</Link></p>
          {minhas.isLoading ? <Skeleton className="h-40" /> : minhas.error ? <p className="text-destructive text-sm">{(minhas.error as Error).message}</p> : <TabelaCasos casos={minhas.data ?? []} />}
        </TabsContent>
        {pode && <TabsContent value="indicadores"><Indicadores /></TabsContent>}
        {papel.data?.admin && <TabsContent value="config"><Configuracao /></TabsContent>}
      </Tabs>
      <RegistrarReclamacaoDialog open={abrir} onOpenChange={setAbrir} />
    </div>
  );
}
