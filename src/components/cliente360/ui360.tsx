// Peças visuais da tela Cliente 360 (estilo MCF HUB). Só aparência: nenhuma regra ou dado aqui.
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import './c360.css';
import './ds-mcf.css';
import { useDensidade } from './dsMcf';

export type Tema = 'lima' | 'esmeralda' | 'ambar' | 'roxo' | 'azul' | 'vermelho' | 'neutro';
type Icone = ComponentType<{ className?: string }>;

/** A fonte raiz do app varia com a opção de Aparência e a largura da tela; aqui a tela é sempre levada à base de 16px,
 * dividindo pela raiz atual, para nunca somar duas ampliações. */
export function useEscala() {
  const ler = () => 16 / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  const [z, setZ] = useState(ler);
  useEffect(() => {
    const o = new MutationObserver(() => setZ(ler()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-fonte'] });
    // A raiz também muda por largura de tela (celular), sem troca de classe.
    const aoRedimensionar = () => setZ(ler());
    window.addEventListener('resize', aoRedimensionar);
    return () => { o.disconnect(); window.removeEventListener('resize', aoRedimensionar); };
  }, []);
  return z;
}

/** Raiz da tela Cliente 360 › Consulta: ampliação para a base de 16px e Design System MCF (DESIGN.md), preso a data-ds="mcf".
 * As demais telas que usam a classe .c360 não passam por aqui e seguem com a aparência atual. */
export function Tela360({ children }: { children: ReactNode }) {
  const z = useEscala();
  const densidade = useDensidade();
  return (
    <div data-ds="mcf" data-density={densidade} className="c360 c360-tela -m-2 sm:-m-4 md:-m-5 min-h-screen p-4 md:p-6">
      <div className="c360-zoom p-1 md:p-2" style={{ zoom: z }}>{children}</div>
    </div>
  );
}

/** Card temático com ícone, eyebrow em caixa alta e título. */
export function Bloco({ tema = 'lima', eyebrow, titulo, icone: I, pill, acao, children, className, corpo }: {
  tema?: Tema; eyebrow: string; titulo: ReactNode; icone?: Icone; pill?: ReactNode; acao?: ReactNode;
  children: ReactNode; className?: string; corpo?: string;
}) {
  return (
    <section className={cn('c360-card', `t-${tema}`, className)}>
      <header className="flex flex-wrap items-center gap-3 p-4 sm:p-5 pb-0 sm:pb-0">
        {I && <span className="c360-icone"><I className="h-5 w-5" /></span>}
        <div className="min-w-0 basis-[9rem] flex-1">
          <div className="flex flex-wrap items-center gap-2"><span className="c360-eyebrow">{eyebrow}</span>{pill}</div>
          <h3 className="text-lg font-semibold leading-tight break-words">{titulo}</h3>
        </div>
        {acao}
      </header>
      <div className={cn('p-4 sm:p-5', corpo)}>{children}</div>
    </section>
  );
}

export function Pill({ tema, children, icone: I, title, className }: { tema?: Tema; children: ReactNode; icone?: Icone; title?: string; className?: string }) {
  return <span title={title} className={cn('c360-pill', tema && `t-${tema}`, className)}>{I && <I className="h-3.5 w-3.5" />}{children}</span>;
}

export function Chip({ rotulo, children, tema, ponto, icone: I, className }: { rotulo?: string; children: ReactNode; tema?: Tema; ponto?: boolean; icone?: Icone; className?: string }) {
  return (
    <span className={cn('c360-chip', tema && `t-${tema}`, className)}>
      {ponto && <span className="c360-ponto" />}
      {I && <I className="h-3.5 w-3.5 c360-cor" />}
      {rotulo && <span className="rotulo">{rotulo}</span>}
      <span className="font-medium break-words min-w-0">{children}</span>
    </span>
  );
}

export function Status({ tema, children, title }: { tema: Tema; children: ReactNode; title?: string }) {
  return <span title={title} className={cn('inline-flex items-center gap-2 text-sm', `t-${tema}`)}><span className="c360-ponto" /><span>{children}</span></span>;
}

export function Kpi({ tema, icone: I, titulo, valor, legenda, barra }: { tema: Tema; icone: Icone; titulo: string; valor: ReactNode; legenda: ReactNode; barra?: number | null }) {
  return (
    <div className={cn('c360-card c360-kpi p-4 sm:p-5 space-y-3', `t-${tema}`)}>
      <div className="flex items-center gap-3">
        <span className="c360-icone redondo"><I className="h-5 w-5" /></span>
        <span className="text-sm font-medium text-muted-foreground leading-tight min-w-0 break-words">{titulo}</span>
      </div>
      <div className="c360-valor c360-kpi-valor text-[1.75rem] leading-8 break-words">{valor}</div>
      {barra != null && <div className="c360-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={barra}><div style={{ width: `${Math.max(0, Math.min(100, barra))}%` }} /></div>}
      <div className="text-xs text-muted-foreground">{legenda}</div>
    </div>
  );
}

export const Vazio = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;
