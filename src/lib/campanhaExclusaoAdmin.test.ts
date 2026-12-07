// Regra: só admin exclui campanha; gestor continua lendo, criando e editando. PostgreSQL isolado, nunca toca o banco real.
// Rode com: bun src/lib/campanhaExclusaoAdmin.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const admin = '00000000-0000-4000-8000-000000000001', gestor = '00000000-0000-4000-8000-000000000002';
await db.exec(`CREATE ROLE authenticated; CREATE SCHEMA auth;
CREATE TYPE public.app_role AS ENUM ('admin','manager');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
CREATE TABLE user_roles(user_id uuid, role public.app_role);
CREATE FUNCTION public.has_role(u uuid, r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=u AND role=r)$$;
INSERT INTO user_roles VALUES ('${admin}','admin'),('${gestor}','manager');
CREATE TABLE public.campaigns(id int PRIMARY KEY, title text);
GRANT USAGE ON SCHEMA public, auth TO authenticated; GRANT ALL ON public.campaigns TO authenticated;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin manage campaigns" ON public.campaigns FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager')) WITH CHECK (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager'));
INSERT INTO public.campaigns VALUES (1,'A'),(2,'B');`);
await db.exec(readFileSync(new URL('../../supabase/migrations/20261207164511_739a40ff-5732-4349-9c39-72cb70187781.sql', import.meta.url), 'utf8'));

const como = async (uid: string, sql: string) => {
  await db.exec(`SET ROLE authenticated; SELECT set_config('test.uid','${uid}',false);`);
  const r = await db.query(sql);
  await db.exec('RESET ROLE');
  return r;
};
// Gestor: edita, mas não exclui.
assert.equal((await como(gestor, `UPDATE campaigns SET title='A2' WHERE id=1 RETURNING id`)).rows.length, 1);
assert.equal((await como(gestor, `DELETE FROM campaigns WHERE id=1 RETURNING id`)).rows.length, 0);
// Admin: exclui só a campanha pedida.
assert.equal((await como(admin, `DELETE FROM campaigns WHERE id=1 RETURNING id`)).rows.length, 1);
assert.equal((await db.query(`SELECT id FROM campaigns`)).rows.length, 1);
console.log('campanhaExclusaoAdmin: ok');
