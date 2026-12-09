// WhatsApp dos SDRs (espelho, somente leitura). A lista atualiza sozinha; as mensagens NÃO:
// cada chamada de wa_espelho_conversa_mensagens grava um log de acesso, então só busca ao abrir, em "Atualizar" e em "Carregar mais antigas".
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { WA_MENSAGENS_POR_PAGINA, type ConversaEspelho } from '@/lib/waEspelho';

export type MensagemEspelho = Database['public']['Functions']['wa_espelho_conversa_mensagens']['Returns'][number];
export interface InstanciaEspelho { id: string; nome: string | null; status: string | null; aviso: string | null; aviso_resolvido_em: string | null; last_event_at: string | null }

const unicos = (ids: (string | null)[]) => [...new Set(ids.filter(Boolean) as string[])];
// Consultas separadas por .in(), em lotes, para não estourar o tamanho da URL (sem join embutido: há FKs ambíguas).
async function emLotes<T>(ids: string[], buscar: (lote: string[]) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const partes: string[][] = [];
  for (let i = 0; i < ids.length; i += 100) partes.push(ids.slice(i, i + 100));
  const respostas = await Promise.all(partes.map(buscar));
  return respostas.flatMap(r => { if (r.error) throw r.error; return r.data || []; });
}

export function useWaEspelhoInstancias() {
  return useQuery({ queryKey: ['wa-espelho', 'instancias'], refetchInterval: 60_000, queryFn: async (): Promise<InstanciaEspelho[]> => {
    const { data, error } = await supabase.from('wa_espelho_instancias').select('id, nome, status, aviso, aviso_resolvido_em, last_event_at').order('nome');
    if (error) throw error;
    return data || [];
  } });
}

export function useWaEspelhoConversas() {
  return useQuery({ queryKey: ['wa-espelho', 'conversas'], refetchInterval: 60_000, queryFn: async (): Promise<ConversaEspelho[]> => {
    const { data, error } = await supabase.from('wa_espelho_conversas')
      .select('id, instancia_id, owner_profile_id, contact_id, deal_id, vinculo_metodo, phone_e164, nome_contato, lid, primeira_msg_em, ultima_msg_em, ultima_direcao, aguardando_resposta_desde, total_in, total_out')
      .order('ultima_msg_em', { ascending: false, nullsFirst: false })
      .limit(300);
    if (error) throw error;
    const linhas = data || [];
    const [perfis, contatos, deals] = await Promise.all([
      emLotes(unicos(linhas.map(c => c.owner_profile_id)), ids => supabase.from('profiles').select('id, full_name').in('id', ids)),
      emLotes(unicos(linhas.map(c => c.contact_id)), ids => supabase.from('crm_contacts').select('id, name').in('id', ids)),
      emLotes(unicos(linhas.map(c => c.deal_id)), ids => supabase.from('crm_deals').select('id, name, stage_id').in('id', ids)),
    ]);
    const etapas = await emLotes(unicos(deals.map(d => d.stage_id)), ids => supabase.from('crm_stages').select('id, stage_name').in('id', ids));
    const sdr = new Map(perfis.map(p => [p.id, p.full_name])), contato = new Map(contatos.map(c => [c.id, c.name]));
    const deal = new Map(deals.map(d => [d.id, d])), etapa = new Map(etapas.map(e => [e.id, e.stage_name]));
    return linhas.map(c => {
      const d = c.deal_id ? deal.get(c.deal_id) : undefined;
      return { ...c, sdr: (c.owner_profile_id && sdr.get(c.owner_profile_id)) || null, contato: (c.contact_id && contato.get(c.contact_id)) || null, deal: d?.name || null, etapa: (d?.stage_id && etapa.get(d.stage_id)) || null };
    });
  } });
}

/** Páginas em ordem DESC (mais nova primeiro), como a RPC devolve. Sem atualização automática: cada chamada registra acesso. */
export function useWaEspelhoMensagens(conversaId: string | null) {
  return useInfiniteQuery({
    queryKey: ['wa-espelho', 'mensagens', conversaId], enabled: !!conversaId,
    staleTime: Infinity, gcTime: 0, retry: false, refetchInterval: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<MensagemEspelho[]> => {
      const { data, error } = await supabase.rpc('wa_espelho_conversa_mensagens', { p_conversa: conversaId!, p_antes: pageParam ?? undefined, p_limite: WA_MENSAGENS_POR_PAGINA });
      if (error) throw error;
      return data || [];
    },
    getNextPageParam: ultima => ultima.length < WA_MENSAGENS_POR_PAGINA ? undefined : ultima[ultima.length - 1].enviada_em,
  });
}
