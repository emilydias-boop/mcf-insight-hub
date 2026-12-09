// Regras de apresentação do RH: contratos PJ, PDI por função e 1:1 mensal. Sem acesso a dados.
export type StatusOneOnOne = 'pendente' | 'realizado' | 'concluido' | 'atrasado' | 'sem_registro';
export const STATUS_ONE_ON_ONE: Record<StatusOneOnOne, { rotulo: string; cor: string }> = {
  pendente: { rotulo: 'Pendente', cor: 'bg-amber-500' },
  realizado: { rotulo: 'Realizado (aguardando ciência)', cor: 'bg-amber-500' },
  concluido: { rotulo: 'Concluído', cor: 'bg-emerald-600' },
  atrasado: { rotulo: 'Atrasado', cor: 'bg-red-600' },
  sem_registro: { rotulo: 'Sem registro', cor: 'bg-muted-foreground/30' },
};
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const competenciaRotulo = (c: string) => `${MESES[Number(c.slice(5, 7)) - 1]}/${c.slice(0, 4)}`;
export const competenciaCurta = (c: string) => `${MESES[Number(c.slice(5, 7)) - 1].slice(0, 3)}/${c.slice(2, 4)}`;
export const dataBR = (d?: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
export const brl = (v?: number | null) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

// Nome do PDF: só o nome (sem pasta), acentos compostos (NFC) e espaços simples.
export const nomeArquivo = (caminho: string) => caminho.split(/[\\/]/).pop()!.normalize('NFC').replace(/\s+/g, ' ').trim();
// Reserva para .zip que estraga acentos: compara ignorando tudo o que não é letra/símbolo simples.
const semAcentuados = (nome: string) => nomeArquivo(nome).replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();

export interface ContratoArquivo { id: string; arquivo: string; storage_path: string | null }
export interface PlanoImportacao<T> { anexar: { item: T; contrato: ContratoArquivo }[]; jaExistentes: string[]; semRegistro: string[] }
/** Casa cada PDF com um contrato pelo nome exato; quem já tem PDF não é enviado de novo; o mesmo contrato nunca recebe dois arquivos. */
export function planejarImportacao<T extends { nome: string }>(itens: T[], contratos: ContratoArquivo[]): PlanoImportacao<T> {
  const exato = new Map(contratos.map(c => [nomeArquivo(c.arquivo), c]));
  const reserva = new Map<string, ContratoArquivo | null>();
  for (const c of contratos) { const k = semAcentuados(c.arquivo); reserva.set(k, reserva.has(k) ? null : c); }
  const plano: PlanoImportacao<T> = { anexar: [], jaExistentes: [], semRegistro: [] };
  const usados = new Set<string>();
  for (const item of itens) {
    const contrato = exato.get(nomeArquivo(item.nome)) ?? reserva.get(semAcentuados(item.nome)) ?? null;
    if (!contrato) plano.semRegistro.push(nomeArquivo(item.nome));
    else if (contrato.storage_path || usados.has(contrato.id)) plano.jaExistentes.push(contrato.arquivo);
    else { usados.add(contrato.id); plano.anexar.push({ item, contrato }); }
  }
  return plano;
}
export const caminhoContrato = (employeeId: string | null, contratoId: string) => `${employeeId ?? 'sem-vinculo'}/contratos-pj/${contratoId}.pdf`;

export interface PessoaContrato {
  pessoa_chave: string; employee_id: string | null; nome: string; parceiro_nome: string;
  vinculo_status: 'vinculado' | 'pendente' | 'divergente'; status_contratual: 'ativo' | 'ex_parceiro' | 'distrato';
  documento_atual: string | null; funcao_atual: string | null; bu_atual: string | null; etapa_atual: string | null; nivel_atual: string | null;
  admissao_sugerida: string | null; admissao_fonte: string | null; admissao_cadastrada: string | null; admissao_divergente: boolean;
  demissao_cadastrada: string | null; rescisao_em: string | null; cadastro_status: string | null;
  total: number; anexados: number; alertas: string[]; so_distrato?: boolean;
  contratos: (ContratoArquivo & { documento: string; tipo: string; assinado_em: string; inicio_vigencia: string | null; rescisao_em: string | null;
    nivel_politica: string | null; remuneracao_fixa: number | null; remuneracao_variavel: string | null; funcao: string | null; bu: string | null; substituicao: boolean; observacao: string | null })[];
}
export const STATUS_CONTRATUAL = { ativo: 'Ativo', ex_parceiro: 'Ex-parceiro', distrato: 'Distrato' } as const;
export const VINCULO = { vinculado: 'Vinculado', pendente: 'Pendente', divergente: 'A confirmar' } as const;
/** Pessoa com distrato e sem cadastro: fica guardada como ex-parceiro, sem contar como pendência de vínculo. */
export const semCadastro = (p: Pick<PessoaContrato, 'status_contratual' | 'employee_id'>) => p.status_contratual === 'distrato' && !p.employee_id;
export const vinculoPendente = (p: PessoaContrato) => p.vinculo_status !== 'vinculado' && !semCadastro(p);
export const distratoComCadastroAtivo = (p: PessoaContrato) => p.status_contratual === 'distrato' && p.cadastro_status === 'ativo';
export const statusContratualRotulo = (p: Pick<PessoaContrato, 'status_contratual' | 'employee_id'>) =>
  p.status_contratual !== 'distrato' ? STATUS_CONTRATUAL[p.status_contratual] : semCadastro(p) ? 'Ex-parceiro (sem cadastro)' : 'Desligado — distrato assinado';
export const temPendencia = (p: PessoaContrato) => vinculoPendente(p) || p.admissao_divergente || p.anexados < p.total || p.alertas.length > 0;
export type FiltroContratos = 'todos' | 'ativos' | 'ex' | 'desligados' | 'pendencias';
export const filtrarPessoas = (ps: PessoaContrato[], f: FiltroContratos) =>
  ps.filter(p => f === 'todos' || (f === 'ativos' && p.status_contratual === 'ativo') || (f === 'ex' && p.status_contratual !== 'ativo') || (f === 'desligados' && p.rescisao_em != null) || (f === 'pendencias' && temPendencia(p)));
export const funcaoRotulo = (p: Pick<PessoaContrato, 'funcao_atual' | 'bu_atual'>) => p.funcao_atual ? [p.funcao_atual, p.bu_atual && `BU ${p.bu_atual}`].filter(Boolean).join(' · ') : '—';

const celula = (v: unknown) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function csvContratos(ps: PessoaContrato[]) {
  const cab = ['Colaborador', 'Nome no contrato', 'Vínculo', 'Status contratual', 'Função atual', 'Nível', 'Documento atual', 'Admissão sugerida', 'Admissão cadastrada', 'Divergente', 'Rescisão', 'PDFs anexados', 'PDFs total', 'Alertas'];
  const linhas = ps.map(p => [p.nome.trim(), p.parceiro_nome, semCadastro(p) ? 'Sem cadastro' : VINCULO[p.vinculo_status], statusContratualRotulo(p), funcaoRotulo(p), p.nivel_atual, p.documento_atual,
    dataBR(p.admissao_sugerida), dataBR(p.admissao_cadastrada), p.admissao_divergente ? 'sim' : 'não', dataBR(p.rescisao_em), p.anexados, p.total, p.alertas.join(' | ')]);
  return '\uFEFF' + [cab, ...linhas].map(l => l.map(celula).join(';')).join('\r\n');
}

export interface LinhaAderencia { nome: string; bu: string | null; gestor_nome: string | null; status: StatusOneOnOne; cobranca_gestor_em: string | null }
export interface GrupoAderencia { grupo: string; total: number; concluidos: number; realizados: number; pendentes: number; atrasados: number; cobrancas: number; pct: number }
/** Aderência do mês por gestor ou por BU: % = concluídos ÷ total do grupo. */
export function aderenciaPor(linhas: LinhaAderencia[], chave: 'gestor_nome' | 'bu'): GrupoAderencia[] {
  const grupos = new Map<string, GrupoAderencia>();
  for (const l of linhas) {
    const nome = l[chave]?.trim() || (chave === 'bu' ? 'Sem BU' : 'Sem gestor definido');
    const g = grupos.get(nome) ?? { grupo: nome, total: 0, concluidos: 0, realizados: 0, pendentes: 0, atrasados: 0, cobrancas: 0, pct: 0 };
    g.total++; if (l.status === 'concluido') g.concluidos++; else if (l.status === 'realizado') g.realizados++; else if (l.status === 'atrasado') g.atrasados++; else g.pendentes++;
    if (l.cobranca_gestor_em) g.cobrancas++;
    grupos.set(nome, g);
  }
  return [...grupos.values()].map(g => ({ ...g, pct: Math.round((g.concluidos / g.total) * 100) })).sort((a, b) => a.pct - b.pct || a.grupo.localeCompare(b.grupo, 'pt-BR'));
}
export const linhasParaLista = (texto: string) => texto.split('\n').map(l => l.trim()).filter(Boolean);
