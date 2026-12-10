export interface Titulo { id: string; product_code: string | null; product_name: string | null; sale_date: string | null; contratado: number; pago: number; n_parc: number; n_pagas: number; n_atras: number; prox: string | null; reembolsado: boolean; }
export interface Cota { id: string; grupo: string | null; cota: string | null; valor_credito: number | null; status: string | null; data_contratacao: string | null; n_pagas: number; n_atras: number; prox: string | null; }
export interface Dados360 {
  contato: { id: string; name: string; email: string | null; phone: string | null; created_at: string; tags: string[] | null };
  registros_unificados: number; primeiro_contato: string | null; primeira_compra: string | null;
  sdr: string | null; closer: string | null; pos_venda: { id: string; stage_name: string; gerente: string | null } | null;
  titulos: Titulo[]; cotas: Cota[]; creditos: { id: string; banco: string; modalidade: string; valor_credito: number; status: string; data_assinatura: string }[];
}
export interface EventoOS { tipo: string; acao: string | null; descricao: string | null; de: string | null; para: string | null; motivo: string | null; autor: string | null; ts: string | null }
export interface OS { id: string; numero_os: string | null; tipo_credito: string | null; status: string | null; valor_solicitado: number | null; valor_imovel: number | null; prazo_meses: number | null; responsavel: string | null; atribuido_em: string | null; criado_em: string | null; atualizado_em: string | null; eventos: EventoOS[] }
export interface PreAnalise { id: string; faixa: string | null; score: number | null; valor_aprovado: number | null; taxa_anual: number | null; prazo_meses: number | null; parcela_max: number | null; renda_considerada: number | null; restricao_ativa: boolean | null; motivos: string[] | null; simulado: boolean | null; expira_em: string | null; criado_em: string | null }
export interface Aporte { id: string; investimento_id: string | null; valor: number | null; data_aporte: string | null; tipo: string | null; status: string | null; assinado_em: string | null; pago_em: string | null }
export interface Negocio { id: string; pipeline: string | null; bu?: string | null; bu_rotulo?: string | null; etapa: string | null; valor: number | null; dono: string | null; criado: string; atualizado: string; arquivado: boolean }
export interface Extra360 {
  os: OS[]; preanalises: PreAnalise[]; aportes: Aporte[];
  pos_venda_deal_id: string | null; pos_venda_entrada: string | null; gerente_atribuido_em: string | null;
  jornada: { etapa_atual: string; historico: Record<string, string | null> } | null;
  negocios: Negocio[]; documentos: { id: string; nome: string | null; tipo: string | null; criado: string }[];
  interacoes_90d: number;
  gerente_onboarding?: GerenteOnboarding | null;
  selo?: { selo: string; rotulo: string; motivo: string; harvey_ativo: boolean; vitalicio?: boolean; tem_holding: boolean; tem_consorcio: boolean; em_dia: boolean; parcelas_vencidas: number; tem_os: boolean; tem_a003: boolean; dica?: string; dica_resumida?: string; cadastro_fonte?: 'harvey' | 'provisoria' } | null;
  cadastro?: Cadastro | null; renovacao?: RenovacaoResumo | null; cartas?: Carta[];
  pesos: { fator: string; rotulo: string; peso: number }[] | null;
}
export interface Cadastro { fonte: 'harvey'; ativo: boolean; inativo: boolean; inativado_em: string | null; motivo_inativo: string | null; vitalicio: boolean; data_fim: string | null; dias_restantes: number | null; expirada_em: string | null; produto: string | null }
export interface RenovacaoResumo { ativo: boolean; inativo: boolean; vitalicio: boolean; elegivel: boolean; inconsistencia: boolean; situacao: 'expirado' | 'inativo' | 'vence_90' | null; caso: 'inconsistencia' | 'renovou_e_expirou' | 'nunca_comprou' | 'renovacao_anterior' | 'nao_elegivel'; a006_em: string | null; expirada_em: string | null; dias_restantes: number | null }
export interface Carta { id: string; grupo: string | null; cota: string | null; valor_credito: number | null; status: string | null; tipo_bem: 'imovel' | 'veiculo'; cancelada: boolean; cancelada_em: string | null; motivo_cancelamento: string | null; data_contratacao: string | null }
export const TIPO_BEM = { imovel: 'Imóvel', veiculo: 'Veículo' } as const;
export interface Evento { ts: string; tipo: string; bu: string; titulo: string; detalhe: string | null; ator: string | null; deal_id: string | null; }

export const brl = (v: number | null | undefined) => (Number(v ?? 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const dt = (d?: string | null, hora = false) =>
  d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleString('pt-BR', hora
    ? { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' }) : 'sem dado';
export const mesAno = (d?: string | null) => d ? new Date(d).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }) : 'sem dado';

export const STATUS_OS: Record<string, string> = {
  ficha_pendente: 'Ficha pendente', documentos_pendentes: 'Documentos pendentes', docs_aprovados: 'Documentos aprovados',
  em_analise: 'Em análise', revisao_solicitada: 'Revisão solicitada', aprovado: 'Aprovado', contrato_assinado: 'Contrato assinado',
  rejeitado: 'Rejeitado', desistencia: 'Desistência',
};
export const statusOS = (s?: string | null) => (s ? STATUS_OS[s] ?? s : 'sem dado');
export const FASES: { k: string; n: string }[] = [
  { k: 'f3', n: 'Onboarding & Boas-vindas' }, { k: 'f4', n: 'Acesso ao HARVEY' }, { k: 'f5', n: 'Gerentes de Conta' },
  { k: 'f6', n: 'Projeto Imobiliário' }, { k: 'f7', n: 'Crédito & Recursos' }, { k: 'f8', n: 'MCF Alavancagem' },
];

export interface TrocaGerente { de: string | null; para: string | null; em: string; por: string | null; origem: string }
export interface GerenteOnboarding {
  gerente: { nome: string | null; dono_nao_gerente: string | null; desde: string | null; historico: TrocaGerente[] };
  primeiro_contato: { em: string; tipo: string; dias_desde_compra: number | null; dias_desde_atribuicao: number | null } | null;
  onboarding: { etapa_atual: string; historico: Record<string, string | null>; fonte: Record<string, string>; harvey_confirmado: boolean; perdido: boolean };
}
/** Dias corridos (São Paulo) entre duas datas; null se faltar alguma. */
export const diasEntre = (de?: string | null, ate?: string | null) => {
  if (!de || !ate) return null;
  const f = (d: string) => new Date(new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) + 'T00:00:00Z').getTime();
  return Math.round((f(ate) - f(de)) / 86400000);
};

export const statusAporte = (s?: string | null) => {
  const v = (s ?? '').toLowerCase();
  if (v === 'valido') return 'Válido';
  if (v === 'pendente_assinatura') return 'Em andamento · aguardando assinatura';
  if (v === 'assinado_pendente_pagamento') return 'Em andamento · aguardando pagamento';
  return s ?? 'sem dado';
};
