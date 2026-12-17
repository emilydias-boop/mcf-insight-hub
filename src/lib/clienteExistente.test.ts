// Aviso de cliente já existente nos cadastros manuais: leitura por e-mail ou 9 dígitos do telefone e "Criar mesmo assim" confirmado.
// SQL real da migração em PostgreSQL isolado (nunca toca o banco conectado). Rode com: bun src/lib/clienteExistente.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { identidadeConsultavel, tituloAviso, linhaCliente } from './clienteExistente';

const dir = new URL('../../supabase/migrations/', import.meta.url);
const MIGRACAO = process.env.MIGRACAO_TESTE || new URL(readdirSync(dir).filter((f) => readFileSync(new URL(f, dir), 'utf8').includes('FUNCTION public.crm_contato_existente')).sort().pop()!, dir);
const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const PV = 'b05a0000-0000-4000-8000-000000000002';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated, anon;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE crm_contacts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), clint_id text NOT NULL UNIQUE, name text NOT NULL, email text, phone text, origin_id uuid,
  organization_name text, notes text, custom_fields jsonb DEFAULT '{}', merged_into_contact_id uuid, is_archived boolean NOT NULL DEFAULT false, created_at timestamptz DEFAULT now());
CREATE TABLE crm_deals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), contact_id uuid, origin_id uuid);
GRANT SELECT, INSERT ON crm_contacts TO authenticated; GRANT SELECT ON crm_deals TO authenticated;
ALTER TABLE crm_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY v ON crm_contacts FOR SELECT TO authenticated USING (true);
CREATE POLICY i ON crm_contacts FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
INSERT INTO crm_contacts(id,clint_id,name,email,phone,merged_into_contact_id,is_archived,created_at) VALUES
 ('${u(10)}','a','Cléa Lopes','CLEA@x.com ','+55 (32) 98405-8864',NULL,false,'2026-01-18'),
 ('${u(11)}','b','Cléa Mesclada','clea@x.com','32984058864','${u(10)}',true,'2026-01-19'),
 ('${u(12)}','c','Cléa Arquivada','clea@x.com','32984058864',NULL,true,'2026-01-20'),
 ('${u(13)}','d','Afonso Soares','afonso@x.com','32984058864',NULL,false,'2026-01-23'),
 ('${u(30)}','e','Bruno Antigo','bruno@x.com','21933334444',NULL,false,'2026-01-01'),
 ('${u(31)}','f','Bruno Pós-Venda','bruno@x.com',NULL,NULL,false,'2026-03-01'),
 ('${u(40)}','g','Sem Dados',NULL,' ',NULL,false,'2026-01-01');
INSERT INTO crm_deals(contact_id,origin_id) VALUES('${u(31)}','${PV}');
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));
await db.exec(`CREATE TRIGGER trg_prevent_duplicate_crm_contact BEFORE INSERT ON public.crm_contacts FOR EACH ROW EXECUTE FUNCTION prevent_duplicate_crm_contact();`);
type L = { id: string; name: string; coincide: string; cadastros: number };
const como = async <T>(uid: string | null, role: string, f: () => Promise<T>) => {
  await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid ?? ''}',false); SET ROLE ${role};`);
  try { return await f(); } finally { await db.exec('RESET ROLE'); }
};
const existe = (e: string | null, t: string | null, ign: string | null = null) =>
  como(u(1), 'authenticated', async () => (await db.query<L>('SELECT * FROM public.crm_contato_existente($1,$2,$3)', [e, t, ign])).rows);

