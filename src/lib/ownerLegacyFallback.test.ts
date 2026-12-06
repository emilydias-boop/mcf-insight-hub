// Isolated component/query checks: no network requests or mutations.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const cases = [
  { file: 'src/components/crm/BulkDistributeSdrsDialog.tsx', name: 'BulkDistributeSdrsDialog', key: 'bulk-distribute-sdrs', state: -1 },
  { file: 'src/pages/crm/ImportarNegocios.tsx', name: 'default', key: 'active-users-for-import', state: 5 },
  { file: 'src/components/crm/LeadDistributionConfig.tsx', name: 'LeadDistributionConfig', key: 'sdr-closer-users-distribution', state: -1 },
  { file: 'src/components/crm/DuplicateToInsideDialog.tsx', name: 'DuplicateToInsideDialog', key: 'sdr-profiles-for-duplicate', state: 2 },
];
const fixtures = [
  { id: 'legacy', email: 'legacy@example.com', full_name: 'Legacy', name: 'Legacy', role: 'sdr' },
  { id: 'bu', email: 'bu@example.com', full_name: 'BU', role: 'sdr', tipo: 'bu', fora_da_bu: false, bus: ['credito'] },
];
const compile = (code: string) => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } }).outputText;
function render(c: typeof cases[number], source: string, pipeline: string | null | undefined, ids?: string[]) {
  let state = 0;
  const queries: any[] = [], buCalls: any[] = [];
  const legacy = c.key === 'sdr-closer-users-distribution' ? [{ email: fixtures[0].email, name: 'Legacy', role: 'sdr' }] : [fixtures[0]];
  const react = { useState: (value: any) => [state++ === c.state ? pipeline : value, () => {}], useEffect: () => {}, useMemo: (f: any) => f() };
  const stubs: Record<string, any> = {
    ...react, useAuth: () => ({ user: null }), useActiveBU: () => 'credito',
    useQueryClient: () => ({}),
    useQuery: (options: any) => { queries.push(options); return { data: options.queryKey[0] === c.key ? legacy : undefined, isLoading: false }; },
    useCRMOrigins: () => ({ data: [] }), useDistributionConfig: () => ({ data: [], isLoading: false }),
    useSaveDistributionConfig: () => ({}), useResetDistributionCounters: () => ({}),
    tipoLabel: () => '', useBuOwnerOptions: (id: any) => { buCalls.push(id); return { data: [fixtures[1]], isLoading: false }; },
    useBuOwnerOptionsMulti: (ids: any) => { buCalls.push(ids); return { data: [fixtures[1]], isLoading: false }; },
  };
  const module = { exports: {} as any };
  const jsx = (type: any, props: any) => ({ type, props });
  runInNewContext(compile(source), {
    exports: module.exports, module, console,
    require: (id: string) => id === 'react/jsx-runtime' ? { jsx, jsxs: jsx } : new Proxy(stubs, { get: (o, k: string) => k in o ? o[k] : k }),
  });
  const tree = module.exports[c.name]({ open: true, onOpenChange: () => {}, selectedDealIds: ['deal'], selectedCount: 1, onSuccess: () => {}, originId: pipeline, originIds: ids });
  const names: string[] = [];
  function visit(node: any) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (node.type === 'BuOwnerText') names.push(node.props.name);
    visit(node.props?.children);
  }
  visit(tree);
  return { query: queries.find(q => q.queryKey[0] === c.key), buCalls, names };
}
function queryFunction(source: string, key: string) {
  const ast = ts.createSourceFile('component.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let result = '';
  function visit(n: ts.Node) {
    if (ts.isCallExpression(n) && n.expression.getText(ast) === 'useQuery') {
      const o = n.arguments[0];
      if (ts.isObjectLiteralExpression(o) && o.properties.some(p => ts.isPropertyAssignment(p) && p.name.getText(ast) === 'queryKey' && p.initializer.getText(ast).includes(key))) {
        const p = o.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(ast) === 'queryFn') as ts.PropertyAssignment;
        result = p.initializer.getText(ast);
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(ast); assert.ok(result, key); return result;
}
async function executeQuery(fn: string, response: any) {
  const calls: any[] = [];
  const chain: any = new Proxy({}, { get: (_o, method: string) => method === 'then' ? (resolve: any) => resolve(response) : (...args: any[]) => { calls.push([method, ...args.map(a => typeof a === 'string' ? a.replace(/\s+/g, ' ').trim() : a)]); return chain; } });
  const supabase = { from: (table: string) => { calls.push(['from', table]); return chain; } };
  const callable = runInNewContext(compile(`(${fn})`), { supabase });
  return { result: JSON.parse(JSON.stringify(await callable())), calls: JSON.parse(JSON.stringify(calls)) };
}
for (const c of cases) {
  const source = readFileSync(c.file, 'utf8');
  const old = execFileSync('git', ['show', `7a25a46d0^:${c.file}`], { encoding: 'utf8' });
  const legacyName = c.key === 'active-users-for-import' ? fixtures[0].email : 'Legacy';
  for (const pipeline of ['', null, undefined]) {
    const r = render(c, source, pipeline);
    assert.equal(r.query.enabled, true, `${c.key}: consulta antiga ativa sem pipeline`);
    assert.ok(r.names.includes(legacyName), `${c.key}: usa lista antiga mesmo com dados BU em cache`);
    assert.ok(!r.names.includes('BU'), `${c.key}: não mistura cache BU`);
  }
  const withBu = render(c, source, 'pipeline');
  assert.equal(withBu.query.enabled, false, `${c.key}: consulta antiga desativada com pipeline`);
  assert.ok(withBu.names.includes('BU')); assert.ok(!withBu.names.includes(legacyName));
  if (c.state === -1 && c.name === 'BulkDistributeSdrsDialog') {
    assert.equal(render(c, source, null, ['pipeline-a', 'pipeline-b']).query.enabled, false);
    assert.equal(render(c, source, null, ['']).query.enabled, true);
  }
  const payload = c.key === 'sdr-closer-users-distribution' || c.key === 'sdr-profiles-for-duplicate'
    ? [{ profiles: { id: 'a', email: 'a@example.com', full_name: 'Z' }, role: 'sdr' }, { profiles: { id: 'a', email: 'a@example.com', full_name: 'Z' }, role: 'closer' }, { profiles: { id: 'b', email: 'b@example.com', full_name: 'A' }, role: 'sdr' }, { profiles: null, role: 'sdr' }]
    : [fixtures[0]];
  const currentFn = queryFunction(source, c.key), originalFn = queryFunction(old, c.key);
  for (const data of [payload, [], null]) {
    assert.deepEqual(await executeQuery(currentFn, { data, error: null }), await executeQuery(originalFn, { data, error: null }), `${c.key}: consulta e transformação idênticas ao Git`);
  }
  await assert.rejects(() => executeQuery(currentFn, { data: null, error: new Error('query failed') }), /query failed/);
  console.log(`PASS ${c.key}: vazio/nulo/ausente, seleção BU, consulta original, transformações e erro`);
}
