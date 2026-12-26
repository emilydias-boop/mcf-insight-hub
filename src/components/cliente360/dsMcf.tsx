// Peças do Design System MCF (DESIGN.md) usadas só na tela Cliente 360 › Consulta. Só aparência e interação:
// nenhuma regra de negócio ou leitura de dados aqui. O estilo fica em ds-mcf.css, preso a data-ds="mcf".
import { useEffect, useState, useSyncExternalStore, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Densidade = 'comfortable' | 'compact';
const CHAVE_DENSIDADE = 'mcf_ds_density';
const ouvintes = new Set<() => void>();
function lerDensidade(): Densidade {
  try { return window.localStorage.getItem(CHAVE_DENSIDADE) === 'compact' ? 'compact' : 'comfortable'; } catch { return 'comfortable'; }
}
// Sem armazenamento (modo privado), a escolha vale até recarregar a página.
let memoria: Densidade | null = null;
function gravarDensidade(d: Densidade) {
  memoria = d;
  try { window.localStorage.setItem(CHAVE_DENSIDADE, d); } catch { /* segue só em memória */ }
  ouvintes.forEach((f) => f());
}
function assinar(f: () => void) {
  ouvintes.add(f); window.addEventListener('storage', f);
  return () => { ouvintes.delete(f); window.removeEventListener('storage', f); };
}
export function useDensidade(): Densidade {
  return useSyncExternalStore(assinar, () => memoria ?? lerDensidade(), () => 'comfortable');
}

/** Confortável / Compacta — vale só para esta tela e fica guardada neste navegador. */
export function SeletorDensidade() {
  const d = useDensidade();
  return (
    <div className="ds-seg" role="group" aria-label="Densidade da tela">
      <button type="button" aria-pressed={d === 'comfortable'} onClick={() => gravarDensidade('comfortable')}>Confortável</button>
      <button type="button" aria-pressed={d === 'compact'} onClick={() => gravarDensidade('compact')}>Compacta</button>
    </div>
  );
}

/** Devolve o valor só depois de `ms` sem mudança. */
export function useDebounced<T>(valor: T, ms: number): T {
  const [v, setV] = useState(valor);
  useEffect(() => { const t = window.setTimeout(() => setV(valor), ms); return () => window.clearTimeout(t); }, [valor, ms]);
  return v;
}

export const mensagemErro = (e: unknown) => String((e as { message?: string } | null)?.message ?? '').replace(/^sem_permissao:\s*/, '');
export const ehSemPermissao = (e: unknown) => /sem_permissao|sem permiss[aã]o|permission denied/i.test(String((e as { message?: string } | null)?.message ?? ''));

/** Estado de tela: vazio (explica + próximo passo), erro ou sem permissão. */
export function EstadoTela({ icone: I, titulo, children, acao, erro, compacto, className }: {
  icone: ComponentType<{ className?: string }>; titulo: ReactNode; children?: ReactNode; acao?: ReactNode; erro?: boolean; compacto?: boolean; className?: string;
}) {
  return (
    <div role={erro ? 'alert' : 'status'} className={cn('ds-estado', erro && 'erro', compacto && 'compacto', className)}>
      <span className="ds-estado-icone"><I className="h-5 w-5" /></span>
      <div className="ds-estado-titulo">{titulo}</div>
      {children && <div className="ds-estado-texto">{children}</div>}
      {acao}
    </div>
  );
}

export const Skel = ({ className, style }: { className?: string; style?: CSSProperties }) => <span aria-hidden className={cn('ds-skel', className)} style={style} />;
export const Kbd = ({ children }: { children: ReactNode }) => <kbd className="ds-kbd">{children}</kbd>;
