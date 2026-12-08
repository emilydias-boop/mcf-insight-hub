// "Faltam até a 12ª" na etapa Regularizado (só leitura). SQL real da migração em PostgreSQL isolado: nunca toca o banco conectado.
// Rode com: bun src/lib/consorcioCobrancaFaltam.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { filtrarFaltam, gruposFaltam, seloFaltam, rotuloGrupoFaltam, csvFaltam, arquivoFaltam, type FaltamAte12 } from './consorcioCobrancaFaltam';

const db = new PGlite();
const rodrigo = '00000000-0000-0000-0000-000000000001', fora = '00000000-0000-0000-0000-000000000009';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE FUNCTION consorcio_cobranca_acesso() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT auth.uid()='${rodrigo}'::uuid $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY, nome_completo text, cpf text, cnpj text, etapa text);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid, numero_parcela integer, tipo text, status text, data_pagamento date, data_vencimento date);
-- Substituto do quadro: a etapa vem pronta, como em consorcio_cobranca_quadro_base.
CREATE FUNCTION consorcio_cobranca_quadro_base(p_ignorar_contato uuid DEFAULT NULL) RETURNS TABLE(dados jsonb, etapa text, participou boolean) LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object('card_id',id,'cliente',nome_completo), etapa, true FROM consortium_cards WHERE consorcio_cobranca_acesso() $$;
GRANT SELECT ON consortium_cards, consortium_installments TO authenticated;
`);
await db.exec(readFileSync(new URL('../../supabase/migrations/20261208194215_2983760e-11a3-45cc-8663-81a772b7708b.sql', import.meta.url), 'utf8'));

// [parcela, tipo, pago?, dias em relação a hoje]
type P = [number, 'cliente' | 'empresa', boolean, number];
const cota = async (nome: string, etapa: string, parcelas: P[], doc: [string | null, string | null] = ['111', null]) => {
  const id = (await db.query<{ id: string }>(`INSERT INTO consortium_cards VALUES(gen_random_uuid(),$1,$2,$3,$4) RETURNING id`, [nome, doc[0], doc[1], etapa])).rows[0].id;
  for (const [n, tipo, pago, dias] of parcelas)
    await db.query(`INSERT INTO consortium_installments(card_id,numero_parcela,tipo,status,data_pagamento,data_vencimento) VALUES($1,$2,$3,$4,$5,current_date+$6::int)`, [id, n, tipo, pago ? 'pago' : 'pendente', pago ? '2026-01-01' : null, dias]);
  return id;
};
const seq = (de: number, ate: number, tipo: 'cliente' | 'empresa', pago: boolean, base: number): P[] => Array.from({ length: ate - de + 1 }, (_, i) => [de + i, tipo, pago, base + 30 * (de + i)]);
// Pagou 1ª a 5ª; faltam 6ª a 12ª (7); a 13ª e a 14ª não contam.
const sete = await cota('Sete', 'regularizado', [...seq(1, 5, 'cliente', true, -200), ...seq(6, 14, 'cliente', false, -170)]);
// Parcelas 1 a 4 são da empresa (não contam, mesmo em aberto); cliente deve 5ª a 12ª (8).
const oito = await cota('Oito', 'regularizado', [...seq(1, 4, 'empresa', false, -200), ...seq(5, 12, 'cliente', false, -140)]);
// Tudo pago até a 12ª: grupo 0, próxima é a 13ª.
const zero = await cota('Zero', 'regularizado', [...seq(1, 12, 'cliente', true, -400), [13, 'cliente', false, 10]], [null, '22333']);
// Status pendente mas com data de pagamento: conta como paga (só a 2ª falta até a 12ª aqui).
const comData = await cota('ComData', 'regularizado', [[1, 'cliente', true, -30], [2, 'cliente', false, 5]]);
await db.query(`UPDATE consortium_installments SET status='pendente' WHERE card_id=$1 AND numero_parcela=1`, [comData]);
await cota('OutraEtapa', 'negociando', seq(1, 12, 'cliente', false, -100));

const como = async (uid: string, etapa?: string | null) => {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid}'`);
  const r = etapa === undefined ? await db.query<any>('SELECT * FROM consorcio_cobranca_faltam_ate_12()') : await db.query<any>('SELECT * FROM consorcio_cobranca_faltam_ate_12($1)', [etapa]);
  await db.exec('RESET ROLE');
  return r.rows;
};
const linhas = await como(rodrigo);
const de = (id: string) => linhas.find(l => l.card_id === id);
assert.equal(linhas.length, 4, 'só a etapa Regularizado por padrão');
assert.equal(de(sete).faltam_ate_12, 7);
assert.equal(de(sete).proxima_parcela_numero, 6);
assert.equal(de(oito).faltam_ate_12, 8, 'parcelas da empresa não contam');
assert.equal(de(oito).proxima_parcela_numero, 5, 'próxima parcela é a do cliente');
assert.equal(de(zero).faltam_ate_12, 0);
assert.equal(de(zero).proxima_parcela_numero, 13);
assert.equal(de(zero).documento, '22333', 'sem CPF usa o CNPJ');
assert.equal(de(comData).faltam_ate_12, 1, 'parcela com data de pagamento conta como paga');
assert.equal((await como(rodrigo, 'negociando')).length, 1);
assert.equal((await como(rodrigo, null)).length, 5);
assert.equal((await como(fora)).length, 0, 'sem acesso à cobrança não vê nada');
await db.exec("SET ROLE anon");
await assert.rejects(db.query('SELECT * FROM consorcio_cobranca_faltam_ate_12()'), /permission denied/);
await db.exec('RESET ROLE');
// A função não grava nada.
assert.equal((await db.query<{ n: number }>(`SELECT count(*)::int n FROM consortium_installments WHERE status='pago'`)).rows[0].n, 5 + 12);

