// Alerta persistente da Sala de crise: estágios, redelegação, trilha e isolamento por usuário.
// SQL real da migração em PostgreSQL isolado (nunca toca o banco conectado). Rode com: bun src/lib/salaCriseAlerta.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { estagioCaso } from './salaCrise';

const MIGRACAO = process.env.MIGRACAO_TESTE || new URL('../../supabase/migrations/20261209222312_c0d0da4e-0597-4c16-961c-486ca809a81b.sql', import.meta.url);
const BASE = new URL('./salaCriseAlerta.base.sql', import.meta.url); // funções que já existiam antes desta migração
const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mod = u(1), ana = u(2), beto = u(3), caso = u(100), casoB = u(101);
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated; CREATE SCHEMA sc_private; GRANT USAGE ON SCHEMA sc_private TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE PUBLICATION supabase_realtime;
CREATE TABLE profiles(id uuid PRIMARY KEY, full_name text, squad text[]);
INSERT INTO profiles VALUES('${mod}','Moderadora',NULL),('${ana}','Ana',NULL),('${beto}','Beto',NULL);
CREATE TABLE user_roles(user_id uuid, role text); INSERT INTO user_roles VALUES('${mod}','moderador_sala_crise');
CREATE TABLE crm_contacts(id uuid PRIMARY KEY, name text, email text);
CREATE TABLE sala_crise_tipos(id uuid PRIMARY KEY, nome text);
CREATE TABLE sala_crise_casos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), protocolo text NOT NULL, contact_id uuid, candidatos jsonb, cpf text, nome text NOT NULL, telefone text, email text, bu text, produto text, tipo_id uuid,
  gravidade text NOT NULL DEFAULT 'media', descricao text NOT NULL DEFAULT 'x', canal text NOT NULL DEFAULT 'interno', autor_id uuid, status text NOT NULL DEFAULT 'novo', moderador_id uuid, responsavel_id uuid, responsavel_bu text,
  delegado_em timestamptz, sla_delegacao_horas int NOT NULL DEFAULT 24, sla_solucao_horas int NOT NULL DEFAULT 72, prazo_delegacao timestamptz NOT NULL DEFAULT now(), prazo_solucao timestamptz NOT NULL DEFAULT now(),
  sla_pausado_segundos int NOT NULL DEFAULT 0, pausado_desde timestamptz, resolvido_em timestamptz, encerrado_em timestamptz, causa_raiz text, causa_raiz_detalhe text, solucao text, satisfeito text, desfecho text,
  mesclado_em_id uuid, ip_hash text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE sala_crise_interacoes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), caso_id uuid NOT NULL, tipo text NOT NULL, texto text NOT NULL, autor_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE sala_crise_eventos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), caso_id uuid NOT NULL, evento text NOT NULL, de text, para text, detalhe jsonb, autor_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE FUNCTION sc_private.eh_gestor(u uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
`);
await db.exec(readFileSync(BASE, 'utf8'));
await db.exec(`
CREATE TRIGGER sala_crise_eventos_imutavel BEFORE DELETE OR UPDATE ON sala_crise_eventos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_imutavel();
CREATE TRIGGER sala_crise_casos_hist_ins AFTER INSERT ON sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_historico();
CREATE TRIGGER sala_crise_casos_hist_upd BEFORE UPDATE ON sala_crise_casos FOR EACH ROW EXECUTE FUNCTION sc_private.tg_historico();
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA sc_private TO authenticated;
INSERT INTO sala_crise_casos(id,protocolo,nome,bu) VALUES('${caso}','SC-2026-000100','Cliente Um','consorcio'),('${casoB}','SC-2026-000101','Cliente Dois','credito');
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));

const q = async <T,>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const como = async <T,>(uid: string, sql: string, p: unknown[] = []) => {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid}'`);
  try { return (await db.query<T>(sql, p)).rows; } finally { await db.exec(`RESET ROLE; SET test.uid=''`); }
};
const alertas = async (uid: string) => (await como<{ r: any[] }>(uid, 'SELECT sala_crise_meus_alertas() r'))[0].r;
const estagio = async (uid: string) => (await alertas(uid)).map((a) => estagioCaso(a)?.estagio);
const eventos = async () => (await q<{ evento: string }>('SELECT evento FROM sala_crise_eventos WHERE caso_id=$1 ORDER BY created_at, id', [caso])).map((e) => e.evento);
const delegar = (resp: string, motivo: string | null) => como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [caso, resp, 'consorcio', motivo]);

// 1. Sem delegação não há alerta. Delegado: pendência no estágio 1 só para o responsável.
assert.deepEqual(await alertas(ana), []);
await delegar(ana, null);
assert.deepEqual(await estagio(ana), ['nao_visualizado']);
assert.deepEqual(await alertas(beto), []); assert.deepEqual(await alertas(mod), []);
const a = (await alertas(ana))[0];
assert.equal(a.protocolo, 'SC-2026-000100'); assert.equal(a.cliente, 'Cliente Um'); assert.equal(a.bu, 'consorcio'); assert.ok(a.created_at);

