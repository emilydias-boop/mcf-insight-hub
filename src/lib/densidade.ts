// Densidade da área logada (Confortável / Compacta) do Design System MCF. Só aparência: fica guardada neste navegador,
// sem banco. MainLayout a escreve em <html data-density>, e a tela Cliente 360 lê o mesmo valor.
import { useSyncExternalStore } from 'react';

export type Densidade = 'comfortable' | 'compact';
const CHAVE_DENSIDADE = 'mcf_ds_density';
const ouvintes = new Set<() => void>();
function lerDensidade(): Densidade {
  try { return window.localStorage.getItem(CHAVE_DENSIDADE) === 'compact' ? 'compact' : 'comfortable'; } catch { return 'comfortable'; }
}
// Sem armazenamento (modo privado), a escolha vale até recarregar a página.
let memoria: Densidade | null = null;
export function gravarDensidade(d: Densidade) {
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
