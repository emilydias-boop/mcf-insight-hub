import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  EVENTO_PAPAI_NOEL,
  dispararPapaiNoel,
  ehPeriodoNatal,
  marcarPapaiNoelHoje,
  papaiNoelJaPassouHoje,
  useNatal,
} from "./useNatal";
import { marcarInteracaoNatal, tocarJingleNatal } from "./jingleNatal";
import "./natal.css";

const FRASES = [
  "Ho ho ho! Mais um contratinho!",
  "Ho ho ho! Eu vou cantar na CONFRA!",
  "Ho ho ho! MCF deseja Feliz Natal!",
];
const CHAVE_PROXIMA_FRASE = "mcf_natal_papai_noel_frase";
const BALAO_S = 3.8; // com a entrada e a saída em fade, fica ~3 s visível

/** Índice da próxima frase (sequência 1 → 2 → 3 → 1…); sem leitura, começa pela 1. */
function lerIndiceFrase(): number {
  try {
    const n = Number(window.localStorage.getItem(CHAVE_PROXIMA_FRASE));
    return Number.isInteger(n) && n >= 0 && n < FRASES.length ? n : 0;
  } catch {
    return 0;
  }
}

function salvarProximaFrase(indiceAtual: number): void {
  try {
    window.localStorage.setItem(CHAVE_PROXIMA_FRASE, String((indiceAtual + 1) % FRASES.length));
  } catch {
    /* sem localStorage: segue sem guardar */
  }
}
const CORES_CASA = ["#f4e3c1", "#C0F325", "#fbd5d5", "#cfe8ff", "#ffe08a"];
const CORES_TELHADO = ["#b3142f", "#14532d", "#7c2d12", "#1e3a5f"];
const VOO_S = 10.5; // travessia do trenó (10 a 11 s)
const QUEDA_S = 3.9; // queda das casinhas, na mesma proporção da travessia
const ATRASO_AUTO_MS = 20_000;

type Casa = {
  left: string;
  atraso: number;
  tamanho: number;
  giroA: string;
  giroB: string;
  corpo: string;
  telhado: string;
  laco: boolean;
};
type Rodada = { id: number; indiceFrase: number; frase: string; atrasoBalao: number; casas: Casa[]; total: number };

function novaRodada(): Rodada {
  const largura = Math.max(320, window.innerWidth || 1024);
  const qtd = 8 + Math.floor(Math.random() * 5); // 8 a 12 casinhas
  const casas: Casa[] = Array.from({ length: qtd }, (_, i) => {
    const fracao = 0.06 + (i + Math.random() * 0.6) * (0.86 / qtd);
    // Solta a casinha quando o trenó passa por cima daquele ponto.
    const atraso = (VOO_S * (fracao * largura + 200)) / (largura + 260);
    const giro = 6 + Math.random() * 10;
    return {
      left: `${(fracao * 100).toFixed(1)}%`,
      atraso: Number(atraso.toFixed(2)),
      tamanho: 30 + Math.round(Math.random() * 16),
      giroA: `${i % 2 ? giro : -giro}deg`,
      giroB: `${i % 2 ? -giro * 0.7 : giro * 0.7}deg`,
      corpo: CORES_CASA[i % CORES_CASA.length],
      telhado: CORES_TELHADO[(i * 3) % CORES_TELHADO.length],
      laco: i % 3 === 0,
    };
  });
  const total = Math.max(VOO_S, ...casas.map((c) => c.atraso + QUEDA_S)) + 0.3;
  // O balão fica centralizado na tela (nunca corta) e aparece quando o trenó passa pelo meio.
  const larguraTreno = Math.min(230, Math.max(150, largura * 0.22));
  const meio = (VOO_S * (260 + largura / 2 - larguraTreno / 2)) / (largura + 260);
  const atrasoBalao = Number(Math.max(0, meio - BALAO_S / 2).toFixed(2));
  const indiceFrase = lerIndiceFrase();
  return { id: Date.now(), indiceFrase, frase: FRASES[indiceFrase], atrasoBalao, casas, total };
}

