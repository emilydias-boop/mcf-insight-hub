// Leituras do Painel do CEO por unidade e do ranking. Todas checam admin no banco.
// As funções não estão em types.ts: chamadas sem tipo de propósito.
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SEMANA_INICIO_PADRAO, ehDiaSemana, numeroDoDia, type DiaSemanaId } from "@/lib/ceoPainel";

export type BuId = "incorporador" | "consorcio" | "pos_venda" | "credito";
export type CardNum = { n: number; valor: number; distintos: number };
export type GrupoNum = { grupo: string; n: number; valor: number };
export type ResumoBU = {
  cards: Record<string, CardNum>;
  turnos: Record<string, Record<string, number>>;
  grupos: Record<string, GrupoNum[]>;
  extras: any;
  periodo: { ini: string; fim: string; dias: number; dias_uteis: number };
  gerado_em: string;
};
export type LinhaRanking = { pessoa_id: string; pessoa: string; n: number; valor: number; distintos: number };
export type Registro = {
  metrica: string; ts: string | null; turno: string; pessoa_id: string; pessoa: string; grupo: string | null;
  registro_tipo: string; registro_id: string | null; titulo: string; detalhe: string | null; valor: number | null; extra: any; total: number;
};
export type FilaPV = { deal_id: string; cliente: string; gerente: string; entrada_em: string; contato_em: string | null; horas_uteis: number; vence_em: string; situacao: string };
export type OsSla = {
  os_id: string; numero_os: string | null; cliente: string; contact_id: string | null; status: string; status_rotulo: string; responsavel: string;
  valor: number | null; entrada_em: string | null; estimada: boolean; horas: number | null; vence_em: string | null; situacao: string;
};
export type LinhaRk = {
  papel: "sdr" | "closer"; bu: string; pessoa_id: string; pessoa: string; contratos: number; produtos: number; pontos: number;
  meses: number | null; meses_periodo: number; media: number | null; tempo_menor: boolean; inicio: string | null; fim: string | null;
};
export type VendaRk = { tipo: string; ts: string | null; cliente: string; produto: string; valor: number | null; registro_tipo: string; registro_id: string | null; regra: string; pontos: number; total: number };
export type Peso = { chave: string; pontos: number; descricao: string; atualizado_em: string };

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (supabase.rpc as any)(fn, args);
  if (error) throw error;
  return data as T;
}
const MIN5 = 5 * 60_000;
export const POR_PAGINA = 50;

export function useCeoBuResumo(bu: BuId, ini: string, fim: string, turno: string | null, pessoa: string | null) {
  return useQuery({
    queryKey: ["ceo-bu-resumo", bu, ini, fim, turno, pessoa],
    staleTime: MIN5, placeholderData: keepPreviousData,
    queryFn: () => rpc<ResumoBU>("ceo_bu_resumo", { p_bu: bu, p_ini: ini, p_fim: fim, p_turno: turno, p_pessoa: pessoa }),
  });
}
export function useCeoBuRanking(bu: BuId, ini: string, fim: string, metrica: string | null, turno: string | null) {
  return useQuery({
    queryKey: ["ceo-bu-ranking", bu, ini, fim, metrica, turno],
    enabled: !!metrica, staleTime: MIN5,
    queryFn: () => rpc<LinhaRanking[]>("ceo_bu_ranking", { p_bu: bu, p_ini: ini, p_fim: fim, p_metrica: metrica, p_turno: turno }),
  });
}
export function useCeoBuRegistros(bu: BuId, ini: string, fim: string, metrica: string | null, turno: string | null, pessoa: string | null, grupo: string | null, pagina: number) {
  return useQuery({
    queryKey: ["ceo-bu-registros", bu, ini, fim, metrica, turno, pessoa, grupo, pagina],
    enabled: !!metrica, staleTime: MIN5, placeholderData: keepPreviousData,
    queryFn: () => rpc<Registro[]>("ceo_bu_registros", {
      p_bu: bu, p_ini: ini, p_fim: fim, p_metrica: metrica, p_turno: turno, p_pessoa: pessoa, p_grupo: grupo,
      p_limit: POR_PAGINA, p_offset: (pagina - 1) * POR_PAGINA,
    }),
  });
}
export function useCeoPosVendaFila(ativo: boolean) {
  return useQuery({ queryKey: ["ceo-pos-venda-fila"], enabled: ativo, staleTime: MIN5, queryFn: () => rpc<FilaPV[]>("ceo_pos_venda_fila") });
}
export type FilaRenovacao = { deal_id: string; cliente: string; gerente: string; entrada_em: string; contato_em: string | null; horas_uteis: number; situacao: string };
export function useCeoPosVendaFilaRenovacao(ativo: boolean) {
  return useQuery({ queryKey: ["ceo-pos-venda-fila-renovacao"], enabled: ativo, staleTime: MIN5, queryFn: () => rpc<FilaRenovacao[]>("ceo_pos_venda_fila_renovacao") });
}
export type SlaResumo = { status: string; rotulo: string; n: number; vencido: number; atencao: number; no_prazo: number; estimadas: number; valor: number };
export function useCeoCreditoSlaResumo() {
  return useQuery({ queryKey: ["ceo-credito-sla-resumo"], staleTime: MIN5, queryFn: () => rpc<SlaResumo[]>("ceo_credito_sla_resumo") });
}
export function useCeoCreditoSlaRegistros(status: string | null, situacao: string | null, pagina: number) {
  return useQuery({
    queryKey: ["ceo-credito-sla-registros", status, situacao, pagina], staleTime: MIN5, placeholderData: keepPreviousData,
    queryFn: () => rpc<{ total: number; registros: OsSla[] }>("ceo_credito_sla_registros", { p_status: status, p_situacao: situacao, p_limit: 25, p_offset: (pagina - 1) * 25 }),
  });
}
/** Metas de ceo_metas: vêm da mesma leitura (e do mesmo cache) do Resumo. */
export function useCeoMetas() {
  return useQuery({
    queryKey: ["ceo-painel"], staleTime: 10 * 60_000,
    queryFn: () => rpc<any>("ceo_painel"),
    select: (d: any) => (d?.metas ?? {}) as Record<string, { valor: number; unidade: string; descricao: string }>,
  });
}

