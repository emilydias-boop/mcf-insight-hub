import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Run the production SQL and migration in an isolated database, never the live CRM.
export async function bancoSelo() {
  const db = new PGlite();
  await db.exec(`CREATE SCHEMA hc_private;
    CREATE TABLE harvey_credito_os(contact_id uuid, numero_os text, status text, criado_em_harvey timestamptz);
    CREATE TABLE harvey_preanalises(contact_id uuid);
    CREATE TABLE harvey_holding_aportes(contact_id uuid, valor numeric, status text);
    CREATE TABLE crm_deals(id uuid, contact_id uuid, custom_fields jsonb);
    CREATE TABLE deal_activities(deal_id text, activity_type text);
    CREATE TABLE consortium_cards(id uuid, email text, telefone text, status text, produto_embracon text, valor_credito numeric);
    CREATE TABLE ar_titulos(id uuid, customer_email text, customer_phone text, product_code text, product_name text, sale_date timestamptz);
    CREATE TABLE ar_reembolsos(titulo_id uuid);
    CREATE TABLE ar_parcelas(titulo_id uuid, data_pagamento date, status text, data_vencimento date);
    CREATE TABLE consortium_installments(card_id uuid, data_pagamento date, data_vencimento date);
    CREATE FUNCTION hc_private.cadastro_status(uuid[]) RETURNS jsonb LANGUAGE sql AS $$ SELECT NULL::jsonb $$;`);
  const base = readFileSync('supabase/migrations/20261206193342_01d903e8-0fd6-4297-9c3a-5e121a680510.sql', 'utf8');
  for (const name of ['fmt_brl', 'cliente_selo']) {
    const start = base.indexOf(`CREATE OR REPLACE FUNCTION hc_private.${name}(`);
    const end = base.indexOf('$f$;', base.indexOf('AS $f$', start)) + 4;
    await db.exec(base.slice(start, end));
  }
  await db.exec(readFileSync('supabase/migrations/20261206193627_eff22726-e468-45f6-8842-f35a77cbfbeb.sql', 'utf8'));
  return db;
}
export async function aplicarDica(db: PGlite) {
  await db.exec(readFileSync('supabase/migrations/20261206195616_94c11dc3-84d2-491a-b998-3836e7142a16.sql', 'utf8'));
}

async function teste() {
  const db = await bancoSelo();
  const cid = '00000000-0000-0000-0000-000000000001';
  const query = `SELECT hc_private.cliente_selo(ARRAY['${cid}']::uuid[], ARRAY['teste@exemplo.com'], ARRAY[]::text[]) selo`;
  const selo = async () => (await db.query<{ selo: { selo: string; dica: string; dica_resumida: string; tem_a003: boolean } }>(query)).rows[0].selo;
  // Older A003 remains eligible even after a newer A009; a refunded purchase is excluded.
  await db.exec(`INSERT INTO ar_titulos VALUES
    ('00000000-0000-0000-0000-000000000003','teste@exemplo.com',NULL,'A003','Anticrise','2026-01-01T01:00:00Z'),
    ('00000000-0000-0000-0000-000000000009','teste@exemplo.com',NULL,'A009','Incorporador','2026-07-24T12:00:00-03:00'),
    ('00000000-0000-0000-0000-000000000005','teste@exemplo.com',NULL,'A005','Reembolsado','2026-08-01T12:00:00-03:00');
    INSERT INTO ar_reembolsos VALUES ('00000000-0000-0000-0000-000000000005');`);
  const antes = await selo();
  const definicao = async () => (await db.query<{ sql: string }>("SELECT pg_get_functiondef('hc_private.cliente_selo(uuid[],text[],text[])'::regprocedure) sql")).rows[0].sql;
  const sqlAntes = await definicao();
  await aplicarDica(db);
  const sqlDepois = await definicao();
  assert.equal(sqlDepois.match(/v_a003 :=[^;]+;/)![0], sqlAntes.match(/v_a003 :=[^;]+;/)![0]);
  assert.equal(sqlDepois.slice(sqlDepois.indexOf('  IF v_hcad AND v_os.numero_os'), sqlDepois.indexOf('  RETURN jsonb_build_object')),
    sqlAntes.slice(sqlAntes.indexOf('  IF v_hcad AND v_os.numero_os'), sqlAntes.indexOf('  RETURN jsonb_build_object')));
  const depois = await selo();
  assert.equal(antes.selo, 'B'); assert.equal(depois.selo, 'B'); assert.equal(depois.tem_a003, true);
  const compras = 'Compras: A003 em 31/12/2025 (entrada) · A009 em 24/07/2026';
  assert.equal(depois.dica, compras + ' · Sem cadastro no HARVEY · sem OS de crédito · sem investimento · 100% em dia');
  assert.equal(depois.dica_resumida, depois.dica);
  assert.equal(depois.dica.includes('A005'), false);
  assert.equal(depois.dica.slice(compras.length), antes.dica.slice(antes.dica.indexOf(' · ')));
  // Six eligible purchases: exactly five most recent on the line, all six in the hint.
  await db.exec(`INSERT INTO ar_titulos SELECT ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'teste@exemplo.com',NULL,'R001',NULL,('2026-09-0'||(n-10)||'T12:00:00-03:00')::timestamptz FROM generate_series(11,14) n;`);
  const longo = await selo();
  assert.equal((longo.dica.match(/ em \d/g) ?? []).length, 6);
  assert.equal((longo.dica_resumida.match(/ em \d/g) ?? []).length, 5);
  assert.ok(longo.dica_resumida.includes('+1 anteriores'));
  assert.ok(!longo.dica_resumida.includes('A003')); assert.ok(longo.dica.includes('A003 em 31/12/2025 (entrada)'));
  assert.equal(longo.selo, 'B');
  await db.exec('DELETE FROM ar_titulos;');
  const vazio = await selo();
  assert.ok(vazio.dica.startsWith('Sem compra registrada · ')); assert.equal(vazio.dica_resumida, vazio.dica);
  assert.equal(vazio.selo, 'D');
  await db.close();
  console.log('clienteSelo: compras cronológicas, fuso, reembolso, A003 anterior, resumo e ausência de compras OK');
}
await teste();