function CasinhaSvg({ casa }: { casa: Casa }) {
  return (
    <svg viewBox="0 0 40 40" width={casa.tamanho} height={casa.tamanho} aria-hidden="true">
      <rect x="7" y="18" width="26" height="19" rx="1.5" fill={casa.corpo} stroke="#1a1a1a" strokeWidth="1" />
      <path d="M3 20 20 5l17 15z" fill={casa.telhado} stroke="#1a1a1a" strokeWidth="1" strokeLinejoin="round" />
      <path d="M6 19.5 20 7.5l14 12" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      <rect x="11" y="26" width="7" height="11" rx="1" fill="#7c4a21" />
      <circle cx="16.3" cy="32" r="0.8" fill="#f5b301" />
      <rect x="22" y="24" width="8" height="7" rx="1" fill="#fff7c2" stroke="#1a1a1a" strokeWidth="0.8" />
      <path d="M26 24v7M22 27.5h8" stroke="#1a1a1a" strokeWidth="0.6" />
      {casa.laco && (
        <g>
          <path d="M7 22.5h26" stroke="#e11d48" strokeWidth="2" />
          <path d="M20 18v19" stroke="#e11d48" strokeWidth="2" opacity="0.85" />
          <path d="M20 18c-5-5-9-1-5 1.5zM20 18c5-5 9-1 5 1.5z" fill="#e11d48" stroke="#9f1239" strokeWidth="0.5" />
          <circle cx="20" cy="18.4" r="1.5" fill="#9f1239" />
        </g>
      )}
    </svg>
  );
}

