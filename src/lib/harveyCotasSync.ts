import type { MesRelatorio } from './relatorioCota';

export type RelatorioCotaV2 = {
  tipo: 'consorcio.relatorio_cota.v2'; mes_referencia: string;
  cota: { id: string; cliente: string | null; documento: string | null; email: string | null; grupo: string | null; cota: string | null; valor_credito: number;
    tipo_produto: string | null; tipo_produto_label: string | null; administradora: string | null; data_contratacao: string | null;
    status: 'ativa' | 'contemplada' | 'descontemplada' | 'cancelada' | 'quitada'; data_contemplacao: string | null; motivo_contemplacao: string | null };
  adimplencia: { situacao: 'adimplente' | 'em_atraso' | 'sem_informacao'; parcelas_pagas: number; parcelas_total: number; parcelas_em_atraso: number;
    valor_pago: number; valor_em_atraso: number; proxima_parcela: { numero: number; vencimento: string; valor: number } | null; atualizado_em: string };
  meses: MesRelatorio[];
};
export type ExecucaoHarvey = {
  id: string; origem: 'manual' | 'automatico'; status: 'em_andamento' | 'concluida' | 'interrompida'; iniciado_em: string; ultimo_passo_em: string; finalizado_em: string | null;
  filtro_card_ids: string[] | null; disparado_por_nome?: string | null; examinadas: number; enviadas: number; erros: number; sem_documento: number; canceladas: number; mensagem: string | null;
};
export type CotaPendenciaHarvey = { card_id: string; cliente: string; grupo: string | null; cota: string | null; erro?: string; em?: string; tentativas?: number; enviada?: boolean; status?: string };
export type PainelHarvey = { execucao: ExecucaoHarvey | null; ultima_completa: ExecucaoHarvey | null;
  totais: { carteira: number; no_harvey: number; com_erro: number; nunca_enviadas: number; sem_documento: number; encerradas: number };
  erros: CotaPendenciaHarvey[]; sem_documento: CotaPendenciaHarvey[] };
export const STATUS_COTA_HARVEY = { ativa: 'Ativa', contemplada: 'Contemplada', descontemplada: 'Descontemplada', cancelada: 'Cancelada', quitada: 'Quitada' };
export const SITUACAO_HARVEY = { adimplente: 'Adimplente', em_atraso: 'Em atraso', sem_informacao: 'Sem informação' };
/** Só os examinados sem erro/envio foram dispensados por conteúdo igual. */
export const semMudancaHarvey = (e: Pick<ExecucaoHarvey, 'examinadas' | 'enviadas' | 'erros'>) => Math.max(0, e.examinadas - e.enviadas - e.erros);
export const resumoHarvey = (e: ExecucaoHarvey) => `${e.enviadas} enviada(s), ${semMudancaHarvey(e)} sem mudança, ${e.erros} com erro, ${e.sem_documento} enviada(s) sem documento e ${e.canceladas} cancelada(s) enviada(s).`;

/** CSV só de pendências; protege contra fórmulas em planilhas. */
export function csvPendenciasHarvey(linhas: CotaPendenciaHarvey[]) {
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+@\-\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  return '\uFEFF' + [['Cliente', 'Grupo', 'Cota', 'ID', 'Erro', 'Tentativas'], ...linhas.map((l) => [l.cliente, l.grupo, l.cota, l.card_id, l.erro, l.tentativas])]
    .map((r) => r.map(cell).join(';')).join('\r\n');
}