// ---- Tela: filtros, grupos, selo e CSV
const base = { etapa: 'regularizado', dias_atraso: 0, ultimo_contato_em: null } as any;
const l = (card_id: string, faltam: number, dados: object, extra: Partial<FaltamAte12> = {}): FaltamAte12 =>
  ({ card_id, faltam_ate_12: faltam, proxima_parcela_numero: 13 - faltam, proximo_vencimento: '2026-12-10', documento: '12345678900', dados: { ...base, card_id, ...dados }, ...extra });
const tela = [
  l('a', 7, { cliente: 'Ana', grupo: '7253', cota: '10', telefone: '+5511999990000', responsavel_id: 'r', responsavel: 'Rodrigo' }),
  l('b', 7, { cliente: '=SOMA(1)', grupo: '7255', cota: '20', telefone: null, responsavel_id: 'i', responsavel: 'Ithaline' }),
  l('c', 0, { cliente: 'Caio "Jr"; Filho', grupo: '7253', cota: '30', telefone: '11988887777', responsavel_id: null, responsavel: null }, { proxima_parcela_numero: null, proximo_vencimento: null }),
];
const sem = { busca: '', grupo: '', responsavel: '', atraso: '', semContato: '', mes: '', vendedor: '', mcf: '', urgentes: '' };
assert.deepEqual(gruposFaltam(tela), [{ faltam: 7, total: 2 }, { faltam: 0, total: 1 }]);
assert.deepEqual(gruposFaltam(filtrarFaltam(tela, { ...sem, responsavel: 'r' })), [{ faltam: 7, total: 1 }], 'cada cobrador vê a sua carteira');
assert.deepEqual(filtrarFaltam(tela, { ...sem, responsavel: 'sem' }).map(x => x.card_id), ['c']);
assert.deepEqual(filtrarFaltam(tela, { ...sem, busca: 'ana' }).map(x => x.card_id), ['a']);
assert.deepEqual(filtrarFaltam(tela, { ...sem, grupo: '7253' }).map(x => x.card_id), ['a', 'c']);
assert.equal(filtrarFaltam(tela, { ...sem, atraso: '1-30' }).length, 0, 'regularizado não tem atraso');
assert.equal(filtrarFaltam(tela, { ...sem, urgentes: 'sim' }).length, 0);
assert.equal(seloFaltam(8), 'faltam 8 até a 12ª');
assert.equal(seloFaltam(1), 'falta 1 até a 12ª');
assert.equal(seloFaltam(0), 'pagou até a 12ª');
assert.equal(rotuloGrupoFaltam(8), '8 parcelas');
assert.equal(rotuloGrupoFaltam(1), '1 parcela');
const csv = csvFaltam(tela).replace('\uFEFF', '').trim().split('\r\n');
assert.equal(csv.length, 4);
assert.equal(csv[0], '"Cliente";"CPF/CNPJ";"Telefone";"Grupo";"Cota";"Responsável";"Faltam até a 12ª";"Próxima parcela";"Vencimento"');
assert.equal(csv[1], '"Ana";"12345678900";"+5511999990000";"7253";"10";"Rodrigo";"7";"6";"10/12/2026"', 'vencimento é data pura, sem fuso');
assert.ok(csv[2].startsWith('"\'=SOMA(1)";'), 'texto livre não vira fórmula na planilha');
assert.equal(csv[3], '"Caio ""Jr""; Filho";"12345678900";"11988887777";"7253";"30";"Sem responsável";"0";"";""');
assert.equal(arquivoFaltam(7, '2026-12-08'), 'regularizados-faltam-7-2026-12-08.csv');
assert.equal(arquivoFaltam(null, '2026-12-08'), 'regularizados-todas-2026-12-08.csv');
console.log('ok — faltam até a 12ª');
