import { useEffect, useState } from 'react';

// Cena da abertura de Ano Novo: SVG próprio, sem imagens. As partes paradas são
// pintadas uma vez; cada veículo é uma camada própria, movida só por transform/opacity.
const CHAO = 520;      // base da cena, em unidades do desenho
const CENTRO = 720;    // a ponte fica no centro, então o recorte do celular a mantém inteira
const BASE = 372;      // pé dos prédios / margem do rio
const frac = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

export function enquadrar(larg: number, alt: number) {
  const a = larg / Math.max(1, alt);
  const w = Math.min(2040, Math.max(700, a * 930));
  const h = w / a;
  return { x: CENTRO - w / 2, y: CHAO - h, w, h, s: larg / w };
}

// ---------- prédios ----------
const FUNDO = Array.from({ length: 44 }, (_, i) => ({ x: i * 48 - 330 + frac(i, 1) * 10, w: 36 + frac(i, 2) * 24, h: 120 + frac(i, 3) * 150, antena: i % 5 === 2 }));
let cursor = -320;
const MEIO = Array.from({ length: 30 }, (_, i) => {
  const w = 46 + Math.round(frac(i, 4) * 34), x = cursor;
  cursor += w + 6 + Math.round(frac(i, 5) * 14);
  return { x, w, h: 92 + Math.round(frac(i, 6) * 150), tipo: i % 4, topo: i % 3 };
});
const PISCAS = [
  { x: 405, y: 92 }, { x: 800, y: 108 }, { x: 720, y: 108 },
  ...MEIO.filter(b => b.tipo === 2).map(b => ({ x: b.x + b.w / 2, y: BASE - b.h - 61 })),
  ...MEIO.filter(b => b.tipo !== 2 && b.topo === 2).map(b => ({ x: b.x + b.w * .75, y: BASE - b.h - 31 })),
  ...FUNDO.filter(b => b.antena).map(b => ({ x: b.x + b.w / 2, y: BASE - b.h - 25 })),
];
const VIDROS = MEIO.filter(b => b.tipo === 1);

function Predio({ b, i }: { b: typeof MEIO[number]; i: number }) {
  const y = BASE - b.h, vidro = b.tipo === 1, esc = b.tipo === 2;
  return <g>
    {esc && <>
      <rect x={b.x + b.w * .2} y={y - 23} width={b.w * .6} height={25} fill="url(#ny-predio)" />
      <rect x={b.x + b.w * .36} y={y - 39} width={b.w * .28} height={18} fill="url(#ny-predio)" />
      <path d={`M${b.x + b.w * .2} ${y - 22.5}h${b.w * .6}M${b.x + b.w * .36} ${y - 38.5}h${b.w * .28}`} stroke="#f0c877" strokeWidth="1" opacity=".7" />
      <path d={`M${b.x + b.w / 2} ${y - 39}v-21`} stroke="#4a5a7c" strokeWidth="1.6" />
    </>}
    {!esc && b.topo === 1 && <path d={`M${b.x} ${y}l${b.w * .7} -15h${b.w * .3}v15z`} fill="#1c2740" />}
    {!esc && b.topo === 2 && <>
      <rect x={b.x + 6} y={y - 9} width={b.w * .35} height={9} fill="#18213a" />
      <path d={`M${b.x + b.w * .75} ${y}v-30`} stroke="#4a5a7c" strokeWidth="1.4" />
    </>}
    <rect x={b.x} y={y} width={b.w} height={b.h} fill={vidro ? 'url(#ny-torre-vidro)' : 'url(#ny-predio)'} />
    {vidro ? <>
      <rect x={b.x} y={y} width={b.w} height={b.h} fill="url(#ny-grade)" opacity=".8" />
      <path d={`M${b.x} ${y + b.h * .5}L${b.x + b.w} ${y + b.h * .14}v${b.h * .13}L${b.x} ${y + b.h * .63}z`} fill="#fff" opacity=".09" />
      <path d={`M${b.x} ${y + b.h * .72}L${b.x + b.w} ${y + b.h * .36}v${b.h * .05}L${b.x} ${y + b.h * .77}z`} fill="#fff" opacity=".06" />
    </> : <rect x={b.x + 5} y={y + 7} width={b.w - 10} height={b.h - 12} fill={`url(#ny-jan${i % 3})`} />}
    <rect x={b.x + b.w * .72} y={y} width={b.w * .28} height={b.h} fill="#050912" opacity=".3" />
    <path d={`M${b.x} ${y + .8}h${b.w}`} stroke={b.tipo === 3 ? '#f0c877' : '#51628a'} strokeWidth={b.tipo === 3 ? 2 : 1} />
  </g>;
}

function Torre() {
  const topo = 150, n = 8, passo = (BASE - topo) / n, meia = (yy: number) => 5 + 19 * (yy - topo) / (BASE - topo);
  return <g transform="translate(405 0)">
    {Array.from({ length: n }, (_, i) => {
      const y1 = topo + i * passo, y2 = y1 + passo, a = meia(y1), b = meia(y2);
      return <g key={i}>
        <path d={`M${-a} ${y1}H${a}L${b} ${y2}H${-b}Z`} fill={i % 2 ? '#f1e9e0' : '#c93f4c'} opacity=".95" />
        <path d={`M${-a} ${y1}L${b} ${y2}M${a} ${y1}L${-b} ${y2}`} stroke="#141a2a" strokeWidth="1" opacity=".45" />
      </g>;
    })}
    <rect x="-17" y="212" width="34" height="5" rx="2" fill="#e9dfd5" /><rect x="-12" y="176" width="24" height="4" rx="2" fill="#e9dfd5" />
    <path d="M0 150V94" stroke="#c93f4c" strokeWidth="3" /><path d="M0 150V94" stroke="#f1e9e0" strokeWidth="3" strokeDasharray="7 7" />
  </g>;
}

