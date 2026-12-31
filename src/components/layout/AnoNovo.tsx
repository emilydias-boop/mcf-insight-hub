import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AnoNovoCena, { CSS_PONTE } from './AnoNovoCena';

// Único interruptor do efeito inteiro. Datas com offset explícito de São Paulo.
export const ANO_NOVO_ATIVO = true;
export const DURACAO_ABERTURA = 10000;
export const FIM_ANO_NOVO = Date.parse('2026-12-31T23:59:00-03:00');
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

// Reabertura de teste: só administradores, com ?anonovo=1, e só enquanto o efeito existir.
export function pedeReabertura(search: string, admin: boolean, now = Date.now()) {
  return admin && anoNovoAtivo(now) && new URLSearchParams(search).get('anonovo') === '1';
}

// Relógio único da abertura: conta só o tempo com a aba visível e fica fora do React,
// para que uma remontagem do layout logo após o login não reinicie nem encerre a sequência.
const relogio = { ativo: false, pendente: false, acumulado: 0, desde: 0 };
export function tempoAbertura(now = performance.now()) { return relogio.acumulado + (relogio.desde ? now - relogio.desde : 0); }
// O pedido de abertura só arma o relógio; ele começa a contar quando a abertura entra na tela,
// para que a montagem numa máquina lenta não coma o início dos 10s.
function armarRelogio() { relogio.ativo = true; relogio.pendente = true; relogio.acumulado = 0; relogio.desde = 0; }
function dispararRelogio() { if (!relogio.pendente) return; relogio.pendente = false; relogio.desde = document.hidden ? 0 : performance.now(); }
function sincronizarRelogio() {
  const now = performance.now();
  if (relogio.pendente) return;
  if (document.hidden) { if (relogio.desde) { relogio.acumulado += now - relogio.desde; relogio.desde = 0; } }
  else if (!relogio.desde) relogio.desde = now;
}
const rampa = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
// Toda a sequência (textos, véu, foguete, explosão e marca) sai desta função, lida pelo CSS e pelo canvas.
export function linhaDoTempo(ms: number) {
  const s = ms / 1000, sai = rampa(s, 5.5, 6.2), entra = rampa(s, 3, 3.4), desfaz = rampa(s, 9.2, 9.9);
  const explodiu = s >= 6.2, pop = 1 - (1 - rampa(s, 6.2, 6.6)) ** 3, flash = rampa(s, 6.2, 7.1);
  return {
    veu: Math.min(rampa(s, 0, .3), 1 - rampa(s, 9.4, 10)),
    frase: 1 - sai,
    ano: Math.min(entra, 1 - sai), anoY: 12 * (1 - entra) - 40 * sai, anoEscala: .96 + .04 * entra - .14 * sai,
    foguete: s >= 5.5 && !explodiu ? sai : -1,
    explodiu,
    marca: explodiu ? 1 - desfaz : 0,
    marcaEscala: .55 + .45 * pop + .08 * desfaz + (explodiu ? .012 * Math.sin((s - 6.2) * 5.7) : 0),
    clarao: explodiu ? (1 - flash) ** 2 : 0, claraoEscala: .35 + 1.5 * flash,
    halo: explodiu ? .62 + .3 * Math.sin((s - 6.2) * 5.7) : 0,
    fim: ms >= DURACAO_ABERTURA,
  };
}

