// Tema de Natal — tudo aqui é decorativo e local (sem banco, sem rede).
// Para remover depois do Natal: apague a pasta src/components/natal e as
// 3 referências marcadas com "NATAL" em AppSidebar.tsx e MainLayout.tsx.
import { useCallback, useEffect, useState } from "react";
import { marcarInteracaoNatal } from "./jingleNatal";

const FUSO = "America/Sao_Paulo";
const CHAVE_DESLIGADO = "mcf_natal_efeitos_desligados";
const CHAVE_SOM_DESLIGADO = "mcf_natal_som_desligado";
const CHAVE_AUTO_DIA = "mcf_natal_papai_noel_dia";
const EVENTO_PREFERENCIA = "mcf-natal:preferencia";
export const EVENTO_PAPAI_NOEL = "mcf-natal:papai-noel";

/** Data (AAAA-MM-DD) no horário de São Paulo. */
export function diaSaoPaulo(data: Date = new Date()): string {
  try {
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSO,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(data);
    const pega = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
    return `${pega("year")}-${pega("month")}-${pega("day")}`;
  } catch {
    return "";
  }
}

/** De 1º de dezembro a 6 de janeiro, pelo horário de São Paulo. */
export function ehPeriodoNatal(data: Date = new Date()): boolean {
  const [, mes, dia] = diaSaoPaulo(data).split("-").map(Number);
  if (!mes || !dia) return false;
  return mes === 12 || (mes === 1 && dia <= 6);
}

function lerDesligado(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_DESLIGADO) === "1";
  } catch {
    return false;
  }
}

/** Som do jingle: ligado por padrão. */
function lerSomDesligado(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_SOM_DESLIGADO) === "1";
  } catch {
    return false;
  }
}

function lerReduzirMovimento(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** Já passou o Papai Noel automático hoje (por usuário, neste navegador)? */
export function papaiNoelJaPassouHoje(usuarioId?: string | null): boolean {
  try {
    return window.localStorage.getItem(`${CHAVE_AUTO_DIA}:${usuarioId ?? "anon"}`) === diaSaoPaulo();
  } catch {
    return true; // sem armazenamento, não insiste
  }
}

export function marcarPapaiNoelHoje(usuarioId?: string | null): void {
  try {
    window.localStorage.setItem(`${CHAVE_AUTO_DIA}:${usuarioId ?? "anon"}`, diaSaoPaulo());
  } catch {
    /* ignora */
  }
}

export function dispararPapaiNoel(): void {
  try {
    window.dispatchEvent(new Event(EVENTO_PAPAI_NOEL));
  } catch {
    /* ignora */
  }
}

// Easter egg: 3 cliques no logo em até 1,5 s.
let cliquesLogo: number[] = [];
export function registrarCliqueLogoNatal(): void {
  if (!ehPeriodoNatal()) return;
  marcarInteracaoNatal(); // o clique no logo é uma interação: o jingle sempre pode tocar
  const agora = Date.now();
  cliquesLogo = [...cliquesLogo.filter((t) => agora - t <= 1500), agora];
  if (cliquesLogo.length >= 3) {
    cliquesLogo = [];
    dispararPapaiNoel();
  }
}

export function useNatal() {
  const [ativo, setAtivo] = useState<boolean>(() => ehPeriodoNatal());
  const [desligado, setDesligado] = useState<boolean>(() => lerDesligado());
  const [somDesligado, setSomDesligado] = useState<boolean>(() => lerSomDesligado());
  const [reduzirMovimento, setReduzirMovimento] = useState<boolean>(() => lerReduzirMovimento());

  // Reavalia o período de hora em hora, para sumir sozinho em 7 de janeiro.
  useEffect(() => {
    const id = window.setInterval(() => setAtivo(ehPeriodoNatal()), 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const sincronizar = () => {
      setDesligado(lerDesligado());
      setSomDesligado(lerSomDesligado());
    };
    window.addEventListener(EVENTO_PREFERENCIA, sincronizar);
    window.addEventListener("storage", sincronizar);
    return () => {
      window.removeEventListener(EVENTO_PREFERENCIA, sincronizar);
      window.removeEventListener("storage", sincronizar);
    };
  }, []);

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    try {
      mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    } catch {
      return;
    }
    const aoMudar = () => setReduzirMovimento(!!mq?.matches);
    mq.addEventListener?.("change", aoMudar);
    return () => mq?.removeEventListener?.("change", aoMudar);
  }, []);

  const alternarEfeitos = useCallback(() => {
    const novo = !lerDesligado();
    try {
      if (novo) window.localStorage.setItem(CHAVE_DESLIGADO, "1");
      else window.localStorage.removeItem(CHAVE_DESLIGADO);
    } catch {
      /* ignora */
    }
    setDesligado(novo);
    try {
      window.dispatchEvent(new Event(EVENTO_PREFERENCIA));
    } catch {
      /* ignora */
    }
  }, []);

  const alternarSom = useCallback(() => {
    const novo = !lerSomDesligado();
    try {
      if (novo) window.localStorage.setItem(CHAVE_SOM_DESLIGADO, "1");
      else window.localStorage.removeItem(CHAVE_SOM_DESLIGADO);
    } catch {
      /* ignora */
    }
    setSomDesligado(novo);
    try {
      window.dispatchEvent(new Event(EVENTO_PREFERENCIA));
    } catch {
      /* ignora */
    }
  }, []);

  return {
    /** Estamos entre 1º/dez e 6/jan (São Paulo). */
    ativo,
    /** Neve e Papai Noel automático permitidos (preferência do usuário). */
    efeitosLigados: !desligado,
    reduzirMovimento,
    alternarEfeitos,
    /** Jingle do Papai Noel permitido (não afeta a animação). */
    somLigado: !somDesligado,
    alternarSom,
  };
}
