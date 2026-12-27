import { EstadoMcf } from '@/components/shared/EstadoMcf';
import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { brl, dt, statusOS } from '@/components/cliente360/tipos';
import { corStatusOS } from '@/components/cliente360/CreditoTab';
import { CreditoPainel } from '@/components/cliente360/CreditoPainel';
import { CreditoAlertas } from '@/components/cliente360/CreditoAlertas';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
interface Linha { contact_id: string | null; nome: string | null; produto_entrada: string | null; entrada_em: string | null; gerente: string | null; analista: string | null; numero_os: string | null; status_os: string | null; valor: number | null; data_ref: string | null; tem_preanalise: boolean; faixa: string | null }
const TODOS = '__todos';

export default function Credito360() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const aba = sp.get('aba') ?? 'clientes';
  const f = { q: sp.get('q') ?? '', analista: sp.get('analista') ?? TODOS, status: sp.get('status') ?? TODOS, produto: sp.get('produto') ?? TODOS, so: sp.get('so') ?? '', gerente: sp.get('gerente') ?? TODOS };
  const set = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); if (!v || v === TODOS) n.delete(k); else n.set(k, v); return n; }, { replace: true });

  const lista = useQuery({
    queryKey: ['credito-360-lista'],
    queryFn: async () => { const { data, error } = await db.rpc('credito_360_lista'); if (error) throw error; return (data as Linha[]).sort((a, b) => (b.data_ref ?? '').localeCompare(a.data_ref ?? '')); },
  });
  const pre = useQuery({
    queryKey: ['credito-360-preanalises'],
    queryFn: async () => {
      const { data, error } = await db.from('harvey_preanalises').select('contact_id, faixa, expira_em, simulado, criado_em_harvey').eq('simulado', false).order('criado_em_harvey', { ascending: false });
      if (error) throw error;
      const m = new Map<string, { faixa: string | null; expira_em: string | null }>();
      for (const r of data ?? []) if (r.contact_id && !m.has(r.contact_id)) m.set(r.contact_id, r);
      return m;
    },
  });
  const opc = (k: keyof Linha) => [...new Set((lista.data ?? []).map((l) => l[k] as string).filter(Boolean))].sort();
  const linhas = useMemo(() => (lista.data ?? []).filter((l) =>
    (!f.q || (l.nome ?? '').toLowerCase().includes(f.q.toLowerCase()) || (l.numero_os ?? '').toLowerCase().includes(f.q.toLowerCase()))
    && (f.analista === TODOS || l.analista === f.analista) && (f.status === TODOS || l.status_os === f.status)
    && (!f.so || (!l.numero_os && l.tem_preanalise)) && (f.produto === TODOS || l.produto_entrada === f.produto) && (f.gerente === TODOS || l.gerente === f.gerente)), [lista.data, sp]);

  const Filtro = ({ k, rot, ops, fmt }: { k: string; rot: string; ops: string[]; fmt?: (s: string) => string }) => (
    <Select value={(f as Record<string, string>)[k]} onValueChange={(v) => set(k, v)}>
      <SelectTrigger className="w-48" aria-label={rot}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value={TODOS}>{rot}: todos</SelectItem>{ops.map((o) => <SelectItem key={o} value={o}>{fmt ? fmt(o) : o}</SelectItem>)}</SelectContent>
    </Select>);

  return (
    <div className="mcf-area-crm -m-2 sm:-m-4 md:-m-5 min-h-screen bg-background text-foreground p-4 md:p-6 space-y-4">
      <div><h1 className="text-2xl font-semibold">Crédito 360</h1>
        <p className="text-sm text-muted-foreground">Clientes com OS de crédito ou pré-análise no HARVEY. Clique para abrir a Visão 360 na aba Crédito.</p></div>
      <Tabs value={aba} onValueChange={(v) => setSp((p) => { const n = new URLSearchParams(); if (v !== 'clientes') n.set('aba', v); return n; }, { replace: true })}>
        <TabsList><TabsTrigger value="clientes">Clientes</TabsTrigger><TabsTrigger value="painel">Painel</TabsTrigger><TabsTrigger value="alertas">Alertas</TabsTrigger></TabsList>
      </Tabs>
      {aba === 'painel' ? <CreditoPainel /> : aba === 'alertas' ? <CreditoAlertas /> : (<>
      <div className="flex flex-wrap gap-2">
        <Input className="w-64" placeholder="Buscar nome ou nº da OS" value={f.q} onChange={(e) => set('q', e.target.value)} />
        <Filtro k="analista" rot="Analista" ops={opc('analista')} />
        <Filtro k="status" rot="Status" ops={opc('status_os')} fmt={statusOS} />
        <Filtro k="produto" rot="Produto de entrada" ops={opc('produto_entrada')} />
        <Filtro k="gerente" rot="Gerente" ops={opc('gerente')} />
        <Button size="sm" variant={f.so ? 'default' : 'outline'} onClick={() => set('so', f.so ? '' : '1')}>Só pré-análise</Button>
        <span className="self-center text-sm text-muted-foreground">{linhas.length} cliente(s) · {(lista.data ?? []).filter((l) => !l.numero_os && l.tem_preanalise).length} só com pré-análise</span>
      </div>
      {lista.error ? <EstadoMcf erro titulo="Não foi possível carregar os clientes" acao={<Button size="sm" variant="outline" onClick={() => lista.refetch()}>Tentar de novo</Button>}>Nada foi perdido. Tente de novo.<span className="block text-xs break-words">{(lista.error as Error).message}</span></EstadoMcf> : lista.isLoading ? <Skeleton className="h-96" /> : (
        <Card><CardContent className="p-0 overflow-x-auto">
          <Table cartoes><TableHeader><TableRow>
            <TableHead>Cliente</TableHead><TableHead>Produto de entrada</TableHead><TableHead>Gerente</TableHead><TableHead>Analista</TableHead>
            <TableHead>OS mais recente</TableHead><TableHead>Pré-análise (faixa · validade)</TableHead><TableHead>Valor</TableHead><TableHead>Data</TableHead></TableRow></TableHeader>
            <TableBody>{linhas.map((l, i) => (
              <TableRow key={l.contact_id ?? i} className={l.contact_id ? 'cursor-pointer' : 'opacity-70'} onClick={() => l.contact_id && nav(`/clientes/${l.contact_id}/360?aba=credito`)}>
                <TableCell className="font-medium">{l.nome ?? 'sem dado'}{!l.contact_id && <div className="text-xs text-[hsl(var(--warning))]">Sem contato vinculado no CRM</div>}</TableCell>
                <TableCell>{l.produto_entrada ?? 'sem dado'}{l.entrada_em && <div className="text-xs text-muted-foreground">{dt(l.entrada_em)}</div>}</TableCell>
                <TableCell>{l.gerente ?? 'sem dado'}</TableCell>
                <TableCell>{l.analista ?? 'sem dado'}</TableCell>
                <TableCell>{l.numero_os ? <><div>{l.numero_os}</div><Badge variant="outline" className={`text-[10px] ${corStatusOS(l.status_os)}`}>{statusOS(l.status_os)}</Badge></> : <span className="text-xs">Só pré-análise{l.faixa ? ` · faixa ${l.faixa}` : ''}</span>}</TableCell>
                <TableCell className="text-xs">{(() => { const p = l.contact_id ? pre.data?.get(l.contact_id) : null; const fx = p?.faixa ?? l.faixa; if (!p && !l.tem_preanalise) return '—'; const venc = p?.expira_em && new Date(p.expira_em) < new Date(); return <>{fx ? `faixa ${fx}` : 'faixa sem dado'}<div className={venc ? 'text-destructive' : 'text-muted-foreground'}>{p?.expira_em ? `${dt(p.expira_em)}${venc ? ' · vencida' : ''}` : 'validade sem dado'}</div></>; })()}</TableCell>
                <TableCell>{l.valor != null ? brl(l.valor) : 'sem dado'}</TableCell>
                <TableCell className="text-xs">{dt(l.data_ref)}</TableCell>
              </TableRow>))}</TableBody></Table>
        </CardContent></Card>)}
      </>)}
    </div>
  );
}
