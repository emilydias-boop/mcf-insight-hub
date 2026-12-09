// Aba "Carteira" da cobrança (só leitura). SQL real da migração em PostgreSQL isolado: nunca toca o banco conectado.
// Rode com: bun src/lib/consorcioCobrancaCarteira.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { filtrarCarteira, colunasCarteira, linhaCsvCarteira, arquivoCarteira, seloAtraso, SEM_PARCELA, type Carteira, type CotaCarteira } from './consorcioCobrancaCarteira';
import { csvFaltam } from './consorcioCobrancaFaltam';

const db = new PGlite();
const admin = '00000000-0000-0000-0000-0000000000a1', rodrigo = '00000000-0000-0000-0000-000000000001', ithaline = '00000000-0000-0000-0000-000000000002', fora = '00000000-0000-0000-0000-000000000009';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE papeis(user_id uuid, role text);
INSERT INTO papeis VALUES('${admin}','admin'),('${rodrigo}','cobranca_consorcio'),('${ithaline}','cobranca_consorcio');
CREATE FUNCTION has_role(_u uuid, _r text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT EXISTS(SELECT 1 FROM papeis WHERE user_id=_u AND role=_r) $$;
CREATE FUNCTION consorcio_cobranca_acesso() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM papeis WHERE user_id=auth.uid()) $$;
CREATE FUNCTION consorcio_cobradores() RETURNS TABLE(id uuid, nome text) LANGUAGE sql STABLE AS $$ SELECT * FROM (VALUES('${rodrigo}'::uuid,'Rodrigo'),('${ithaline}'::uuid,'Ithaline')) v WHERE consorcio_cobranca_acesso() $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome_completo text, razao_social text, tipo_pessoa text, cpf text, cnpj text, telefone text, telefone_comercial text, grupo text, cota text, status text);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid, numero_parcela integer, tipo text, status text, data_pagamento date, data_vencimento date);
CREATE TABLE consorcio_cobranca_responsavel(card_id uuid PRIMARY KEY, responsavel_id uuid NOT NULL);
-- Substituto da urgência: só a cota marcada.
CREATE TABLE urg(card_id uuid);
CREATE FUNCTION consorcio_cobranca_urgentes(p_dias integer DEFAULT 7, p_parcela_max integer DEFAULT 12) RETURNS TABLE(card_id uuid, proximo_vencimento date, proxima_parcela integer, parcela_atraso integer, parcela_atraso_ate integer, parcelas_atraso_qtd integer, faltam_dias integer) LANGUAGE sql STABLE AS $$
  SELECT card_id, current_date+3, 9, 7, 8, 2, 3 FROM urg $$;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
