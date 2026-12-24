// Leitura do Lucro Operacional (aba do Painel do CEO): sempre pela edge function admin-only,
// que devolve o cache de ceo_private ou relê a planilha quando ele tem mais de 30 min.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { LinhaLucro } from "@/lib/ceoLucroOperacional";

export type RespostaLucro = { lido_em: string | null; linhas: LinhaLucro[]; origem: "planilha" | "cache"; aviso: string | null };
const CHAVE = ["ceo-lucro-operacional"];

async function ler(forcar: boolean): Promise<RespostaLucro> {
  const { data, error } = await supabase.functions.invoke("ceo-lucro-operacional", { body: { forcar } });
  if (error) {
    let motivo = error.message;
    if (error instanceof FunctionsHttpError) {
      const texto = await error.context.text().catch(() => "");
      try { const j = JSON.parse(texto); motivo = typeof j?.erro === "string" ? j.erro : texto || motivo; } catch { motivo = texto || motivo; }
    }
    throw new Error(motivo);
  }
  return data as RespostaLucro;
}

export function useCeoLucro() {
  return useQuery({ queryKey: CHAVE, staleTime: 5 * 60_000, refetchInterval: 30 * 60_000, queryFn: () => ler(false) });
}
export function useAtualizarCeoLucro() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => ler(true), onSuccess: (d) => qc.setQueryData(CHAVE, d) });
}
