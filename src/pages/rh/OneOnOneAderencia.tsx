import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { STATUS_ONE_ON_ONE, aderenciaPor, competenciaRotulo, type GrupoAderencia, type LinhaAderencia } from '@/lib/govRh';

const mesAtual = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).format(new Date());
const ultimosMeses = (atual: string) => Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(Number(atual.slice(0, 4)), Number(atual.slice(5, 7)) - 1 - i, 1)); return d.toISOString().slice(0, 7); });

function Grupos({ titulo, grupos }: { titulo: string; grupos: GrupoAderencia[] }) {
  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{titulo}</h2>
      <div className="overflow-x-auto rounded-lg border"><Table>
        <TableHeader><TableRow><TableHead>{titulo.replace('Por ', '')}</TableHead><TableHead className="text-right">% concluído</TableHead><TableHead className="text-right">Concluídos</TableHead><TableHead className="text-right">Aguardando ciência</TableHead><TableHead className="text-right">Pendentes</TableHead><TableHead className="text-right">Atrasados</TableHead><TableHead className="text-right">Cobranças feitas</TableHead></TableRow></TableHeader>
        <TableBody>{grupos.map(g => (
          <TableRow key={g.grupo}><TableCell className="font-medium">{g.grupo}</TableCell><TableCell className="text-right font-semibold">{g.pct}%</TableCell><TableCell className="text-right">{g.concluidos}/{g.total}</TableCell><TableCell className="text-right">{g.realizados}</TableCell><TableCell className="text-right">{g.pendentes}</TableCell><TableCell className={`text-right ${g.atrasados ? 'font-semibold text-destructive' : ''}`}>{g.atrasados}</TableCell><TableCell className="text-right">{g.cobrancas}</TableCell></TableRow>
        ))}</TableBody>
      </Table></div>
    </section>
  );
}

export default function OneOnOneAderencia() {
  const [params, setParams] = useSearchParams();
  const atual = mesAtual();
  const mes = params.get('mes') || atual;
  const q = useQuery({ queryKey: ['one-on-one', 'aderencia', mes], queryFn: async () => {
    const { data, error } = await supabase.rpc('gov_one_on_one_aderencia', { p_competencia: mes });
    if (error) throw error;
    return (data ?? []) as unknown as LinhaAderencia[];
  } });
  const linhas = q.data ?? [];
  const geral = useMemo(() => { const c = linhas.filter(l => l.status === 'concluido').length; return { total: linhas.length, concluidos: c, pct: linhas.length ? Math.round((c / linhas.length) * 100) : 0, atrasados: linhas.filter(l => l.status === 'atrasado').length, cobrancas: linhas.filter(l => l.cobranca_gestor_em).length }; }, [linhas]);
  return (
    <div className="space-y-5 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-bold">1:1 mensal — aderência</h1><p className="text-sm text-muted-foreground">O mês só conclui com o 1:1 do gestor direto, o fechamento mensal e a ciência do colaborador.</p></div>
        <Select value={mes} onValueChange={v => setParams(p => { if (v === atual) p.delete('mes'); else p.set('mes', v); return p; }, { replace: true })}>
          <SelectTrigger className="w-48" aria-label="Mês"><SelectValue /></SelectTrigger>
          <SelectContent>{ultimosMeses(atual).map(m => <SelectItem key={m} value={m}>{competenciaRotulo(m)}</SelectItem>)}</SelectContent>
        </Select>
      </header>
      {q.isLoading && <p className="text-muted-foreground">Carregando…</p>}
      {q.error && <p className="text-destructive">Não foi possível carregar o painel.</p>}
      {!q.isLoading && !q.error && linhas.length === 0 && <p className="text-muted-foreground">Não há 1:1 abertos em {competenciaRotulo(mes)}.</p>}
      {linhas.length > 0 && <>
        <dl className="grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">
          {[['% concluído no mês', `${geral.pct}%`], ['Concluídos', `${geral.concluidos}/${geral.total}`], ['Atrasados', geral.atrasados], ['Cobranças feitas', geral.cobrancas]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-xl font-semibold">{v}</dd></div>)}
        </dl>
        <Grupos titulo="Por gestor" grupos={aderenciaPor(linhas, 'gestor_nome')} />
        <Grupos titulo="Por BU" grupos={aderenciaPor(linhas, 'bu')} />
        <section className="space-y-2">
          <h2 className="font-semibold">Colaboradores</h2>
          <div className="overflow-x-auto rounded-lg border"><Table cartoes>
            <TableHeader><TableRow><TableHead>Colaborador</TableHead><TableHead>Gestor direto</TableHead><TableHead>BU</TableHead><TableHead>Situação</TableHead><TableHead>Cobrou o gestor</TableHead></TableRow></TableHeader>
            <TableBody>{linhas.map(l => (
              <TableRow key={l.nome + (l.gestor_nome ?? '')}><TableCell className="font-medium">{l.nome}</TableCell><TableCell>{l.gestor_nome ?? <span className="text-destructive">Sem gestor definido</span>}</TableCell><TableCell>{l.bu ?? '—'}</TableCell>
                <TableCell><Badge className={`${STATUS_ONE_ON_ONE[l.status].cor} text-white`}>{STATUS_ONE_ON_ONE[l.status].rotulo}</Badge></TableCell>
                <TableCell>{l.cobranca_gestor_em ? new Date(l.cobranca_gestor_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'}</TableCell></TableRow>
            ))}</TableBody>
          </Table></div>
        </section>
      </>}
    </div>
  );
}
