import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CriarRenovacaoButton } from '@/components/cliente360/CriarRenovacaoButton';
import { dt, statusOS } from '@/components/cliente360/tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const TODOS = '__todos';

type Situacao = 'expirado' | 'inativo' | 'vence_90';
type CasoA006 = 'inconsistencia' | 'renovou_e_expirou' | 'nunca_comprou' | 'renovacao_anterior' | 'nao_elegivel';
interface LinhaRenovacao {
  cadastro_id: string;
  contact_id: string | null;
  nome: string | null;
  telefone: string | null;
  email: string | null;
  selo: string;
  rotulo_selo: string;
  dica_selo: string | null;
  produtos: string | null;
  data_expiracao: string | null;
  dias_restantes: number | null;
  situacao: Situacao;
  a006_caso: CasoA006;
  a006_em: string | null;
  elegivel: boolean;
  inconsistencia: boolean;
  gerente: string | null;
  pos_venda_deal_id: string | null;
  tem_os: boolean;
  status_os: string | null;
  os_andamento: boolean;
  tem_investimento: boolean;
  prioridade: number;
}

const rotuloSituacao = (l: LinhaRenovacao) => l.situacao === 'inativo' ? 'Inativo'
  : l.situacao === 'expirado' ? 'Expirado' : `Vence em ${l.dias_restantes ?? '—'} dias`;
const rotuloCaso = (c: CasoA006) => ({
  inconsistencia: 'Comprou A006 depois da expiração — corrigir no HARVEY',
  renovou_e_expirou: 'Comprou A006 antes, mas o acesso voltou a expirar',
  nunca_comprou: 'Nunca comprou A006',
  renovacao_anterior: 'Tem A006 anterior; nova renovação necessária',
  nao_elegivel: 'Fora da lista',
}[c]);

