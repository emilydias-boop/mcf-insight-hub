import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { statusOS } from './tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const T = '__todos';
const sd = (v: unknown, suf = '') => (v == null ? 'sem dado' : `${v}${suf}`);
interface Gerente { id: string; nome: string | null; clientes: number; n_atr: number; n_pc: number; dias_pc: number | null; pct_pre: number; pct_os: number; pct_inv: number }
interface Analista { nome: string; os: number; por_status: Record<string, number>; aprovadas: number; perdidas: number; taxa_aprovacao: number | null; trocas: number; dias_entre_status: number | null }
interface Painel { filtrados: number; funil: Record<string, number> & { fases: Record<string, number> }; gerentes: Gerente[]; analistas: Analista[] }

export function CreditoPainel() {
  const [sp, setSp] = useSearchParams();
  const f = { ini: sp.get('ini') ?? '', fim: sp.get('fim') ?? '', produto: sp.get('produto') ?? T, gerente: sp.get('gerente') ?? T, analista: sp.get('analista') ?? T };
  const set = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); if (!v || v === T) n.delete(k); else n.set(k, v); return n; }, { replace: true });
  const q = useQuery({
    queryKey: ['credito-painel', f],
    queryFn: async () => {
      const { data, error } = await db.rpc('credito_painel', { _ini: f.ini || null, _fim: f.fim || null, _produto: f.produto === T ? null : f.produto, _gerente: f.gerente === T ? null : f.gerente, _analista: f.analista === T ? null : f.analista });
      if (error) throw error; return data as Painel;
    },
  });
  const selo = useQuery({ queryKey: ['credito-painel-selo'], staleTime: 600_000, queryFn: async () => { const { data, error } = await db.rpc('credito_painel_selo'); if (error) throw error; return data as { total: number; por_selo: Record<string, number>; calculado_em: string } | null; } });
  const fn = q.data?.funil;
  const etapas: [string, number | undefined, string?][] = fn ? [
    ['Compra de entrada (A001–A009)', fn.entrada, 'Primeira compra sem reembolso no e-mail do contato'],
    ['Cartão no Pós-Venda (onboarding)', fn.pos_venda],
    ['Gerente atribuído com data confiável', fn.gerente_data_confiavel, `${fn.gerente_sem_data} cartão(ões) sem dado (atribuídos antes de 12/11)`],
    ['1º contato do gerente', fn.primeiro_contato, 'Atividade do gerente ou reunião marcada depois da atribuição. Só conta quando a data da atribuição é confiável.'],
    ['Pré-análise (sem simulação)', fn.preanalise], ['OS aberta', fn.os], ['OS aprovada ou contrato', fn.os_aprovada], ['Contrato assinado', fn.contrato],
    ['Aporte válido na holding', fn.aporte], ['Carta de consórcio ativa', fn.carta],
  ] : [];
  const ger = q.data?.gerentes ?? [];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm text-muted-foreground">Compra de entrada de</span>
        <Input type="date" className="w-40" value={f.ini} onChange={(e) => set('ini', e.target.value)} aria-label="Início" />
        <span className="text-sm text-muted-foreground">até</span>
        <Input type="date" className="w-40" value={f.fim} onChange={(e) => set('fim', e.target.value)} aria-label="Fim" />
        <Select value={f.produto} onValueChange={(v) => set('produto', v)}><SelectTrigger className="w-40" aria-label="Produto"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={T}>Produto: todos</SelectItem>{['A001', 'A003', 'A009'].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
        <Select value={f.gerente} onValueChange={(v) => set('gerente', v)}><SelectTrigger className="w-52" aria-label="Gerente"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={T}>Gerente: todos</SelectItem>{ger.filter((g) => g.id).map((g) => <SelectItem key={g.id} value={g.id}>{g.nome ?? 'sem nome'}</SelectItem>)}</SelectContent></Select>
        <Select value={f.analista} onValueChange={(v) => set('analista', v)}><SelectTrigger className="w-52" aria-label="Analista"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={T}>Analista: todos</SelectItem>{(q.data?.analistas ?? []).filter((a) => a.nome !== 'sem analista').map((a) => <SelectItem key={a.nome} value={a.nome}>{a.nome}</SelectItem>)}</SelectContent></Select>
      </div>
      {q.error ? <p className="text-destructive">{(q.error as Error).message}</p> : q.isLoading ? <Skeleton className="h-96" /> : (<>
        <Card><CardHeader><CardTitle className="text-base">Funil reverso ({q.data!.filtrados} clientes do Pós-Venda no filtro)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {etapas.map(([n, v, dica], i) => {
              const ant = i > 0 ? etapas[i - 1][1] : undefined;
              return (<div key={n} className="flex flex-wrap items-center gap-3 text-sm">
                <div className="w-64">{n}</div>
                <div className="flex-1 min-w-[120px] h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${fn!.pos_venda ? Math.min(100, (100 * (v ?? 0)) / fn!.pos_venda) : 0}%` }} /></div>
                <div className="w-16 text-right font-semibold">{v ?? 'sem dado'}</div>
                <div className="w-28 text-xs text-muted-foreground">{ant ? `${((100 * (v ?? 0)) / ant).toFixed(1)}% da anterior` : ''}</div>
                {dica && <div className="basis-full text-xs text-muted-foreground pl-1">{dica}</div>}
              </div>);
            })}
            <div className="text-xs text-muted-foreground pt-2">Fases do onboarding: {Object.entries(fn!.fases).sort().map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ')}</div>
          </CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Por gerente de contas</CardTitle></CardHeader><CardContent className="p-0 overflow-x-auto">
          <Table><TableHeader><TableRow><TableHead>Gerente</TableHead><TableHead>Clientes</TableHead><TableHead>Dias até o 1º contato (n)</TableHead><TableHead>% pré-análise</TableHead><TableHead>% OS</TableHead><TableHead>% investimento</TableHead></TableRow></TableHeader>
            <TableBody>{ger.map((g) => (<TableRow key={g.id ?? 'x'}><TableCell>{g.nome ?? 'sem gerente'}</TableCell><TableCell>{g.clientes}</TableCell>
              <TableCell>{g.dias_pc != null ? `${g.dias_pc} (n=${g.n_pc} de ${g.n_atr} com data confiável)` : `sem dado (${g.n_atr} com data confiável)`}</TableCell>
              <TableCell>{g.pct_pre}%</TableCell><TableCell>{g.pct_os}%</TableCell><TableCell>{g.pct_inv}%</TableCell></TableRow>))}</TableBody></Table></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Por analista de crédito</CardTitle></CardHeader><CardContent className="p-0 overflow-x-auto">
          <Table><TableHeader><TableRow><TableHead>Analista</TableHead><TableHead>OS</TableHead><TableHead>Por status</TableHead><TableHead>Taxa de aprovação</TableHead><TableHead>Dias entre status</TableHead><TableHead>Trocas</TableHead></TableRow></TableHeader>
            <TableBody>{(q.data!.analistas ?? []).map((a) => (<TableRow key={a.nome}><TableCell>{a.nome}</TableCell><TableCell>{a.os}</TableCell>
              <TableCell className="text-xs max-w-md">{Object.entries(a.por_status ?? {}).sort((x, y) => y[1] - x[1]).map(([s, n]) => `${statusOS(s)} ${n}`).join(' · ')}</TableCell>
              <TableCell title="Aprovadas ÷ (aprovadas + rejeitadas + desistências)">{sd(a.taxa_aprovacao, '%')}</TableCell><TableCell>{sd(a.dias_entre_status)}</TableCell><TableCell>{a.trocas}</TableCell></TableRow>))}</TableBody></Table>
          <p className="text-xs text-muted-foreground p-3">A tabela de analistas considera todas as OS recebidas do HARVEY. Os filtros de período, produto e gerente não se aplicam a ela. "Dias entre status" é a média do intervalo entre os eventos de histórico da OS.</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Distribuição por selo</CardTitle></CardHeader><CardContent>
          {selo.isLoading ? <Skeleton className="h-10" /> : selo.error ? <p className="text-destructive text-sm">{(selo.error as Error).message}</p> : (
            <div className="flex flex-wrap gap-3 text-sm">{['A+', 'A', 'B', 'C', 'D'].map((k) => <div key={k} className="rounded-lg border px-4 py-2"><div className="text-xs text-muted-foreground">Selo {k}</div><div className="text-lg font-semibold text-primary">{selo.data?.por_selo?.[k] ?? 0}</div></div>)}
              <div className="self-center text-xs text-muted-foreground">{selo.data ? `${selo.data.total} clientes com OS, pré-análise, aporte ou cadastro HARVEY · calculado em ${new Date(selo.data.calculado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} (atualiza todo dia de madrugada)` : 'sem dado'}</div></div>)}
        </CardContent></Card>
      </>)}
    </div>
  );
}
