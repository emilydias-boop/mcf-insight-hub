/** Chart series colours for the logged-in theme. Returns a CSS colour that resolves to the single theme palette
 * (--g-* in tema-mcf.css) and falls back to the legacy colour wherever that theme is not active (public and TV
 * screens), so those keep their exact look. Presentation only.
 * The palette is monochrome (DESIGN.md): `tinta` is the main series, the hue names are steps of the neutral ramp,
 * `lima` is only for the current/selected mark and `vermelho` only for a problem. */
export type CorGrafico = 'tinta' | 'lima' | 'esmeralda' | 'azul' | 'ambar' | 'roxo' | 'vermelho' | 'neutro' | 'ciano' | 'rosa' | 'laranja';

export const corGrafico = (nome: CorGrafico, legado: string): string => `var(--g-${nome}, ${legado})`;
