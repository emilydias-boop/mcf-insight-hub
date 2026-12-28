import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/contexts/AuthContext';
import AnoNovoCena, { CSS_PONTE } from './AnoNovoCena';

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
    const sync = () => document.querySelector('.ny-abertura')?.classList.toggle('ny-pausado',document.hidden);
    sync(); document.addEventListener('visibilitychange',sync);
    return () => document.removeEventListener('visibilitychange',sync);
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
      .ny-abertura{position:fixed;inset:0;z-index:2147483000;overflow:hidden;display:grid;place-items:start center;padding-top:12vh;background:linear-gradient(180deg,#03050d 0%,#070d24 38%,#141b40 66%,#2b2247 84%,#3b2842 100%);color:#fff8e6;cursor:pointer;animation:ny-veu 8.5s both;isolation:isolate}
      .ny-mensagem{position:relative;z-index:2;text-align:center;width:min(960px,92vw);pointer-events:none}.ny-frase{font-size:clamp(19px,3vw,34px);line-height:1.4;text-wrap:balance;margin:0 0 28px;text-shadow:0 2px 14px #03050d}
      .ny-ano{font-size:clamp(56px,11vw,144px);line-height:1.08;font-weight:800;letter-spacing:-.035em;background:linear-gradient(120deg,#fff4ce 10%,#eeb656 38%,#fff5d6 55%,#d99430 82%,#ffde97);background-clip:text;-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 18px #dd9e3e55);animation:ny-ano 8.5s both}
      .ny-abertura>.ny-fogos{animation:ny-fogos 1ms 3s both}@keyframes ny-fogos{from{opacity:0}to{opacity:1}}
      .ny-clarao{position:absolute;width:90vmin;height:70vmin;border-radius:50%;pointer-events:none;opacity:.3;animation:ny-pulso 1.7s 3s ease-in-out infinite alternate both}
      .ny-clarao-ouro{right:2%;top:14%;background:radial-gradient(closest-side,#e2ac5a66,#e2ac5a00)}.ny-clarao-rosa{left:0;top:6%;background:radial-gradient(closest-side,#dd8fbb4d,#dd8fbb00);animation-delay:3.6s}
      .ny-palco{position:absolute;left:0;bottom:0;width:1440px;height:520px;transform-origin:0 100%;pointer-events:none}
      .ny-cam{position:absolute;left:0;top:0;overflow:visible}
      .ny-mov{position:absolute;width:0;height:0;transform-origin:0 0}.ny-mov>svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible}
      .ny-roda{will-change:transform;animation:ny-roda 9s linear both}.ny-trem.ny-roda{animation-duration:7.8s;animation-delay:.2s}.ny-aviao.ny-roda{animation-duration:7.4s;animation-delay:.3s}
      .ny-na-ponte{will-change:transform;opacity:0;animation:ny-ponte-a linear both}.ny-na-ponte.ny-volta{animation-name:ny-ponte-b;animation-direction:reverse}
      .ny-luzes-aviao{animation:ny-luzes 1.1s steps(1,end) infinite}.ny-estrobo{animation-duration:1.6s;animation-delay:-.4s}
      .ny-pisca{position:absolute;width:14px;height:14px;border-radius:50%;background:radial-gradient(closest-side,#ffd9d9 0 12%,#ff4a55 22%,#ff4a5500);animation:ny-luzes 2s steps(1,end) infinite}
      .ny-reflexo{position:absolute;pointer-events:none;opacity:.4;background:linear-gradient(205deg,#ffd48a99,#ffd48a00 62%);animation:ny-pulso 1.3s ease-in-out infinite alternate both}
      .ny-reflexo-rosa{background:linear-gradient(155deg,#f2a0cc80,#f2a0cc00 62%)}
      .ny-reflexo-rio{border-radius:50%;background:radial-gradient(closest-side,#f2c8778c,#f2c87700)}.ny-reflexo-rio.ny-reflexo-rosa{background:radial-gradient(closest-side,#e58fbe73,#e58fbe00)}
      .ny-pausado,.ny-pausado *{animation-play-state:paused!important}
      @keyframes ny-roda{to{transform:translateX(var(--d))}}
      @keyframes ny-pulso{from{opacity:.06}to{opacity:.85}}
      @keyframes ny-luzes{0%,70%{opacity:1}35%,85%{opacity:.12}}
      ${CSS_PONTE}
      .ny-pular{position:absolute;right:24px;top:24px;z-index:3;border:1px solid #fff6;border-radius:999px;padding:10px 22px;background:#101521;color:#fff8e6;font-size:15px;cursor:pointer}.ny-pular:focus-visible{outline:3px solid #f9d278;outline-offset:4px}
      @keyframes ny-ano{0%,35.29%{opacity:0;transform:translateY(12px) scale(.96)}42%,90%{opacity:1;transform:none}100%{opacity:1;transform:none}}
      @keyframes ny-veu{0%{opacity:0}3%,90%{opacity:1}100%{opacity:0}}
      @media(max-width:600px){.ny-abertura{padding-top:15vh}.ny-pular{right:16px;top:16px}}
      @media(prefers-reduced-motion:reduce){.ny-abertura,.ny-abertura *{animation:none!important}.ny-fogos{display:none}.ny-ano{filter:none}}
    `}</style>
    {!reduced && hosts.map((host,i)=>createPortal(<Fogos discreto />,host,String(i)))}
    {open && createPortal(<div className="ny-abertura" data-testid="ano-novo-abertura" onClick={()=>setOpen(false)}>
      {!reduced && <Fogos />}
      <div className="ny-clarao ny-clarao-ouro" /><div className="ny-clarao ny-clarao-rosa" />
      <AnoNovoCena parado={reduced} />
      <div className="ny-mensagem" role="status"><p className="ny-frase">A MCF deseja boas vendas e feliz ano novo</p><div className="ny-ano">FELIZ 2027</div></div>
      <button type="button" className="ny-pular" onClick={()=>setOpen(false)}>Pular</button>
    </div>,document.body)}
  </>;
}
