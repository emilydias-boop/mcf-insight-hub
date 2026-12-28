import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/contexts/AuthContext';

// Único interruptor do efeito inteiro. Datas com offset explícito de São Paulo.
export const ANO_NOVO_ATIVO = true;
export const FIM_ANO_NOVO = Date.parse('2027-01-11T00:00:00-03:00');
export function anoNovoAtivo(now = Date.now()) { return ANO_NOVO_ATIVO && now < FIM_ANO_NOVO; }
export function chaveAnoNovo(token: string, user: { id: string; last_sign_in_at?: string }) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const id = JSON.parse(atob(part)).session_id;
    if (typeof id === 'string' && id) return `mcf-2027:${user.id}:${id}`;
  } catch { /* Fallback não depende do token renovado. */ }
  return `mcf-2027:${user.id}:${user.last_sign_in_at || 'sessao'}`;
}
const vistos = new Set<string>();
export function reservarAbertura(key: string, storage: Pick<Storage, 'getItem' | 'setItem'>) {
  if (vistos.has(key)) return false;
  try { if (storage.getItem(key)) return false; storage.setItem(key, '1'); } catch { /* Uso continua sem storage. */ }
  vistos.add(key);
  return true;
}

function Fogos({ discreto = false }: { discreto?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    let width = 0, height = 0, raf = 0, last = 0, next = 0;
    let sparks: {x:number;y:number;vx:number;vy:number;life:number;max:number;color:string}[] = [];
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const resize = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect(); width = rect.width; height = rect.height;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      el.width = width * ratio; el.height = height * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    });
    resize.observe(el);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return; // 30fps, sem estado React por frame.
      const dt = Math.min((now - last) / 1000, .05); last = now;
      ctx.clearRect(0, 0, width, height);
      if (now > next && width > 0 && sparks.length < (discreto ? 90 : 450)) {
        const x = width * (.1 + Math.random() * .8), y = height * (.12 + Math.random() * .6);
        const color = ['#ffd782', '#fff5dc', '#ed9bc7'][Math.floor(Math.random()*3)];
        const count = discreto ? 24 : 64, speed = discreto ? 24 : 95;
        for (let i=0;i<count;i++) {
          const a = Math.PI*2*i/count, s = speed*(.5+Math.random()*.5), life=1.5+Math.random();
          sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:life,color});
        }
        next = now + (discreto ? 1500 : 450);
      }
      sparks = sparks.filter(p => p.life > 0);
      for (const p of sparks) {
        p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += dt*(discreto ? 5 : 18);
        ctx.globalAlpha = Math.max(0,p.life/p.max) * (discreto ? .45 : .9);
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x,p.y,discreto ? 1 : 1.6,0,Math.PI*2); ctx.fill();
      }
      ctx.globalAlpha=1;
    };
    const sync = () => {
      cancelAnimationFrame(raf); last=performance.now();
      if (!document.hidden && !media.matches) raf=requestAnimationFrame(tick);
      else { sparks=[]; ctx.clearRect(0,0,width,height); }
      el.dataset.paused = String(document.hidden || media.matches);
      el.closest('.ny-abertura')?.classList.toggle('ny-pausado',document.hidden);
    };
    document.addEventListener('visibilitychange',sync); media.addEventListener('change',sync); sync();
    return () => { cancelAnimationFrame(raf); resize.disconnect(); document.removeEventListener('visibilitychange',sync); media.removeEventListener('change',sync); };
  }, [discreto]);
  return <canvas ref={canvas} aria-hidden="true" className={discreto ? 'ny-fogos ny-discreto' : 'ny-fogos'} />;
}