`);
await db.exec(readFileSync(new URL('../../supabase/migrations/20261209012407_dc63d463-aacf-4339-a261-53658756d214.sql', import.meta.url), 'utf8'));

// [parcela, tipo, pago?, dias em relação a hoje]
type P = [number, 'cliente' | 'empresa', boolean, number];
const cota = async (nome: string, status: string, resp: string | null, parcelas: P[]) => {
  const id = (await db.query<{ id: string }>(`INSERT INTO consortium_cards(nome_completo,cpf,telefone,grupo,cota,status) VALUES($1,'11122233344','11999990000','7253',$1,$2) RETURNING id`, [nome, status])).rows[0].id;
  if (resp) await db.query(`INSERT INTO consorcio_cobranca_responsavel VALUES($1,$2)`, [id, resp]);
  for (const [n, tipo, pago, dias] of parcelas)
    await db.query(`INSERT INTO consortium_installments(card_id,numero_parcela,tipo,status,data_pagamento,data_vencimento) VALUES($1,$2,$3,$4,$5,current_date+$6::int)`, [id, n, tipo, pago ? 'pago' : 'pendente', pago ? '2026-01-01' : null, dias]);
  return id;
};
const seq = (de: number, ate: number, tipo: 'cliente' | 'empresa', pago: boolean, base: number): P[] => Array.from({ length: ate - de + 1 }, (_, i) => [de + i, tipo, pago, base + 30 * (de + i)]);
// Rodrigo: pagou 1ª a 5ª, faltam 6ª a 12ª (7); a 6ª e a 7ª já venceram (base -200 => 6ª em -20, 7ª em +10 ... só a 6ª).
const sete = await cota('Sete', 'ativo', rodrigo, [...seq(1, 5, 'cliente', true, -400), ...seq(6, 14, 'cliente', false, -200)]);
// Rodrigo: tudo pago até a 12ª, 13ª vencida => coluna 0 com atraso.
const zero = await cota('Zero', 'contemplado', rodrigo, [...seq(1, 12, 'cliente', true, -600), [13, 'cliente', false, -5]]);
// Ithaline: parcelas 1 a 4 da empresa não contam; cliente deve 5ª a 12ª (8), em dia.
const oito = await cota('Oito', 'descontemplado', ithaline, [...seq(1, 4, 'empresa', false, -300), ...seq(5, 12, 'cliente', false, -140)]);
// Sem responsável e sem nenhuma parcela do cliente.
const semParcela = await cota('SemParcela', 'ativo', null, seq(1, 3, 'empresa', false, -100));
// Fora do universo.
await cota('Cancelada', 'cancelado', rodrigo, seq(1, 12, 'cliente', false, -100));
await cota('Inativa', 'inativo', rodrigo, seq(1, 12, 'cliente', false, -100));
await db.query('INSERT INTO urg VALUES($1)', [sete]);

const como = async (uid: string): Promise<Carteira> => {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid}'`);
  const r = await db.query<{ c: Carteira }>('SELECT consorcio_cobranca_carteira() c');
  await db.exec('RESET ROLE');
  return r.rows[0].c;
};
const tudo = await como(admin);
const de = (c: Carteira, id: string) => c.cotas.find(x => x.card_id === id)!;
assert.equal(tudo.gestor, true);
assert.equal(tudo.cotas.length, 4, 'só ativo, contemplado e descontemplado');
assert.equal(de(tudo, sete).faltam_ate_12, 7);
assert.equal(de(tudo, sete).proxima_parcela_numero, 6);
assert.equal(de(tudo, sete).vencidas_qtd, 1);
assert.equal(de(tudo, sete).urgente, true);
assert.equal(de(tudo, sete).urgente_parcela, 7);
assert.equal(de(tudo, sete).responsavel, 'Rodrigo');
assert.equal(de(tudo, zero).faltam_ate_12, 0);
assert.equal(de(tudo, zero).vencidas_qtd, 1, 'atraso depois da 12ª também marca em atraso');
assert.equal(de(tudo, zero).urgente, false);
assert.equal(de(tudo, oito).faltam_ate_12, 8, 'parcelas da empresa não contam');
assert.equal(de(tudo, oito).vencidas_qtd, 0);
assert.equal(de(tudo, semParcela).tem_parcela_cliente, false);
assert.equal(de(tudo, semParcela).faltam_ate_12, null);
assert.equal(de(tudo, semParcela).responsavel_id, null);
// Contagem por coluna (admin vê todas).
const contar = (cs: CotaCarteira[]) => Object.fromEntries(colunasCarteira(cs).filter(c => c.cotas.length).map(c => [c.id, c.cotas.length]));
assert.deepEqual(contar(tudo.cotas), { 8: 1, 7: 1, 0: 1, [SEM_PARCELA]: 1 });
assert.deepEqual(colunasCarteira(tudo.cotas).map(c => c.id), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, SEM_PARCELA], 'coluna 12 só aparece se tiver cota');
// Cobrador vê só as cotas dele (no servidor).
const doRodrigo = await como(rodrigo);
assert.equal(doRodrigo.gestor, false);
assert.deepEqual(doRodrigo.cotas.map(c => c.card_id).sort(), [sete, zero].sort());
assert.deepEqual((await como(ithaline)).cotas.map(c => c.card_id), [oito]);
assert.equal((await como(fora)).cotas.length, 0, 'sem acesso à cobrança não vê nada');
await db.exec('SET ROLE anon');
await assert.rejects(db.query('SELECT consorcio_cobranca_carteira()'), /permission denied/);
await db.exec('RESET ROLE');
// A função não grava nada.
assert.equal((await db.query<{ n: number }>('SELECT count(*)::int n FROM consorcio_cobranca_responsavel')).rows[0].n, 5);