// ---------- veículos (desenhados virados para a direita, origem no chão, na traseira) ----------
type Tipo = 'seda' | 'hatch' | 'suv' | 'onibus' | 'bau' | 'carreta' | 'moto';
const COMP: Record<Tipo, number> = { seda: 74, hatch: 62, suv: 78, onibus: 150, bau: 120, carreta: 190, moto: 36 };
const ALT_FAROL: Record<Tipo, number> = { seda: 11.5, hatch: 12, suv: 14, onibus: 10, bau: 13, carreta: 14, moto: 15 };

const Roda = ({ x, r = 5.6 }: { x: number; r?: number }) => <g>
  <circle cx={x} cy={-r} r={r} fill="#07090f" /><circle cx={x} cy={-r} r={r * .62} fill="url(#ny-aro)" />
  <circle cx={x} cy={-r} r={r * .22} fill="#252b38" />
</g>;
const Lataria = ({ d, cor }: { d: string; cor: string }) => <><path d={d} fill={cor} /><path d={d} fill="url(#ny-brilho)" /></>;

function Automovel({ d, janelas, rodas, r, portas, cor, hy, L, y0, extra }: { d: string; janelas: string[]; rodas: number[]; r: number; portas: number[]; cor: string; hy: number; L: number; y0: number; extra?: JSX.Element }) {
  return <>
    <Lataria d={d} cor={cor} />
    {janelas.map((j, i) => <g key={i}><path d={j} fill="url(#ny-vidro)" /></g>)}
    <path d={janelas[0]} fill="#fff" opacity=".12" />
    {portas.map(p => <g key={p}><path d={`M${p} ${y0}V${-r - 1.5}`} stroke="#000" strokeWidth=".6" opacity=".45" /><rect x={p + 3} y={y0 + 2.4} width="4.2" height="1.1" rx=".55" fill="#fff" opacity=".7" /></g>)}
    <path d={`M${rodas[0] - r - 3} ${y0 + .9}H${L - 9}`} stroke="#fff" strokeWidth=".7" opacity=".4" />
    <path d={`M${rodas[0] + r + 1.5} ${-r + .2}H${rodas[1] - r - 1.5}`} stroke="#07090f" strokeWidth="1.7" />
    {extra}
    {rodas.map(x => <g key={x}><circle cx={x} cy={-r} r={r + 1.5} fill="#07090f" /><Roda x={x} r={r} /></g>)}
    <ellipse cx={L - 2.2} cy={-hy} rx="1.7" ry="1.6" fill="#fff6d0" /><rect x="1" y={-hy - 1.6} width="2.4" height="3.2" rx="1" fill="#ff4257" />
  </>;
}