// Formas das casinhas e do Papai Noel recuperadas de b598aee9b^; sem lógica do Natal.
function CasinhaReveillon() {
  return <svg viewBox="0 0 40 40" width="100%" aria-hidden="true">
      <rect x="7" y="18" width="26" height="19" rx="1.5" fill="#e6c48c" stroke="#1a1a1a" strokeWidth="1" />
      <path d="M3 20 20 5l17 15z" fill="#70442f" stroke="#1a1a1a" strokeWidth="1" strokeLinejoin="round" />
      <path d="M6 19.5 20 7.5l14 12" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      <rect x="11" y="26" width="7" height="11" rx="1" fill="#7c4a21" />
      <circle cx="16.3" cy="32" r="0.8" fill="#f5b301" />
      <rect x="22" y="24" width="8" height="7" rx="1" fill="#fff7c2" stroke="#1a1a1a" strokeWidth="0.8" />
      <path d="M26 24v7M22 27.5h8" stroke="#1a1a1a" strokeWidth="0.6" />
    </svg>;
}
function PapaiNoelReveillon() {
  return <svg viewBox="0 0 150 100" width="100%" aria-hidden="true">
      {/* Papai Noel */}
      <g>
        <path d="M80 44l14-12" stroke="#ba8538" strokeWidth="7" strokeLinecap="round" />
        <circle cx="96" cy="30" r="4" fill="#f6cfb0" /><path d="M60 21q10-10 20 1" fill="none" stroke="#fff3de" strokeWidth="4" />
        <ellipse cx="68" cy="52" rx="17" ry="16" fill="#ba8538" />
        <path d="M68 37v30" stroke="#ffffff" strokeWidth="4" />
        <circle cx="70" cy="28" r="10.5" fill="#f6cfb0" />
        <path d="M59.500 29q1 15 11 15t10.500-15q-4 5-10.500 5T59.500 29z" fill="#ffffff" />
        <circle cx="66.500" cy="26.500" r="1.2" fill="#1a1a1a" />
        <circle cx="74" cy="26.500" r="1.2" fill="#1a1a1a" />
        <circle cx="70.500" cy="30" r="1.6" fill="#f2a58e" />
      </g>
      {/* trenó */}
      <path d="M14 52q0 28 26 28h60q16 0 16-18v-8H88v10H44q-12 0-12-12z" fill="#ba8538" stroke="#70442f" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M20 66q6 10 20 10h60q10 0 12-10" fill="none" stroke="#f5b301" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M40 80v10M92 80v10" stroke="#8a5a34" strokeWidth="2.5" />
      <path d="M12 92h98q12 0 14-12" fill="none" stroke="#f5b301" strokeWidth="3" strokeLinecap="round" />
<g stroke="#ffdf8c" strokeWidth="1.4" strokeLinecap="round"><path d="M121 23v-7m0 20v-7m-10-3h-7m24 0h7m-21-7-5-5m18 18 5 5m-18-5-5 5m18-18 5-5"/></g></svg>;
}
const CASAS_REVEILLON = Array.from({length:8},(_,i)=>({left:7+i*12,delay:.5+i*.4,size:32+i%3*6}));
function ComposicaoReveillon() {
  return <div className="ny-composicao" aria-hidden="true">
    <div className="ny-papai"><div className="ny-balanco"><PapaiNoelReveillon /></div></div>
    {CASAS_REVEILLON.map((c,i)=><div key={i} className="ny-casa" style={{left:`${c.left}%`,width:c.size,animationDelay:`${c.delay}s`}}><CasinhaReveillon /></div>)}
  </div>;
}
// Geometria estática: só SVG, sem imagens e sem estado a cada frame.
const PREDIOS = Array.from({length:26},(_,i)=>({x:i*56-10,w:36+(i*13)%24,h:65+(i*47)%145}));
function Skyline() {
  return <svg className="ny-skyline" viewBox="0 0 1440 440" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs>
      <linearGradient id="ny-predio" x2="0" y2="1"><stop stopColor="#243047"/><stop offset="1" stopColor="#0b1321"/></linearGradient>
      <linearGradient id="ny-rio" x2="0" y2="1"><stop stopColor="#182035"/><stop offset="1" stopColor="#080d18"/></linearGradient>
      <radialGradient id="ny-halo"><stop stopColor="#dbac6a" stopOpacity=".24"/><stop offset="1" stopColor="#dbac6a" stopOpacity="0"/></radialGradient>
      <radialGradient id="ny-rosa"><stop stopColor="#dd8fbb" stopOpacity=".13"/><stop offset="1" stopColor="#dd8fbb" stopOpacity="0"/></radialGradient>
      <pattern id="ny-janelas" width="18" height="24" patternUnits="userSpaceOnUse"><rect x="4" y="5" width="4" height="7" rx="1" fill="#ffdb91" opacity=".8"/><rect x="12" y="5" width="3" height="7" fill="#eab770" opacity=".25"/></pattern>
    </defs>
    <ellipse cx="1000" cy="150" rx="380" ry="210" fill="url(#ny-halo)"/><ellipse cx="350" cy="130" rx="330" ry="190" fill="url(#ny-rosa)"/>
    <g fill="#111a2b" opacity=".85">{PREDIOS.map((b,i)=><rect key={i} x={b.x+18} y={300-b.h*1.2} width={b.w+10} height={b.h*1.2} />)}</g>
    <g>{PREDIOS.map((b,i)=><g key={i}><rect x={b.x} y={340-b.h} width={b.w} height={b.h} rx="2" fill="url(#ny-predio)" stroke="#35415a" strokeWidth=".6"/><rect x={b.x+4} y={344-b.h} width={b.w-8} height={b.h-8} fill="url(#ny-janelas)" opacity={.35+i%3*.2}/><path d={`M${b.x+6} ${338-b.h}h${b.w-12}`} stroke="#d4ac69" strokeWidth="1.5" opacity=".6"/></g>)}</g>
    {/* Torre vermelha e branca, ao fundo da avenida. */}
    <g transform="translate(450 0)"><path d="M-27 292 0 52l27 240M-17 220h34m-40 45h46M0 52V17" fill="none" stroke="#a94658" strokeWidth="3"/><path d="M0 60v230" stroke="#c95460" strokeWidth="6"/><path d="M0 80v20m0 20v20m0 20v20m0 20v20m0 20v20" stroke="#ffe8db" strokeWidth="6"/><path d="M-21 234 14 113m-28 0 35 121" stroke="#ffe8db" opacity=".5"/><ellipse cy="57" rx="14" ry="5" fill="#d66b6c"/><circle cy="18" r="3" fill="#ffb1a2"/></g>
    <path d="M0 345q350-20 650 0t790-5v100H0Z" fill="url(#ny-rio)"/>
    <g stroke="#b78c52" opacity=".3">{[0,1,2,3,4,5].map(i=><path key={i} d={`M${790+i*15} ${371+i*10}h${250-i*28}`} strokeWidth="2"/>)}</g>
    {/* Duas pistas curvas e mastros cruzados da Ponte Estaiada. */}
    <g fill="none" strokeLinecap="round">
      <path d="M590 353q260-55 700 15M610 381q340-75 720-2" stroke="#172234" strokeWidth="17"/>
      <path d="M590 347q260-55 700 15M610 375q340-75 720-2" stroke="#e1b565" strokeWidth="2.5"/>
      <path d="M828 385 991 113M1107 378 958 113M848 385 1005 138M1085 378 945 138" stroke="#d9b676" strokeWidth="7"/>
      <path d="M828 385 991 113M1107 378 958 113M848 385 1005 138M1085 378 945 138" stroke="#fff0be" strokeWidth="1.8"/>
      {Array.from({length:12},(_,i)=><g key={i} stroke="#f2ce83" strokeWidth="1" opacity=".8"><path d={`M958 113 ${647+i*47} ${345+Math.abs(i-5)*2}`} /><path d={`M991 138 ${677+i*48} ${374+Math.abs(i-5)}`} /></g>)}
    </g>
    <g transform="translate(70 348)">{[0,1,2,3,4,5,6].map(i=><g key={i} transform={`translate(${i*44} ${i%2*5})`}><rect x="7" y="18" width="26" height="19" rx="1.5" fill="#ad8761" stroke="#161e2c"/><path d="m3 20 17-15 17 15Z" fill="#70442f" stroke="#161e2c"/><path d="M6 19.5 20 7.5l14 12" fill="none" stroke="#eacb8e" strokeWidth="1.6"/><rect x="11" y="26" width="7" height="11" rx="1" fill="#523b2b"/><rect x="22" y="24" width="8" height="7" rx="1" fill="#ffdd87"/><path d="M26 24v7M22 27.5h8" stroke="#70442f" strokeWidth=".6"/></g>)}</g>
    {/* Linha elevada com vagões iluminados, sem movimento adicional. */}
    <path d="M30 318h540" stroke="#536078" strokeWidth="7"/><path d="M80 320v35m180-35v35m180-35v35" stroke="#263247" strokeWidth="6"/>
    <rect x="113" y="300" width="220" height="16" rx="7" fill="#99a9b7"/>{Array.from({length:15},(_,i)=><rect key={i} x={120+i*14} y="303" width="9" height="6" rx="1" fill="#ffdd95"/>)}
  </svg>;
}

