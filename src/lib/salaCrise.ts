import { supabase } from '@/integrations/supabase/client';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const scdb = supabase as any;

export const STATUS_SC: Record<string, string> = {
  novo: 'Novo', delegado: 'Delegado', em_tratativa: 'Em tratativa', aguardando_cliente: 'Aguardando cliente',
  resolvido: 'Resolvido', encerrado: 'Encerrado', reaberto: 'Reaberto', mesclado: 'Mesclado',
};
export const GRAVIDADE: Record<string, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta', critica: 'Crítica' };
export const CANAL: Record<string, string> = {
  link_publico: 'Link público', interno: 'Interno', whatsapp: 'WhatsApp', telefone: 'Telefone', email: 'E-mail', reuniao: 'Reunião', outro: 'Outro',
};
export const BUS_SC = [
  { v: 'incorporador', l: 'Incorporador' }, { v: 'consorcio', l: 'Consórcio' }, { v: 'credito', l: 'Crédito' }, { v: 'pos_venda', l: 'Pós-Venda' },
  { v: 'leilao', l: 'Leilão' }, { v: 'solar', l: 'Solar' }, { v: 'marketing', l: 'Marketing' }, { v: 'projetos', l: 'Projetos' }, { v: 'outro', l: 'Outro' },
];
export const CAUSAS = ['Atendimento', 'Comunicação', 'Prazo', 'Cobrança / financeiro', 'Produto', 'Processo interno', 'Expectativa comercial', 'Outro'];

export interface CasoResumo {
  id: string; protocolo: string; status: string; gravidade: string; bu: string | null; produto: string | null; tipo: string | null;
  canal: string; nome: string; contact_id: string | null; cliente: string | null; sem_vinculo: boolean;
  responsavel_id: string | null; responsavel: string | null; responsavel_bu: string | null; autor: string | null;
  created_at: string; delegado_em: string | null; prazo_delegacao: string; prazo_solucao: string;
  pausado_desde: string | null; sla_pausado_segundos: number; sla_delegacao_horas: number; sla_solucao_horas: number;
  resolvido_em: string | null; encerrado_em: string | null; mesclado_em: string | null; pode_ver: boolean; pode_tratar: boolean;
}

export type CorSla = 'verde' | 'amarelo' | 'vermelho' | 'pausado' | 'cumprido' | 'estourado';

/**
 * Situação de um prazo. Amarelo a partir de 75% do tempo consumido.
 * O prazo de solução já inclui as pausas encerradas; enquanto estiver pausado, o tempo corrente da pausa também é somado.
 */
export function situacaoSla(inicio: string, prazo: string, concluidoEm: string | null, pausadoDesde: string | null = null, agora = Date.now()) {
  const ini = new Date(inicio).getTime();
  let fim = new Date(prazo).getTime();
  if (pausadoDesde) fim += agora - new Date(pausadoDesde).getTime();
  if (concluidoEm) {
    const c = new Date(concluidoEm).getTime();
    return { cor: (c <= fim ? 'cumprido' : 'estourado') as CorSla, restanteMs: fim - c };
  }
  const restante = fim - agora;
  if (pausadoDesde) return { cor: 'pausado' as CorSla, restanteMs: restante };
  const usado = (agora - ini) / Math.max(fim - ini, 1);
  return { cor: (restante < 0 ? 'vermelho' : usado >= 0.75 ? 'amarelo' : 'verde') as CorSla, restanteMs: restante };
}

export function fmtRestante(ms: number) {
  const neg = ms < 0; const m = Math.round(Math.abs(ms) / 60000);
  const h = Math.floor(m / 60); const d = Math.floor(h / 24);
  const txt = d >= 1 ? `${d}d ${h % 24}h` : h >= 1 ? `${h}h ${m % 60}min` : `${m}min`;
  return neg ? `vencido há ${txt}` : `faltam ${txt}`;
}

export const COR_SLA: Record<CorSla, string> = {
  verde: 'border-primary/40 text-primary bg-primary/10',
  amarelo: 'border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)]',
  vermelho: 'border-destructive/40 text-destructive bg-destructive/10',
  pausado: 'border-border text-muted-foreground bg-muted',
  cumprido: 'border-primary/40 text-primary',
  estourado: 'border-destructive/40 text-destructive',
};

export const dtHora = (s: string | null | undefined) => (s ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '—');
