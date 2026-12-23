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
  responsavel_desde?: string | null; visualizado_pelo_responsavel_em?: string | null; primeira_tratativa_em?: string | null;
  reembolso_status?: string | null; reembolso_desde?: string | null;
}
/** Resumo do reembolso ligado ao caso, como o banco devolve a quem vê o caso. */
export interface ReembolsoCasoSC {
  id: string; status: 'solicitado' | 'pendente' | 'pago' | 'cancelado'; valor: number; data_pedido: string; data_prevista_pagamento: string | null; data_pagamento: string | null;
  motivo: string | null; forma: string | null; produto: string | null; solicitante: string | null; recusa_motivo?: string | null;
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

// ---- Alerta persistente do responsável ----
export type EstagioSC = 'nao_visualizado' | 'aberto_sem_tratativa' | 'em_tratativa' | 'resolvido';
export interface MarcosSC {
  status: string; created_at: string; responsavel_id?: string | null; delegado_em?: string | null; resolvido_em?: string | null;
  responsavel_desde?: string | null; visualizado_pelo_responsavel_em?: string | null; primeira_tratativa_em?: string | null;
  reembolso_status?: string | null; reembolso_desde?: string | null;
}
export interface AlertaSC extends MarcosSC { id: string; protocolo: string; cliente: string; bu: string | null; gravidade: string }

/** Estágio do caso delegado e desde quando está nele. Sem responsável (ou mesclado) não há estágio. */
export function estagioCaso(c: MarcosSC): { estagio: EstagioSC; desde: string; aguardandoReembolso?: true; aguardandoAprovacao?: true } | null {
  if (!c.responsavel_id || c.status === 'mesclado') return null;
  if (c.status === 'resolvido' || c.status === 'encerrado') return { estagio: 'resolvido', desde: c.resolvido_em ?? c.created_at };
  // Reembolso "A pagar" no Financeiro: o caso fica no estágio 3 até o pagamento (que encerra) ou o cancelamento (que volta a pedir tratativa).
  // Pedido feito pelo caso ainda sem decisão do Financeiro: também estágio 3, com texto próprio (aprovado vira "A pagar"; recusado volta a pedir tratativa).
  if (aguardandoAprovacao(c)) return { estagio: 'em_tratativa', desde: c.reembolso_desde ?? c.primeira_tratativa_em ?? c.created_at, aguardandoAprovacao: true };
  if (aguardandoReembolso(c)) return { estagio: 'em_tratativa', desde: c.reembolso_desde ?? c.primeira_tratativa_em ?? c.created_at, aguardandoReembolso: true };
  if (c.primeira_tratativa_em) return { estagio: 'em_tratativa', desde: c.primeira_tratativa_em };
  if (c.visualizado_pelo_responsavel_em) return { estagio: 'aberto_sem_tratativa', desde: c.visualizado_pelo_responsavel_em };
  return { estagio: 'nao_visualizado', desde: c.responsavel_desde ?? c.delegado_em ?? c.created_at };
}
export const ESTAGIO_SC: Record<EstagioSC, { rotulo: string; alerta: string; cor: string }> = {
  nao_visualizado: { rotulo: 'Não visualizado', alerta: 'Novo caso delegado a você — abra agora', cor: 'border-destructive/40 text-destructive bg-destructive/10' },
  aberto_sem_tratativa: { rotulo: 'Aberto sem tratativa', alerta: 'Caso aberto, registre a tratativa', cor: 'border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)]' },
  em_tratativa: { rotulo: 'Em tratativa', alerta: 'Tratativa em andamento — registre até a solução', cor: 'border-primary/40 text-primary bg-primary/10' },
  resolvido: { rotulo: 'Resolvido', alerta: 'Resolvido', cor: 'border-border text-muted-foreground bg-muted' },
};
/** Caso em aberto com reembolso "A pagar" no Financeiro. */
export const aguardandoReembolso = (c: { status: string; reembolso_status?: string | null }) =>
  c.reembolso_status === 'pendente' && !['resolvido', 'encerrado', 'mesclado'].includes(c.status);
export const REEMBOLSO_AGUARDANDO = { rotulo: 'Aguardando reembolso', alerta: 'Aguardando pagamento do reembolso pelo Financeiro', cor: 'border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)]' };
/** Caso em aberto com pedido de reembolso aguardando a aprovação do Financeiro (ainda sem baixa no título). */
export const aguardandoAprovacao = (c: { status: string; reembolso_status?: string | null }) =>
  c.reembolso_status === 'solicitado' && !['resolvido', 'encerrado', 'mesclado'].includes(c.status);
export const REEMBOLSO_APROVACAO = { rotulo: 'Aguardando aprovação do Financeiro', alerta: 'Aguardando aprovação do reembolso pelo Financeiro', cor: REEMBOLSO_AGUARDANDO.cor };
/** Selo do reembolso em aberto no caso: aguardando aprovação, aguardando pagamento ou nenhum. */
export const seloReembolso = (c: { status: string; reembolso_status?: string | null }) => (aguardandoAprovacao(c) ? REEMBOLSO_APROVACAO : aguardandoReembolso(c) ? REEMBOLSO_AGUARDANDO : null);
/** Selo e frase do estágio, já considerando o reembolso em aberto. */
export const estagioTexto = (e: { estagio: EstagioSC; aguardandoReembolso?: true; aguardandoAprovacao?: true }) => (e.aguardandoAprovacao ? REEMBOLSO_APROVACAO : e.aguardandoReembolso ? REEMBOLSO_AGUARDANDO : ESTAGIO_SC[e.estagio]);
export const STATUS_REEMBOLSO_SC: Record<string, string> = { solicitado: 'Aguardando aprovação', pendente: 'A pagar', pago: 'Pago', cancelado: 'Cancelado' };
export const brlSC = (v: number | string | null | undefined) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0);
/** Data sem hora (aaaa-mm-dd) em dd/mm/aaaa, sem deslocar o dia pelo fuso. */
export const dtDia = (s: string | null | undefined) => (s ? String(s).slice(0, 10).split('-').reverse().join('/') : '—');
/** Estágios 1 e 2 pedem ação imediata (modal); o 3 fica como aviso menos invasivo. */
export const alertaUrgente = (c: MarcosSC) => { const e = estagioCaso(c)?.estagio; return e === 'nao_visualizado' || e === 'aberto_sem_tratativa'; };
/** Tempo decorrido curto: 5min, 3h 20min, 2d 4h. */
export function fmtDecorrido(desde: string, agora = Date.now()) {
  const m = Math.max(0, Math.floor((agora - new Date(desde).getTime()) / 60000));
  const h = Math.floor(m / 60); const d = Math.floor(h / 24);
  return d >= 1 ? `${d}d ${h % 24}h` : h >= 1 ? `${h}h ${m % 60}min` : `${m}min`;
}
/** Modal aparece quando há pendência urgente, a tela atual não é a de um caso pendente e o usuário não minimizou nesta tela. */
export function alertaComoModal(pend: (MarcosSC & { id: string })[], caminho: string, minimizadoEm: string | null, abertoManual = false) {
  if (!pend.length) return false;
  if (abertoManual) return true;
  const noCaso = pend.some((p) => caminho === `/sala-crise/caso/${p.id}`);
  return pend.some(alertaUrgente) && !noCaso && minimizadoEm !== caminho;
}