// 2. Outra pessoa (ou a moderação) abrir o caso não conta; o responsável abrir grava a data uma única vez, com evento na trilha.
assert.equal((await como<{ r: unknown }>(mod, 'SELECT sala_crise_marcar_visualizado($1) r', [caso]))[0].r, null);
assert.equal((await como<{ r: unknown }>(beto, 'SELECT sala_crise_marcar_visualizado($1) r', [caso]))[0].r, null);
assert.deepEqual(await estagio(ana), ['nao_visualizado']);
const v1 = (await como<{ r: Date }>(ana, 'SELECT sala_crise_marcar_visualizado($1) r', [caso]))[0].r;
const v2 = (await como<{ r: Date }>(ana, 'SELECT sala_crise_marcar_visualizado($1) r', [caso]))[0].r;
assert.equal(+v1, +v2);
assert.deepEqual(await estagio(ana), ['aberto_sem_tratativa']);
assert.equal((await eventos()).filter((e) => e === 'visualizado').length, 1);

// 3. Nota da moderação não é tratativa do responsável; a primeira interação dele leva ao estágio 3.
await como(mod, 'SELECT sc_private.interagir($1,$2,$3)', [caso, 'nota', 'Observação da moderação']);
assert.deepEqual(await estagio(ana), ['aberto_sem_tratativa']);
await como(ana, 'SELECT sc_private.interagir($1,$2,$3)', [caso, 'contato', 'Liguei para o cliente']);
await como(ana, 'SELECT sc_private.interagir($1,$2,$3)', [caso, 'acao', 'Segunda ação']);
assert.deepEqual(await estagio(ana), ['em_tratativa']);
assert.equal((await eventos()).filter((e) => e === 'tratativa_iniciada').length, 1);

// 4. Redelegado: sai do responsável anterior e recomeça no estágio 1 para o novo; a trilha anterior fica intacta e não pode ser alterada.
await delegar(beto, 'Férias da Ana');
assert.deepEqual(await alertas(ana), []);
assert.deepEqual(await estagio(beto), ['nao_visualizado']);
assert.ok((await eventos()).includes('visualizado') && (await eventos()).includes('tratativa_iniciada'));
await assert.rejects(() => q(`UPDATE sala_crise_eventos SET evento='x' WHERE caso_id=$1`, [caso]), /imutável/);
await assert.rejects(() => q(`DELETE FROM sala_crise_eventos WHERE caso_id=$1`, [caso]), /imutável/);
// Quem registra a tratativa sem ter passado pela abertura também fica com a visualização registrada.
await como(beto, 'SELECT sc_private.interagir($1,$2,$3)', [caso, 'acao', 'Assumi o caso']);
assert.deepEqual(await estagio(beto), ['em_tratativa']);
assert.equal((await eventos()).filter((e) => e === 'visualizado').length, 2);

// 5. Continua aparecendo em qualquer status em aberto e só some quando é resolvido com a solução; reaberto, volta.
await como(beto, 'SELECT sc_private.mudar_status($1,$2,$3)', [caso, 'aguardando_cliente', '{}']);
assert.deepEqual(await estagio(beto), ['em_tratativa']);
await assert.rejects(() => como(beto, 'SELECT sc_private.mudar_status($1,$2,$3)', [caso, 'resolvido', '{}']), /informe causa raiz, solução/);
assert.equal((await alertas(beto)).length, 1);
await como(beto, 'SELECT sc_private.mudar_status($1,$2,$3)', [caso, 'resolvido', JSON.stringify({ causa_raiz: 'Prazo', solucao: 'Resolvido com o cliente', satisfeito: 'sim', desfecho: 'retido' })]);
assert.deepEqual(await alertas(beto), []);
await como(mod, 'SELECT sc_private.mudar_status($1,$2,$3)', [caso, 'reaberto', '{}']);
assert.deepEqual(await estagio(beto), ['em_tratativa']);

// 6. Cada usuário só lê os próprios sinais de atualização; ninguém grava sinal pela API.
const sinais = async (uid: string) => (await como<{ n: number }>(uid, 'SELECT count(*)::int n FROM sala_crise_alerta_sinais'))[0].n;
assert.ok((await sinais(ana)) > 0); assert.ok((await sinais(beto)) > 0); assert.equal(await sinais(mod), 0);
assert.equal((await como<{ n: number }>(ana, `SELECT count(*)::int n FROM sala_crise_alerta_sinais WHERE user_id <> '${ana}'`))[0].n, 0);
await assert.rejects(() => como(ana, `INSERT INTO sala_crise_alerta_sinais(user_id,caso_id) VALUES('${beto}','${caso}')`), /permission denied/);
await assert.rejects(() => como(ana, 'SELECT sc_private.tg_alerta_sinal()'), /permission denied|trigger/);

// 7. A lista da moderação traz os marcos do estágio.
const j = (await q<{ r: any }>(`SELECT sc_private.caso_json(c, '${mod}') r FROM sala_crise_casos c WHERE id=$1`, [caso]))[0].r;
assert.ok(j.responsavel_desde && j.visualizado_pelo_responsavel_em && j.primeira_tratativa_em);
console.log('ok — alerta persistente da Sala de crise');
