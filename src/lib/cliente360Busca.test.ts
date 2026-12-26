// Busca agrupada do Cliente 360: um cartão por cliente (e-mail ou 9 dígitos do telefone), limite por cliente.
// SQL real da migração em PostgreSQL isolado (nunca toca o banco conectado). Rode com: bun src/lib/cliente360Busca.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../../supabase/migrations/', import.meta.url);
const ultima = (trecho: string) => new URL(readdirSync(dir).filter((f) => readFileSync(new URL(f, dir), 'utf8').includes(trecho)).sort().pop()!, dir);
const MIGRACAO = process.env.MIGRACAO_TESTE || ultima('FUNCTION hc_private.c360_buscar_agrupado(');
// Versão 2 (lida pelos índices): tem de devolver exatamente o mesmo que a original.
const MIGRACAO_V2 = ultima('FUNCTION hc_private.c360_buscar_agrupado_v2(');
const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const PV = 'b05a0000-0000-4000-8000-000000000002';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated; CREATE SCHEMA hc_private; GRANT USAGE ON SCHEMA hc_private TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE FUNCTION public.has_role(_u uuid, _r text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
CREATE FUNCTION public.c360_usuario_ativo() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT auth.uid() = '${u(1)}' $$;
CREATE TABLE crm_contacts(id uuid PRIMARY KEY, name text, email text, phone text, merged_into_contact_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE crm_deals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), contact_id uuid, origin_id uuid, cpf text);
-- cópia fiel da identidade da Visão 360
CREATE FUNCTION public._c360_ident(_contact_id uuid) RETURNS TABLE(contact_ids uuid[], emails text[], phones text[]) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  WITH base AS (SELECT lower(trim(email)) e, right(regexp_replace(coalesce(phone,''),'\\D','','g'),9) p FROM crm_contacts WHERE id=_contact_id),
  cs AS (SELECT c.id, lower(trim(c.email)) e, right(regexp_replace(coalesce(c.phone,''),'\\D','','g'),9) p FROM crm_contacts c, base b
    WHERE c.id=_contact_id OR (b.e IS NOT NULL AND b.e<>'' AND lower(trim(c.email))=b.e) OR (length(b.p)=9 AND right(regexp_replace(coalesce(c.phone,''),'\\D','','g'),9)=b.p))
  SELECT array_agg(DISTINCT id), array_remove(array_agg(DISTINCT nullif(e,'')),NULL), array_remove(array_agg(DISTINCT CASE WHEN length(p)=9 THEN p END),NULL) FROM cs $f$;
INSERT INTO crm_contacts(id,name,email,phone,merged_into_contact_id,created_at) VALUES
 ('${u(10)}','Cléa Lopes','CLEA@x.com ','+5532984058864',NULL,'2026-01-18'),
 ('${u(11)}','Cléa Lopes','clea@x.com','32984058864','${u(10)}','2026-01-19'),
 ('${u(12)}','Cléa L.','clea@x.com','+5532984058864','${u(10)}','2026-01-20'),
 ('${u(13)}','Afonso Soares','afonso@x.com','32984058864',NULL,'2026-01-23'),
 ('${u(20)}','Léa Sozinha','lea@x.com','11911112222',NULL,'2026-02-01'),
 ('${u(30)}','Bruno Antigo','bruno@x.com','21933334444',NULL,'2026-01-01'),
 ('${u(31)}','Bruno Novo','bruno@x.com',NULL,NULL,'2026-03-01'),
 ('${u(40)}','Zé Sem Dados',NULL,NULL,NULL,'2026-01-01'),
 ('${u(41)}','Zé Sem Dados','',' ',NULL,'2026-01-02');
