import { useRef, useState } from "react";
import type { Grafo, Validacao } from "@/lib/igFluxo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { rpc, isPermError, mensagemErro } from "@/components/marketing/WhatsAppDisparos";

export type AlertaIg = { codigo: string; nivel: string; mensagem: string; o_que_fazer?: string | null };

export type EstadoIg = {
  pode_mexer: boolean;
  pode_ligar_chave: boolean;
  pode_abrir_publico?: boolean;
  pode_admin: boolean;
  motor: "fixo" | "grafo";
  chave: { ativo: boolean; freado_em: string | null; freado_motivo: string | null };
  teto: { hora: number; usadas_hora: number; mensagens_hora: number; mensagens_usadas_hora: number };
  publico_liberado: boolean;
  testadores: string[];
  rodape_entrada: string | null;
  silencio: { de: string | null; ate: string | null };
  entrada_formato_forcado: "botao" | "resposta_rapida" | "texto" | null;
  palavras_reservadas: string[];
  contas: { ig_user_id: string; username: string }[];
  limites: {
    texto_bytes: number; modelo_chars: number; botao_chars: number; botoes_max: number; publica_chars: number; publicas_max: number;
    palavras_max: number; espera_min: number; espera_max_min: number; nos_max: number; rodape_chars: number; link_bytes: number | null;
  };
  diagnostico?: {
    botao_entrada?: { aceitos: number; recusados: number; ultimo_codigo: string | number | null };
    no_envio?: string | null;
    ids?: { iguais: number; diferentes: number; sem_recipient_id: number };
    publico?: { comentarios_de_fora: number; ultimo_em: string | null };
    toque_abre_janela?: { ok: number; recusas: number };
  };
  saude?: { cron_em: string | null; webhook_em: string | null; na_fila: number; andando: number; em_espera: number; incertos_24h: number; recusas_24h: number };
  alertas?: AlertaIg[];
};

export type EstadoFluxo = "rascunho" | "em_teste" | "no_ar" | "pausado" | "arquivado";

export type FluxoItem = {
  regra_id: string;
  nome: string;
  estado: EstadoFluxo;
  gatilho: { palavras: string[]; post: { modo: "todos" | "um"; media_id: string | null } | null } | null;
  palavra_teste: string | null;
  publicada: { versao_id: string; numero: number; publicado_em: string | null } | null;
  tem_rascunho: boolean;
  erros: number;
  avisos: number;
  n7: { entradas: number; enviadas: number; tocaram: number; cliques_unicos?: number } | null;
  atualizado_em: string | null;
};

export const CHAVE_ESTADO = ["ig-fluxos-estado"];
export const CHAVE_LISTA = "ig-fluxos-lista";

export function useIgEstado(opcoes?: { atualizar?: boolean }) {
  return useQuery({
    queryKey: CHAVE_ESTADO,
    queryFn: () => rpc<EstadoIg>("ig_auto_estado"),
    staleTime: 30_000,
    retry: false,
    refetchInterval: opcoes?.atualizar ? 60_000 : false,
  });
}

/** A aba aparece quando o estado já foi lido. Só a falta de permissão (42501) esconde a aba: uma falha passageira na releitura (rede ou erro do servidor) mantém a aba, com o último estado lido. */
export function useIgFluxosVisivel(): boolean {
  const estado = useIgEstado();
  return !!estado.data && !isPermError(estado.error);
}

export function useIgFluxosLista(igUserId: string | null, arquivados: boolean) {
  return useQuery({
    queryKey: [CHAVE_LISTA, igUserId, arquivados],
    queryFn: () => rpc<FluxoItem[]>("ig_auto_fluxos_listar", { p_ig_user_id: igUserId, p_arquivados: arquivados }),
    staleTime: 30_000,
  });
}

/** O erro do PostgREST não é instanceof Error: lê code e message direto do objeto. */
function avisarErro(e: unknown) {
  const err = e as { code?: string; message?: string } | null;
  if (isPermError(e)) toast.error("Você não tem permissão para fazer isso.");
  else if (err?.code === "P0001" && err?.message) toast.error(err.message);
  else toast.error(mensagemErro(e));
}

export function useIgAcao() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const trava = useRef(false);
  const mutacao = useMutation({
    mutationFn: (tarefa: () => Promise<void>) => tarefa(),
    networkMode: "always",
    onError: avisarErro,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: CHAVE_ESTADO });
      void qc.invalidateQueries({ queryKey: [CHAVE_LISTA] });
    },
  });
  async function acao(tarefa: () => Promise<void>) {
    if (trava.current) return;
    trava.current = true; setBusy(true);
    try { await mutacao.mutateAsync(tarefa); } catch { /* Já avisado em onError. */ }
    finally { trava.current = false; setBusy(false); }
  }
  return { busy, acao };
}

export type FluxoAberto = {
  regra: { id: string; nome: string; estado: EstadoFluxo; ig_user_id: string; palavra_teste: string | null };
  rascunho: { versao_id: string; numero: number; revisao: number; grafo: Grafo; validacao: Validacao | null; atualizado_em: string | null } | null;
  publicada: { versao_id: string; numero: number; grafo: Grafo; publicado_em: string | null } | null;
  vivas_por_versao: { numero: number; vivas: number }[];
};
export type PostIg = { media_id: string; shortcode: string | null; permalink: string | null; legenda: string | null; publicado_em: string | null; tipo: string | null; thumbnail_url: string | null };
export type TesteIg = {
  disparo_id: string; username: string | null; comentado_em: string; fase: string; motivo: string | null; resposta_publica_em: string | null;
  passos: { no_id: string; no_tipo: string; resultado: string; formato: string | null; enviado_em: string | null; lida_em: string | null; motivo: string | null; explicacao: string | null }[];
  toques: { no_id: string; botao_id: string; por: string; em: string }[];
  cliques: { no_id: string; botao_id: string; primeiro_clique_em: string }[];
};
export function useIgFluxoAberto(regraId: string) {
  return useQuery({ queryKey: ["ig-fluxo", regraId], queryFn: () => rpc<FluxoAberto>("ig_auto_fluxo_abrir", { p_regra_id: regraId }), staleTime: Infinity, refetchOnWindowFocus: false, refetchOnMount: "always", gcTime: 0, retry: false, networkMode: "always" });
}
export function useIgPosts(igUserId: string | null, busca: string, ligado: boolean) {
  return useQuery({ queryKey: ["ig-fluxo-posts", igUserId, busca], queryFn: () => rpc<PostIg[]>("ig_auto_posts_buscar", { p_ig_user_id: igUserId, p_busca: busca, p_limite: 30 }), enabled: ligado && !!igUserId, staleTime: 60_000 });
}
export function useIgTesteAndamento(regraId: string, ligado: boolean) {
  return useQuery({ queryKey: ["ig-fluxo-teste", regraId], queryFn: () => rpc<TesteIg[]>("ig_auto_fluxo_teste_andamento", { p_regra_id: regraId, p_desde: null }), enabled: ligado, refetchInterval: ligado ? 3000 : false });
}
