import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SeloSla } from '@/components/sala-crise/MetricasCaso';
import { useIndicadoresCasosSC } from '@/hooks/useSalaCriseMetricas';
import { BUS_SC, CAUSAS, GRAVIDADE, STATUS_SC, buRotuloSC, dtHora, scdb } from '@/lib/salaCrise';
import { backlogPorIdade, calcularIndicadores, casosDoDrill, filtrarInd, fmtMin, rankingResponsaveis, type CasoInd } from '@/lib/salaCriseJornada';
import { cn } from '@/lib/utils';

const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pctTxt = (p: number | null) => (p == null ? 'sem dado' : `${String(p).replace('.', ',')}%`);

function Kpi({ t, v, sub, onClick, ativo, children }: { t: string; v: string; sub?: string; onClick?: () => void; ativo?: boolean; children?: ReactNode }) {
  const corpo = <><div className="text-xs text-muted-foreground">{t}</div><div className="text-2xl font-semibold">{v}</div>{sub && <div className="text-xs text-muted-foreground">{sub}</div>}</>;
  return (
    <Card className={cn(ativo && 'ring-2 ring-primary')}><CardContent className="p-4 space-y-2">
      {onClick ? <button type="button" onClick={onClick} className="block w-full text-left rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" title="Ver os casos">{corpo}</button> : <div>{corpo}</div>}
      {children}
    </CardContent></Card>
  );
}
function Linha({ l, n, extra, onClick, ativo }: { l: string; n: number; extra?: string; onClick?: () => void; ativo?: boolean }) {
  return (
    <button type="button" disabled={!onClick || n === 0} onClick={onClick} className={cn('flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-sm', onClick && n > 0 && 'hover:bg-muted', ativo && 'bg-muted font-medium')}>
      <span className="min-w-0 break-words">{l}</span><span className="shrink-0 tabular-nums">{n}{extra ? ` · ${extra}` : ''}</span>
    </button>
  );
}

