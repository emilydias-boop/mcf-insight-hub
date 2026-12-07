import { useEffect, useRef, type CSSProperties } from "react";
import { useNatal } from "./useNatal";
import "./natal.css";

const CORES = ["#e11d48", "#16a34a", "#f5b301", "#C0F325"];
const LUZES = Array.from({ length: 16 }, (_, i) => CORES[i % CORES.length]);

// 14 flocos (máximo pedido: 15), com posições fixas para não recalcular a cada render.
const FLOCOS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 9) % 96}%`,
  tamanho: 3 + (i % 3),
  duracao: 10 + ((i * 5) % 9),
  atraso: -((i * 2.3) % 14),
  desvio: `${(i % 2 === 0 ? 1 : -1) * (4 + (i % 4) * 2)}px`,
}));

/** Faixa de luzes + brilho + neve. Coloque como primeiro filho de <Sidebar>. */
export function SidebarNatal() {
  const { ativo, efeitosLigados, reduzirMovimento, alternarEfeitos, somLigado, alternarSom } = useNatal();
  const ref = useRef<HTMLDivElement>(null);

  // Brilho/gradiente natalino no fundo da sidebar (some junto com o componente).
  useEffect(() => {
    if (!ativo) return;
    const alvo = ref.current?.closest('[data-sidebar="sidebar"]');
    alvo?.classList.add("natal-sidebar");
    return () => alvo?.classList.remove("natal-sidebar");
  }, [ativo]);

  if (!ativo) return null;
  const comNeve = efeitosLigados && !reduzirMovimento;

  return (
    <>
      <div ref={ref} className="natal-luzes">
        <div className="natal-fio" aria-hidden="true">
          {LUZES.map((cor, i) => (
            <span key={i} className="natal-luz" style={{ "--cor": cor } as CSSProperties} />
          ))}
        </div>
        {!reduzirMovimento && (
          <button
            type="button"
            className="natal-botao"
            onClick={alternarEfeitos}
            aria-pressed={efeitosLigados}
            aria-label={efeitosLigados ? "Desligar efeitos de Natal" : "Ligar efeitos de Natal"}
            title={efeitosLigados ? "Desligar efeitos de Natal" : "Ligar efeitos de Natal"}
          >
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <path d="M8 1.5v13M2.4 4.75l11.2 6.5M13.6 4.75 2.4 11.25" />
              {!efeitosLigados && <path d="M2 2l12 12" strokeWidth="1.8" />}
            </svg>
          </button>
        )}
        <button
          type="button"
          className="natal-botao"
          onClick={alternarSom}
          aria-pressed={somLigado}
          aria-label={somLigado ? "Desligar som do Papai Noel" : "Ligar som do Papai Noel"}
          title={somLigado ? "Desligar som do Papai Noel" : "Ligar som do Papai Noel"}
        >
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 6.2h2.3L7.6 3.4v9.2L4.300 9.800H2z" />
            {somLigado ? <path d="M10 5.800a3.200 3.200 0 0 1 0 4.400M12 4a5.700 5.700 0 0 1 0 8" /> : <path d="M10.200 6.200l3.600 3.600M13.800 6.200l-3.600 3.600" />}
          </svg>
        </button>
      </div>
      {comNeve && (
        <div className="natal-neve" aria-hidden="true">
          {FLOCOS.map((f, i) => (
            <span
              key={i}
              className="natal-floco"
              style={
                {
                  left: f.left,
                  width: f.tamanho,
                  height: f.tamanho,
                  animationDuration: `${f.duracao}s`,
                  animationDelay: `${f.atraso}s`,
                  "--desvio": f.desvio,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

/** Gorro de Papai Noel para o canto do logo (o pai precisa ser `relative`). */
export function GorroNatal() {
  const { ativo } = useNatal();
  if (!ativo) return null;
  return (
    <svg className="natal-gorro" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M5 23C6 12 13 5 21 6c4 .5 7 4 8 9l-4 1c-1-3-2-4-4-4 3 4 4 8 4 11z" fill="#d91e3f" />
      <path d="M21 6c4 .5 7 4 8 9l-4 1c-1-3-2-4-4-4z" fill="#b3142f" />
      <rect x="2.5" y="21" width="25" height="7" rx="3.5" fill="#ffffff" stroke="#e5e7eb" strokeWidth="0.6" />
      <circle cx="27.5" cy="16.5" r="3.4" fill="#ffffff" stroke="#e5e7eb" strokeWidth="0.6" />
    </svg>
  );
}