function csvCell(value: unknown) {
  let text = String(value ?? '');
  if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function baixarCsv(linhas: LinhaRenovacao[], inconsistencias: boolean) {
  const cabecalho = ['Nome', 'Telefone', 'E-mail', 'Selo', 'Produtos', 'Expiração', 'Dias restantes', 'Situação', 'Caso A006', 'Última compra A006', 'Gerente', 'OS', 'Status OS', 'OS em andamento', 'Tem investimento'];
  const linhasCsv = linhas.map((l) => [l.nome, l.telefone, l.email, l.selo, l.produtos, l.data_expiracao, l.dias_restantes,
    rotuloSituacao(l), rotuloCaso(l.a006_caso), l.a006_em, l.gerente, l.tem_os ? 'Sim' : 'Não', l.status_os ? statusOS(l.status_os) : '',
    l.os_andamento ? 'Sim' : 'Não', l.tem_investimento ? 'Sim' : 'Não']);
  const csv = '\uFEFF' + [cabecalho, ...linhasCsv].map((r) => r.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = inconsistencias ? 'renovacao-inconsistencias.csv' : 'oportunidades-renovacao-a006.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function Tabela({ linhas, inconsistencias }: { linhas: LinhaRenovacao[]; inconsistencias: boolean }) {
  if (!linhas.length) return <p className="p-6 text-sm text-muted-foreground">Nenhum cliente nesta visão.</p>;
  return (
    <div className="overflow-x-auto">
      <Table cartoes>
        <TableHeader><TableRow>
          <TableHead>Cliente</TableHead><TableHead>Selo</TableHead><TableHead>Produtos comprados</TableHead>
          <TableHead>Expiração / situação</TableHead><TableHead>A006</TableHead><TableHead>Gerente</TableHead>
          <TableHead>Crédito</TableHead><TableHead>Investimento</TableHead>{!inconsistencias && <TableHead />}
        </TableRow></TableHeader>
        <TableBody>{linhas.map((l) => (
          <TableRow key={l.cadastro_id}>
            <TableCell className="min-w-56">
              {l.contact_id ? <Link className="font-medium text-primary hover:underline" to={`/clientes/${l.contact_id}/360`}>{l.nome ?? 'sem dado'}</Link>
                : <div className="font-medium">{l.nome ?? 'sem dado'}<div className="text-xs text-muted-foreground">Sem contato vinculado</div></div>}
              <div className="text-xs text-muted-foreground">{l.telefone ?? 'sem telefone'} · {l.email ?? 'sem e-mail'}</div>
            </TableCell>
            <TableCell><Badge variant="outline" title={l.dica_selo ?? undefined}>{l.selo}</Badge></TableCell>
            <TableCell className="max-w-72 text-xs" title={l.produtos ?? undefined}>{l.produtos ?? 'sem compra registrada'}</TableCell>
            <TableCell className="min-w-40">
              <div>{dt(l.data_expiracao)}</div>
              <Badge variant={l.situacao === 'vence_90' ? 'secondary' : 'destructive'} className="mt-1">{rotuloSituacao(l)}</Badge>
            </TableCell>
            <TableCell className="min-w-64">
              <div className="text-xs">{rotuloCaso(l.a006_caso)}</div>
              {l.a006_em && <div className="mt-1 text-xs text-muted-foreground">Última: {dt(l.a006_em)}</div>}
            </TableCell>
            <TableCell>{l.gerente ?? 'sem dado'}</TableCell>
            <TableCell className="min-w-44">
              {l.tem_os ? <><div className="text-sm">Sim{l.os_andamento ? ' · em andamento' : ''}</div><div className="text-xs text-muted-foreground">{statusOS(l.status_os)}</div></> : 'Não'}
            </TableCell>
            <TableCell>{l.tem_investimento ? 'Sim' : 'Não'}</TableCell>
            {!inconsistencias && <TableCell><CriarRenovacaoButton dealId={l.pos_venda_deal_id} /></TableCell>}
          </TableRow>
        ))}</TableBody>
      </Table>
    </div>
  );
}

export default function RenovacaoOportunidades() {
  const [aba, setAba] = useState('oportunidades');
  const [q, setQ] = useState('');
  const [situacao, setSituacao] = useState(TODOS);
  const [selo, setSelo] = useState(TODOS);
  const [gerente, setGerente] = useState(TODOS);
  const [faixa, setFaixa] = useState(TODOS);
  const lista = useQuery({
    queryKey: ['renovacao-oportunidades'],
    queryFn: async () => {
      const { data, error } = await db.rpc('renovacao_oportunidades_lista');
      if (error) throw error;
      return (data ?? []) as LinhaRenovacao[];
    },
  });

  const gerentes = useMemo(() => [...new Set((lista.data ?? []).map((l) => l.gerente).filter(Boolean) as string[])].sort(), [lista.data]);
  const selos = useMemo(() => [...new Set((lista.data ?? []).map((l) => l.selo))].sort(), [lista.data]);
  const linhas = useMemo(() => {
    const termo = q.trim().toLowerCase();
    return (lista.data ?? []).filter((l) => {
      if (aba === 'inconsistencias' ? !l.inconsistencia : !l.elegivel) return false;
      if (situacao !== TODOS && l.situacao !== situacao) return false;
      if (selo !== TODOS && l.selo !== selo) return false;
      if (gerente !== TODOS && l.gerente !== gerente) return false;
      if (faixa === 'vencido' && l.situacao === 'vence_90') return false;
      if (faixa === '0-30' && !(l.situacao === 'vence_90' && (l.dias_restantes ?? 999) <= 30)) return false;
      if (faixa === '31-60' && !(l.situacao === 'vence_90' && (l.dias_restantes ?? 0) > 30 && (l.dias_restantes ?? 0) <= 60)) return false;
      if (faixa === '61-90' && !(l.situacao === 'vence_90' && (l.dias_restantes ?? 0) > 60 && (l.dias_restantes ?? 0) <= 90)) return false;
      if (termo && ![l.nome, l.email, l.telefone, l.produtos].some((v) => (v ?? '').toLowerCase().includes(termo))) return false;
      return true;
    }).sort((a, b) => a.prioridade - b.prioridade || (a.data_expiracao ?? '9999-12-31').localeCompare(b.data_expiracao ?? '9999-12-31') || (a.nome ?? '').localeCompare(b.nome ?? ''));
  }, [lista.data, aba, q, situacao, selo, gerente, faixa]);

  const totalOportunidades = (lista.data ?? []).filter((l) => l.elegivel).length;
  const totalInconsistencias = (lista.data ?? []).filter((l) => l.inconsistencia).length;

  return (
    <div className="mcf-area-neutra space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">Oportunidades de Renovação</h1>
          <p className="text-sm text-muted-foreground">Cadastros HARVEY expirados, inativos ou com acesso vencendo em até 90 dias.</p></div>
        <Button variant="outline" disabled={!linhas.length} onClick={() => baixarCsv(linhas, aba === 'inconsistencias')}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
      </div>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList><TabsTrigger value="oportunidades">Oportunidades ({totalOportunidades})</TabsTrigger><TabsTrigger value="inconsistencias">Inconsistências ({totalInconsistencias})</TabsTrigger></TabsList>
        <div className="mt-4 flex flex-wrap gap-2">
          <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="w-72 pl-9" placeholder="Nome, e-mail, telefone ou produto" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select value={situacao} onValueChange={setSituacao}><SelectTrigger className="w-44"><SelectValue placeholder="Situação" /></SelectTrigger><SelectContent><SelectItem value={TODOS}>Todas as situações</SelectItem><SelectItem value="expirado">Expirado</SelectItem><SelectItem value="inativo">Inativo</SelectItem><SelectItem value="vence_90">Vence em até 90 dias</SelectItem></SelectContent></Select>
          <Select value={selo} onValueChange={setSelo}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={TODOS}>Todos os selos</SelectItem>{selos.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
          <Select value={gerente} onValueChange={setGerente}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={TODOS}>Todos os gerentes</SelectItem>{gerentes.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent></Select>
          <Select value={faixa} onValueChange={setFaixa}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={TODOS}>Todas as faixas</SelectItem><SelectItem value="vencido">Expirado / inativo</SelectItem><SelectItem value="0-30">Vence em 0–30 dias</SelectItem><SelectItem value="31-60">Vence em 31–60 dias</SelectItem><SelectItem value="61-90">Vence em 61–90 dias</SelectItem></SelectContent></Select>
          <span className="self-center text-sm text-muted-foreground">{linhas.length} cliente(s)</span>
        </div>
        {lista.error ? <Alert variant="destructive" className="mt-4"><AlertTitle>Não foi possível carregar as renovações</AlertTitle><AlertDescription>{(lista.error as Error).message}</AlertDescription></Alert>
          : lista.isLoading ? <Skeleton className="mt-4 h-96" /> : (
            <Card className="mt-4"><CardHeader className="sr-only"><CardTitle>Renovações</CardTitle><CardDescription>Lista de clientes</CardDescription></CardHeader><CardContent className="p-0">
              <TabsContent value="oportunidades" className="m-0"><Tabela linhas={linhas} inconsistencias={false} /></TabsContent>
              <TabsContent value="inconsistencias" className="m-0"><Tabela linhas={linhas} inconsistencias /></TabsContent>
            </CardContent></Card>)}
      </Tabs>
    </div>
  );
}