// E-mail: ignora maiúsculas/espaços, mesclados e arquivados.
let r = await existe(' Clea@X.com', null);
assert.deepEqual(r.map((x) => [x.id, x.coincide, x.cadastros]), [[u(10), 'email', 1]]);
// Telefone: mesmos 9 dígitos em qualquer formato; mais antigo primeiro; total de cadastros.
r = await existe(null, '(32) 98405-8864');
assert.deepEqual(r.map((x) => [x.id, x.coincide, x.cadastros]), [[u(10), 'telefone', 2], [u(13), 'telefone', 2]]);
// E-mail e telefone juntos.
r = await existe('clea@x.com', '5532984058864'); assert.equal(r[0].coincide, 'ambos'); assert.equal(r[1].coincide, 'telefone');
// Principal é quem tem negócio no Pós-Venda, mesmo sendo o mais novo.
r = await existe('bruno@x.com', null); assert.deepEqual(r.map((x) => x.id), [u(31), u(30)]);
// Ignora o próprio cadastro; telefone curto ou vazio não consulta; nada encontrado.
r = await existe('bruno@x.com', null, u(31)); assert.deepEqual(r.map((x) => x.id), [u(30)]);
assert.equal((await existe(null, '8405-8864')).length, 0);
assert.equal((await existe('', ' ')).length, 0);
assert.equal((await existe('novo@x.com', '11900001111')).length, 0);
// Visitante sem login não consulta.
await assert.rejects(como(null, 'anon', () => db.query('SELECT * FROM public.crm_contato_existente($1,$2)', ['clea@x.com', null])), /permission denied/);

// A criação comum continua barrada pela trava atual.
const ins = (n: string) => db.query(`INSERT INTO crm_contacts(clint_id,name,email) VALUES ($1,'Outra Cléa','clea@x.com')`, [n]);
await assert.rejects(como(u(1), 'authenticated', () => ins('x1')), /duplicate_contact:email/);
// "Criar mesmo assim": só com coincidência real; registra quem confirmou.
const criar = (uid: string | null, existente: string, email = 'clea@x.com') => como(uid, 'authenticated', async () =>
  (await db.query<{ id: string }>(`SELECT public.crm_contato_criar_confirmado('Cléa Filha',$1,NULL,$2,NULL,'Org',NULL,'{"documento":"1"}') id`, [email, existente])).rows[0].id);
await assert.rejects(criar(u(1), u(30)), /não corresponde/);
await assert.rejects(criar(null, u(10)), /Sem permissão/);
const novo = await criar(u(1), u(10));
const c = (await db.query<any>('SELECT * FROM crm_contacts WHERE id=$1', [novo])).rows[0];
assert.equal(c.name, 'Cléa Filha'); assert.equal(c.email, 'clea@x.com'); assert.equal(c.organization_name, 'Org');
assert.equal(c.custom_fields.documento, '1');
assert.equal(c.custom_fields.duplicado_confirmado.por, u(1)); assert.equal(c.custom_fields.duplicado_confirmado.contato_existente, u(10));
// O sinal não vaza: na mesma transação, a criação comum segue barrada; os outros cadastros não mudaram.
await db.exec('BEGIN');
await db.query(`SELECT public.crm_contato_criar_confirmado('Cléa Neta','clea@x.com',NULL,$1)`, [u(10)]);
await assert.rejects(ins('x2'), /duplicate_contact:email/);
await db.exec('ROLLBACK');
assert.equal((await db.query<any>(`SELECT count(*)::int n FROM crm_contacts`)).rows[0].n, 8);
assert.equal((await db.query<any>(`SELECT name FROM crm_contacts WHERE id=$1`, [u(10)])).rows[0].name, 'Cléa Lopes');

// Textos do aviso.
assert.equal(identidadeConsultavel('a@b.co', ''), true); assert.equal(identidadeConsultavel('a@b', '1234'), false);
assert.equal(identidadeConsultavel('', '(32) 98405-8864'), true); assert.equal(identidadeConsultavel('', '8405-8864'), false);
assert.equal(tituloAviso('email'), 'Já existe cliente com este e-mail'); assert.equal(tituloAviso('telefone'), 'Já existe cliente com este telefone');
assert.equal(tituloAviso('ambos'), 'Já existe cliente com este e-mail e telefone');
assert.equal(linhaCliente({ name: 'Cléa', email: 'c@x.com', phone: null }), 'Cléa · c@x.com');
console.log('ok clienteExistente');