export function useCeoRanking(ini: string, fim: string) {
  return useQuery({ queryKey: ["ceo-ranking", ini, fim], staleTime: MIN5, placeholderData: keepPreviousData, queryFn: () => rpc<LinhaRk[]>("ceo_ranking", { p_ini: ini, p_fim: fim }) });
}
export function useCeoRankingVendas(ini: string, fim: string, papel: string | null, pessoa: string | null, bu: string | null, pagina: number) {
  return useQuery({
    queryKey: ["ceo-ranking-vendas", ini, fim, papel, pessoa, bu, pagina],
    enabled: !!papel && !!pessoa, staleTime: MIN5, placeholderData: keepPreviousData,
    queryFn: () => rpc<VendaRk[]>("ceo_ranking_vendas", { p_ini: ini, p_fim: fim, p_papel: papel, p_pessoa: pessoa, p_bu: bu, p_limit: POR_PAGINA, p_offset: (pagina - 1) * POR_PAGINA }),
  });
}
export function useCeoPesos() {
  return useQuery({
    queryKey: ["ceo-ranking-pesos"],
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)("ceo_ranking_pesos").select("chave,pontos,descricao,atualizado_em").order("chave");
      if (error) throw error;
      return (data ?? []) as Peso[];
    },
  });
}
export function useSalvarPeso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ chave, pontos }: { chave: string; pontos: number }) => {
      const { data, error } = await (supabase.from as any)("ceo_ranking_pesos").update({ pontos }).eq("chave", chave).select("chave");
      if (error) throw error;
      if (!data?.length) throw new Error("Só administradores alteram os pontos do ranking.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ceo-ranking-pesos"] });
      qc.invalidateQueries({ queryKey: ["ceo-ranking"] });
      qc.invalidateQueries({ queryKey: ["ceo-ranking-vendas"] });
    },
  });
}
// ---------- semana configurável (ceo_config, só admin) ----------
/** Dia de início da semana: ?semana_inicio=qui vale só para a visita; sem ele, usa o padrão salvo pelo admin. */
export function useSemanaInicio() {
  const [params] = useSearchParams();
  const cfg = useQuery({
    queryKey: ["ceo-config"], staleTime: 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)("ceo_config").select("chave,valor");
      if (error) throw error;
      return Object.fromEntries(((data ?? []) as { chave: string; valor: string }[]).map((l) => [l.chave, l.valor])) as Record<string, string>;
    },
  });
  const salvo = cfg.data?.semana_inicio;
  const padraoId: DiaSemanaId = ehDiaSemana(salvo) ? salvo : SEMANA_INICIO_PADRAO;
  const pedido = params.get("semana_inicio")?.toLowerCase().slice(0, 3);
  const id: DiaSemanaId = ehDiaSemana(pedido) ? pedido : padraoId;
  return { id, padraoId, inicio: numeroDoDia(id), temporario: id !== padraoId, carregando: cfg.isLoading };
}
export function useSalvarSemanaInicio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (valor: DiaSemanaId) => {
      const { data, error } = await (supabase.from as any)("ceo_config").update({ valor }).eq("chave", "semana_inicio").select("chave");
      if (error) throw error;
      if (!data?.length) throw new Error("Só administradores alteram o dia de início da semana.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ceo-config"] }),
  });
}

// ---------- Pós-Venda → Consórcio ----------
export type LinhaPvConsorcio = {
  pessoa_id?: string; pessoa?: string; encaminhamentos: number; clientes: number; clientes_com_carta: number;
  cartas: number; propostas: number; valor: number; conversao: number | null; dias_medio: number | null;
};
export type PvConsorcio = { total: LinhaPvConsorcio; grs: LinhaPvConsorcio[]; sem_vinculo: { propostas: number; cartas: number; valor: number } };
export function useCeoPvConsorcio(ini: string, fim: string, turno: string | null, pessoa: string | null) {
  return useQuery({
    queryKey: ["ceo-pv-consorcio", ini, fim, turno, pessoa], staleTime: MIN5, placeholderData: keepPreviousData,
    queryFn: () => rpc<PvConsorcio>("ceo_bu_pv_consorcio", { p_ini: ini, p_fim: fim, p_turno: turno, p_pessoa: pessoa }),
  });
}

/** Primeiro dia com dado de cada indicador da unidade, para a comparação dizer "sem base" em vez de 0. */
export function useCeoBuBases(bu: BuId) {
  return useQuery({
    queryKey: ["ceo-bu-bases", bu], staleTime: 60 * 60_000, retry: false,
    queryFn: () => rpc<Record<string, string | null>>("ceo_bu_bases", { p_bu: bu }),
  });
}
