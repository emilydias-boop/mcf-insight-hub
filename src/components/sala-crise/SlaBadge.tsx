import { Badge } from '@/components/ui/badge';
import { COR_SLA, fmtRestante, situacaoSla, type CasoResumo } from '@/lib/salaCrise';

export function SlaDelegacao({ c }: { c: CasoResumo }) {
  const s = situacaoSla(c.created_at, c.prazo_delegacao, c.delegado_em);
  const txt = s.cor === 'cumprido' ? 'Delegado no prazo' : s.cor === 'estourado' ? 'Delegado fora do prazo' : `Delegar: ${fmtRestante(s.restanteMs)}`;
  return <Badge variant="outline" className={`whitespace-normal ${COR_SLA[s.cor]}`}>{txt}</Badge>;
}

export function SlaSolucao({ c }: { c: CasoResumo }) {
  const s = situacaoSla(c.created_at, c.prazo_solucao, c.resolvido_em, c.pausado_desde);
  const txt = s.cor === 'pausado' ? `Prazo pausado (aguardando cliente) · ${fmtRestante(s.restanteMs)}`
    : s.cor === 'cumprido' ? 'Resolvido no prazo' : s.cor === 'estourado' ? 'Resolvido fora do prazo' : `Solução: ${fmtRestante(s.restanteMs)}`;
  return <Badge variant="outline" className={`whitespace-normal ${COR_SLA[s.cor]}`}>{txt}</Badge>;
}