// ---- Aviso a quem abriu a reclamação ----
export interface AvisoAberturaSC {
  id: string; protocolo: string; cliente: string; bu: string | null; created_at: string;
  responsavel: string | null; responsavel_bu: string | null; responsavel_desde: string | null; redelegado: boolean;
  tipo?: 'delegacao' | 'encerrado_reembolso' | 'andamento' | 'conclusao'; encerrado_em?: string | null;
  /** Andamento e conclusão: quem abriu só ganha "Ver caso" quando tem acesso ao detalhe. */
  pode_ver?: boolean; status?: string; itens?: ItemAndamentoSC[];
  concluido_em?: string | null; causa_raiz?: string | null; causa_raiz_detalhe?: string | null; solucao?: string | null;
  satisfeito?: string | null; desfecho?: string | null; min_solucao?: number | null;
}
/** Andamento ainda sem ciência de quem abriu: tratativa do responsável (nota, contato, ação) ou mudança de status. */
export interface ItemAndamentoSC { quando: string; por: string | null; tipo: 'nota' | 'contato' | 'acao' | 'status'; texto?: string; de?: string | null; para?: string | null }
export const TIPO_INTERACAO_SC: Record<string, string> = { nota: 'Nota', contato: 'Contato feito', acao: 'Ação tomada' };
/** Tipo do andamento como aparece no aviso: o da interação ou a mudança de status. */
export const rotuloAndamento = (i: Pick<ItemAndamentoSC, 'tipo' | 'de' | 'para'>) =>
  i.tipo === 'status' ? `Status: ${STATUS_SC[i.de ?? ''] ?? i.de ?? '—'} → ${STATUS_SC[i.para ?? ''] ?? i.para ?? '—'}` : TIPO_INTERACAO_SC[i.tipo] ?? i.tipo;
