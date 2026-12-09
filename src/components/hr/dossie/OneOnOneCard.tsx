import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BellRing, CalendarCheck } from 'lucide-react';
import { toast } from 'sonner';
import { STATUS_ONE_ON_ONE, competenciaCurta, competenciaRotulo, type StatusOneOnOne } from '@/lib/govRh';
import { RegistrarOneOnOneDialog } from './RegistrarOneOnOneDialog';

interface Resumo {
  competencia: string; proprio: boolean; gestor_nome: string | null; status: StatusOneOnOne; cobranca_gestor_em: string | null;
  pode_registrar: boolean; pode_cobrar: boolean; meses: { competencia: string; status: StatusOneOnOne }[];
}
const hora = (d: string) => new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });

/** Card fixo no topo do Dossiê: situação do 1:1 mensal com o gestor direto e os últimos 12 meses. */
export function OneOnOneCard({ employeeId, nome, onChange }: { employeeId: string; nome?: string | null; onChange?: () => void }) {
  const qc = useQueryClient();
  const [registrar, setRegistrar] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ['one-on-one', 'resumo', employeeId], queryFn: async () => {
    const { data, error } = await supabase.rpc('gov_one_on_one_resumo', { p_employee: employeeId });
    if (error) throw error;
    return data as unknown as Resumo;
  } });
  const cobrar = async () => {
    if (!q.data) return;
    setBusy(true);
    const { error } = await supabase.rpc('gov_one_on_one_cobrar', { p_competencia: q.data.competencia });
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success('Seu gestor foi avisado.'); await qc.invalidateQueries({ queryKey: ['one-on-one'] }); }
  };
  if (q.isLoading) return <section className="rounded-lg border p-4 text-sm text-muted-foreground">Carregando 1:1 mensal…</section>;
  if (q.error || !q.data) return <section className="rounded-lg border p-4 text-sm text-destructive">Não foi possível carregar o 1:1 mensal.{' '}<button className="underline" onClick={() => q.refetch()}>Tentar novamente</button></section>;
  const r = q.data, st = STATUS_ONE_ON_ONE[r.status];
  return (
    <section aria-label="1:1 mensal" className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold break-words">1:1 mensal com {r.gestor_nome ?? 'gestor direto não definido'} — {competenciaRotulo(r.competencia)}</h3>
          <Badge className={`${st.cor} text-white hover:${st.cor}`}>{r.status === 'sem_registro' ? 'Pendente' : st.rotulo}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.proprio && r.status === 'pendente' && (
            <Button size="sm" variant="outline" disabled={!r.pode_cobrar || busy} onClick={cobrar}>
              <BellRing className="mr-2 h-4 w-4" />{r.cobranca_gestor_em ? 'Gestor já cobrado' : 'Cobrar meu gestor'}
            </Button>
          )}
          {r.pode_registrar && r.status !== 'concluido' && (
            <Button size="sm" onClick={() => setRegistrar(true)}><CalendarCheck className="mr-2 h-4 w-4" />Registrar 1:1 + fechamento</Button>
          )}
        </div>
      </div>
      <p className="text-sm">Você tem direito a um 1:1 mensal com seu gestor direto para feedback e fechamento da sua evolução individual. Se ainda não aconteceu, cobre seu gestor.</p>
      {r.status === 'realizado' && <p className="text-sm text-muted-foreground">{r.proprio ? 'O 1:1 foi registrado. Confirme a ciência no registro abaixo para concluir o mês.' : 'Aguardando a ciência do colaborador no registro.'}</p>}
      {r.cobranca_gestor_em && <p className="text-xs text-muted-foreground">Gestor cobrado em {hora(r.cobranca_gestor_em)}.</p>}
      <ol className="flex flex-wrap gap-1.5" aria-label="Últimos 12 meses">
        {r.meses.map(m => (
          <li key={m.competencia} title={`${competenciaRotulo(m.competencia)}: ${STATUS_ONE_ON_ONE[m.status].rotulo}`} className="flex flex-col items-center gap-1">
            <span className={`h-3 w-9 rounded-sm ${STATUS_ONE_ON_ONE[m.status].cor}`} />
            <span className="text-[10px] text-muted-foreground">{competenciaCurta(m.competencia)}</span>
            <span className="sr-only">{STATUS_ONE_ON_ONE[m.status].rotulo}</span>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-muted-foreground">Verde: concluído · Amarelo: pendente ou aguardando ciência · Vermelho: atrasado · Cinza: sem registro</p>
      <RegistrarOneOnOneDialog employeeId={employeeId} nome={nome} competencia={r.competencia} open={registrar} onOpenChange={setRegistrar} onSaved={onChange} />
    </section>
  );
}