// ---- Tela: filtros, colunas e CSV
const sem = { busca: '', grupo: '', responsavel: '', situacao: '' as const, dia: '', de: '', ate: '', semana: false };
const ids = (cs: CotaCarteira[]) => cs.map(c => c.card_id).sort();
assert.deepEqual(ids(filtrarCarteira(tudo.cotas, { ...sem, responsavel: rodrigo })), [sete, zero].sort(), 'filtro por responsável');
assert.deepEqual(contar(filtrarCarteira(tudo.cotas, { ...sem, responsavel: ithaline })), { 8: 1 });
assert.deepEqual(ids(filtrarCarteira(tudo.cotas, { ...sem, responsavel: 'sem' })), [semParcela]);
assert.deepEqual(ids(filtrarCarteira(tudo.cotas, { ...sem, situacao: 'atraso' })), [sete, zero].sort());
assert.deepEqual(ids(filtrarCarteira(tudo.cotas, { ...sem, situacao: 'dia' })), [oito, semParcela].sort());
assert.deepEqual(ids(filtrarCarteira(tudo.cotas, { ...sem, busca: 'oito' })), [oito]);
assert.equal(filtrarCarteira(tudo.cotas, { ...sem, busca: '111.222' }).length, 4, 'busca por CPF ignora pontuação');
assert.equal(filtrarCarteira(tudo.cotas, { ...sem, grupo: '9999' }).length, 0);
// Vencimento: datas fixas tornam os limites e a semana independentes do dia da execução.
const baseData = de(tudo, sete);
const v = (id: string, data: string | null, responsavel_id = rodrigo): CotaCarteira => ({ ...baseData, card_id: id, cliente: id, proximo_vencimento: data, responsavel_id });
const datadas = [
  v('dia-09', '2026-12-09'), v('dia-10', '2026-12-10'), v('dia-11', '2026-12-11'),
  v('dia-12-outro-responsavel', '2026-12-12', ithaline), v('domingo', '2026-12-13'),
  v('seguinte', '2026-12-14'), v('sem-vencimento', null),
];
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, dia: '10' }, '2026-12-09')), ['dia-10']);
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, de: '2026-12-10', ate: '2026-12-12' }, '2026-12-09')), ['dia-10', 'dia-11', 'dia-12-outro-responsavel'].sort(), 'período inclui as duas pontas');
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, de: '2026-12-13' }, '2026-12-09')), ['domingo', 'seguinte'].sort(), 'somente data inicial');
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, ate: '2026-12-10' }, '2026-12-09')), ['dia-09', 'dia-10'].sort(), 'somente data final');
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, semana: true, de: '2026-12-14', ate: '2026-12-14' }, '2026-12-09')), ['dia-09', 'dia-10', 'dia-11', 'dia-12-outro-responsavel', 'domingo'].sort(), 'semana vai de hoje até domingo e ignora de/até');
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, semana: true }, '2026-12-13')), ['domingo'], 'no domingo a semana termina no mesmo dia');
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, dia: '9', de: '2026-12-01', ate: '2026-12-31' }, '2026-12-09')), ['dia-09'], 'cota sem vencimento sai com qualquer filtro de data');
assert.deepEqual(ids(filtrarCarteira(datadas, { ...sem, semana: true, responsavel: ithaline }, '2026-12-09')), ['dia-12-outro-responsavel'], 'vencimento combina com responsável');
assert.equal(filtrarCarteira(datadas, sem, '2026-12-09').length, datadas.length, 'sem filtro de data, cota sem vencimento permanece');
assert.equal(seloAtraso(1), 'em atraso: 1 parcela');
assert.equal(seloAtraso(3), 'em atraso: 3 parcelas');
const csv = csvFaltam([de(tudo, oito), de(tudo, semParcela)].map(linhaCsvCarteira)).replace('\uFEFF', '').trim().split('\r\n');
assert.equal(csv[0], '"Cliente";"CPF/CNPJ";"Telefone";"Grupo";"Cota";"Responsável";"Faltam até a 12ª";"Próxima parcela";"Vencimento"');
assert.ok(csv[1].startsWith('"Oito";"11122233344";"11999990000";"7253";"Oito";"Ithaline";"8";"5";"'));
assert.equal(csv[2], '"SemParcela";"11122233344";"11999990000";"7253";"SemParcela";"Sem responsável";"";"";""');
assert.equal(arquivoCarteira(7, '2026-12-08'), 'carteira-faltam-7-2026-12-08.csv');
assert.equal(arquivoCarteira(0, '2026-12-08'), 'carteira-pagou-ate-12-2026-12-08.csv');
assert.equal(arquivoCarteira(SEM_PARCELA, '2026-12-08'), 'carteira-sem-parcela-do-cliente-2026-12-08.csv');
console.log('ok — carteira da cobrança');
