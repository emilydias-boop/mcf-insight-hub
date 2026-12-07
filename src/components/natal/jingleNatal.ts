// Jingle do Papai Noel — refrão de "Jingle Bells" (J. L. Pierpont, 1857, domínio público),
// gerado com a Web Audio API: sem arquivo de áudio, sem biblioteca, sem rede.

const VOLUME = 0.22; // ambiente de trabalho: baixo e agradável
const FADE_FINAL_S = 1.1;

// "Jingle bells, jingle bells" (duas vezes) + "jingle all the way" — [frequência em Hz, duração em tempos].
const E5 = 659.25;
const G5 = 783.99;
const C5 = 523.25;
const D5 = 587.33;
const MELODIA: Array<[number, number]> = [
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5],
  [E5, 4],
];
const TEMPOS = MELODIA.reduce((soma, [, d]) => soma + d, 0); // 24

let houveInteracao = false;

/** Marca que o usuário já interagiu com a página (clique ou tecla). */
export function marcarInteracaoNatal(): void {
  houveInteracao = true;
}

function podeTocar(): boolean {
  if (houveInteracao) return true;
  try {
    const ativacao = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
    return ativacao?.hasBeenActive === true;
  } catch {
    return false;
  }
}

/** Ruído branco curto, reutilizado por todos os guizos. */
function criarRuido(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Nota de sino/glockenspiel: fundamental + parciais agudos com decaimento rápido. */
function sino(ctx: AudioContext, destino: AudioNode, freq: number, inicio: number, duracao: number): void {
  const cauda = Math.max(0.5, duracao + 0.35);
  const parciais: Array<[number, number, number]> = [
    [1, 0.5, cauda],
    [2, 0.16, cauda * 0.6],
    [4.07, 0.09, 0.22], // batida metálica do glockenspiel
  ];
  for (const [mult, pico, dura] of parciais) {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(pico, inicio + 0.006);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
    osc.connect(ganho).connect(destino);
    osc.start(inicio);
    osc.stop(inicio + dura + 0.02);
  }
}

/** Guizo leve (sininhos do trenó): ruído filtrado nos agudos. */
function guizo(ctx: AudioContext, destino: AudioNode, ruido: AudioBuffer, inicio: number, forca: number): void {
  const fonte = ctx.createBufferSource();
  const filtro = ctx.createBiquadFilter();
  const ganho = ctx.createGain();
  fonte.buffer = ruido;
  filtro.type = "bandpass";
  filtro.frequency.value = 7200;
  filtro.Q.value = 5;
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(forca, inicio + 0.004);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.12);
  fonte.connect(filtro).connect(ganho).connect(destino);
  fonte.start(inicio);
  fonte.stop(inicio + 0.14);
}

function agendar(ctx: AudioContext, melodiaS: number, duracaoS: number): void {
  const t0 = ctx.currentTime + 0.05;
  const tempo = (melodiaS - 0.7) / TEMPOS; // a última nota ressoa enquanto o trenó sai
  const saida = ctx.createGain();
  saida.gain.setValueAtTime(VOLUME, t0);
  saida.gain.setValueAtTime(VOLUME, t0 + duracaoS - FADE_FINAL_S);
  saida.gain.linearRampToValueAtTime(0, t0 + duracaoS);
  saida.connect(ctx.destination);

  let t = t0;
  for (const [freq, tempos] of MELODIA) {
    sino(ctx, saida, freq, t, tempos * tempo);
    t += tempos * tempo;
  }
  const ruido = criarRuido(ctx);
  // Os guizos seguem marcando o tempo até o fade, no fim da animação.
  const batidas = Math.max(TEMPOS, Math.floor((duracaoS - 0.3) / tempo));
  for (let i = 0; i < batidas; i++) {
    guizo(ctx, saida, ruido, t0 + i * tempo, i % 2 === 0 ? 0.3 : 0.18);
  }
}

/**
 * Toca a melodia em `melodiaS` segundos (travessia do trenó), com guizos e fade até
 * `duracaoS` (fim da animação), e devolve a função que para o som na hora.
 * Sem interação prévia do usuário, ou se o navegador bloquear, não toca nada (silêncio, sem erro).
 */
export function tocarJingleNatal(melodiaS: number, duracaoS: number = melodiaS): () => void {
  duracaoS = Math.max(duracaoS, melodiaS);
  const nada = () => {};
  if (typeof window === "undefined" || !podeTocar()) return nada;

  let ctx: AudioContext | null = null;
  let parado = false;
  const parar = () => {
    if (parado) return;
    parado = true;
    const atual = ctx;
    ctx = null;
    // Fechar o contexto encerra e libera todos os nós de uma vez.
    try {
      void atual?.close().catch(() => {});
    } catch {
      /* ignora */
    }
  };

  try {
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return nada;
    ctx = new Ctor();
    const criado = ctx;
    const pedidoEm = performance.now();
    const iniciar = () => {
      // Só toca se o navegador liberou logo; atrasado ficaria fora de sincronia com o trenó.
      if (parado || criado.state !== "running" || performance.now() - pedidoEm > 400) {
        if (!parado && criado.state !== "running") parar();
        return;
      }
      try {
        agendar(criado, melodiaS, duracaoS);
      } catch {
        parar();
      }
    };
    if (criado.state === "running") iniciar();
    else void criado.resume().then(iniciar, parar);
    criado.onstatechange = () => {
      if (!parado && criado.state === "closed") parar();
    };
  } catch {
    parar();
    return nada;
  }
  return parar;
}
