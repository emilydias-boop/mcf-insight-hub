import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ArParcela, ArTitulo } from '@/types/aReceber';

const PAGINA = 1000;
const BLOCO_TITULOS = 150;

/** Todas as parcelas em aberto, paginadas (sem o teto de 1.000 linhas por consulta). */
async function fetchParcelasAbertas(): Promise<ArParcela[]> {
  const out: ArParcela[] = [];
  for (let from = 0; ; from += PAGINA) {
    const { data, error } = await supabase
      .from('ar_parcelas' as any)
      .select('*')
      .neq('status', 'pago')
      .neq('status', 'cancelado')
      .order('data_vencimento', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGINA - 1);
    if (error) throw error;
    out.push(...((data ?? []) as unknown as ArParcela[]));
    if (!data || data.length < PAGINA) break;
  }
  return out;
}

async function fetchTitulos(ids: string[]): Promise<ArTitulo[]> {
  const blocos: string[][] = [];
  for (let i = 0; i < ids.length; i += BLOCO_TITULOS) blocos.push(ids.slice(i, i + BLOCO_TITULOS));
  const partes = await Promise.all(
    blocos.map(async (bloco) => {
      const { data, error } = await supabase.from('ar_titulos' as any).select('*').in('id', bloco);
      if (error) throw error;
      return (data ?? []) as unknown as ArTitulo[];
    }),
  );
  return partes.flat();
}

/**
 * Fonte da Esteira de Cobrança: parte das parcelas em aberto e só então busca os títulos delas,
 * para que nenhum título antigo fique de fora. Títulos marcados como duplicados não entram.
 */
export function useArEsteira() {
  return useQuery({
    queryKey: ['ar-titulos', 'esteira'],
    staleTime: 30_000,
    queryFn: async () => {
      const todas = await fetchParcelasAbertas();
      const ids = [...new Set(todas.map((p) => p.titulo_id))];
      const titulos = (await fetchTitulos(ids)).filter((t) => !t.duplicado_de_titulo_id);
      const tituloMap = new Map(titulos.map((t) => [t.id, t]));
      const parcelas = todas.filter((p) => tituloMap.has(p.titulo_id));
      return { titulos, parcelas, tituloMap };
    },
  });
}