/** Aba Indicadores da Sala de crise. Tudo sai dos indicadores gravados por caso; filtros e a lista aberta ficam no endereço. */
export function IndicadoresSC() {
  const [sp, setSp] = useSearchParams();
  const hoje = new Date();
  const de = sp.get('ide') ?? dia(new Date(hoje.getFullYear(), hoje.getMonth(), 1)); const ate = sp.get('iate') ?? dia(hoje);
  const f = { bu: sp.get('ibu') ?? 'todos', resp: sp.get('iresp') ?? 'todos', tipo: sp.get('itipo') ?? 'todos', causa: sp.get('icausa') ?? 'todos' };
  const drill = sp.get('idrill');
  // Mudar período ou filtro fecha a lista aberta: ela pertence ao recorte anterior.
  const setP = (k: string, v: string | null) => setSp((p) => { const n = new URLSearchParams(p); if (v == null || v === 'todos') n.delete(k); else n.set(k, v); if (k !== 'idrill') n.delete('idrill'); return n; }, { replace: true });
  const q = useIndicadoresCasosSC(de, ate);
  const reinc = useQuery({ queryKey: ['sc-ind', de, ate], queryFn: async () => { const { data, error } = await scdb.rpc('sala_crise_indicadores', { _de: de, _ate: ate }); if (error) throw error; return data as { reincidentes: number }; } });
  const todos = useMemo(() => [...(q.data?.casos ?? []), ...(q.data?.backlog ?? [])], [q.data]);
  const resps = useMemo(() => [...new Map(todos.filter((c) => c.responsavel_id).map((c) => [c.responsavel_id!, c.responsavel ?? '—'])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [todos]);
  const tipos = useMemo(() => [...new Set(todos.map((c) => c.tipo ?? 'sem tipo'))].sort(), [todos]);
  const casos = useMemo(() => filtrarInd(q.data?.casos ?? [], f), [q.data, f.bu, f.resp, f.tipo, f.causa]); // eslint-disable-line react-hooks/exhaustive-deps
  const backlog = useMemo(() => filtrarInd(q.data?.backlog ?? [], f), [q.data, f.bu, f.resp, f.tipo, f.causa]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = useMemo(() => calcularIndicadores(casos), [casos]);
  const idades = useMemo(() => backlogPorIdade(backlog), [backlog]);
  const ranking = useMemo(() => rankingResponsaveis(casos), [casos]);
  const lista = drill ? casosDoDrill(drill, casos, backlog) : null;
  const refLista = useRef<HTMLDivElement>(null);
  useEffect(() => { if (drill) refLista.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [drill]);
  const abrir = (k: string) => setP('idrill', drill === k ? null : k);
  const grupo = (k: (c: CasoInd) => string) => [...casos.reduce((m, c) => m.set(k(c), (m.get(k(c)) ?? 0) + 1), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      <div className="grid gap-2 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-1"><Label htmlFor="sci-de">Abertos de</Label><Input id="sci-de" type="date" value={de} onChange={(e) => setP('ide', e.target.value || null)} /></div>
        <div className="space-y-1"><Label htmlFor="sci-ate">até</Label><Input id="sci-ate" type="date" value={ate} onChange={(e) => setP('iate', e.target.value || null)} /></div>
        <div className="space-y-1"><Label htmlFor="sci-bu">BU da reclamação</Label><Select value={f.bu} onValueChange={(v) => setP('ibu', v)}><SelectTrigger id="sci-bu"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todos">Todas</SelectItem>{BUS_SC.map((b) => <SelectItem key={b.v} value={b.v}>{b.l}</SelectItem>)}<SelectItem value="sem_bu">Sem BU</SelectItem></SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="sci-resp">Responsável</Label><Select value={f.resp} onValueChange={(v) => setP('iresp', v)}><SelectTrigger id="sci-resp"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todos">Todos</SelectItem>{resps.map(([id, n]) => <SelectItem key={id} value={id}><span className="whitespace-normal break-words">{n}</span></SelectItem>)}<SelectItem value="sem_resp">Sem responsável</SelectItem></SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="sci-tipo">Tipo</Label><Select value={f.tipo} onValueChange={(v) => setP('itipo', v)}><SelectTrigger id="sci-tipo"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todos">Todos</SelectItem>{tipos.map((t) => <SelectItem key={t} value={t}><span className="whitespace-normal break-words">{t}</span></SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="sci-causa">Causa raiz</Label><Select value={f.causa} onValueChange={(v) => setP('icausa', v)}><SelectTrigger id="sci-causa"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="todos">Todas</SelectItem>{CAUSAS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
      </div>
      {q.isLoading ? <Skeleton className="h-40" /> : q.error ? <p className="text-destructive text-sm">{(q.error as Error).message}</p> : <>
        <p className="text-xs text-muted-foreground">Casos abertos no período, sem os mesclados. Prazos e tempos vêm dos indicadores gravados quando cada caso foi resolvido; o tempo de solução desconta as pausas de “aguardando cliente”. Clique em um número para ver os casos.</p>
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <Kpi t="Casos no período" v={String(i.total)} onClick={() => abrir('todos')} ativo={drill === 'todos'} />
          <Kpi t="Resolvidos" v={String(i.resolvidos)} sub={i.total ? `${pctTxt(Math.round((1000 * i.resolvidos) / i.total) / 10)} dos casos` : undefined} onClick={() => abrir('resolvidos')} ativo={drill === 'resolvidos'} />
          <Kpi t="Delegados dentro do SLA" v={pctTxt(i.slaDelegacao.pct)} ativo={drill?.startsWith('del:')}>
            <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" className="h-7" onClick={() => abrir('del:dentro')}>{i.slaDelegacao.dentro} dentro</Button><Button size="sm" variant="outline" className="h-7" onClick={() => abrir('del:fora')}>{i.slaDelegacao.fora} fora</Button></div></Kpi>
          <Kpi t="Resolvidos dentro do SLA" v={pctTxt(i.slaSolucao.pct)} ativo={drill?.startsWith('sol:')}>
            <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" className="h-7" onClick={() => abrir('sol:dentro')}>{i.slaSolucao.dentro} dentro</Button><Button size="sm" variant="outline" className="h-7" onClick={() => abrir('sol:fora')}>{i.slaSolucao.fora} fora</Button></div></Kpi>
          <Kpi t="Tempo médio de solução" v={i.mediaSolucao == null ? 'sem dado' : fmtMin(i.mediaSolucao)} sub="sem as pausas" />
          <Kpi t="Tempo mediano de solução" v={i.medianaSolucao == null ? 'sem dado' : fmtMin(i.medianaSolucao)} sub="metade dos casos resolve em até" />
          <Kpi t="Tempo médio até a primeira tratativa" v={i.mediaPrimeiraTratativa == null ? 'sem dado' : fmtMin(i.mediaPrimeiraTratativa)} sub="depois de o responsável receber o caso" />
          <Kpi t="Taxa de reabertura" v={pctTxt(i.reabertura.pct)} sub={`${i.reabertura.reabertos} de ${i.reabertura.base} já resolvidos`} onClick={() => abrir('reab')} ativo={drill === 'reab'} />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Satisfação do cliente</CardTitle></CardHeader><CardContent className="space-y-0.5">
            {i.satisfacao.map((s) => <Linha key={s.v} l={s.l} n={s.n} extra={pctTxt(s.pct)} onClick={() => abrir(`sat:${s.v}`)} ativo={drill === `sat:${s.v}`} />)}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Retenção (desfecho)</CardTitle></CardHeader><CardContent className="space-y-0.5">
            {i.retencao.map((s) => <Linha key={s.v} l={s.l} n={s.n} extra={pctTxt(s.pct)} onClick={() => abrir(`des:${s.v}`)} ativo={drill === `des:${s.v}`} />)}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Em aberto hoje, por idade ({backlog.length})</CardTitle></CardHeader><CardContent className="space-y-0.5">
            {idades.map((s) => <Linha key={s.k} l={s.l} n={s.n} onClick={() => abrir(`idade:${s.k}`)} ativo={drill === `idade:${s.k}`} />)}
            <p className="px-2 pt-1 text-xs text-muted-foreground">Conta desde o registro; não depende do período.</p></CardContent></Card>
        </div>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Ranking por responsável</CardTitle></CardHeader><CardContent>
          {ranking.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum caso resolvido com estes filtros.</p> : <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Responsável</TableHead><TableHead className="text-right">Resolvidos</TableHead><TableHead className="text-right">No SLA</TableHead><TableHead className="text-right">Tempo médio</TableHead></TableRow></TableHeader>
            <TableBody>{ranking.map((r) => (
              <TableRow key={r.id} className={cn('cursor-pointer', drill === `resp:${r.id}` && 'bg-muted')} onClick={() => abrir(`resp:${r.id}`)}>
                <TableCell className="break-words"><button type="button" className="text-left underline-offset-2 hover:underline">{r.nome}</button></TableCell>
                <TableCell className="text-right tabular-nums">{r.resolvidos}</TableCell><TableCell className="text-right tabular-nums">{pctTxt(r.pct)} ({r.noSla})</TableCell>
                <TableCell className="text-right tabular-nums whitespace-nowrap">{fmtMin(r.mediaSolucao)}</TableCell>
              </TableRow>))}</TableBody></Table></div>}
        </CardContent></Card>
        {lista && <Card ref={refLista} data-testid="sc-ind-lista"><CardHeader className="pb-2 flex-row items-center justify-between gap-2 space-y-0"><CardTitle className="text-sm">{lista.titulo} ({lista.casos.length})</CardTitle>
          <Button size="sm" variant="ghost" onClick={() => setP('idrill', null)}><X className="mr-1 h-4 w-4" />Fechar lista</Button></CardHeader><CardContent className="space-y-2">
          {lista.casos.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum caso.</p> : lista.casos.map((c) => (
            <Link key={c.id} to={`/sala-crise/caso/${c.id}`} className="block rounded-lg border p-3 hover:bg-muted space-y-1">
              <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm">{c.protocolo}</span><Badge variant="outline">{STATUS_SC[c.status]}</Badge>
                {c.metricas && <><span className="text-xs text-muted-foreground">Delegação</span><SeloSla dentro={c.metricas.dentro_sla_delegacao} /><span className="text-xs text-muted-foreground">Solução</span><SeloSla dentro={c.metricas.dentro_sla_solucao} /></>}
                {c.reaberturas > 0 && <Badge variant="outline">{c.reaberturas} {c.reaberturas === 1 ? 'reabertura' : 'reaberturas'}</Badge>}</div>
              <div className="text-sm break-words"><span className="font-medium">{c.cliente ?? '—'}</span> · {c.tipo ?? 'sem tipo'} · {buRotuloSC(c.bu)}{c.causa_raiz ? ` · ${c.causa_raiz}` : ''}</div>
              <div className="text-xs text-muted-foreground break-words">Aberto {dtHora(c.created_at)} · Responsável: {c.responsavel ?? 'não delegado'}{c.metricas ? ` · solução em ${fmtMin(c.metricas.min_solucao)}` : ''}</div>
            </Link>))}
        </CardContent></Card>}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Por BU</CardTitle></CardHeader><CardContent className="space-y-0.5">{grupo((c) => buRotuloSC(c.bu)).map(([k, n]) => <Linha key={k} l={k} n={n} />)}{casos.length === 0 && <p className="text-sm text-muted-foreground">Sem casos.</p>}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Por tipo</CardTitle></CardHeader><CardContent className="space-y-0.5">{grupo((c) => c.tipo ?? 'sem tipo').map(([k, n]) => <Linha key={k} l={k} n={n} />)}{casos.length === 0 && <p className="text-sm text-muted-foreground">Sem casos.</p>}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Por gravidade</CardTitle></CardHeader><CardContent className="space-y-0.5">{grupo((c) => GRAVIDADE[c.gravidade] ?? c.gravidade).map(([k, n]) => <Linha key={k} l={k} n={n} />)}{casos.length === 0 && <p className="text-sm text-muted-foreground">Sem casos.</p>}</CardContent></Card>
          <Kpi t="Clientes reincidentes (90 dias)" v={reinc.data?.reincidentes == null ? 'sem dado' : String(reinc.data.reincidentes)} sub="todas as BUs, sem filtros" />
        </div>
      </>}
    </div>
  );
}