function Corpo({ tipo, cor, cor2 }: { tipo: Tipo; cor: string; cor2: string }) {
  const L = COMP[tipo], hy = ALT_FAROL[tipo];
  if (tipo === 'seda') return <Automovel L={L} hy={hy} cor={cor} r={5.6} y0={-17} rodas={[15, 58]} portas={[39.5]}
    d="M3 -5Q1 -5 1 -8L2 -12Q3 -15 8 -15.5L20 -17L29 -22.3Q31 -23.5 34 -23.5H46Q50 -23.5 53 -21L60 -16.3L69 -14Q73 -13 73 -9V-6.5Q73 -5 71 -5Z"
    janelas={['M23 -17L30 -21.3Q31 -22 33 -22H38.5V-17Z', 'M40.5 -22H46Q49 -22 51 -20.4L56.5 -17H40.5Z']} />;
  if (tipo === 'hatch') return <Automovel L={L} hy={hy} cor={cor} r={5.6} y0={-17} rodas={[13, 48]} portas={[28]}
    d="M3 -5Q1 -5 1 -9L3 -17Q4 -20 7.5 -21L15 -23.5H38Q42 -23.5 45 -21L51 -16.3L58 -14.6Q61.5 -13.6 61.5 -9V-6.5Q61.5 -5 59.5 -5Z"
    janelas={['M7.5 -17L9 -19.6Q10 -21.8 13 -22H27V-17Z', 'M29 -22H38Q41 -22 43 -20.4L48.5 -17H29Z']} />;
  if (tipo === 'suv') return <Automovel L={L} hy={hy} cor={cor} r={6.6} y0={-19.5} rodas={[16, 61]} portas={[26, 41]}
    d="M3 -6Q1 -6 1 -10L2 -21Q3 -27.5 9 -27.8L46 -28Q51 -28 54 -25L61 -18.8L72 -16.6Q77 -15.6 77 -10V-7.5Q77 -6 75 -6Z"
    janelas={['M7 -19.5L8 -24Q8.6 -25.6 11 -25.6H25V-19.5Z', 'M27 -25.6H40V-19.5H27Z', 'M42 -25.6H46Q49 -25.6 51 -23.7L56.5 -19.5H42Z']}
    extra={<path d="M12 -28.7H44" stroke="#9aa3b1" strokeWidth="1.1" strokeLinecap="round" />} />;
  if (tipo === 'onibus') return <>
    <rect x="1" y="-41" width="147" height="36" rx="5" fill={cor} /><rect x="1" y="-41" width="147" height="36" rx="5" fill="url(#ny-brilho)" />
    <rect x="1" y="-12" width="147" height="7" rx="3" fill="#000" opacity=".28" />
    <path d="M3 -18.5H147" stroke="#fff" strokeWidth="1.5" opacity=".7" />
    <rect x="5" y="-37" width="126" height="15" rx="2.5" fill="#121827" />
    {Array.from({ length: 8 }, (_, i) => {
      const x = 6.6 + i * 15.5;
      return <g key={i}><rect x={x} y="-35.8" width="13.6" height="12.6" rx="1.5" fill="#ffe6ab" />
        {i % 3 !== 1 && <path d={`M${x + 3.2} -23.2q3.6 -6 7.2 0zM${x + 9.2} -29.6a2.4 2.4 0 1 1 -4.8 0a2.4 2.4 0 1 1 4.8 0z`} fill="#3a2f3d" opacity=".85" />}</g>;
    })}
    <path d="M133 -37H141Q146.5 -37 146.5 -31V-18H133Z" fill="url(#ny-vidro)" /><path d="M136 -24q3 -6 6 0v6h-6z" fill="#18202f" opacity=".7" />
    <rect x="133.5" y="-40.2" width="12" height="2.6" rx="1" fill="#ffb347" />
    <path d="M52 -36V-7M65 -36V-7M52 -7H65M118 -36V-7" stroke="#07090f" strokeWidth=".8" opacity=".55" fill="none" />
    {[30, 116].map(x => <g key={x}><circle cx={x} cy="-6.8" r="8.4" fill="#07090f" /><Roda x={x} r={6.8} /></g>)}
    <ellipse cx="147" cy={-hy} rx="1.6" ry="1.8" fill="#fff6d0" /><rect x="1" y={-hy - 2} width="2.4" height="4" rx="1" fill="#ff4257" />
  </>;
  if (tipo === 'bau') return <>
    <rect x="4" y="-11" width="112" height="5" fill="#0d1119" />
    <rect x="1" y="-47" width="80" height="37" rx="1.5" fill="#e9edf2" /><rect x="1" y="-47" width="80" height="37" rx="1.5" fill="url(#ny-brilho)" />
    <path d="M11 -46V-11M21 -46V-11M31 -46V-11M41 -46V-11M51 -46V-11M61 -46V-11M71 -46V-11" stroke="#000" strokeWidth=".6" opacity=".14" />
    <rect x="1" y="-33" width="80" height="8" fill={cor} opacity=".92" /><rect x="1" y="-12.5" width="80" height="2.5" fill="#6b7586" />
    <Lataria cor={cor} d="M84 -9V-34Q84 -38 88 -38H103Q107 -38 109 -35L116 -24Q118.5 -21 118.5 -17V-11Q118.5 -9 116.5 -9Z" />
    <path d="M97 -35H103Q105 -35 106.5 -33L112.5 -24H97Z" fill="url(#ny-vidro)" />
    <path d="M95 -36V-10" stroke="#000" strokeWidth=".6" opacity=".45" /><rect x="98" y="-21" width="4.4" height="1.2" rx=".6" fill="#fff" opacity=".7" />
    <rect x="113.5" y="-11.5" width="6" height="3.4" rx="1" fill="#20252f" />
    {[20, 35, 100].map(x => <g key={x}><circle cx={x} cy="-6.8" r="8.2" fill="#07090f" /><Roda x={x} r={6.8} /></g>)}
    <ellipse cx="117.6" cy={-hy} rx="1.6" ry="1.8" fill="#fff6d0" /><rect x="1" y="-15" width="2.2" height="4" rx="1" fill="#ff4257" />
  </>;
  if (tipo === 'carreta') return <>
    <rect x="6" y="-12.5" width="134" height="3.5" fill="#0d1119" /><rect x="116" y="-11" width="70" height="5" fill="#0d1119" />
    <rect x="1" y="-49" width="140" height="37" rx="1.5" fill={cor} /><rect x="1" y="-49" width="140" height="37" rx="1.5" fill="url(#ny-brilho)" />
    <path d={Array.from({ length: 19 }, (_, i) => `M${8 + i * 7} -48V-13`).join('')} stroke="#000" strokeWidth=".7" opacity=".16" />
    <path d="M1 -47.6H141" stroke="#fff" strokeWidth=".8" opacity=".35" /><path d="M70 -12V-5M66 -5h8" stroke="#39414f" strokeWidth="1.6" />
    <rect x="142.6" y="-48" width="2.2" height="36" rx="1" fill="#9aa3b1" />
    <path d="M146 -45Q151 -50.5 161 -49.5L169 -45Z" fill={cor2} />
    <Lataria cor={cor2} d="M146 -11V-40Q146 -45 151 -45H170Q174 -45 176 -42L184 -29Q187.5 -26 187.5 -21V-13Q187.5 -11 185.5 -11Z" />
    <path d="M163 -42H170Q172 -42 173.5 -40L180 -30H163Z" fill="url(#ny-vidro)" />
    <path d="M161 -43V-12" stroke="#000" strokeWidth=".6" opacity=".45" /><rect x="164" y="-26" width="4.4" height="1.2" rx=".6" fill="#fff" opacity=".7" />
    <rect x="150" y="-13" width="14" height="5.4" rx="2.7" fill="#8f99a8" /><rect x="183" y="-13.5" width="6" height="3.6" rx="1" fill="#20252f" />
    {[16, 31, 46, 127, 141, 176].map(x => <g key={x}><circle cx={x} cy="-6.6" r="8" fill="#07090f" /><Roda x={x} r={6.6} /></g>)}
    <ellipse cx="186.6" cy={-hy} rx="1.6" ry="1.8" fill="#fff6d0" /><rect x="1" y="-17" width="2.2" height="4" rx="1" fill="#ff4257" />
  </>;
  return <>
    <path d="M12 -4.4H2.5" stroke="#9aa3b1" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M30 -5.4L25.4 -15.6M23.6 -16.8h4" stroke="#b9c2cf" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    <rect x="13" y="-8.6" width="9" height="5.6" rx="1.6" fill="#3a4252" />
    <Lataria cor={cor} d="M3 -11Q8 -13.6 13 -12.6L17 -13Q20 -16.6 24 -15L26.5 -12L24 -7.5H13L9 -9.5Z" />
    <Roda x={6} r={5.4} /><Roda x={30} r={5.4} />
    <path d="M16 -13.5L21.4 -9L19.6 -4.6" stroke="#1b2233" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M13.6 -13.4L18.2 -24.4L22.4 -23.2L19.4 -12.8Z" fill="#2c3a5a" /><path d="M19.6 -22L25 -17" stroke="#2c3a5a" strokeWidth="2.7" strokeLinecap="round" />
    <circle cx="20.9" cy="-27.2" r="4" fill={cor2} /><path d="M21.6 -29h3.1q1 1.7 0 3.2h-3.1z" fill="#0d1320" />
    <path d="M17.6 -28.6a4 4 0 0 1 3.4 -2.6" stroke="#fff" strokeWidth=".8" opacity=".6" fill="none" />
    <ellipse cx="27.6" cy={-hy} rx="1.5" ry="1.6" fill="#fff6d0" /><rect x="1.6" y="-12.4" width="2" height="2" rx="1" fill="#ff4257" />
  </>;
}

