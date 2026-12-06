// Índice de Relacionamento do cliente (Visão 360). Pesos vêm de cliente_indice_pesos (configurável por admin).
// Cada fator vira uma nota 0–100; fator sem dado não entra e seu peso é redistribuído entre os demais.
// A nota A+…D exibida é a do SELO de perfil (calculado no servidor), não uma faixa desta pontuação.
export interface PesoFator { fator: string; rotulo: string; peso: number }
export interface EntradaIndice {
  temHolding: boolean | null;     // aporte holding não cancelado
  temConsorcio: boolean | null;   // carta de consórcio imobiliário ativa
  adimplencia: number | null;     // % de parcelas em dia (financeiro + consórcio); null = sem parcelas
  meses: number | null;           // tempo desde a 1ª compra
  harveyAtivo: boolean | null;    // cadastro ativo no HARVEY
}
export interface FatorCalculado extends PesoFator { score: number | null; pesoEfetivo: number }

export const PESOS_PADRAO: PesoFator[] = [
  { fator: 'investimentos', rotulo: 'Investimentos (holding e consórcio)', peso: 40 },
  { fator: 'adimplencia', rotulo: 'Adimplência', peso: 25 },
  { fator: 'tempo', rotulo: 'Tempo de relacionamento', peso: 20 },
  { fator: 'harvey', rotulo: 'Cadastro ativo no HARVEY', peso: 15 },
];

const lim = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

export function scoreFator(fator: string, e: EntradaIndice): number | null {
  switch (fator) {
    case 'investimentos': {
      if (e.temHolding == null && e.temConsorcio == null) return null;
      const n = (e.temHolding ? 1 : 0) + (e.temConsorcio ? 1 : 0);
      return n === 2 ? 100 : n === 1 ? 70 : 0;
    }
    case 'adimplencia': return e.adimplencia == null ? null : lim(e.adimplencia);
    case 'tempo': return e.meses == null ? null : lim((e.meses / 24) * 100); // linear até 24 meses = 100
    case 'harvey': return e.harveyAtivo == null ? null : e.harveyAtivo ? 100 : 0;
    default: return null;
  }
}

export function calcularIndice(pesos: PesoFator[], e: EntradaIndice): { total: number | null; fatores: FatorCalculado[] } {
  const base = pesos.map((p) => ({ ...p, peso: Number(p.peso), score: scoreFator(p.fator, e) }));
  const somaValidos = base.filter((f) => f.score != null).reduce((s, f) => s + f.peso, 0);
  const fatores = base.map((f) => ({ ...f, pesoEfetivo: f.score == null || !somaValidos ? 0 : (f.peso / somaValidos) * 100 }));
  if (!somaValidos) return { total: null, fatores };
  const total = Math.round(fatores.reduce((s, f) => s + (f.score ?? 0) * (f.pesoEfetivo / 100), 0));
  return { total, fatores };
}

export function rotuloSaude(total: number | null): string {
  if (total == null) return 'Sem dado';
  if (total >= 80) return 'Excelente';
  if (total >= 65) return 'Boa';
  if (total >= 50) return 'Regular';
  return 'Em risco';
}