function Fogos({ discreto = false, tempo }: { discreto?: boolean; tempo?: () => number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    let width = 0, height = 0, raf = 0, last = 0, next = 0;
    let exploded = false, alvo: {x:number;y:number} | null = null, chuva = 0;
    type Spark = {x:number;y:number;vx:number;vy:number;life:number;max:number;color:string;size:number};
    let sparks: Spark[] = [];
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const resize = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect(); width = rect.width; height = rect.height;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      el.width = width * ratio; el.height = height * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    });
    resize.observe(el);
    // Gradiente pintado, sem shadowBlur/filtros; orçamento de partículas limitado.
    // Cada cor é pintada uma vez num carimbo; por frame só há drawImage (leve em máquina lenta).
    const carimbos = new Map<string,HTMLCanvasElement>();
    const glow = (x:number,y:number,r:number,color:string,alpha:number) => {
      let c=carimbos.get(color);
      if(!c) {
        c=document.createElement('canvas'); c.width=c.height=48; const g2=c.getContext('2d');
        if(g2) { const g=g2.createRadialGradient(24,24,0,24,24,24);
          g.addColorStop(0,color); g.addColorStop(.18,color+'b0'); g.addColorStop(1,color+'00');
          g2.fillStyle=g; g2.fillRect(0,0,48,48); }
        carimbos.set(color,c);
      }
      ctx.globalAlpha=alpha; ctx.drawImage(c,x-r,y-r,r*2,r*2);
    };
    const burst = (x:number,y:number,count:number,speed:number,big=false,cor?:string) => {
      const colors=discreto && document.documentElement.classList.contains('light') ? ['#bf7412','#a86b14','#a33a75'] : ['#ffd782','#fff5dc','#ed9bc7'];
      const color = cor ?? (big ? '#ffd782' : colors[Math.floor(Math.random()*3)]);
      for(let i=0;i<count;i++) {
        const a=Math.PI*2*i/count+Math.random()*.05, v=speed*(.4+Math.random()*.6), life=big?1.9+Math.random()*1.1:1.1+Math.random()*.8;
        sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,color,size:big?2.6:discreto?1.9:1.5});
      }
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return; // 30fps; sem estado React por frame.
      const dt = Math.min((now-last)/1000,.1); last=now;
      // t vem do relógio único da abertura (segundos); o menu não tem sequência.
      const t = tempo ? tempo()/1000 : 0, q = tempo ? linhaDoTempo(t*1000) : null;
      ctx.clearRect(0,0,width,height);
      if (now > next && width > 0 && sparks.length < (discreto ? 420 : 500) && (discreto || (t>=3 && t<9.2))) {
        const x=width*(.12+Math.random()*.76), y=height*(.08+Math.random()*.8);
        burst(x,y,discreto?80:64,discreto?(width<90?width*.4:Math.min(165,Math.max(78,width*.65))):95);
        next=now+(discreto?260+Math.random()*220:450);
      }
      if (q && width > 0) {
        if ((q.foguete>=0 || q.explodiu) && !exploded) {
          const name=el.closest('.ny-abertura')?.querySelector('.ny-marca span')?.getBoundingClientRect(), box=el.getBoundingClientRect();
          alvo=name && name.width ? {x:name.left+name.width/2-box.left,y:name.top+name.height/2-box.top} : {x:width/2,y:height*.3};
        }
        // 5,5–6,2s: foguete grande sobe pelo centro, com rastro; posição é função só do relógio.
        if (q.foguete>=0 && alvo) {
          const e=1-(1-q.foguete)**2, base=height*.94, y=base+(alvo.y-base)*e, cauda=Math.min(170,base-y);
          const g=ctx.createLinearGradient(0,y,0,y+cauda); g.addColorStop(0,'#fff5dc'); g.addColorStop(.35,'#ffc766cc'); g.addColorStop(1,'#ffc76600');
          ctx.globalAlpha=1;ctx.strokeStyle=g;ctx.lineWidth=5;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(alvo.x,y+cauda);ctx.lineTo(alvo.x,y);ctx.stroke();
          glow(alvo.x,y,34,'#ffd782',1); glow(alvo.x,y,14,'#fff5dc',1);
          for(let i=0;i<3;i++) sparks.push({x:alvo.x+(Math.random()-.5)*6,y:y+10,vx:(Math.random()-.5)*46,vy:40+Math.random()*90,life:.55,max:.55,color:'#ffd782',size:1.6});
        }
        // 6,2s: explosão no mesmo instante em que a marca aparece (mesmo relógio).
        if (q.explodiu && !exploded && alvo) {
          exploded=true;
          if (t<8.6) { const v=Math.min(width*.42,380);
            burst(alvo.x,alvo.y,240,v,true); burst(alvo.x,alvo.y,130,v*.58,true,'#fff5dc'); burst(alvo.x,alvo.y,90,v*.3,true,'#ffb84a'); }
        }
        // 6,2–9,0s: faíscas douradas caindo ao redor do nome.
        if (exploded && alvo && t<9 && now>chuva && sparks.length<760) {
          chuva=now+170;
          for(let i=0;i<14;i++) { const life=1.1+Math.random()*.9;
            sparks.push({x:alvo.x+(Math.random()-.5)*Math.min(width*.9,1100),y:alvo.y+(Math.random()-.7)*height*.3,vx:(Math.random()-.5)*26,vy:20+Math.random()*70,life,max:life,color:'#ffd782',size:1.8}); }
        }
        el.dataset.foguete=String(q.foguete>=0);
      }
      sparks=sparks.filter(p=>p.life>0);
      for(const p of sparks) {
        p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=dt*(discreto?14:28);
        const alpha=Math.max(0,p.life/p.max);
        ctx.globalAlpha=alpha*.8;ctx.strokeStyle=p.color;ctx.lineWidth=p.size*.75;
        ctx.beginPath();ctx.moveTo(p.x-p.vx*.055,p.y-p.vy*.055);ctx.lineTo(p.x,p.y);ctx.stroke();
        glow(p.x,p.y,p.size*3.5,p.color,alpha*.8);
        ctx.globalAlpha=alpha;ctx.fillStyle='#fff5dc';ctx.fillRect(p.x-.75,p.y-.75,1.5,1.5);
      }
      ctx.globalAlpha=1;
      el.dataset.exploded=String(exploded);
      el.dataset.particles=String(sparks.length);
    };
    const sync = () => {
      cancelAnimationFrame(raf); last=performance.now();
      if (!document.hidden && !media.matches) raf=requestAnimationFrame(tick);
      else { sparks=[]; ctx.clearRect(0,0,width,height); }
      if (media.matches) carimbos.clear();
      el.dataset.paused = String(document.hidden || media.matches);
      el.closest('.ny-abertura')?.classList.toggle('ny-pausado',document.hidden);
    };
    document.addEventListener('visibilitychange',sync); media.addEventListener('change',sync); sync();
    return () => { cancelAnimationFrame(raf); resize.disconnect(); document.removeEventListener('visibilitychange',sync); media.removeEventListener('change',sync); };
  }, [discreto, tempo]);
  return <canvas ref={canvas} aria-hidden="true" className={discreto ? 'ny-fogos ny-discreto' : 'ny-fogos'} />;
}

