import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface BuOwnerOption {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  /** gerente | onboarding | bu | fora */
  tipo: 'gerente' | 'onboarding' | 'bu' | 'fora';
  fora_da_bu: boolean;
  bus: string[];
}

/**
 * Responsáveis elegíveis para cartões de uma pipeline, filtrados pela BU dona
 * (bu_origin_mapping). Pipeline sem BU → todos; admin → todos, com `fora_da_bu`.
 * Pós-Venda: gerentes de pos_venda_gerente_contato + agendadora de onboarding.
 */
export function useBuOwnerOptions(originId: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: ['bu-owner-options', originId],
    enabled: enabled && !!originId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)('crm_owner_opcoes', { _origin_id: originId });
      if (error) throw error;
      return (data || []) as BuOwnerOption[];
    },
  });
}

export const tipoLabel = (t: BuOwnerOption['tipo']) =>
  t === 'gerente' ? 'Gerente' : t === 'onboarding' ? 'Onboarding / agendadora' : t === 'fora' ? 'Fora da BU' : '';

/**
 * Igual a useBuOwnerOptions, mas para várias pipelines e/ou grupos (ex.: cartões
 * selecionados em massa). BUs diferentes → união das pessoas dessas BUs.
 */
export function useBuOwnerOptionsMulti(ids: (string | null | undefined)[], enabled = true) {
  const clean = Array.from(new Set(ids.filter(Boolean) as string[])).sort();
  return useQuery({
    queryKey: ['bu-owner-options-multi', clean],
    enabled: enabled && clean.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)('crm_owner_opcoes_ids', { _ids: clean });
      if (error) throw error;
      return (data || []) as BuOwnerOption[];
    },
  });
}

/** Avisos de admin (pessoas fora da BU) e de cartões de várias BUs. */
export function buOwnerNotices(opts: BuOwnerOption[] | undefined): string[] {
  if (!opts || opts.length === 0) return [];
  const out: string[] = [];
  const bus = opts[0]?.bus || [];
  if (bus.length > 1) out.push(`Os cartões são de BUs diferentes (${bus.join(', ')}): a lista junta as pessoas dessas BUs.`);
  if (opts.some((o) => o.fora_da_bu)) out.push('Você é admin: a lista também mostra pessoas de fora da BU (marcadas "Fora da BU").');
  return out;
}