function Veiculo({ tipo, cor, cor2 = '#eef1f5', rastro }: { tipo: Tipo; cor: string; cor2?: string; rastro?: boolean }) {
  const L = COMP[tipo] - (tipo === 'moto' ? 8 : 1), hy = ALT_FAROL[tipo];
  return <g>
    <ellipse cx={COMP[tipo] / 2} cy=".6" rx={COMP[tipo] * .55} ry="3.4" fill="url(#ny-sombra)" />
    {rastro && <rect x="-96" y={-hy - 1.7} width="98" height="3.4" rx="1.7" fill="url(#ny-rastro)" />}
    <path d={`M${L} ${-hy}L${L + 84} ${-hy - 9}V0H${L + 9}Z`} fill="url(#ny-facho)" />
    <ellipse cx={L + 42} cy="-.4" rx="40" ry="2.8" fill="url(#ny-poca)" />
    <Corpo tipo={tipo} cor={cor} cor2={cor2} />
    <circle cx={L} cy={-hy} r="5.5" fill="url(#ny-farol)" /><circle cx="1.5" cy={-hy} r="7" fill="url(#ny-lanterna)" />
  </g>;
}

function Trem() {
  return <g>
    {[0, 1, 2, 3].map(i => {
      const ponta = i === 0 || i === 3, nJan = ponta ? 6 : 8;
      return <g key={i} transform={`translate(${i * 154} 0)`}><g transform={i === 0 ? 'translate(150 0) scale(-1 1)' : undefined}>
        <path d={ponta ? 'M0 -3V-31H118Q140 -31 149 -13L151 -7Q151.5 -3 147 -3Z' : 'M0 -3V-31H150V-3Z'} fill="url(#ny-metal)" />
        <path d={ponta ? 'M0 -30.4H118Q134 -30 142 -22' : 'M0 -30.4H150'} stroke="#fff" strokeWidth=".9" opacity=".7" fill="none" />
        <rect y="-11.4" width={ponta ? 147 : 150} height="2.4" fill="#2f63d8" /><rect y="-8.2" width={ponta ? 149 : 150} height="1" fill="#d9404c" />
        <rect x="5" y="-27.4" width={nJan * 17.2 + 1} height="12.4" rx="2" fill="#121827" />
        {Array.from({ length: nJan }, (_, j) => {
          const x = 6.4 + j * 17.2;
          return <g key={j}><rect x={x} y="-26.4" width="14.6" height="10.4" rx="1.5" fill="#ffe6ab" />
            {(i + j) % 3 !== 0 && <path d={`M${x + 2.6} -16q3.4 -5.6 6.8 0zM${x + 8.2} -22a2.2 2.2 0 1 1 -4.4 0a2.2 2.2 0 1 1 4.4 0z`} fill="#3a2f3d" opacity=".85" />}
            {(i * 3 + j) % 4 === 1 && <path d={`M${x + 8.6} -16q2.6 -4.6 5.2 0zM${x + 13} -20.8a1.8 1.8 0 1 1 -3.6 0a1.8 1.8 0 1 1 3.6 0z`} fill="#2c2a3a" opacity=".8" />}</g>;
        })}
        {[39.4, 91].map(x => <rect key={x} x={x} y="-28.4" width="13.4" height="24.4" rx="1.2" fill="none" stroke="#4d596e" strokeWidth=".9" />)}
        {ponta && <><path d="M122 -27.4Q136 -27.4 143.6 -14H122Z" fill="url(#ny-vidro)" /><path d="M126 -26L133 -15h3L129 -26z" fill="#fff" opacity=".16" /></>}
        {ponta && <ellipse cx="148.4" cy="-7.6" rx="1.7" ry="1.6" fill={i === 0 ? '#ff4257' : '#fff6d0'} />}
      </g>{i < 3 && <rect x="150" y="-22" width="4" height="16" fill="#0d1119" />}</g>;
    })}
    <path d="M612 -7.6L706 -17V-1H622Z" fill="url(#ny-facho)" /><circle cx="612.4" cy="-7.6" r="6" fill="url(#ny-farol)" />
    <circle cx="1.6" cy="-7.6" r="7" fill="url(#ny-lanterna)" />
  </g>;
}

