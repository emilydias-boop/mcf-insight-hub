/** Foto por cota da Consulta da Loteria Federal: só copia o que a tela já calculou, sem recalcular. */
import type { RecomendacaoFaixa } from './contemplacao';

export type LinhaResultadoLoteria = {
  card_id: string;
  grupo: string;
  cota: string | null;
  distancia: number;
  faixa_aplicada: string | null;
  posicao: number;
  vagas: number;
  chance_label: string;
  chance_percent: number;
  /** null = não compensa; 0 = sem lance. */
  percentual_lance_sugerido: number | null;
  valor_lance: number;
  categoria: string;
};

/** Uma linha por cota do grupo, todas as chances (inclusive "Fora"). */
export function linhasResultadoLoteria(recs: RecomendacaoFaixa[], grupo: string, categoria: string): LinhaResultadoLoteria[] {
  return recs
    .filter((r) => r.card.grupo === grupo)
    .map((r) => ({
      card_id: r.card.id,
      grupo,
      cota: r.card.cota ?? null,
      distancia: r.distancia,
      faixa_aplicada: r.faixaAplicada && r.faixaAplicada !== '—' ? r.faixaAplicada : null,
      posicao: r.posicao,
      vagas: r.vagas,
      chance_label: r.chanceLabel,
      chance_percent: r.chancePercent,
      percentual_lance_sugerido: r.percentualSugerido ?? null,
      valor_lance: Number.isFinite(r.valorLance) ? r.valorLance : 0,
      categoria,
    }));
}

export const blocos = <T,>(itens: T[], tamanho = 500): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) out.push(itens.slice(i, i + tamanho));
  return out;
};

export type PosicionamentoMes = {
  numero_loteria: string; numero_aplicado: string | null; distancia: number; faixa_aplicada: string | null;
  posicao: number | null; vagas: number | null; chance_label: string | null; chance_percent: number | null;
  percentual_lance_sugerido: number | null; valor_lance: number | null; consultado_em: string;
};

/** Texto do lance como o cliente vai ler. */
export const rotuloLanceSugerido = (p: Pick<PosicionamentoMes, 'percentual_lance_sugerido'>) =>
  p.percentual_lance_sugerido === null || p.percentual_lance_sugerido === undefined
    ? 'Não compensa'
    : Number(p.percentual_lance_sugerido) === 0
      ? 'Sem lance'
      : `${Number(p.percentual_lance_sugerido).toLocaleString('pt-BR')}%`;
