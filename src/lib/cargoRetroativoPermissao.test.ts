// Execute com: bun src/lib/cargoRetroativoPermissao.test.ts — somente PostgreSQL isolado.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const caller = '00000000-0000-4000-8000-000000000001';
const employee = '00000000-0000-4000-8000-000000000002';
const cargo = '00000000-0000-4000-8000-000000000003';
await db.exec(`CREATE ROLE authenticated; CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
CREATE TYPE public.app_role AS ENUM ('admin','rh','manager','sdr');
CREATE TABLE user_roles(user_id uuid, role app_role);
CREATE TABLE employees(id uuid, cargo_catalogo_id uuid, cargo text, updated_at timestamptz, user_id uuid, email_pessoal text);
CREATE TABLE cargos_catalogo(id uuid, nome_exibicao text);
CREATE TABLE employee_cargo_history(employee_id uuid, cargo_catalogo_id uuid, valid_from date, valid_to date, motivo text, created_by uuid);
CREATE TABLE audit_logs(user_id uuid, action text, table_name text, record_id uuid, new_data jsonb);
INSERT INTO employees(id) VALUES ('${employee}');
INSERT INTO cargos_catalogo VALUES ('${cargo}','Assistente Administrativo');`);
const migration = (name: string) => readFileSync(new URL(`../../supabase/migrations/${name}`, import.meta.url), 'utf8');
await db.exec(migration('20260608212924_91e7c019-2f32-442f-b0b0-20c061c21493.sql'));
const source = async () => (await db.query<{ prosrc: string }>(`SELECT prosrc FROM pg_proc WHERE proname='apply_retroactive_cargo_change'`)).rows[0].prosrc;
const before = await source();
await db.exec(migration('20261210011535_e772d95c-dfcf-4128-8ab2-e61df5038725.sql'));
assert.equal(await source(), before
  .replace("role IN ('admin','gerente_rh','gestor_rh')", "role IN ('admin','rh')")
  .replace('Apenas Admin ou Gerente de RH podem alterar cargo retroativamente', 'Apenas Admin ou RH podem alterar cargo retroativamente'));
for (const role of ['admin', 'rh', 'manager', 'sdr', null]) {
  await db.exec(`TRUNCATE user_roles, employee_cargo_history, audit_logs;
    SELECT set_config('test.uid','${role ? caller : ''}',false);`);
  if (role) await db.query('INSERT INTO user_roles VALUES ($1,$2)', [caller, role]);
  const call = () => db.query<{ result: { success: boolean } }>(`SELECT apply_retroactive_cargo_change('${employee}','${cargo}','2026-06-01',NULL,false) AS result`);
  if (role === 'admin' || role === 'rh') {
    assert.equal((await call()).rows[0].result.success, true);
    assert.equal((await db.query<{ date: string }>(`SELECT valid_from::text AS date FROM employee_cargo_history`)).rows[0].date, '2026-06-01');
    assert.equal((await db.query<{ action: string }>(`SELECT action FROM audit_logs`)).rows[0].action, 'cargo_change_retroativo');
  } else {
    await assert.rejects(call, /Apenas Admin ou RH podem alterar cargo retroativamente/);
    assert.equal((await db.query(`SELECT * FROM employee_cargo_history`)).rows.length, 0);
  }
}
await db.close();
console.log('cargoRetroativoPermissao: Admin/RH permitidos; manager/SDR/sem login recusados; restante da função preservado.');