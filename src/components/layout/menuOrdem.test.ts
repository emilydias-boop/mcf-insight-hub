// Ordem fixa e visibilidade do menu lateral (decisão do Thobson, 28/12/2026).
// Rode com: bun src/components/layout/menuOrdem.test.ts
import { strict as assert } from 'node:assert';

(globalThis as any).localStorage ??= { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
const { CENTRO_CONTROLE_URL, menuItems } = await import('./AppSidebar');

const titulos = menuItems.map((i) => i.title);
const item = (t: string) => menuItems.find((i) => i.title === t)!;

const ordem = [
  'MCF - Atendimento', 'Visão Diária', 'Painel do CEO', 'Centro de Controle',
  'Cliente 360 - Consulta', 'Sala de crise',
  'BU - Incorporador MCF', 'BU - Consórcio', 'BU - Pós Venda', 'BU - WAR ROOM',
  'BU - Crédito Imobiliário', 'BU - Radar de Leilões',
  'Agenda MCF', 'Academia MCF',
  'Marketing MCF', 'Financeiro', 'RH', 'Patrimônio', 'Configurações', 'Administração',
];
const indices = ordem.map((t) => titulos.indexOf(t));
assert.ok(indices.every((i) => i >= 0), 'nenhum item pode sumir do menu');
assert.deepEqual(indices, [...indices].sort((a, b) => a - b), 'ordem fixa do menu');

// Centro de Controle e Agenda MCF: só administradores
assert.deepEqual(item('Centro de Controle').requiredRoles, ['admin']);
assert.equal(item('Centro de Controle').externo, true);
assert.equal(item('Centro de Controle').url, CENTRO_CONTROLE_URL);
assert.equal(CENTRO_CONTROLE_URL, 'https://mcfcentrodecontrole.lovable.app');
assert.deepEqual(item('Agenda MCF').requiredRoles, ['admin']);

// Cliente 360, Sala de crise e Academia: sem restrição de papel nem de BU
for (const t of ['Cliente 360 - Consulta', 'Sala de crise', 'Academia MCF']) {
  assert.equal(item(t).requiredRoles, undefined, t);
  assert.equal(item(t).requiredBU, undefined, t);
}

console.log('menuOrdem: ok');