INSERT INTO crm_deals(contact_id,origin_id,cpf) VALUES('${u(31)}','${PV}','123.456.789-09');
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));
await db.exec(readFileSync(MIGRACAO_V2, 'utf8'));
let FN = 'c360_buscar_agrupado';
type L = { id: string; name: string; email: string; phone: string; emails: string[]; phones: string[]; cadastros: number };
const buscar = async (q: string, lim?: number, uid = u(1)) => {
  await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid}',false); SET ROLE authenticated;`);
  try { return (await db.query<L>(lim ? `SELECT * FROM public.${FN}($1,$2)` : `SELECT * FROM public.${FN}($1)`, lim ? [q, lim] : [q])).rows; } finally { await db.exec('RESET ROLE'); }
};

async function conferir() {
// "Léa": Cléa aparece uma vez só, com o cadastro vigente mais antigo como principal; Léa é outro cliente.
let r = await buscar('Léa');
assert.deepEqual(r.map((x) => x.id), [u(10), u(20)]);
assert.equal(r[0].cadastros, 4); // 3 da Cléa + Afonso (mesmo telefone), igual ao selo da Visão 360
assert.deepEqual(r[0].emails, ['afonso@x.com', 'clea@x.com']);
assert.deepEqual(r[0].phones, ['+5532984058864']); // mesmo número em formatos diferentes aparece uma vez
assert.equal(r[1].cadastros, 1);

// Mesmo telefone = mesmo cliente: Afonso e Cléa viram um cartão.
r = await buscar('32984058864'); assert.deepEqual(r.map((x) => x.id), [u(10)]);
r = await buscar('Soares'); assert.deepEqual(r.map((x) => x.id), [u(10)]);

// Principal é quem tem negócio no Pós-Venda, mesmo sendo o cadastro mais novo.
r = await buscar('Bruno'); assert.equal(r.length, 1); assert.equal(r[0].id, u(31)); assert.equal(r[0].cadastros, 2);
r = await buscar('12345678909'); assert.deepEqual(r.map((x) => x.id), [u(31)]); // CPF continua valendo

// Sem e-mail nem telefone não agrupa: homônimos ficam separados.
r = await buscar('Zé Sem'); assert.equal(r.length, 2); assert.ok(r.every((x) => x.cadastros === 1));

// Limite conta clientes, não contatos (os 3 cadastros da Cléa não gastam o limite).
r = await buscar('x.com', 2); assert.deepEqual(r.map((x) => x.name), ['Bruno Novo', 'Cléa Lopes']);
r = await buscar('x.com'); assert.equal(r.length, 3);

// O selo e os e-mails batem com a identidade que a Visão 360 usa ao abrir o principal.
for (const x of await buscar('x.com')) {
  const i = (await db.query<{ n: number; emails: string[] }>('SELECT array_length(contact_ids,1) n, emails FROM public._c360_ident($1)', [x.id])).rows[0];
  assert.equal(x.cadastros, i.n); assert.deepEqual(x.emails, [...i.emails].sort());
}

// Menos de 3 letras não busca; sem acesso é recusado; função interna não é chamável sem login.
assert.equal((await buscar('Lé')).length, 0);
await assert.rejects(() => buscar('Léa', undefined, u(2)), /Sem permissão/);
await db.exec('SET ROLE anon'); await assert.rejects(() => db.query(`SELECT * FROM public.${FN}('Léa')`), /permission denied/); await db.exec('RESET ROLE');
console.log(`ok ${FN}`);
}
await conferir();
FN = 'c360_buscar_agrupado_v2'; await conferir();

// As duas versões devolvem as mesmas linhas, na mesma ordem, para nome, e-mail, telefone, CPF, curingas e limite.
for (const [q, lim] of [['Léa'], ['clea@x.com'], ['CLEA@X'], ['32984058864'], ['984058864'], ['84058864'], ['12345678909'], ['x.com'], ['x.com', 2], ['x.com', 1], ['Zé Sem'], ['%%%'], ['a_b'], ['___'], ['Bruno'], ['soares']] as [string, number?][]) {
  FN = 'c360_buscar_agrupado'; const antes = await buscar(q, lim);
  FN = 'c360_buscar_agrupado_v2'; const depois = await buscar(q, lim);
  assert.deepEqual(depois, antes, `resultado diferente para "${q}"`);
}
console.log('ok versões idênticas');