function Aviao() {
  return <g>
    <path d="M6 0L-3 -7H8L21 -1Z" fill="#b3bdcc" />
    <path d="M9 -4L2 -27H13L31 -8Z" fill="#2b4a8a" /><path d="M5 -17H19" stroke="#e3b866" strokeWidth="2" />
    <path d="M6 0Q8 -7.4 30 -8H112Q133 -8 147 .4Q133 7.4 112 7.4H24Q10 6.4 6 0Z" fill="url(#ny-fuselagem)" />
    <path d="M14 3.4H138" stroke="#2b4a8a" strokeWidth="1.3" opacity=".8" />
    <path d="M129 -5.6Q137 -4.6 141 -1.6H131Z" fill="#172238" />
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={36 + i * 5.5} y="-3.6" width="2.4" height="2.2" rx=".6" fill="#ffe6ab" />)}
    <rect x="62" y="9" width="17" height="7.4" rx="3.7" fill="#96a2b4" /><ellipse cx="78.4" cy="12.7" rx="1.4" ry="3.2" fill="#1b2231" />
    <path d="M62 2L43 25H56L90 4Z" fill="#c6cfdb" /><path d="M62 2L90 4" stroke="#fff" strokeWidth=".8" opacity=".7" />
    <circle cx="48" cy="25" r="9" fill="url(#ny-nav-verde)" /><circle cx="48" cy="25" r="1.5" fill="#b7ffd2" />
    <circle cx="3" cy="-1" r="6" fill="url(#ny-farol)" opacity=".8" />
    <g className="ny-luzes-aviao"><circle cx="72" cy="-9" r="10" fill="url(#ny-lanterna)" /><circle cx="72" cy="-9" r="1.6" fill="#ffd0d4" /></g>
    <g className="ny-luzes-aviao ny-estrobo"><circle cx="54" cy="25" r="12" fill="url(#ny-farol)" /><circle cx="8" cy="-27" r="9" fill="url(#ny-farol)" /></g>
  </g>;
}

// ---------- trânsito ----------
type Rodando = { tipo: Tipo; cor: string; cor2?: string; x: number; v: number; rastro?: boolean };
// Em cada pista o mais rápido vai na frente: ninguém alcança ninguém durante a abertura.
const PISTA_PERTO: Rodando[] = [
  { tipo: 'moto', cor: '#d8a12a', cor2: '#f2f4f7', x: 1010, v: 275, rastro: true },
  { tipo: 'seda', cor: '#b3262f', x: 780, v: 220, rastro: true },
  { tipo: 'suv', cor: '#e8ecf1', x: 545, v: 195 },
  { tipo: 'hatch', cor: '#2f6fd6', x: 335, v: 172 },
  { tipo: 'onibus', cor: '#1d8a7a', x: 70, v: 142 },
  { tipo: 'carreta', cor: '#b8502e', cor2: '#d5dbe4', x: -250, v: 122 },
  { tipo: 'seda', cor: '#6b7689', x: -395, v: 120 },
  { tipo: 'hatch', cor: '#d9772b', x: -540, v: 118 },
  { tipo: 'suv', cor: '#27446f', x: -700, v: 116 },
];
const PISTA_LONGE: Rodando[] = [
  { tipo: 'moto', cor: '#c93f4c', cor2: '#20283a', x: 450, v: -262, rastro: true },
  { tipo: 'suv', cor: '#7a1f2b', x: 690, v: -205, rastro: true },
  { tipo: 'seda', cor: '#dfe4ea', x: 900, v: -192 },
  { tipo: 'hatch', cor: '#3d8f5f', x: 1090, v: -176 },
  { tipo: 'bau', cor: '#2f63d8', x: 1330, v: -134 },
  { tipo: 'seda', cor: '#8a94a3', x: 1480, v: -131 },
  { tipo: 'moto', cor: '#2f6fd6', cor2: '#f2f4f7', x: 1590, v: -129 },
  { tipo: 'suv', cor: '#c9a14a', x: 1730, v: -127 },
  { tipo: 'hatch', cor: '#b3262f', x: 1880, v: -125 },
  { tipo: 'seda', cor: '#2f6fd6', x: 2030, v: -123 },
];
type NaPonte = { tipo: Tipo; cor: string; cor2?: string; p?: number; espera?: number; dur: number; rastro?: boolean };
const PONTE_FRENTE: NaPonte[] = [
  { tipo: 'moto', cor: '#c93f4c', p: .8, dur: 5.2, rastro: true }, { tipo: 'seda', cor: '#e8ecf1', p: .55, dur: 7 },
  { tipo: 'suv', cor: '#b3262f', p: .3, dur: 8 }, { tipo: 'hatch', cor: '#e3a322', p: .06, dur: 9 },
  { tipo: 'bau', cor: '#3d8f5f', espera: 1.6, dur: 11 }, { tipo: 'seda', cor: '#2f6fd6', espera: 3.8, dur: 11 },
];
const PONTE_FUNDO: NaPonte[] = [
  { tipo: 'seda', cor: '#c9d2de', p: .72, dur: 6.5 }, { tipo: 'hatch', cor: '#b3262f', p: .42, dur: 7.5 },
  { tipo: 'suv', cor: '#27446f', p: .14, dur: 9 }, { tipo: 'seda', cor: '#d9772b', espera: 1.2, dur: 10 },
  { tipo: 'moto', cor: '#e3a322', espera: 3, dur: 10 },
];
// Tabuleiros: parábolas (x linear), então a curva vira poucos quadros de translate+rotate.
const TAB_FRENTE = { x: 450, y: 404, w: 620, a: 104 }, TAB_FUNDO = { x: 470, y: 397, w: 580, a: 92 };
const noTabuleiro = (tab: typeof TAB_FRENTE, t: number) => ({ x: tab.w * t, y: -tab.a * t * (1 - t), r: Math.atan((-tab.a + 2 * tab.a * t) / tab.w) * 180 / Math.PI });
const curvaY = (tab: typeof TAB_FRENTE, x: number) => { const t = (x - tab.x) / tab.w; return tab.y - tab.a * t * (1 - t); };
const quadros = (nome: string, tab: typeof TAB_FRENTE) => `@keyframes ${nome}{${[0, .03, .125, .25, .375, .5, .625, .75, .875, .97, 1].map(t => {
  const p = noTabuleiro(tab, t);
  return `${t * 100}%{transform:translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r.toFixed(2)}deg);opacity:${t === 0 || t === 1 ? 0 : 1}}`;
}).join('')}}`;
export const CSS_PONTE = quadros('ny-ponte-a', TAB_FRENTE) + quadros('ny-ponte-b', TAB_FUNDO);

