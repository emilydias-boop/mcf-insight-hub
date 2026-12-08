/** Chart series colours for the logged-in dark theme. Returns a CSS colour that resolves to the single
 * theme palette (--g-* in tema-mcf.css) and falls back to the legacy colour wherever that theme is not
 * active (light theme, public and TV screens), so those keep their exact look. Presentation only. */
export type CorGrafico = 'lima' | 'esmeralda' | 'azul' | 'ambar' | 'roxo' | 'vermelho' | 'neutro' | 'ciano' | 'rosa' | 'laranja';

export const corGrafico = (nome: CorGrafico, legado: string): string => `var(--g-${nome}, ${legado})`;