function TrenoSvg() {
  return (
    <svg viewBox="0 0 230 100" width="100%" aria-hidden="true">
      {/* rédeas */}
      <path d="M104 56 Q135 66 162 54" fill="none" stroke="#7c4a21" strokeWidth="1.5" />
      {/* rena */}
      <g>
        <path d="M158 80l-4 12M168 82l1 11M186 82l4 10M194 78l7 9" stroke="#8a5a34" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="176" cy="68" rx="22" ry="11" fill="#a8693d" />
        <path d="M154 64q-6-3-7 2" stroke="#a8693d" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M190 62l10-14" stroke="#a8693d" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="205" cy="44" rx="10" ry="7.5" fill="#b9794a" />
        <circle cx="214.5" cy="45" r="3.4" fill="#e11d48" />
        <circle cx="206" cy="41.5" r="1.3" fill="#1a1a1a" />
        <path d="M199 38l-4-12M196 31l-6-2M197 27l4-6M204 37l2-13M205 29l6-3M205.500 25l-3-5" stroke="#6b4423" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <path d="M184 58q8 6 14 0" stroke="#e11d48" strokeWidth="2.5" fill="none" />
      </g>
      {/* saco de presentes */}
      <path d="M22 54q-6-22 12-24 16 0 14 24z" fill="#2f8f4e" stroke="#14532d" strokeWidth="1" />
      <path d="M30 31q5 4 10 0" stroke="#f5b301" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Papai Noel */}
      <g>
        <path d="M80 44l14-12" stroke="#d91e3f" strokeWidth="7" strokeLinecap="round" />
        <circle cx="96" cy="30" r="4" fill="#ffffff" />
        <ellipse cx="68" cy="52" rx="17" ry="16" fill="#d91e3f" />
        <path d="M68 37v30" stroke="#ffffff" strokeWidth="4" />
        <circle cx="70" cy="28" r="10.5" fill="#f6cfb0" />
        <path d="M59.500 29q1 15 11 15t10.500-15q-4 5-10.500 5T59.500 29z" fill="#ffffff" />
        <circle cx="66.500" cy="26.500" r="1.2" fill="#1a1a1a" />
        <circle cx="74" cy="26.500" r="1.2" fill="#1a1a1a" />
        <circle cx="70.500" cy="30" r="1.6" fill="#f2a58e" />
        <path d="M59 22q4-20 22-12 4 2 5 8l-5 1q-2-4-5-3 3 3 3 6z" fill="#d91e3f" />
        <rect x="57.500" y="19.500" width="24" height="5" rx="2.500" fill="#ffffff" />
        <circle cx="85" cy="19" r="3.4" fill="#ffffff" />
      </g>
      {/* trenó */}
      <path d="M14 52q0 28 26 28h60q16 0 16-18v-8H88v10H44q-12 0-12-12z" fill="#c81e3a" stroke="#7f1027" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M20 66q6 10 20 10h60q10 0 12-10" fill="none" stroke="#f5b301" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M40 80v10M92 80v10" stroke="#8a5a34" strokeWidth="2.5" />
      <path d="M12 92h98q12 0 14-12" fill="none" stroke="#f5b301" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Papai Noel atravessa a tela soltando casinhas. Disparado pelo clique triplo
 * no logo ou, no máximo uma vez por dia, ~20 s depois de abrir o app.
 */
export function PapaiNoelEasterEgg({ usuarioId }: { usuarioId?: string | null }) {
  const { ativo, efeitosLigados, reduzirMovimento, somLigado } = useNatal();
  const jingleDaRodada = useRef<number | null>(null);
  const [rodada, setRodada] = useState<Rodada | null>(null);
  const [abaOculta, setAbaOculta] = useState<boolean>(() => typeof document !== "undefined" && document.hidden);

  // Recebe o disparo (clique triplo ou automático).
  useEffect(() => {
    if (!ativo) {
      setRodada(null);
      return;
    }
    const aoDisparar = () => {
      if (!ehPeriodoNatal()) return;
      setRodada((atual) => atual ?? novaRodada());
    };
    window.addEventListener(EVENTO_PAPAI_NOEL, aoDisparar);
    return () => window.removeEventListener(EVENTO_PAPAI_NOEL, aoDisparar);
  }, [ativo]);

  // Cada aparição (automática ou clique triplo) avança a sequência de frases.
  const rodadaId = rodada?.id;
  const indiceFrase = rodada?.indiceFrase;
  const totalRodada = rodada?.total;
  useEffect(() => {
    if (rodadaId != null && indiceFrase != null) salvarProximaFrase(indiceFrase);
  }, [rodadaId, indiceFrase]);

  // O navegador só libera som depois de um clique ou tecla do usuário.
  useEffect(() => {
    if (!ativo) return;
    const aoInteragir = () => {
      marcarInteracaoNatal();
      window.removeEventListener("pointerdown", aoInteragir, true);
      window.removeEventListener("keydown", aoInteragir, true);
    };
    window.addEventListener("pointerdown", aoInteragir, true);
    window.addEventListener("keydown", aoInteragir, true);
    return () => {
      window.removeEventListener("pointerdown", aoInteragir, true);
      window.removeEventListener("keydown", aoInteragir, true);
    };
  }, [ativo]);

  // Jingle: começa junto com o trenó, uma vez por passagem. Para na hora se a animação
  // acabar, a aba ficar oculta ou o som for desligado (e não recomeça no meio).
  useEffect(() => {
    if (rodadaId == null || !somLigado || abaOculta) return;
    if (jingleDaRodada.current === rodadaId) return;
    jingleDaRodada.current = rodadaId;
    // A melodia acompanha o trenó; os guizos e o fade vão até o fim da animação.
    return tocarJingleNatal(VOO_S, totalRodada ?? VOO_S);
  }, [rodadaId, totalRodada, somLigado, abaOculta]);

  // Pausa enquanto a aba estiver oculta.
  useEffect(() => {
    const aoMudar = () => setAbaOculta(document.hidden);
    document.addEventListener("visibilitychange", aoMudar);
    return () => document.removeEventListener("visibilitychange", aoMudar);
  }, []);

  // Automático: no máximo 1 vez por dia por usuário.
  useEffect(() => {
    if (!ativo || !efeitosLigados || reduzirMovimento) return;
    if (papaiNoelJaPassouHoje(usuarioId)) return;
    let aguardando = false;
    const tentar = () => {
      if (document.hidden) {
        if (!aguardando) {
          aguardando = true;
          document.addEventListener("visibilitychange", tentar);
        }
        return;
      }
      if (aguardando) {
        aguardando = false;
        document.removeEventListener("visibilitychange", tentar);
      }
      if (papaiNoelJaPassouHoje(usuarioId)) return;
      marcarPapaiNoelHoje(usuarioId);
      dispararPapaiNoel();
    };
    const id = window.setTimeout(tentar, ATRASO_AUTO_MS);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", tentar);
    };
  }, [ativo, efeitosLigados, reduzirMovimento, usuarioId]);

  if (!ativo || !rodada) return null;

  return (
    <div key={rodada.id} className={`natal-ceu${abaOculta ? " natal-pausado" : ""}`} aria-hidden="true">
      {/* "Relógio" invisível: quando termina, tudo sai do DOM (sem timers). */}
      <span
        className="natal-relogio"
        style={{ animationDuration: `${rodada.total}s` }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) setRodada(null);
        }}
      />
      <div className="natal-treno" style={{ animationDuration: `${VOO_S}s` }}>
        <div className="natal-treno-balanco">
          <TrenoSvg />
        </div>
      </div>
      <div className="natal-balao" style={{ animationDelay: `${rodada.atrasoBalao}s`, animationDuration: `${BALAO_S}s` }}>
        {rodada.frase}
      </div>
      {rodada.casas.map((casa, i) => (
        <div
          key={i}
          className="natal-casa"
          style={
            {
              left: casa.left,
              animationDelay: `${casa.atraso}s`,
              animationDuration: `${QUEDA_S}s`,
              "--alt": `${casa.tamanho + 6}px`,
              "--giro-a": casa.giroA,
              "--giro-b": casa.giroB,
            } as CSSProperties
          }
        >
          <CasinhaSvg casa={casa} />
        </div>
      ))}
    </div>
  );
}