export default function AnoNovo() {
  const { session, user } = useAuth();
  const [active, setActive] = useState(anoNovoAtivo);
  const [open, setOpen] = useState(false);
  const [hosts, setHosts] = useState<Element[]>([]);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const key = user && session ? chaveAnoNovo(session.access_token,user) : null;
  useEffect(() => {
    const expire = () => setActive(anoNovoAtivo());
    const timer = setInterval(expire, 60000);
    const cutoff = setTimeout(expire, Math.min(2147483647, Math.max(1,FIM_ANO_NOVO-Date.now())));
    document.addEventListener('visibilitychange',expire);
    return () => { clearInterval(timer); clearTimeout(cutoff); document.removeEventListener('visibilitychange',expire); };
  }, []);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)'); const sync = () => setReduced(media.matches);
    media.addEventListener('change',sync); return () => media.removeEventListener('change',sync);
  }, []);
  useEffect(() => {
    if (!active || !key) return;
    let storage: Pick<Storage,'getItem'|'setItem'>;
    try { storage = sessionStorage; } catch { storage = {getItem:()=>null,setItem:()=>{}}; }
    if (!reservarAbertura(key,storage)) return;
    setOpen(true);
  }, [active,key]);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false),8500);
    return () => clearTimeout(timer);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if(e.key==='Escape') setOpen(false); };
    window.addEventListener('keydown',close); return () => window.removeEventListener('keydown',close);
  }, [open]);
  useEffect(() => {
    if (!active) return;
    const sync = () => setHosts(previous => {
      const next = Array.from(document.querySelectorAll('[data-ano-novo-sidebar]'));
      return previous.length===next.length && previous.every((el,i)=>el===next[i]) ? previous : next;
    });
    sync(); const observer = new MutationObserver(sync); observer.observe(document.body,{childList:true,subtree:true});
    return () => observer.disconnect();
  }, [active]);
  if (!active || !user) return null;
  return <>
    <style>{`
      .ny-fogos{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.ny-discreto{opacity:.22}.dark .ny-discreto{opacity:.38}
      .ny-abertura{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;background:rgba(5,9,19,.87);color:#fff8e6;cursor:pointer;animation:ny-veu 8.5s both;isolation:isolate}
      .ny-mensagem{position:relative;z-index:2;text-align:center;width:min(960px,92vw);pointer-events:none}.ny-frase{font-size:clamp(19px,3vw,34px);line-height:1.4;text-wrap:balance;margin:0 0 28px}
      .ny-ano{font-size:clamp(56px,11vw,144px);line-height:1.08;font-weight:800;letter-spacing:-.035em;background:linear-gradient(120deg,#fff4ce 10%,#eeb656 38%,#fff5d6 55%,#d99430 82%,#ffde97);background-clip:text;-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 18px #dd9e3e55);animation:ny-ano 8.5s both}
      .ny-abertura>.ny-fogos{animation:ny-fogos 1ms 3s both}@keyframes ny-fogos{from{opacity:0}to{opacity:1}}
      .ny-skyline{position:absolute;bottom:0;width:100%;height:min(38vh,520px);pointer-events:none}
      .ny-pausado .ny-composicao *{animation-play-state:paused}
      .ny-composicao{position:absolute;inset:0;overflow:hidden;pointer-events:none}.ny-papai{position:absolute;top:14px;left:0;width:clamp(110px,16vw,160px);animation:ny-travessia 8.5s linear both}.ny-balanco{animation:ny-balanco 1.6s ease-in-out infinite}.ny-casa{position:absolute;top:64px;opacity:0;animation:ny-casa 4s both}
      @keyframes ny-travessia{from{transform:translateX(-180px)}to{transform:translateX(100vw)}}@keyframes ny-balanco{50%{transform:translateY(8px) rotate(2deg)}}
      @keyframes ny-casa{0%{opacity:0;transform:translateY(0) rotate(-8deg)}8%{opacity:.7}62%{opacity:.7;transform:translateY(calc(100vh - 115px)) rotate(6deg)}75%{transform:translateY(calc(100vh - 155px)) rotate(-3deg)}88%{opacity:.7;transform:translateY(calc(100vh - 115px))}100%{opacity:0;transform:translateY(calc(100vh - 115px))}}
      @media(max-width:600px){.ny-skyline{height:31vh;width:180%;max-width:none;left:-40%}.ny-frase{text-wrap:balance}.ny-casa{width:28px}}
      .ny-pular{position:absolute;right:24px;top:24px;z-index:3;border:1px solid #fff6;border-radius:999px;padding:10px 22px;background:#101521;color:#fff8e6;font-size:15px;cursor:pointer}.ny-pular:focus-visible{outline:3px solid #f9d278;outline-offset:4px}
      @keyframes ny-ano{0%,35.29%{opacity:0;transform:translateY(12px) scale(.96)}42%,90%{opacity:1;transform:none}100%{opacity:1;transform:none}}
      @keyframes ny-veu{0%{opacity:0}4%,85%{opacity:1}100%{opacity:0}}
      @media(prefers-reduced-motion:reduce){.ny-abertura,.ny-ano{animation:none}.ny-fogos{display:none}.ny-ano{filter:none}}
    `}</style>
    {!reduced && hosts.map((host,i)=>createPortal(<Fogos discreto />,host,String(i)))}
    {open && createPortal(<div className="ny-abertura" data-testid="ano-novo-abertura" onClick={()=>setOpen(false)}>
      {!reduced && <Fogos />}
      <Skyline />
      {!reduced && <ComposicaoReveillon />}
      <div className="ny-mensagem" role="status"><p className="ny-frase">A MCF deseja boas vendas e feliz ano novo</p><div className="ny-ano">FELIZ 2027</div></div>
      <button type="button" className="ny-pular" onClick={()=>setOpen(false)}>Pular</button>
    </div>,document.body)}
  </>;
}
