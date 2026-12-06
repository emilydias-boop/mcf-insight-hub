// Índice de Relacionamento do cliente (Visão 360). Pesos vêm de cliente_indice_pesos (configurável por admin).
// Cada fator vira uma nota 0–100; fator sem dado não entra e seu peso é redistribuído entre os demais.
export interface PesoFator { fator: string; rotulo: string; peso: number }
export interface EntradaIndice {
  meses: number | null;          // tempo de relacionamento desde a 1ª compra
  investido: number | null;      // R$ investido
  produtos: number | null;       // quantidade de produtos ativos
  interacoes90d: number | null;  // interações nos últimos 90 dias
  adimplencia: number | null;    // % de parcelas em dia
}
export interface FatorCalculado extends PesoFator { score: number | null; pesoEfetivo: number }

export const PESOS_PADRAO: PesoFator[] = [
  { fator: 'tempo', rotulo: 'Tempo de relacionamento', peso: 20 },
  { fator: 'valor', rotulo: 'Valor investido', peso: 25 },
  { fator: 'produtos', rotulo: 'Quantidade de produtos', peso: 20 },
  { fator: 'engajamento', rotulo: 'Engajamento', peso: 20 },
  { fator: 'adimplencia', rotulo: 'Adimplência', peso: 15 },
];

const lim = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

export function scoreFator(fator: string, e: EntradaIndice): number | null {
  switch (fator) {
    case 'tempo': return e.meses == null ? null : lim((e.meses / 24) * 100);           // 24 meses = 100
    case 'valor': return e.investido == null || e.investido <= 0 ? (e.investido === 0 ? 0 : null) : lim((e.investido / 200000) * 100); // R$ 200 mil = 100
    case 'produtos': return e.produtos == null ? null : lim((e.produtos / 4) * 100);   // 4 produtos = 100
    case 'engajamento': return e.interacoes90d == null ? null : lim((e.interacoes90d / 10) * 100); // 10 interações em 90 dias = 100
    case 'adimplencia': return e.adimplencia == null ? null : lim(e.adimplencia);
    default: return null;
  }
}

export function calcularIndice(pesos: PesoFator[], e: EntradaIndice): { total: number | null; nota: string; fatores: FatorCalculado[] } {
  const base = pesos.map((p) => ({ ...p, peso: Number(p.peso), score: scoreFator(p.fator, e) }));
  const somaValidos = base.filter((f) => f.score != null).reduce((s, f) => s + f.peso, 0);
  const fatores = base.map((f) => ({ ...f, pesoEfetivo: f.score == null || !somaValidos ? 0 : (f.peso / somaValidos) * 100 }));
  if (!somaValidos) return { total: null, nota: '—', fatores };
  const total = Math.round(fatores.reduce((s, f) => s + (f.score ?? 0) * (f.pesoEfetivo / 100), 0));
  return { total, nota: notaIndice(total), fatores };
}

export function notaIndice(total: number): string {
  if (total >= 90) return 'A+';
  if (total >= 80) return 'A';
  if (total >= 65) return 'B';
  if (total >= 50) return 'C';
  return 'D';
}

export function rotuloSaude(total: number | null): string {
  if (total == null) return 'Sem dado';
  if (total >= 80) return 'Excelente';
  if (total >= 65) return 'Boa';
  if (total >= 50) return 'Regular';
  return 'Em risco';
}
