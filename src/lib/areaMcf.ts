// Design System MCF, etapa 5: marca no <html> as telas de painel (CEO, Diretoria, SDR/Closer, Marketing, Home, Academia),
// para o tema deixar neutras as cores de categoria (azul, roxo, ciano…) também nas janelas que essas telas abrem.
// Só aparência: nenhuma rota, permissão ou dado depende desta marca.
const PREFIXOS = ['/home', '/ceo', '/diretoria', '/marketing', '/dashboard', '/academia', '/sdr/', '/closer/', '/admin/telemetria',
  '/bu-incorporador/relatorios', '/bu-incorporador/bi-comercial', '/crm/reunioes-equipe', '/crm/desempenho-closers', '/crm/meu-painel-comercial'];

export const ehAreaPaineis = (caminho: string): boolean =>
  PREFIXOS.some((p) => caminho === p || caminho.startsWith(p.endsWith('/') ? p : `${p}/`)) || /\/painel-(comercial|equipe)(\/|$)/.test(caminho);