/** Avisos novos (andamento e conclusão) deixam ver o caso sem dar ciência; por isso somem enquanto o caso está aberto na tela e voltam ao sair dela. */
export const avisoInformativo = (a: Pick<AvisoAberturaSC, 'tipo'>) => a.tipo === 'andamento' || a.tipo === 'conclusao';
export const avisosNaTela = <T extends Pick<AvisoAberturaSC, 'id' | 'tipo'>>(avisos: T[], caminho: string) =>
  avisos.filter((a) => !(avisoInformativo(a) && caminho === `/sala-crise/caso/${a.id}`));
/** Título do aviso quando há mais de um. */
export const tituloAvisosAbertura = (avisos: Pick<AvisoAberturaSC, 'tipo'>[]) =>
  avisos.every((a) => (a.tipo ?? 'delegacao') === 'delegacao') ? `${avisos.length} reclamações que você abriu foram delegadas` : `${avisos.length} avisos sobre reclamações que você abriu`;
export const buRotuloSC = (bu: string | null | undefined) => (bu ? BUS_SC.find((b) => b.v === bu)?.l ?? bu : 'sem BU');
/** Frase do aviso a quem abriu: delegação ou redelegação, sempre com o responsável atual. */
export const textoAvisoAbertura = (a: Pick<AvisoAberturaSC, 'protocolo' | 'responsavel' | 'redelegado' | 'tipo'>) =>
  a.tipo === 'andamento' ? `Sua reclamação ${a.protocolo} teve andamento` : a.tipo === 'conclusao' ? `Sua reclamação ${a.protocolo} foi concluída` : a.tipo === 'encerrado_reembolso' ? `Sua reclamação ${a.protocolo} foi encerrada: reembolso pago` : `Sua reclamação ${a.protocolo} foi ${a.redelegado ? 'redelegada' : 'delegada'} a ${a.responsavel?.trim() || 'um novo responsável'}`;

/** Reclamação em aberto que ainda não tem responsável. Mesma regra da contagem do menu (sc_private.sem_delegacao_qtd). */
export const semDelegacao = (c: { responsavel_id: string | null; status: string }) =>
  !c.responsavel_id && !['resolvido', 'encerrado', 'mesclado'].includes(c.status);
/** Texto da dica do menu recolhido. */
export const rotuloSemDelegacao = (n: number) => `Sala de crise · ${n} ${n === 1 ? 'reclamação' : 'reclamações'} sem delegação`;
/** Endereço da fila já filtrada nas reclamações sem delegação. */
export const URL_SEM_DELEGACAO_SC = '/sala-crise?aba=fila&st=sem_delegacao';
