// Regra de URGENTE na cobrança do Consórcio (só leitura). SQL real da migração em PostgreSQL isolado: nunca toca o banco conectado.
// Rode com: bun src/lib/consorcioCobrancaUrgencia.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { diaMesTexto, textoFaixaUrgencia, textoUrgente } from './consorcioCobranca';

const db = new PGlite();
const rodrigo = '00000000-0000-0000-0000-000000000001', ithaline = '00000000-0000-0000-0000-000000000002', fora = '00000000-0000-0000-0000-000000000009';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE test_roles(user_id uuid, nome text);
INSERT INTO test_roles VALUES('${rodrigo}','Rodrigo'),('${ithaline}','Ithaline');
CREATE FUNCTION consorcio_cobranca_acesso() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM test_roles WHERE user_id=auth.uid()) $$;
CREATE FUNCTION consorcio_cobradores() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT user_id,nome FROM test_roles WHERE consorcio_cobranca_acesso() $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY, nome_completo text, cpf text, cnpj text, status text);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid, numero_parcela integer, tipo text, status text, data_pagamento date, data_vencimento date, valor_parcela numeric);
CREATE TABLE consorcio_cobranca_responsavel(card_id uuid PRIMARY KEY, responsavel_id uuid);
GRANT SELECT ON consortium_cards, consortium_installments, consorcio_cobranca_responsavel TO authenticated;
`);
const migracao = readFileSync(new URL('../../supabase/migrations/20261207165143_4acb777a-0c57-47e7-acfd-be02b8347650.sql', import.meta.url), 'utf8');
// Só o cálculo e o resumo; lista e quadro dependem de objetos fora deste banco isolado.
await db.exec(migracao.slice(0, migracao.indexOf('-- Mesma fila de consorcio_cobranca_fila')));

// cota(nome, cpf, status, responsável, [parcela, tipo, pago?, dias em relação a hoje]...)
type P = [number, 'cliente' | 'empresa', boolean, number];
const cota = async (nome: string, cpf: string, status: string, resp: string | null, parcelas: P[]) => {
  const id = (await db.query<{ id: string }>(`INSERT INTO consortium_cards VALUES(gen_random_uuid(),$1,$2,null,$3) RETURNING id`, [nome, cpf, status])).rows[0].id;
  for (const [n, tipo, pago, dias] of parcelas)
    await db.query(`INSERT INTO consortium_installments(card_id,numero_parcela,tipo,status,data_pagamento,data_vencimento,valor_parcela) VALUES($1,$2,$3,$4,CASE WHEN $5 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date END,(now() AT TIME ZONE 'America/Sao_Paulo')::date+$6::int,100)`, [id, n, tipo, pago ? 'pago' : 'pendente', pago, dias]);
  if (resp) await db.query('INSERT INTO consorcio_cobranca_responsavel VALUES($1,$2)', [id, resp]);
  return id;
};
// Exemplo do pedido: 7ª vencida, 8ª vencendo em 3 dias -> urgente.
const exemplo = await cota('Sétima vencida', '111', 'ativo', rodrigo, [[6, 'cliente', true, -60], [7, 'cliente', false, -27], [8, 'cliente', false, 3]]);
// Mesmo cliente, outra cota, duas parcelas em atraso (5ª e 6ª), próxima em 3 dias -> urgente; conta 1 cliente, 2 cotas.
const duas = await cota('Sétima vencida', '111', 'ativo', ithaline, [[5, 'cliente', false, -57], [6, 'cliente', false, -27], [7, 'cliente', false, 3]]);
// Atraso só na 15ª -> não interessa.
await cota('Décima quinta', '222', 'ativo', rodrigo, [[15, 'cliente', false, -27], [16, 'cliente', false, 3]]);
// Cancelada -> nunca urgente.
await cota('Cancelada', '333', 'cancelado', rodrigo, [[7, 'cliente', false, -27], [8, 'cliente', false, 3]]);
// Próxima parcela só em 8 dias -> fora da janela de 7.
const oitoDias = await cota('Oito dias', '444', 'ativo', rodrigo, [[7, 'cliente', false, -22], [8, 'cliente', false, 8]]);
// Parcela vencida é da MCF (empresa) -> não conta.
await cota('MCF paga', '555', 'ativo', rodrigo, [[7, 'empresa', false, -27], [8, 'cliente', false, 3]]);
// Parcela vencida já paga -> não conta.
await cota('Em dia', '666', 'ativo', rodrigo, [[7, 'cliente', true, -27], [8, 'cliente', false, 3]]);
// Vence hoje também entra (hoje até hoje+7), sem responsável.
const hoje = await cota('Vence hoje', '777', 'ativo', null, [[12, 'cliente', false, -30], [13, 'cliente', false, 0]]);

const digital = async () => (await db.query<{ h: string }>("SELECT md5(coalesce(string_agg(to_jsonb(i)::text,'' ORDER BY id),'')) h FROM consortium_installments i")).rows[0].h;
const antes = await digital();
const login = async (u: string) => { await db.exec('RESET ROLE'); await db.query("SELECT set_config('test.uid',$1,false)", [u]); await db.exec('SET ROLE authenticated'); };
type U = { card_id: string; proximo_vencimento: string; proxima_parcela: number; parcela_atraso: number; parcela_atraso_ate: number; parcelas_atraso_qtd: number; faltam_dias: number };
const urgentes = async (sql = 'consorcio_cobranca_urgentes()') => (await db.query<U>(`SELECT card_id, proximo_vencimento::text, proxima_parcela, parcela_atraso, parcela_atraso_ate, parcelas_atraso_qtd, faltam_dias FROM ${sql} ORDER BY faltam_dias, parcela_atraso`)).rows;

await login(rodrigo);
const padrao = await urgentes();
assert.deepEqual(padrao.map(u => u.card_id).sort(), [exemplo, duas, hoje].sort(), 'só as três cotas que cumprem as três condições');
const ex = padrao.find(u => u.card_id === exemplo)!;
assert.deepEqual([ex.parcela_atraso, ex.parcela_atraso_ate, ex.proxima_parcela, ex.faltam_dias], [7, 7, 8, 3]);
const d2 = padrao.find(u => u.card_id === duas)!;
assert.deepEqual([d2.parcela_atraso, d2.parcela_atraso_ate, d2.parcelas_atraso_qtd], [5, 6, 2]);
assert.equal(padrao.find(u => u.card_id === hoje)!.faltam_dias, 0);
// Os dois números são ajustáveis: 8 dias inclui a cota de 8 dias; parcela máxima 6 tira a 7ª e a 12ª.
assert.ok((await urgentes('consorcio_cobranca_urgentes(8,12)')).some(u => u.card_id === oitoDias));
assert.deepEqual((await urgentes('consorcio_cobranca_urgentes(7,6)')).map(u => u.card_id), [duas]);

// Resumo: uma linha por data, clientes distintos e contagem por responsável.
const resumo = (await db.query<{ r: { cotas: number; clientes: number; datas: { vencimento: string; faltam_dias: number; cotas: number; clientes: number }[]; responsaveis: { id: string | null; nome: string; cotas: number }[] } }>('SELECT consorcio_cobranca_urgencia_resumo() r')).rows[0].r;
assert.deepEqual([resumo.cotas, resumo.clientes], [3, 2]);
assert.deepEqual(resumo.datas.map(d => [d.faltam_dias, d.cotas, d.clientes]), [[0, 1, 1], [3, 2, 1]]);
assert.deepEqual(resumo.responsaveis.map(r => [r.nome, r.cotas]).sort(), [['Ithaline', 1], ['Rodrigo', 1], ['Sem responsável', 1]]);
assert.match(resumo.datas[0].vencimento, /^\d{4}-\d{2}-\d{2}$/, 'data pura em texto');

// Quem não é da cobrança não lê nada.
await login(fora);
assert.equal((await urgentes()).length, 0);
assert.equal((await db.query<{ r: { cotas: number } }>('SELECT consorcio_cobranca_urgencia_resumo() r')).rows[0].r.cotas, 0);

// Nada foi gravado pelo cálculo.
await db.exec('RESET ROLE');
assert.equal(await digital(), antes);

// Textos: data como texto, sem fuso (10/12 é 10/12).
assert.equal(diaMesTexto('2026-12-10'), '10/12');
assert.equal(textoUrgente({ urgente_vencimento: '2026-12-10', urgente_parcela: 7, urgente_parcela_ate: 7 }), 'vence 10/12 · parcela 7ª em atraso');
assert.equal(textoUrgente({ urgente_vencimento: '2026-12-10', urgente_parcela: 5, urgente_parcela_ate: 6 }), 'vence 10/12 · parcelas 5ª a 6ª em atraso');
assert.equal(textoFaixaUrgencia({ vencimento: '2026-12-10', faltam_dias: 3, clientes: 4 }), '4 clientes urgentes — vencimento em 10/12 (faltam 3 dias)');
assert.equal(textoFaixaUrgencia({ vencimento: '2026-12-08', faltam_dias: 1, clientes: 1 }), '1 cliente urgente — vencimento em 08/12 (falta 1 dia)');
await db.close();
console.log('Urgência Consórcio: regra, parâmetros, resumo, acesso e textos verificados em banco isolado.');
