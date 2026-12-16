import { useQuery } from '@tanstack/react-query';
import { scdb } from '@/lib/salaCrise';
import type { CasoInd, MetricasSC } from '@/lib/salaCriseJornada';

export const chaveMetricasSC = (id: string | undefined) => ['sc-caso-metricas', id];
/** Indicadores do caso: os gravados na resolução ou, com o caso em aberto, a prévia calculada no banco naquele instante. */
export function useMetricasCasoSC(id: string | undefined, enabled = true) {
  return useQuery({ queryKey: chaveMetricasSC(id), enabled: !!id && enabled, staleTime: 0, queryFn: async () => {
    const { data, error } = await scdb.rpc('sala_crise_caso_metricas', { _caso: id }); if (error) throw error; return data as MetricasSC;
  } });
}
/** Casos abertos no período (com indicadores) e o que está em aberto hoje. Só moderação e gestão. */
export function useIndicadoresCasosSC(de: string, ate: string) {
  return useQuery({ queryKey: ['sc-ind-casos', de, ate], enabled: !!de && !!ate, queryFn: async () => {
    const { data, error } = await scdb.rpc('sala_crise_indicadores_casos', { _de: de, _ate: ate }); if (error) throw error;
    return data as { casos: CasoInd[]; backlog: CasoInd[] };
  } });
}
