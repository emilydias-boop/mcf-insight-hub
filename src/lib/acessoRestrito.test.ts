// Bloqueio individual de acesso (user_access_restrictions): telas e dados para colaboradores restritos.
// SQL real das migrações em PostgreSQL isolado (nunca toca o banco conectado). Rode com: bun src/lib/acessoRestrito.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../../supabase/migrations/', import.meta.url);
const arquivos = readdirSync(dir)
  .filter((f) => readFileSync(new URL(f, dir), 'utf8').includes('user_access_restrictions'))
  .sort();
assert.ok(arquivos.length >= 1, 'nenhuma migração de bloqueio individual encontrada');

const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE TABLE user_roles(user_id uuid, role text);
CREATE FUNCTION has_role(_user_id uuid, _role text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE crm_deals(id uuid);
CREATE TABLE crm_contacts(id uuid);
CREATE TABLE consorcio_proposals(id uuid);
CREATE TABLE consorcio_creditos(id uuid);
CREATE TABLE attendee_notes(id uuid);
CREATE TABLE transactions(id uuid);

ALTER TABLE crm_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE consorcio_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE consorcio_creditos ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendee_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view crm_deals" ON crm_deals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can view contacts" ON crm_contacts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage proposals" ON consorcio_proposals FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Usuários autenticados podem ler créditos" ON consorcio_creditos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view all attendee notes" ON attendee_notes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Viewers can view transactions" ON transactions FOR SELECT TO authenticated USING (true);

GRANT SELECT ON crm_deals, crm_contacts, consorcio_proposals, consorcio_creditos, attendee_notes, transactions TO authenticated;
-- O stub de has_role é SECURITY INVOKER (no banco real ele é SECURITY DEFINER), então precisa ler user_roles.
GRANT SELECT ON user_roles TO authenticated;

INSERT INTO auth.users VALUES ('${u(1)}'), ('${u(2)}'), ('${u(3)}');
INSERT INTO user_roles VALUES ('${u(1)}', 'admin');
INSERT INTO crm_deals VALUES ('${u(90)}');
INSERT INTO crm_contacts VALUES ('${u(90)}');
INSERT INTO consorcio_proposals VALUES ('${u(90)}');
INSERT INTO consorcio_creditos VALUES ('${u(90)}');
INSERT INTO attendee_notes VALUES ('${u(90)}');
INSERT INTO transactions VALUES ('${u(90)}');
`);

for (const f of arquivos) {
  await db.exec(readFileSync(new URL(f, dir), 'utf8'));
}

const como = async <T>(uid: string | null, role: string, f: () => Promise<T>): Promise<T> => {
  await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid ?? ''}',false); SET ROLE ${role};`);
  try {
    return await f();
  } finally {
    await db.exec('RESET ROLE');
  }
};

const contagem = async (tabela: string) =>
  (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${tabela}`)).rows[0].n;

const TABELAS_BLOQUEADAS = [
  'crm_deals',
  'crm_contacts',
  'consorcio_proposals',
  'consorcio_creditos',
  'attendee_notes',
  'transactions',
];

// 1. Sem bloqueio registrado, ninguém perde nada.
for (const tabela of TABELAS_BLOQUEADAS) {
  assert.equal(
    await como(u(2), 'authenticated', () => contagem(tabela)),
    1,
    `sem bloqueio, ${tabela} deveria continuar visível`,
  );
}

// 2. O administrador registra o bloqueio de um colaborador.
await como(u(1), 'authenticated', async () => {
  await db.exec(
    `INSERT INTO user_access_restrictions(user_id, blocked_resources, note) VALUES ('${u(3)}', '{crm,financeiro}', 'RH: só RH e Academia MCF')`,
  );
});

// 3. O colaborador bloqueado não lê mais nenhuma das tabelas de cliente e financeiro.
for (const tabela of TABELAS_BLOQUEADAS) {
  assert.equal(
    await como(u(3), 'authenticated', () => contagem(tabela)),
    0,
    `com o bloqueio, ${tabela} não deveria devolver linhas`,
  );
}

// 4. Quem não tem bloqueio continua vendo tudo.
for (const tabela of TABELAS_BLOQUEADAS) {
  assert.equal(
    await como(u(2), 'authenticated', () => contagem(tabela)),
    1,
    `o bloqueio de outra pessoa não pode atingir ${tabela}`,
  );
}

// 5. Cada colaborador lê só a própria linha de bloqueio; o admin lê todas.
assert.equal(
  await como(u(3), 'authenticated', () => contagem('user_access_restrictions')),
  1,
  'o colaborador deve ver a própria restrição',
);
assert.equal(
  await como(u(2), 'authenticated', () => contagem('user_access_restrictions')),
  0,
  'colaborador sem bloqueio não deve ver a restrição alheia',
);
assert.equal(
  await como(u(1), 'authenticated', () => contagem('user_access_restrictions')),
  1,
  'o admin deve ver a restrição registrada',
);

// 6. Colaborador comum não consegue registrar o próprio bloqueio.
await assert.rejects(
  () =>
    como(u(2), 'authenticated', () =>
      db.exec(`INSERT INTO user_access_restrictions(user_id, blocked_resources) VALUES ('${u(2)}', '{crm}')`),
    ),
  'colaborador comum não pode criar o próprio bloqueio',
);

// 7. A função de verificação não é chamável por visitante.
await assert.rejects(
  () => como(null, 'anon', () => db.query(`SELECT public.user_resource_blocked('crm')`)),
  'visitante não pode chamar a função de verificação',
);

console.log('ok - bloqueio individual de acesso: ', arquivos.length, 'migrações conferidas');