export default function AnoNovo() {
  const { session, user, hasRole } = useAuth();
  const { search } = useLocation();
  const [active, setActive] = useState(anoNovoAtivo);
  const [open, setOpen] = useState(() => relogio.ativo && tempoAbertura() < DURACAO_ABERTURA);
  const [rodada, setRodada] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);
  const abrir = () => { armarRelogio(); setRodada(n => n + 1); setOpen(true); };
  const fechar = () => { relogio.ativo = false; setOpen(false); };
  const reabrir = !!user && pedeReabertura(search, hasRole('admin'));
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
    abrir();
  }, [active,key]);
  // Teste do administrador: não consulta nem grava o "já visto".
  useEffect(() => { if (active && reabrir) abrir(); }, [active,reabrir]);
  useLayoutEffect(() => { if (open && raiz.current) dispararRelogio(); }, [open,rodada]);
  // Fechamento e pausa pelo mesmo relógio: aba oculta não consome os 10s.
  useEffect(() => {
    if (!open) return;
    let timer = 0;
    const sync = () => {
      sincronizarRelogio(); clearTimeout(timer);
      raiz.current?.classList.toggle('ny-pausado',document.hidden);
      if (!document.hidden) timer = window.setTimeout(() => { if (tempoAbertura() >= DURACAO_ABERTURA - 4) fechar(); else sync(); }, Math.max(0,DURACAO_ABERTURA - tempoAbertura()));
    };
    sync(); document.addEventListener('visibilitychange',sync);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange',sync); };
  }, [open,rodada]);
  // Um único laço aplica a linha do tempo nos textos, no véu e no clarão (só opacity/transform).
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!open || reduced || !el) return;
    const [frase, ano, marca, nome, clarao, halo] = ['.ny-frase','.ny-ano','.ny-marca','.ny-marca span','.ny-flash','.ny-halo'].map(s => el.querySelector<HTMLElement>(s));
    if (!frase || !ano || !marca || !nome || !clarao || !halo) return;
    let raf = 0;
    const aplicar = () => {
      const q = linhaDoTempo(tempoAbertura());
      el.style.opacity = String(q.veu); frase.style.opacity = String(q.frase);
      ano.style.opacity = String(q.ano); ano.style.transform = `translateY(${q.anoY}px) scale(${q.anoEscala})`;
      marca.style.opacity = String(q.marca); nome.style.transform = `scale(${q.marcaEscala})`;
      clarao.style.opacity = String(q.clarao); clarao.style.transform = `translate(-50%,-50%) scale(${q.claraoEscala})`;
      halo.style.opacity = String(q.halo);
      el.dataset.fase = q.explodiu ? 'marca' : q.foguete >= 0 ? 'foguete' : q.ano > 0 ? 'feliz' : 'frase';
      return !q.fim;
    };
    const laco = () => { if (aplicar()) raf = requestAnimationFrame(laco); else fechar(); };
    aplicar(); raf = requestAnimationFrame(laco);
    return () => { cancelAnimationFrame(raf); [el,frase,ano,marca,nome,clarao,halo].forEach(p => { p.style.cssText = ''; }); };
  }, [open,reduced,rodada]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if(e.key==='Escape') fechar(); };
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
      .ny-fogos{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.ny-discreto{opacity:.78}.dark .ny-discreto{opacity:.85}
      [data-ano-novo-sidebar]::after{content:"";position:absolute;inset:0;background:hsl(var(--sidebar-background)/.18);pointer-events:none}
      [data-sidebar="content"]:has([data-ano-novo-sidebar]) :is([data-sidebar="menu-button"],[data-sidebar="menu-sub-button"]):not([data-active="true"]):not(.bg-sidebar-accent){background:hsl(var(--sidebar-background)/.76)}
      .ny-abertura{position:fixed;inset:0;z-index:2147483000;overflow:hidden;display:grid;place-items:start center;padding-top:12vh;background:linear-gradient(180deg,#03050d 0%,#070d24 38%,#141b40 66%,#2b2247 84%,#3b2842 100%);color:#fff8e6;cursor:pointer;isolation:isolate}
      .ny-mensagem{position:relative;z-index:2;text-align:center;width:min(960px,92vw);pointer-events:none}.ny-frase{font-size:clamp(19px,3vw,34px);line-height:1.4;text-wrap:balance;margin:0 0 28px;text-shadow:0 2px 14px #03050d}
      .ny-ano{font-size:clamp(56px,11vw,144px);line-height:1.08;font-weight:800;letter-spacing:-.035em;background:linear-gradient(120deg,#fff4ce 10%,#eeb656 38%,#fff5d6 55%,#d99430 82%,#ffde97);background-clip:text;-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 18px #dd9e3e55)}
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
      .ny-marca{position:absolute;inset:0;display:grid;place-content:center;pointer-events:none}
      .ny-marca span{position:relative;white-space:nowrap;font-size:clamp(42px,12.5vw,120px);font-weight:800;letter-spacing:.065em;line-height:1.12;background:linear-gradient(115deg,#fff7db,#f2b34a 35%,#fff5cf 55%,#d89b38 80%,#ffdfa0);background-clip:text;-webkit-background-clip:text;color:transparent;text-shadow:0 0 34px #ffce7b66}
      .ny-flash,.ny-halo{position:absolute;left:50%;top:50%;border-radius:50%;pointer-events:none;opacity:0;transform:translate(-50%,-50%)}
      .ny-flash{width:150vmin;height:150vmin;background:radial-gradient(closest-side,#fffdf2 0,#ffe7a8e6 12%,#ffc65a80 34%,#ffb84a00 70%)}
      .ny-halo{width:min(125vw,1250px);height:clamp(190px,34vw,430px);background:radial-gradient(closest-side,#ffc86a73,#f0a43a33 55%,#f0a43a00)}
      @media(max-width:600px){.ny-abertura{padding-top:15vh}.ny-pular{right:16px;top:16px}}
      @media(prefers-reduced-motion:reduce){.ny-abertura,.ny-abertura *{animation:none!important}.ny-fogos{display:none}.ny-ano{filter:none}.ny-marca{position:relative;margin-top:30px}.ny-marca span{font-size:clamp(32px,6vw,68px)}.ny-flash,.ny-halo{display:none}}
    `}</style>
    {!reduced && hosts.map((host,i)=>createPortal(<Fogos discreto />,host,String(i)))}
    {open && createPortal(<div key={rodada} ref={raiz} className="ny-abertura" data-testid="ano-novo-abertura" onClick={fechar}>
      {!reduced && <Fogos tempo={tempoAbertura} />}
      <div className="ny-clarao ny-clarao-ouro" /><div className="ny-clarao ny-clarao-rosa" />
      <AnoNovoCena parado={reduced} />
      <div className="ny-mensagem" role="status"><p className="ny-frase">A MCF deseja boas vendas e feliz ano novo</p><div className="ny-ano">FELIZ 2027</div><div className="ny-marca" data-testid="ano-novo-marca"><i className="ny-flash" /><i className="ny-halo" /><span>MCF CAPITAL</span></div></div>
      <button type="button" className="ny-pular" onClick={fechar}>Pular</button>
    </div>,document.body)}
  </>;
}