const Camada = ({ children }: { children: React.ReactNode }) => <svg className="ny-cam" width="1440" height={CHAO} viewBox={`0 0 1440 ${CHAO}`} aria-hidden="true">{children}</svg>;
const Movel = ({ classe, estilo, escala, children }: { classe: string; estilo: React.CSSProperties; escala?: [number, number]; children: React.ReactNode }) =>
  <div className={`ny-mov ${classe}`} style={estilo}><svg viewBox="0 0 1 1" aria-hidden="true"><g transform={escala ? `scale(${escala[0]} ${escala[1]})` : undefined}>{children}</g></svg></div>;

function Pista({ lista, y, s, parado }: { lista: Rodando[]; y: number; s: number; parado: boolean }) {
  return <>{lista.map((c, i) => <Movel key={i} classe={parado ? 'ny-carro' : 'ny-carro ny-roda'} escala={[c.v < 0 ? -s : s, s]}
    estilo={{ left: c.x, top: y, ['--d' as string]: `${c.v * 9}px` }}><Veiculo {...c} /></Movel>)}</>;
}
function NaPonteLista({ lista, tab, s, volta, parado }: { lista: NaPonte[]; tab: typeof TAB_FRENTE; s: number; volta?: boolean; parado: boolean }) {
  return <>{lista.map((c, i) => {
    if (parado && c.p == null) return null;
    const fixo = parado ? noTabuleiro(tab, volta ? 1 - c.p! : c.p!) : null;
    return <Movel key={i} classe={parado ? 'ny-carro' : `ny-carro ny-na-ponte${volta ? ' ny-volta' : ''}`} escala={[volta ? -s : s, s]}
      estilo={{ left: tab.x, top: tab.y - 3.6, ...(fixo ? { transform: `translate(${fixo.x}px,${fixo.y}px) rotate(${fixo.r}deg)` } : { animationDuration: `${c.dur}s`, animationDelay: `${c.espera ?? -c.p! * c.dur}s` }) }}>
      <Veiculo {...c} /></Movel>;
  })}</>;
}

