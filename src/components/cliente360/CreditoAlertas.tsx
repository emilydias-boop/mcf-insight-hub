import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dt, statusOS } from './tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
interface Alerta { tipo: string; nivel: string; contact_id: string | null; nome: string | null; responsavel: string | null; detalhe: string; data_ref: string | null; dias: number | null }
const TIPOS: Record<string, string> = {
  cadastro_vencendo: 'Cadastro vence em até 30 dias', cadastro_expirado: 'Cadastro expirado ou inativo', preanalise_vencendo: 'Pré-análise vencendo, sem OS',
  os_parada: 'OS parada', sem_primeiro_contato: 'Sem 1º contato do gerente', reuniao_sem_registro: 'Reunião sem registro', reuniao_marcada: 'Reunião marcada (informativo)',
  aporte_andamento: 'Aporte em andamento', carta_cancelada: 'Carta cancelada (reativação)',
};
const COR: Record<string, string> = { alerta: 'border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))]', pendencia: 'border-destructive/40 text-destructive', info: 'border-primary/40 text-primary', antiga: 'text-muted-foreground' };

export function CreditoAlertas() {
  const [sp, setSp] = useSearchParams();
  const tipo = sp.get('tipo') ?? '';
  const antigas = sp.get('antigas') === '1';
  const set = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); if (!v) n.delete(k); else n.set(k, v); return n; }, { replace: true });
  const q = useQuery({ queryKey: ['credito-alertas'], queryFn: async () => { const { data, error } = await db.rpc('credito_alertas'); if (error) throw error; return data as Alerta[]; } });
  const todos = q.data ?? [];
  const cont = useMemo(() => { const m: Record<string, number> = {}; todos.filter((a) => a.nivel !== 'antiga').forEach((a) => { m[a.tipo] = (m[a.tipo] ?? 0) + 1; }); return m; }, [todos]);
  const nAntigas = todos.filter((a) => a.nivel === 'antiga').length;
  const lista = todos.filter((a) => (antigas ? a.nivel === 'antiga' : a.nivel !== 'antiga') && (!tipo || a.tipo === tipo))
    .sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0));
  if (q.error) return <p className="text-destructive">{(q.error as Error).message}</p>;
  if (q.isLoading) return <Skeleton className="h-96" />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={!tipo && !antigas ? 'default' : 'outline'} onClick={() => setSp((p) => { const n = new URLSearchParams(p); n.delete('tipo'); n.delete('antigas'); return n; }, { replace: true })}>Todos</Button>
        {Object.keys(TIPOS).filter((k) => cont[k]).map((k) => <Button key={k} size="sm" variant={tipo === k && !antigas ? 'default' : 'outline'} onClick={() => { set('antigas', ''); set('tipo', k); }}>{TIPOS[k]} · {cont[k]}</Button>)}
        <Button size="sm" variant={antigas ? 'default' : 'outline'} onClick={() => { set('tipo', ''); set('antigas', antigas ? '' : '1'); }}>OS paradas há mais de 90 dias · {nAntigas}</Button>
        <Button size="sm" variant="ghost" asChild><Link to="/financeiro/renovacoes">Oportunidades de Renovação</Link></Button>
      </div>
      <PrazosOsParada />
      <p className="text-xs text-muted-foreground">Só uma lista na tela. Nenhuma mensagem é enviada. Os prazos de "OS parada" são definidos por status e podem ser ajustados pelo admin.</p>
      <Card><CardContent className="p-0 overflow-x-auto">
        <Table><TableHeader><TableRow><TableHead>Alerta</TableHead><TableHead>Cliente</TableHead><TableHead>Responsável</TableHead><TableHead>Detalhe</TableHead><TableHead>Data</TableHead></TableRow></TableHeader>
          <TableBody>{lista.slice(0, 500).map((a, i) => (
            <TableRow key={i}>
              <TableCell><Badge variant="outline" className={COR[a.nivel] ?? ''}>{TIPOS[a.tipo] ?? a.tipo}</Badge></TableCell>
              <TableCell className="break-words">{a.contact_id ? <Link className="text-primary underline" to={`/clientes/${a.contact_id}/360`}>{a.nome ?? 'sem nome'}</Link> : <span>{a.nome ?? 'sem nome'} <span className="text-xs text-muted-foreground">(sem contato)</span></span>}</TableCell>
              <TableCell>{a.responsavel ?? 'sem dado'}</TableCell>
              <TableCell className="text-sm break-words">{a.detalhe}</TableCell>
              <TableCell className="text-xs">{dt(a.data_ref)}</TableCell>
            </TableRow>))}</TableBody></Table>
        {lista.length > 500 && <p className="text-xs text-muted-foreground p-3">Mostrando 500 de {lista.length}. Use os filtros acima.</p>}
      </CardContent></Card>
    </div>
  );
}

function PrazosOsParada() {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const cfg = useQuery({ queryKey: ['alerta-os-parada-config'], enabled: aberto, queryFn: async () => { const { data, error } = await db.from('alerta_os_parada_config').select('status,dias').order('status'); if (error) throw error; return data as { status: string; dias: number }[]; } });
  const salvar = useMutation({
    mutationFn: async ({ status, dias }: { status: string; dias: number }) => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await db.from('alerta_os_parada_config').update({ dias, updated_at: new Date().toISOString(), updated_by: u.user?.id }).eq('status', status).select('status');
      if (error) throw error; if (!data?.length) throw new Error('Somente o admin pode alterar os prazos.');
    },
    onSuccess: () => { toast.success('Prazo atualizado'); qc.invalidateQueries({ queryKey: ['alerta-os-parada-config'] }); qc.invalidateQueries({ queryKey: ['credito-alertas'] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="text-sm">
      <Button size="sm" variant="ghost" onClick={() => setAberto(!aberto)}>{aberto ? 'Ocultar' : 'Ver'} prazos de OS parada</Button>
      {aberto && <div className="flex flex-wrap gap-3 mt-2">{(cfg.data ?? []).map((c) => (
        <label key={c.status} className="flex items-center gap-2 rounded border px-2 py-1">{statusOS(c.status)}
          <Input type="number" min={1} className="w-20 h-8" defaultValue={c.dias} onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v !== c.dias) salvar.mutate({ status: c.status, dias: v }); }} /> dias</label>))}
        <span className="self-center text-xs text-muted-foreground">Somente o admin pode salvar.</span></div>}
    </div>
  );
}
