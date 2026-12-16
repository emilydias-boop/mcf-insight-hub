import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { STATUS_REEMBOLSO_SC, brlSC, type ReembolsoCasoSC } from '@/lib/salaCrise';
import { fmtMin, folgaSolucao, type MetricasSC } from '@/lib/salaCriseJornada';

const COR_DENTRO = 'border-[hsl(var(--success)/0.5)] text-[hsl(var(--success))] bg-[hsl(var(--success)/0.1)]';
const COR_FORA = 'border-destructive/50 text-destructive bg-destructive/10';
export function SeloSla({ dentro }: { dentro: boolean | null | undefined }) {
  if (dentro == null) return <Badge variant="outline" className="text-muted-foreground">Sem dado</Badge>;
  return <Badge variant="outline" className={dentro ? COR_DENTRO : COR_FORA}>{dentro ? 'Dentro do SLA' : 'Fora do SLA'}</Badge>;
}

function Item({ t, v, sub, selo }: { t: string; v: string; sub?: string | null; selo?: ReactNode }) {
  return (
    <div className="rounded-md border p-2.5 space-y-1 min-w-0">
      <div className="text-xs text-muted-foreground">{t}</div>
      <div className="flex flex-wrap items-center gap-2"><span className="text-base font-semibold">{v}</span>{selo}</div>
      {sub && <div className="text-xs text-muted-foreground break-words">{sub}</div>}
    </div>
  );
}

/** Indicadores do caso (gravados na resolução ou prévia), com selo verde/vermelho para os dois prazos. */
export function MetricasCaso({ m, carregando, erro, reembolso }: { m?: MetricasSC | null; carregando?: boolean; erro?: boolean; reembolso?: ReembolsoCasoSC | null }) {
  if (carregando) return <Skeleton className="h-28" />;
  if (erro || !m) return <p className="text-sm text-muted-foreground">Não foi possível carregar os indicadores deste caso.</p>;
  return (
    <div className="space-y-2" data-testid="metricas-caso">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <Item t="Tempo até a delegação" v={fmtMin(m.min_delegacao)} sub={`Prazo: ${m.sla_delegacao_horas}h`} selo={<SeloSla dentro={m.dentro_sla_delegacao} />} />
        <Item t="Tempo até a solução (sem pausas)" v={fmtMin(m.min_solucao)} selo={<SeloSla dentro={m.dentro_sla_solucao} />}
          sub={`Prazo: ${m.sla_solucao_horas}h · ${folgaSolucao(m) ?? ''}${m.min_pausado > 0 ? ` · ${fmtMin(m.min_pausado)} aguardando cliente, descontados` : ''}`} />
        <Item t="Primeira tratativa do responsável" v={m.min_primeira_tratativa == null ? 'Não registrada' : fmtMin(m.min_primeira_tratativa)}
          sub={m.min_primeira_tratativa == null ? 'O responsável atual não registrou interação antes da solução' : 'Depois de receber o caso'} />
        <Item t="Interações registradas" v={String(m.interacoes)} />
        <Item t="Reaberturas" v={String(m.reaberturas)} />
        {reembolso && reembolso.status !== 'cancelado' && <Item t="Reembolso ligado" v={brlSC(reembolso.valor)} sub={STATUS_REEMBOLSO_SC[reembolso.status]} />}
      </div>
      {m.previa && <p className="text-xs text-muted-foreground">Prévia calculada agora. Os valores são gravados no momento em que você confirmar.</p>}
    </div>
  );
}
