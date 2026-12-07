import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ArTituloRepetido {
  grupo: string;
  criterio: 'mesma_assinatura' | 'mesmo_cliente_produto_valor';
  titulo_id: string;
  customer_name: string | null;
  customer_email: string | null;
  product_code: string | null;
  product_name: string | null;
  valor_total: number | null;
  status: string;
  tipo: string | null;
  sale_date: string | null;
  created_at: string | null;
  cobranca_hubla: number | null;
  parcelas_total: number;
  parcelas_pagas: number;
  valor_pago: number | null;
  tem_reembolso: boolean;
  duplicado_de_titulo_id: string | null;
  duplicado_em: string | null;
  duplicado_motivo: string | null;
  sugerido_principal: boolean;
}

export interface ArGrupoRepetido {
  grupo: string;
  criterio: ArTituloRepetido['criterio'];
  titulos: ArTituloRepetido[];
  /** Tem título sem nenhuma parcela e ainda não tratado. */
  temVazioPendente: boolean;
  /** Ainda há título ativo além do principal. */
  pendente: boolean;
}

export function agruparRepetidos(rows: ArTituloRepetido[]): ArGrupoRepetido[] {
  const map = new Map<string, ArTituloRepetido[]>();
  for (const r of rows) (map.get(r.grupo) || map.set(r.grupo, []).get(r.grupo)!).push(r);
  const grupos: ArGrupoRepetido[] = [];
  for (const [grupo, titulos] of map) {
    const ativos = titulos.filter((t) => !t.duplicado_de_titulo_id);
    grupos.push({
      grupo,
      criterio: titulos[0].criterio,
      titulos,
      temVazioPendente: ativos.length > 1 && ativos.some((t) => t.parcelas_total === 0),
      pendente: ativos.length > 1,
    });
  }
  const peso = (g: ArGrupoRepetido) => (g.temVazioPendente ? 0 : g.pendente ? 1 : 2);
  return grupos.sort((a, b) => peso(a) - peso(b) || b.titulos.length - a.titulos.length);
}

export function useArTitulosRepetidos(enabled = true) {
  return useQuery({
    queryKey: ['ar-titulos-repetidos'],
    enabled,
    staleTime: 60_000,
    queryFn: async (): Promise<ArGrupoRepetido[]> => {
      const { data, error } = await (supabase as any).rpc('ar_titulos_repetidos');
      if (error) throw error;
      return agruparRepetidos((data ?? []) as ArTituloRepetido[]);
    },
  });
}

function useInvalidarAr() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['ar-titulos-repetidos'] });
    qc.invalidateQueries({ queryKey: ['ar-titulos'] });
    qc.invalidateQueries({ queryKey: ['ar-titulo'] });
    qc.invalidateQueries({ queryKey: ['ar-historico'] });
    qc.invalidateQueries({ queryKey: ['ar-duplicate-audit'] });
  };
}

/** Marca um título como duplicado de outro (reversível; nada é apagado). */
export function useMarcarArDuplicado() {
  const invalidar = useInvalidarAr();
  return useMutation({
    mutationFn: async (v: { tituloId: string; principalId: string; motivo?: string }) => {
      const { error } = await (supabase as any).rpc('ar_marcar_duplicado', {
        p_titulo_id: v.tituloId,
        p_principal_id: v.principalId,
        p_motivo: v.motivo?.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useDesfazerArDuplicado() {
  const invalidar = useInvalidarAr();
  return useMutation({
    mutationFn: async (v: { tituloId: string }) => {
      const { error } = await (supabase as any).rpc('ar_desfazer_duplicado', { p_titulo_id: v.tituloId, p_motivo: null });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}
