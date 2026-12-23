/**
 * Ilustração decorativa do alerta do Radar de Leilões: recorte do mapa noturno em perspectiva, com o radar aceso em volta do imóvel.
 * Não representa o endereço real. O pino lima fica em x=150 da área de 440 px (o cartão posiciona o rótulo a partir do centro).
 */
export const PINO_X = 150;
export const PINO_Y = 112;

const PinoCinza = ({ x, y, h = 20 }: { x: number; y: number; h?: number }) => (
  <g>
    <ellipse cx={x} cy={y} rx={3.2} ry={1.5} fill="#9A9AA0" opacity={0.85} />
    <line x1={x} y1={y} x2={x} y2={y - h} stroke="#9A9AA0" strokeWidth={1} />
    <rect x={x - 3.5} y={y - h - 7} width={7} height={7} rx={1.6} fill="#9A9AA0" />
  </g>
);

/** Bloco baixo em 3D: tampo, lateral esquerda e frente mais escuras. */
const Predio = ({ x, y, w, d, h }: { x: number; y: number; w: number; d: number; h: number }) => {
  const s = d * 0.9; // inclinação da perspectiva
  const topo = `${x},${y - h} ${x + w},${y - h - d * 0.28} ${x + w + s},${y - h + d * 0.3} ${x + s},${y - h + d * 0.58}`;
  const frente = `${x + s},${y - h + d * 0.58} ${x + w + s},${y - h + d * 0.3} ${x + w + s},${y + d * 0.3} ${x + s},${y + d * 0.58}`;
  const lado = `${x},${y - h} ${x + s},${y - h + d * 0.58} ${x + s},${y + d * 0.58} ${x},${y}`;
  return (
    <g>
      <polygon points={lado} fill="#2F2F34" />
      <polygon points={frente} fill="#3D3D43" />
      <polygon points={topo} fill="#525258" />
    </g>
  );
};

export function RadarMapaAlerta() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 440 170" preserveAspectRatio="xMidYMid slice" className="rla-mapa">
      <defs>
        <clipPath id="rla-chao"><ellipse cx={PINO_X} cy={PINO_Y} rx={176} ry={74} /></clipPath>
        <linearGradient id="rla-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.55" stopColor="#141416" stopOpacity="0" />
          <stop offset="1" stopColor="#141416" stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect width="440" height="170" fill="#141416" />
      {/* chão dentro do raio do radar */}
      <ellipse cx={PINO_X} cy={PINO_Y} rx={176} ry={74} fill="#20231A" />

      {/* ruas: avenidas grossas, ruas locais finas, em perspectiva */}
      <g fill="none" stroke="#363931" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-20 62 C 70 44, 150 40, 250 58 S 400 96, 470 92" strokeWidth={8} />
        <path d="M-20 150 C 60 128, 120 118, 205 132 S 360 170, 470 150" strokeWidth={8} />
        <path d="M300 -10 C 286 30, 262 70, 250 110 S 236 160, 232 190" strokeWidth={7} />
        <path d="M-10 100 L 96 84 Q 112 82 120 94 L 150 138" strokeWidth={2.5} />
        <path d="M40 -6 L 78 52 M 96 84 L 60 30" strokeWidth={2.5} />
        <path d="M150 42 L 178 96 Q 184 108 198 106 L 250 96" strokeWidth={2.5} />
        <path d="M252 60 L 330 38 Q 344 34 352 46 L 392 104" strokeWidth={2.5} />
        <path d="M262 112 L 340 100 Q 352 98 360 108 L 400 160" strokeWidth={2.5} />
        <path d="M330 38 L 318 4 M 392 104 L 450 96" strokeWidth={2.5} />
        <path d="M30 128 L 52 176 M 108 122 L 128 172" strokeWidth={2.5} />
      </g>

      {/* prédios */}
      <Predio x={292} y={84} w={26} d={12} h={11} />
      <Predio x={356} y={136} w={30} d={13} h={9} />
      <Predio x={28} y={52} w={22} d={10} h={8} />
      <Predio x={190} y={36} w={20} d={9} h={7} />
      <Predio x={62} y={150} w={24} d={11} h={8} />

      {/* outros imóveis */}
      <PinoCinza x={86} y={66} />
      <PinoCinza x={232} y={84} h={18} />
      <PinoCinza x={338} y={74} />
      <PinoCinza x={54} y={118} h={18} />
      <PinoCinza x={284} y={146} />
      <PinoCinza x={396} y={60} h={16} />

      {/* anéis do radar */}
      <g fill="none">
        <ellipse cx={PINO_X} cy={PINO_Y} rx={46} ry={19.5} stroke="#485C13" strokeWidth={9} />
        <ellipse cx={PINO_X} cy={PINO_Y} rx={104} ry={44} stroke="#B3F302" strokeWidth={1.2} opacity={0.75} />
        <ellipse cx={PINO_X} cy={PINO_Y} rx={176} ry={74} stroke="#B3F302" strokeWidth={1} opacity={0.4} />
        <ellipse className="rla-pulso" cx={PINO_X} cy={PINO_Y} rx={176} ry={74} stroke="#B3F302" strokeWidth={1.6} />
      </g>

      {/* pino principal */}
      <circle cx={PINO_X} cy={PINO_Y} r={4.5} fill="#B3F302" stroke="#0B0B0C" strokeWidth={2} />
      <g className="rla-pino">
        <line x1={PINO_X} y1={PINO_Y - 4} x2={PINO_X} y2={PINO_Y - 40} stroke="#B3F302" strokeWidth={1.6} />
        <rect x={PINO_X - 8} y={PINO_Y - 56} width={16} height={16} rx={3.5} fill="#B3F302" />
      </g>

      <rect width="440" height="170" fill="url(#rla-fade)" />
    </svg>
  );
}
