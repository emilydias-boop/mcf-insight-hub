// Cobrança do Consórcio — etapa "Regularizado" separada por parcelas do CLIENTE que faltam até a 12ª.
// Só leitura e exportação: nada aqui grava dados nem aciona envio (WhatsApp, e-mail, webhook ou cobrança).
import { hojeSP } from './arCobrancaCalc';
import type { CartaoCobranca } from '@/hooks/useConsorcioCobrancaQuadro';
import type { FiltrosCobranca } from '@/hooks/useConsorcioCobranca';

export interface FaltamAte12 {
  card_id: string; faltam_ate_12: number; proxima_parcela_numero: number | null; proximo_vencimento: string | null;
  documento: string | null; dados: CartaoCobranca;
}
const diaSP = (ts: string) => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const menosDias = (iso: string, dias: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - dias); return d.toISOString().slice(0, 10); };

/** Mesmos filtros que o quadro aplica na coluna, para os chips baterem com o que o cobrador vê. */
export function filtrarFaltam(linhas: FaltamAte12[], f: FiltrosCobranca, hoje = hojeSP()): FaltamAte12[] {
  const busca = (f.busca || '').toLowerCase();
  const limite = f.semContato ? menosDias(hoje, Number(f.semContato)) : null;
  return linhas.filter(({ dados: d }) => {
    if (f.urgentes === 'sim' && !d.urgente) return false;
    if (busca && !`${d.cliente ?? ''} ${d.cota ?? ''} ${d.grupo ?? ''}`.toLowerCase().includes(busca)) return false;
    if (f.grupo && d.grupo !== f.grupo) return false;
    if (f.responsavel && (f.responsavel === 'sem' ? !!d.responsavel_id : d.responsavel_id !== f.responsavel)) return false;
    if (f.atraso) {
      const dias = Number(d.dias_atraso) || 0;
      const ok = f.atraso === '1-30' ? dias >= 1 && dias <= 30 : f.atraso === '31-60' ? dias >= 31 && dias <= 60
        : f.atraso === '61-90' ? dias >= 61 && dias <= 90 : f.atraso === '90+' ? dias > 90 : false;
      if (!ok) return false;
    }
    if (limite && d.ultimo_contato_em && diaSP(d.ultimo_contato_em) > limite) return false;
    return true;
  });
}
/** Grupos existentes, do maior para o menor número de parcelas faltantes. */
export function gruposFaltam(linhas: FaltamAte12[]): { faltam: number; total: number }[] {
  const mapa = new Map<number, number>();
  for (const l of linhas) mapa.set(l.faltam_ate_12, (mapa.get(l.faltam_ate_12) || 0) + 1);
  return [...mapa].map(([faltam, total]) => ({ faltam, total })).sort((a, b) => b.faltam - a.faltam);
}
export const rotuloGrupoFaltam = (n: number) => n === 0 ? 'Pagou até a 12ª' : n === 1 ? '1 parcela' : `${n} parcelas`;
export const seloFaltam = (n: number) => n === 0 ? 'pagou até a 12ª' : n === 1 ? 'falta 1 até a 12ª' : `faltam ${n} até a 12ª`;
export const ordenarFaltam = (linhas: FaltamAte12[]) => [...linhas].sort((a, b) =>
  (a.proximo_vencimento || '9999').localeCompare(b.proximo_vencimento || '9999') || (a.dados.cliente || '').localeCompare(b.dados.cliente || '', 'pt-BR') || a.card_id.localeCompare(b.card_id));

/** 'AAAA-MM-DD' -> 'DD/MM/AAAA' só pelo texto, sem conversão de fuso. */
const dataTexto = (iso: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
// Texto livre que começa com =, +, - ou @ ganha apóstrofo para a planilha não tratar como fórmula.
const celula = (v: unknown, livre = false) => {
  let s = v == null ? '' : String(v);
  if (livre && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
export const CABECALHO_FALTAM = ['Cliente', 'CPF/CNPJ', 'Telefone', 'Grupo', 'Cota', 'Responsável', 'Faltam até a 12ª', 'Próxima parcela', 'Vencimento'];
/** CSV (ponto e vírgula, com BOM para abrir acentuado na planilha). */
export function csvFaltam(linhas: FaltamAte12[]): string {
  const corpo = linhas.map(l => [
    celula(l.dados.cliente, true), celula(l.documento), celula(l.dados.telefone), celula(l.dados.grupo), celula(l.dados.cota),
    celula(l.dados.responsavel || 'Sem responsável', true), celula(l.faltam_ate_12), celula(l.proxima_parcela_numero), celula(dataTexto(l.proximo_vencimento)),
  ].join(';'));
  return '\uFEFF' + [CABECALHO_FALTAM.map(c => celula(c)).join(';'), ...corpo].join('\r\n') + '\r\n';
}
export const arquivoFaltam = (grupo: number | null, hoje = hojeSP()) =>
  `regularizados-${grupo == null ? 'todas' : `faltam-${grupo}`}-${hoje}.csv`;
/** Baixa o arquivo no navegador de quem clicou; não envia nada a lugar nenhum. */
export function baixarCsv(conteudo: string, nome: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
