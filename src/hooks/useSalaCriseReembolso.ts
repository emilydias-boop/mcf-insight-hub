import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { scdb } from '@/lib/salaCrise';
import { CHAVE_ALERTAS_SC } from '@/hooks/useSalaCriseAlertas';

export interface TituloReembolsoSC {
  id: string; customer_name: string; customer_email: string | null; customer_document: string | null; product_code: string | null; product_name: string;
  valor_total: number; status: string; sale_date: string | null; payment_method: string | null; do_cliente: boolean; reembolso_ativo: boolean;
}
export interface ReembolsoCandidatoSC {
  id: string; status: 'solicitado' | 'pendente' | 'pago'; valor: number; data_pedido: string; data_prevista_pagamento: string | null; data_pagamento: string | null;
  motivo: string | null; customer_name: string; product_code: string | null; product_name: string;
}

/** Títulos do A Receber do cliente do caso (a moderação também busca por nome, e-mail ou documento). */
export function useReembolsoTitulosSC(casoId: string, busca: string, ativo: boolean) {
  return useQuery({
    queryKey: ['sc-reembolso-titulos', casoId, busca], enabled: ativo && !!casoId,
    queryFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_reembolso_titulos', { _caso: casoId, _q: busca || null }); if (error) throw error;
      return (data ?? []) as TituloReembolsoSC[];
    },
  });
}

/** Reembolsos do mesmo cliente que ainda não estão ligados a nenhum caso. */
export function useReembolsoCandidatosSC(casoId: string, ativo: boolean) {
  return useQuery({
    queryKey: ['sc-reembolso-candidatos', casoId], enabled: ativo && !!casoId,
    queryFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_reembolso_candidatos', { _caso: casoId }); if (error) throw error;
      return (data ?? []) as ReembolsoCandidatoSC[];
    },
  });
}

function useInvalidarReembolsoSC(casoId: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['sc-caso', casoId] }); qc.invalidateQueries({ queryKey: ['sc-lista'] }); qc.invalidateQueries({ queryKey: CHAVE_ALERTAS_SC });
    qc.invalidateQueries({ queryKey: ['sc-reembolso-titulos', casoId] }); qc.invalidateQueries({ queryKey: ['sc-reembolso-candidatos', casoId] });
    qc.invalidateQueries({ queryKey: ['ar-reembolsos'] }); qc.invalidateQueries({ queryKey: ['ar-reembolsos-totais'] }); qc.invalidateQueries({ queryKey: ['ar-titulos'] });
  };
}

/** Pedido de reembolso a partir do caso: o banco confere a permissão e só registra o pedido como "Aguardando aprovação". A baixa do título é do Financeiro, ao aprovar. */
export function useSolicitarReembolsoSC(casoId: string) {
  const inval = useInvalidarReembolsoSC(casoId);
  return useMutation({
    mutationFn: async (p: { titulo_id: string; valor: number; motivo: string; data_pedido: string; data_prevista_pagamento: string | null }) => {
      const { error } = await scdb.rpc('sala_crise_reembolso_solicitar', { _caso: casoId, p }); if (error) throw error;
    },
    onSuccess: inval,
  });
}

export function useVincularReembolsoSC(casoId: string) {
  const inval = useInvalidarReembolsoSC(casoId);
  return useMutation({
    mutationFn: async (reembolsoId: string) => {
      const { error } = await scdb.rpc('sala_crise_reembolso_vincular', { _caso: casoId, _reembolso: reembolsoId }); if (error) throw error;
    },
    onSuccess: inval,
  });
}

/** Protocolo dos casos ligados a reembolsos, para o selo da listagem do Financeiro. */
export function useProtocolosSC(ids: string[]) {
  const chave = [...ids].sort().join(',');
  return useQuery({
    queryKey: ['sc-protocolos', chave], enabled: ids.length > 0, staleTime: 300_000,
    queryFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_protocolos', { _ids: ids }); if (error) throw error;
      return new Map(((data ?? []) as { id: string; protocolo: string }[]).map((x) => [x.id, x.protocolo]));
    },
  });
}
