/**
 * Consulta por Sorteio da Loteria Federal: período MM/AAAA e cálculo separado por grupo.
 * Não muda o motor (faixas, fallback, chance): só aplica o mesmo motor a um grupo de cada vez.
 */
import type { ConsorcioCard } from '@/types/consorcio';
import {
  calcularNumeroAplicado,
  calcularRecomendacoesPorFaixa,
  type FaixaInput,
  type RecomendacaoFaixa,
  type ResultadoFallback,
} from './contemplacao';

export const ERRO_PERIODO = 'Use mês/ano, ex.: 10/2026';

/** Máscara enquanto digita: 102026 → 10/2026. */
export function mascararPeriodo(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 6);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** Só MM/AAAA, mês 01–12 e ano 20AA. */
export const periodoValido = (periodo: string): boolean => /^(0[1-9]|1[0-2])\/20\d{2}$/.test(periodo);

type AssembleiaVagas = { qtd_contemplados?: number | null };

/** Mesma conta de calcularVagasEstimadas (useContemplacaoEngine), sem depender do hook. */
export function vagasDoHistorico(historico: AssembleiaVagas[], fallback: number, limite = 5) {
  if (!historico.length) return { vagas: fallback, media: 0, baseAssembleias: 0 };
  const ultimas = historico.slice(0, limite);
  const soma = ultimas.reduce((acc, h) => acc + (h.qtd_contemplados || 0), 0);
  const media = soma / ultimas.length;
  return { vagas: Math.max(1, Math.round(media)), media, baseAssembleias: ultimas.length };
}

export type ResultadoGrupoLoteria = {
  grupo: string;
  fallback: ResultadoFallback;
  vagas: number;
  media: number;
  baseAssembleias: number;
  recs: RecomendacaoFaixa[];
};

/** Um grupo sozinho: maior cota, número aplicado, posição e vagas só dele. */
export function calcularGrupoLoteria(
  grupo: string,
  cardsDoGrupo: ConsorcioCard[],
  numeroLoteria: string,
  categoria: string,
  faixas: FaixaInput[],
  historico: AssembleiaVagas[],
  vagasFallback = 2,
): ResultadoGrupoLoteria {
  let maxCota = 0;
  for (const c of cardsDoGrupo) {
    const n = parseInt(String(c.cota ?? '').replace(/\D/g, ''), 10);
    if (!isNaN(n) && n > maxCota) maxCota = n;
  }
  if (maxCota === 0) maxCota = 9999;

  const fallback = calcularNumeroAplicado(numeroLoteria, maxCota);
  const { vagas, media, baseAssembleias } = vagasDoHistorico(historico, vagasFallback);
  const recs = calcularRecomendacoesPorFaixa(cardsDoGrupo, fallback.numeroAplicado, categoria, faixas, vagas);
  return { grupo, fallback, vagas, media, baseAssembleias, recs };
}

const ordemGrupo = (a: string, b: string) =>
  (Number(a) - Number(b)) || a.localeCompare(b, 'pt-BR', { numeric: true });

/** Cada grupo calculado separadamente; a junção serve só para exibir (grupo, depois a ordem do próprio grupo). */
export function calcularConsultaLoteria(
  cards: ConsorcioCard[],
  grupos: string[],
  numeroLoteria: string,
  categoria: string,
  faixas: FaixaInput[],
  historicoPorGrupo: Record<string, AssembleiaVagas[] | undefined>,
  vagasFallback = 2,
): { porGrupo: ResultadoGrupoLoteria[]; resultados: RecomendacaoFaixa[] } {
  const porGrupo = [...new Set(grupos)].sort(ordemGrupo).map((g) =>
    calcularGrupoLoteria(
      g,
      cards.filter((c) => String(c.grupo) === g),
      numeroLoteria,
      categoria,
      faixas,
      historicoPorGrupo[g] ?? [],
      vagasFallback,
    ),
  );
  return { porGrupo, resultados: porGrupo.flatMap((g) => g.recs) };
}

/** Texto da base de vagas de um grupo, igual ao aviso que a tela já mostrava. */
export const textoVagasGrupo = (g: Pick<ResultadoGrupoLoteria, 'vagas' | 'media' | 'baseAssembleias'>) =>
  g.baseAssembleias > 0
    ? `média histórica de ${g.media.toFixed(2)} contemplados (${g.baseAssembleias} assembleias) → ${g.vagas} vaga(s) estimadas`
    : `${g.vagas} vaga(s) por padrão (sem histórico)`;