export default function AnoNovoCena({ parado }: { parado: boolean }) {
  const [f, setF] = useState(() => enquadrar(innerWidth, innerHeight));
  useEffect(() => {
    const sync = () => setF(enquadrar(innerWidth, innerHeight));
    addEventListener('resize', sync); return () => removeEventListener('resize', sync);
  }, []);
  const mastro = 'M707.7 440L800 110M812.3 440L720 110';
  return <div className="ny-palco ny-skyline" data-testid="ano-novo-cena" style={{ transform: `translateX(${(-f.x * f.s).toFixed(2)}px) scale(${f.s.toFixed(4)})` }}>
    <Camada>
      <defs>
        <linearGradient id="ny-predio" x2="0" y2="1"><stop stopColor="#2a3653" /><stop offset="1" stopColor="#0c1424" /></linearGradient>
        <linearGradient id="ny-torre-vidro" x2="1" y2="1"><stop stopColor="#3f5f8c" /><stop offset=".5" stopColor="#1d2f52" /><stop offset="1" stopColor="#0d1830" /></linearGradient>
        <linearGradient id="ny-rio" x2="0" y2="1"><stop stopColor="#1b2545" /><stop offset="1" stopColor="#070b17" /></linearGradient>
        <linearGradient id="ny-asfalto" x2="0" y2="1"><stop stopColor="#232a3b" /><stop offset="1" stopColor="#0c0f18" /></linearGradient>
        <linearGradient id="ny-brilho" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".42" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".42" /></linearGradient>
        <linearGradient id="ny-vidro" x2="1" y2="1"><stop stopColor="#c3def5" /><stop offset=".45" stopColor="#4a688f" /><stop offset="1" stopColor="#18243a" /></linearGradient>
        <linearGradient id="ny-metal" x2="0" y2="1"><stop stopColor="#f3f6fa" /><stop offset=".55" stopColor="#c5ceda" /><stop offset="1" stopColor="#7c899c" /></linearGradient>
        <linearGradient id="ny-fuselagem" x2="0" y2="1"><stop stopColor="#fbfcfe" /><stop offset=".6" stopColor="#cfd7e2" /><stop offset="1" stopColor="#8492a6" /></linearGradient>
        <linearGradient id="ny-facho"><stop stopColor="#fff1c4" stopOpacity=".6" /><stop offset="1" stopColor="#fff1c4" stopOpacity="0" /></linearGradient>
        <linearGradient id="ny-rastro"><stop stopColor="#ff3b4e" stopOpacity="0" /><stop offset="1" stopColor="#ff3b4e" stopOpacity=".8" /></linearGradient>
        <radialGradient id="ny-farol"><stop stopColor="#fffbe8" /><stop offset=".3" stopColor="#fff1c4" stopOpacity=".7" /><stop offset="1" stopColor="#fff1c4" stopOpacity="0" /></radialGradient>
        <radialGradient id="ny-lanterna"><stop stopColor="#ff5b6b" stopOpacity=".95" /><stop offset=".35" stopColor="#ff3b4e" stopOpacity=".5" /><stop offset="1" stopColor="#ff3b4e" stopOpacity="0" /></radialGradient>
        <radialGradient id="ny-nav-verde"><stop stopColor="#5dffa0" stopOpacity=".9" /><stop offset="1" stopColor="#5dffa0" stopOpacity="0" /></radialGradient>
        <radialGradient id="ny-sombra"><stop stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <radialGradient id="ny-poca"><stop stopColor="#ffe9b0" stopOpacity=".4" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></radialGradient>
        <radialGradient id="ny-aro"><stop stopColor="#f0f3f7" /><stop offset=".7" stopColor="#9099a8" /><stop offset="1" stopColor="#5a6373" /></radialGradient>
        <radialGradient id="ny-poste"><stop stopColor="#ffe7a8" stopOpacity=".85" /><stop offset=".25" stopColor="#ffd98e" stopOpacity=".3" /><stop offset="1" stopColor="#ffd98e" stopOpacity="0" /></radialGradient>
        <radialGradient id="ny-holofote"><stop stopColor="#f2c877" stopOpacity=".3" /><stop offset="1" stopColor="#f2c877" stopOpacity="0" /></radialGradient>
        <pattern id="ny-jan0" width="22" height="26" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="6" height="9" rx="1" fill="#ffd98e" opacity=".9" /><rect x="13" y="4" width="6" height="9" rx="1" fill="#ffd98e" opacity=".14" /><rect x="3" y="17" width="6" height="7" rx="1" fill="#ffc76a" opacity=".5" /><rect x="13" y="17" width="6" height="7" rx="1" fill="#ffe2a6" opacity=".85" /></pattern>
        <pattern id="ny-jan1" width="22" height="26" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="6" height="9" rx="1" fill="#d7e6ff" opacity=".14" /><rect x="13" y="4" width="6" height="9" rx="1" fill="#ffc76a" opacity=".85" /><rect x="3" y="17" width="6" height="7" rx="1" fill="#ffe2a6" opacity=".8" /><rect x="13" y="17" width="6" height="7" rx="1" fill="#ffd98e" opacity=".2" /></pattern>
        <pattern id="ny-jan2" width="30" height="24" patternUnits="userSpaceOnUse"><rect x="2" y="4" width="7" height="6" fill="#ffd98e" opacity=".85" /><rect x="12" y="4" width="7" height="6" fill="#d7e6ff" opacity=".55" /><rect x="22" y="4" width="7" height="6" fill="#ffd98e" opacity=".12" /><rect x="2" y="15" width="7" height="6" fill="#ffd98e" opacity=".15" /><rect x="12" y="15" width="7" height="6" fill="#ffc76a" opacity=".8" /><rect x="22" y="15" width="7" height="6" fill="#ffe2a6" opacity=".7" /></pattern>
        <pattern id="ny-jan3" width="26" height="30" patternUnits="userSpaceOnUse"><rect x="3" y="5" width="4" height="6" fill="#ffd98e" opacity=".45" /><rect x="16" y="19" width="4" height="6" fill="#d7e6ff" opacity=".3" /></pattern>
        <pattern id="ny-grade" width="11" height="13" patternUnits="userSpaceOnUse"><path d="M0 .5H11M.5 0V13" stroke="#0a1224" strokeWidth="1" opacity=".7" /><rect x="1.4" y="1.6" width="8.6" height="10.6" fill="#ffe2a6" opacity=".0" /></pattern>
        <pattern id="ny-grade-luz" width="33" height="39" patternUnits="userSpaceOnUse"><rect x="1.4" y="1.6" width="8.6" height="10.6" fill="#ffe2a6" opacity=".55" /><rect x="23.4" y="14.6" width="8.6" height="10.6" fill="#cfe2ff" opacity=".4" /><rect x="12.4" y="27.6" width="8.6" height="10.6" fill="#ffd98e" opacity=".5" /></pattern>
      </defs>
      {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={-300 + frac(i, 7) * 2040} cy={60 - frac(i, 8) * 1100} r={.7 + frac(i, 9) * .9} fill="#fff" opacity={.25 + frac(i, 10) * .5} />)}
      <g>{FUNDO.map((b, i) => <g key={i}>
        <rect x={b.x} y={BASE - b.h} width={b.w} height={b.h} fill="#111a31" />
        <rect x={b.x + 3} y={BASE - b.h + 6} width={b.w - 6} height={b.h - 8} fill="url(#ny-jan3)" />
        {b.antena && <path d={`M${b.x + b.w / 2} ${BASE - b.h}v-24`} stroke="#2c3a5a" strokeWidth="1.4" />}
      </g>)}</g>
      <Torre />
      <g>{MEIO.map((b, i) => <Predio key={i} b={b} i={i} />)}</g>
      {VIDROS.map((b, i) => <rect key={i} x={b.x} y={BASE - b.h} width={b.w} height={b.h} fill="url(#ny-grade-luz)" />)}
      <rect x="-300" y={BASE} width="2040" height="100" fill="url(#ny-rio)" />
      <path d={`M-300 ${BASE}H1740`} stroke="#e9c477" strokeWidth="1.2" opacity=".55" /><path d={`M-300 ${BASE + .4}H1740`} stroke="#ffe7a8" strokeWidth="2.4" strokeDasharray="2 22" opacity=".8" />
      {Array.from({ length: 90 }, (_, i) => <rect key={i} x={-300 + frac(i, 11) * 2040} y={BASE + 5 + frac(i, 12) * 70} width={8 + frac(i, 13) * 26} height="1.3" rx=".6" fill={i % 4 ? '#ffd98e' : '#f2a8cc'} opacity={.1 + frac(i, 14) * .28} />)}
      {[720, 800].map(x => <g key={x} opacity=".35">{[0, 1, 2, 3, 4, 5, 6].map(i => <rect key={i} x={x - 20 + i * 2.5} y={BASE + 30 + i * 8} width={40 - i * 5} height="2" rx="1" fill="#f2c877" />)}</g>)}
      {/* Tabuleiro do fundo: fica atrás do mastro e do tabuleiro da frente. */}
      <path d="M470 397Q760 351 1050 397" stroke="#0f1729" strokeWidth="6" fill="none" /><path d="M470 394Q760 348 1050 394" stroke="#c9a45e" strokeWidth="1" fill="none" opacity=".8" />
    </Camada>
    {VIDROS.map((b, i) => <div key={i} className={`ny-reflexo ${i % 2 ? 'ny-reflexo-rosa' : ''}`} style={{ left: b.x, top: BASE - b.h, width: b.w, height: b.h, animationDelay: `${3 + i * .37}s` }} />)}
    <div className="ny-reflexo ny-reflexo-rio" style={{ left: 760, top: BASE + 4, width: 520, height: 84, animationDelay: '3.2s' }} />
    <div className="ny-reflexo ny-reflexo-rio ny-reflexo-rosa" style={{ left: 120, top: BASE + 4, width: 460, height: 84, animationDelay: '3.7s' }} />
    {PISCAS.map((p, i) => <div key={i} className="ny-pisca" style={{ left: p.x - 7, top: p.y - 7, animationDelay: `${-(i * .43 % 2)}s` }} />)}
    <NaPonteLista lista={PONTE_FUNDO} tab={TAB_FUNDO} s={.4} volta parado={parado} />
    <Camada>
      <ellipse cx="760" cy="300" rx="190" ry="210" fill="url(#ny-holofote)" />
      <g fill="none" strokeLinecap="round">
        <path d={mastro} stroke="#5d5a58" strokeWidth="13" /><path d={mastro} stroke="#d9b676" strokeWidth="8" /><path d={mastro} stroke="#fff0be" strokeWidth="2" transform="translate(-1.6 0)" />
        <g stroke="#f6d489" strokeWidth=".9">{Array.from({ length: 12 }, (_, i) => {
          const u = 1 - i * .068, ax = 40 * u, ay = 253 - 143 * u, xe = 480 + i * 19, xd = 1040 - i * 19, xf = 498 + i * 18, xg = 1022 - i * 18;
          return <g key={i}>
            <path d={`M${760 - ax} ${ay}L${xf} ${curvaY(TAB_FUNDO, xf) - 3}M${760 + ax} ${ay}L${xg} ${curvaY(TAB_FUNDO, xg) - 3}`} opacity=".3" />
            <path d={`M${760 - ax} ${ay}L${xe} ${curvaY(TAB_FRENTE, xe) - 4}M${760 + ax} ${ay}L${xd} ${curvaY(TAB_FRENTE, xd) - 4}`} opacity=".85" />
          </g>;
        })}</g>
        <path d="M450 404Q760 352 1070 404" stroke="#111a2c" strokeWidth="8" /><path d="M450 406.6Q760 354.6 1070 406.6" stroke="#060a14" strokeWidth="2.4" />
        <path d="M450 400.2Q760 348.2 1070 400.2" stroke="#e9c477" strokeWidth="1.2" /><path d="M450 402.4Q760 350.4 1070 402.4" stroke="#ffe7a8" strokeWidth="1.6" strokeDasharray="1.6 15" />
      </g>
    </Camada>
    <NaPonteLista lista={PONTE_FRENTE} tab={TAB_FRENTE} s={.5} parado={parado} />
    <Movel classe={parado ? 'ny-trem' : 'ny-trem ny-roda'} estilo={{ left: parado ? f.x + f.w * .08 : f.x - 720, top: 439, ['--d' as string]: `${f.w + 760}px` }}><Trem /></Movel>
    <Camada>
      {Array.from({ length: 12 }, (_, i) => <g key={i}><rect x={-294 + i * 180} y="446" width="13" height="20" fill="#1c2438" /><rect x={-298 + i * 180} y="445" width="21" height="4" fill="#2b3550" /></g>)}
      <rect x="-300" y="436" width="2040" height="11" fill="#2b3550" /><path d="M-300 436.6H1740" stroke="#6f7fa3" strokeWidth="1.2" /><path d="M-300 445.8H1740" stroke="#0a0f1c" strokeWidth="2.4" />
      <path d="M-300 440.6H1740" stroke="#ffe7a8" strokeWidth="1.5" strokeDasharray="2 28" opacity=".75" />
      <rect x="-300" y="462" width="2040" height="60" fill="url(#ny-asfalto)" /><path d="M-300 462.6H1740" stroke="#59657f" strokeWidth="1.4" />
      <path d="M-300 499H1740" stroke="#f1d48a" strokeWidth="1.4" strokeDasharray="24 20" opacity=".55" /><path d="M-300 517.6H1740" stroke="#cfd6e2" strokeWidth="1" opacity=".3" />
      {Array.from({ length: 12 }, (_, i) => { const x = -210 + i * 172; return <g key={i}>
        <ellipse cx={x + 9} cy="476" rx="62" ry="9" fill="url(#ny-poca)" />
        <path d={`M${x} 464V431q0 -5 5 -5h6`} stroke="#3a4560" strokeWidth="1.8" fill="none" /><circle cx={x + 11} cy="427" r="16" fill="url(#ny-poste)" /><rect x={x + 7.5} y="425.4" width="7" height="2.4" rx="1.2" fill="#fff3cf" />
      </g>; })}
    </Camada>
    <Pista lista={PISTA_LONGE} y={487} s={.82} parado={parado} />
    <Pista lista={PISTA_PERTO} y={513} s={1} parado={parado} />
    <Movel classe={parado ? 'ny-aviao' : 'ny-aviao ny-roda'} estilo={{ left: parado ? f.x + f.w * .1 : f.x - 190, top: f.y + f.h * .055, ['--d' as string]: `${f.w + 230}px` }}><g transform="rotate(-3)"><Aviao /></g></Movel>
  </div>;
}
