import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Run the production SQL and migration in an isolated database, never the live CRM.
export async function bancoSelo() {
  const db = new PGlite();
  await db.exec(`CREATE SCHEMA hc_private;
    CREATE TABLE harvey_credito_os(contact_id uuid, harvey_cliente_id text, numero_os text, status text, criado_em_harvey timestamptz);
    CREATE TABLE harvey_preanalises(contact_id uuid);
    CREATE TABLE harvey_holding_aportes(contact_id uuid, harvey_cliente_id text, valor numeric, status text);
    CREATE TABLE harvey_cliente_cadastro(id uuid, contact_id uuid, harvey_cliente_id text, inativo boolean, inativado_em timestamptz, motivo_inativo text, membro_vitalicio boolean, assinaturas jsonb, atualizado_em_harvey timestamptz);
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

async function aplicarFuncao(db: PGlite, sql: string, assinatura: string) {
  const inicio = sql.indexOf(`CREATE OR REPLACE FUNCTION ${assinatura}`);
  assert.ok(inicio >= 0, `Função não encontrada: ${assinatura}`);
  const fim = sql.indexOf('$f$;', sql.indexOf('AS $f$', inicio)) + 4;
  assert.ok(fim > 4, `Fim não encontrado: ${assinatura}`);
  await db.exec(sql.slice(inicio, fim));
}

export async function aplicarNovasRegras(db: PGlite) {
  const sql = readFileSync('supabase/migrations/20261206210528_3fb24ca0-e37d-4350-8cc6-4c332d4985d6.sql', 'utf8');
  for (const assinatura of [
    'hc_private.cadastro_status_registro(c public.harvey_cliente_cadastro)',
    'hc_private.cadastro_status(v_ids uuid[])',
    'hc_private.cliente_selo(v_ids uuid[], v_em text[], v_ph text[], v_cad jsonb)',
    'hc_private.cliente_selo(v_ids uuid[], v_em text[], v_ph text[])',
    'hc_private.renovacao_resumo(p_cad jsonb, p_a006_em timestamptz)',
    'hc_private.cliente_renovacao(v_ids uuid[], v_em text[], v_ph text[])',
  ]) await aplicarFuncao(db, sql, assinatura);
}

async function teste() {
  const db = await bancoSelo();
  const cid = '00000000-0000-0000-0000-000000000001';
  const query = `SELECT hc_private.cliente_selo(ARRAY['${cid}']::uuid[], ARRAY['teste@exemplo.com'], ARRAY[]::text[]) selo`;
  const selo = async () => (await db.query<{ selo: { selo: string; dica: string; dica_resumida: string; tem_a003: boolean; vitalicio?: boolean } }>(query)).rows[0].selo;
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
  await db.exec('DELETE FROM ar_titulos; DELETE FROM ar_reembolsos;');
  const vazio = await selo();
  assert.ok(vazio.dica.startsWith('Sem compra registrada · ')); assert.equal(vazio.dica_resumida, vazio.dica);
  assert.equal(vazio.selo, 'D');

  await aplicarNovasRegras(db);
  // Vitalício sem OS é no mínimo A; investimento e adimplência o elevam a A+.
  await db.exec(`INSERT INTO harvey_cliente_cadastro VALUES
    ('00000000-0000-0000-0000-000000000101','${cid}','harvey-vital',false,NULL,NULL,true,'[]'::jsonb,now());`);
  const vital = await selo();
  assert.equal(vital.selo, 'A'); assert.equal(vital.vitalicio, true);
  assert.ok(vital.dica.includes('Membro vitalício')); assert.ok(vital.dica.includes('sem OS de crédito'));
  assert.ok(vital.dica.includes('Para Premium: falta investimento'));
  await db.exec(`INSERT INTO harvey_holding_aportes VALUES ('${cid}','harvey-vital',50000,'ativo');`);
  assert.equal((await selo()).selo, 'A+');
  await db.exec(`INSERT INTO ar_titulos VALUES ('00000000-0000-0000-0000-000000000201','teste@exemplo.com',NULL,'A001','Entrada','2025-01-01T12:00:00-03:00');
    INSERT INTO ar_parcelas VALUES ('00000000-0000-0000-0000-000000000201',NULL,'pendente','2026-01-01');`);
  assert.equal((await selo()).selo, 'A');

  const renovacao = async (cad: Record<string, unknown>, a006: string | null) => {
    const resultado = await db.query<{ regra: { elegivel: boolean; inconsistencia: boolean; caso: string } }>(
      'SELECT hc_private.renovacao_resumo($1::jsonb,$2::timestamptz) AS regra', [JSON.stringify(cad), a006]);
    return resultado.rows[0].regra;
  };
  const expirado = { ativo: false, inativo: false, vitalicio: false, expirada_em: '2026-01-10' };
  const depoisExpirar = await renovacao(expirado, '2026-01-11T12:00:00-03:00');
  assert.equal(depoisExpirar.caso, 'inconsistencia'); assert.equal(depoisExpirar.inconsistencia, true); assert.equal(depoisExpirar.elegivel, false);
  assert.equal((await renovacao(expirado, '2026-01-10T12:00:00-03:00')).caso, 'renovou_e_expirou');
  assert.equal((await renovacao(expirado, null)).caso, 'nunca_comprou');
  const ativo30 = await renovacao({ ativo: true, inativo: false, vitalicio: false, dias_restantes: 30 }, '2025-01-01T12:00:00Z');
  assert.equal(ativo30.caso, 'renovacao_anterior'); assert.equal(ativo30.elegivel, true);
  assert.equal((await renovacao({ ativo: true, inativo: false, vitalicio: false, dias_restantes: 91 }, null)).caso, 'nao_elegivel');
  assert.equal((await renovacao({ ativo: true, inativo: false, vitalicio: true, dias_restantes: null }, null)).caso, 'nao_elegivel');
  await db.close();
  console.log('clienteSelo: compras, vitalício, investimento, adimplência e classificação A006 OK');
}
await teste();
