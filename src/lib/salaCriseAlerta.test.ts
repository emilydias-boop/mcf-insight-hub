// Alerta persistente da Sala de crise: estágios, redelegação, trilha e isolamento por usuário.
// SQL real da migração em PostgreSQL isolado (nunca toca o banco conectado). Rode com: bun src/lib/salaCriseAlerta.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { estagioCaso } from './salaCrise';

const MIGRACAO = process.env.MIGRACAO_TESTE || new URL('../../supabase/migrations/20261209222312_c0d0da4e-0597-4c16-961c-486ca809a81b.sql', import.meta.url);
const MIGRACAO_AUTOR = process.env.MIGRACAO_AUTOR_TESTE || new URL('../../supabase/migrations/20261209224049_63b69854-1fea-4c53-b652-fab44db0ba8d.sql', import.meta.url); // aviso a quem abriu
const MIGRACAO_MOD = process.env.MIGRACAO_MOD_TESTE || new URL('../../supabase/migrations/20261210144613_341360ac-8039-4ec7-930a-c022b220c0c6.sql', import.meta.url); // aviso do menu para quem modera
const MIGRACAO_REEMB = process.env.MIGRACAO_REEMB_TESTE || new URL('../../supabase/migrations/20261210184736_1faab836-a261-416d-84e7-14af72e7ad4b.sql', import.meta.url); // integração com os reembolsos do Financeiro
const MIGRACAO_APROV = process.env.MIGRACAO_APROV_TESTE || new URL('../../supabase/migrations/20261210200340_101c39b5-7bf0-46ee-ae80-0d9f156d6c0a.sql', import.meta.url); // pedido aguarda aprovação do Financeiro
const BASE = new URL('./salaCriseAlerta.base.sql', import.meta.url); // funções que já existiam antes desta migração
const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mod = u(1), ana = u(2), beto = u(3), caso = u(100), casoB = u(101), casoC = u(102), casoD = u(103), casoE = u(104);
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
await db.exec(readFileSync(MIGRACAO_AUTOR, 'utf8'));
await db.exec(readFileSync(MIGRACAO_MOD, 'utf8'));
// Tabelas do A Receber e apoio, só com o que a integração usa.
await db.exec(`
CREATE TABLE sala_crise_anexos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), caso_id uuid, path text, nome text, tamanho bigint, created_at timestamptz DEFAULT now());
CREATE FUNCTION sc_private.uuid_seguro(t text) RETURNS uuid LANGUAGE plpgsql IMMUTABLE AS $$ BEGIN RETURN t::uuid; EXCEPTION WHEN OTHERS THEN RETURN NULL; END $$;
CREATE TABLE ar_gestores(user_id uuid);
CREATE FUNCTION public.can_manage_ar(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM ar_gestores WHERE user_id=_u) $$;
CREATE TABLE ar_titulos(id uuid PRIMARY KEY, customer_name text NOT NULL, customer_email text, customer_phone text, customer_document text, product_name text NOT NULL DEFAULT 'Produto', product_code text,
  valor_total numeric NOT NULL DEFAULT 0, payment_method text, status text NOT NULL DEFAULT 'aberto', sale_date timestamptz, duplicado_em timestamptz);
CREATE TABLE ar_parcelas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), titulo_id uuid NOT NULL, valor numeric NOT NULL, valor_pago numeric, data_pagamento date, forma_pagamento text, status text NOT NULL);
CREATE TABLE ar_reembolsos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), titulo_id uuid NOT NULL REFERENCES ar_titulos(id) ON DELETE CASCADE, valor numeric NOT NULL, motivo text, data_pedido date NOT NULL DEFAULT CURRENT_DATE,
  data_prevista_pagamento date, data_pagamento date, status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','pago','cancelado')), created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE ar_historico(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), titulo_id uuid NOT NULL, tipo text NOT NULL, descricao text, valor numeric, metadata jsonb, created_by uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE audit_logs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, action text NOT NULL, table_name text NOT NULL, record_id uuid, old_data jsonb, new_data jsonb, created_at timestamptz DEFAULT now());
ALTER TABLE ar_reembolsos ENABLE ROW LEVEL SECURITY; GRANT ALL ON ar_reembolsos TO authenticated;
CREATE POLICY ar_reembolsos_manage ON ar_reembolsos FOR ALL USING (can_manage_ar(auth.uid())) WITH CHECK (can_manage_ar(auth.uid()));
`);
await db.exec(readFileSync(MIGRACAO_REEMB, 'utf8'));
await db.exec(readFileSync(MIGRACAO_APROV, 'utf8'));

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
assert.ok((await sinais(ana)) > 0); assert.ok((await sinais(beto)) > 0);
assert.equal((await como<{ n: number }>(ana, `SELECT count(*)::int n FROM sala_crise_alerta_sinais WHERE user_id <> '${ana}'`))[0].n, 0);
await assert.rejects(() => como(ana, `INSERT INTO sala_crise_alerta_sinais(user_id,caso_id) VALUES('${beto}','${caso}')`), /permission denied/);
await assert.rejects(() => como(ana, 'SELECT sc_private.tg_alerta_sinal()'), /permission denied|trigger/);

// 7. A lista da moderação traz os marcos do estágio.
const j = (await q<{ r: any }>(`SELECT sc_private.caso_json(c, '${mod}') r FROM sala_crise_casos c WHERE id=$1`, [caso]))[0].r;
assert.ok(j.responsavel_desde && j.visualizado_pelo_responsavel_em && j.primeira_tratativa_em);

// 8. Quem abriu a reclamação: sem delegação não há aviso; delegada por outra pessoa, o aviso fica pendente só para quem abriu.
const dia = "now() - interval '1 day'";
await q(`INSERT INTO sala_crise_casos(id,protocolo,nome,bu,autor_id,created_at) VALUES('${casoC}','SC-2026-000102','Cliente Três','credito','${ana}',${dia}),('${casoD}','SC-2026-000103','Cliente Público','credito',NULL,${dia}),('${casoE}','SC-2026-000104','Cliente Cinco','solar','${mod}',${dia})`);
const avisos = async (uid: string) => (await como<{ r: any[] }>(uid, 'SELECT sala_crise_meus_avisos_abertura() r'))[0].r;
const ciente = async (uid: string, c = casoC) => (await como<{ r: Date | null }>(uid, 'SELECT sala_crise_confirmar_ciencia($1) r', [c]))[0].r;
const evC = async () => (await q<{ evento: string; para: string }>('SELECT evento, para FROM sala_crise_eventos WHERE caso_id=$1 ORDER BY created_at, id', [casoC])).filter((e) => e.evento === 'ciencia_autor');
assert.deepEqual(await avisos(ana), []);
assert.equal(await ciente(ana), null); // nada a confirmar antes da delegação
const delegarC = (c: string, resp: string, motivo: string | null) => como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [c, resp, 'credito', motivo]);
const sAna = await sinais(ana);
await delegarC(casoC, beto, null);
assert.ok((await sinais(ana)) > sAna); // tempo real avisa quem abriu
const av = (await avisos(ana))[0];
assert.equal(av.protocolo, 'SC-2026-000102'); assert.equal(av.responsavel, 'Beto'); assert.equal(av.cliente, 'Cliente Três'); assert.equal(av.redelegado, false);
assert.deepEqual(await avisos(beto), []); assert.deepEqual(await avisos(mod), []);
// Reclamação do formulário público (sem autor) e a que o próprio autor delegou não geram aviso.
await delegarC(casoD, beto, null); await delegarC(casoE, beto, null);
assert.equal((await avisos(ana)).length, 1); assert.deepEqual(await avisos(mod), []);
// Só quem abriu confirma; a ciência grava a data uma vez, com um evento na trilha, e o aviso não volta.
assert.equal(await ciente(beto), null); assert.equal(await ciente(mod), null);
assert.equal((await avisos(ana)).length, 1);
const c1 = await ciente(ana), c2 = await ciente(ana);
assert.ok(c1); assert.equal(+c1!, +c2!);
assert.deepEqual(await avisos(ana), []);
assert.deepEqual(await evC(), [{ evento: 'ciencia_autor', para: 'Beto' }]);
// Redelegação: o aviso volta com o novo responsável e pede nova ciência; a ciência anterior continua na trilha.
await delegarC(casoC, mod, 'Troca de responsável');
const av2 = (await avisos(ana))[0];
assert.equal(av2.responsavel, 'Moderadora'); assert.equal(av2.redelegado, true);
await ciente(ana);
assert.deepEqual((await evC()).map((e) => e.para), ['Beto', 'Moderadora']);
// Delegada a quem abriu: ele recebe o alerta de responsável, não o aviso de abertura.
await delegarC(casoC, ana, 'Volta para quem abriu');
assert.deepEqual(await avisos(ana), []); assert.equal((await alertas(ana)).length, 1);
await assert.rejects(() => como(ana, `UPDATE sala_crise_casos SET autor_ciente_delegacao_em=now() WHERE id='${casoC}'`), /permission denied/);
console.log('ok — alerta persistente da Sala de crise');

// 9. Aviso do menu: só quem modera recebe o número de reclamações em aberto sem responsável, e o sinal chega na criação e na delegação.
const qtd = async (uid: string) => (await como<{ r: number | null }>(uid, 'SELECT sala_crise_sem_delegacao_qtd() r'))[0].r;
const semResp = async () => (await q<{ n: number }>(`SELECT count(*)::int n FROM sala_crise_casos WHERE responsavel_id IS NULL AND status NOT IN ('resolvido','encerrado','mesclado')`))[0].n;
assert.equal(await qtd(ana), null); assert.equal(await qtd(beto), null); // sem poder de delegar: nada
const base9 = await qtd(mod); assert.equal(base9, await semResp());
const casoF = u(105), casoG = u(106);
let sMod = await sinais(mod); const sBeto9 = await sinais(beto);
await q(`INSERT INTO sala_crise_casos(id,protocolo,nome,bu) VALUES('${casoF}','SC-2026-000105','Cliente Seis','credito'),('${casoG}','SC-2026-000106','Cliente Sete','credito')`);
assert.equal(await qtd(mod), base9! + 2);
assert.equal(await sinais(mod), sMod + 2); assert.equal(await sinais(beto), sBeto9); // criada sem responsável avisa só quem modera
sMod = await sinais(mod);
await como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [casoF, beto, 'credito', null]);
assert.equal(await qtd(mod), base9! + 1); assert.ok((await sinais(mod)) > sMod); // delegada: sai da conta e avisa
sMod = await sinais(mod);
await q(`UPDATE sala_crise_casos SET status='encerrado' WHERE id=$1`, [casoG]);
assert.equal(await qtd(mod), base9); assert.ok((await sinais(mod)) > sMod); // encerrada sem delegar também sai
// O sinal não carrega dado do cliente e ninguém chama as funções internas pela API.
assert.deepEqual(Object.keys((await como<Record<string, unknown>>(mod, 'SELECT * FROM sala_crise_alerta_sinais LIMIT 1'))[0]).sort(), ['caso_id', 'created_at', 'id', 'user_id']);
await assert.rejects(() => como(ana, `SELECT sc_private.sinalizar_moderadores('${casoF}')`), /permission denied/);
console.log('aviso do menu para moderadores: ok');


// 10. Reembolso do Financeiro ligado ao caso: pedido que aguarda aprovação, aprovação com baixa, recusa, pagamento que encerra, correção que reabre e cancelamento que só registra.
const fin = u(4), casoR = u(110), casoS = u(111), tit = u(200), titOutro = u(201), titB = u(202), titC = u(203);
await q(`INSERT INTO profiles VALUES('${fin}','Financeiro',NULL)`); await q(`INSERT INTO ar_gestores VALUES('${fin}')`);
await q(`INSERT INTO sala_crise_casos(id,protocolo,nome,bu,autor_id,cpf,email) VALUES('${casoR}','SC-2026-000110','Cliente Reembolso','consorcio','${ana}','123.456.789-09','cli@x.com'),('${casoS}','SC-2026-000111','Outro Cliente','credito','${ana}',NULL,'outro@x.com')`);
await q(`INSERT INTO ar_titulos(id,customer_name,customer_email,customer_document,product_code,valor_total,payment_method,status) VALUES
  ('${tit}','Cliente Reembolso','diferente@x.com','12345678909','A001',1500,'credit_card','quitado'),('${titOutro}','Terceiro','terceiro@x.com','99999999999','A002',900,'pix','aberto'),
  ('${titB}','Cliente Reembolso','CLI@x.com',NULL,'A003',700,'pix','aberto'),('${titC}','Outro Cliente','outro@x.com',NULL,'A004',300,'pix','aberto')`);
await q(`INSERT INTO ar_parcelas(titulo_id,valor,valor_pago,data_pagamento,status) VALUES('${tit}',1000,1000,'2026-11-01','pago'),('${tit}',500,NULL,NULL,'pendente')`);
await como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [casoR, beto, 'consorcio', null]);
await como(ana, 'SELECT sala_crise_confirmar_ciencia($1)', [casoR]);
await como(beto, 'SELECT sala_crise_marcar_visualizado($1)', [casoR]);
const evR = async (c = casoR) => (await q<{ evento: string; para: string }>('SELECT evento, para FROM sala_crise_eventos WHERE caso_id=$1 ORDER BY created_at, id', [c])).filter((e) => e.evento.startsWith('reembolso_') || e.evento === 'ciencia_encerramento');
const casoDe = async (c = casoR) => (await q<any>('SELECT * FROM sala_crise_casos WHERE id=$1', [c]))[0];
const pedir = (uid: string, c: string, t: string, valor: number, prev: string | null = '2026-12-20') =>
  como<{ r: string }>(uid, 'SELECT sala_crise_reembolso_solicitar($1,$2) r', [c, JSON.stringify({ titulo_id: t, valor, motivo: 'Cliente pediu devolução', data_pedido: '2026-12-10', data_prevista_pagamento: prev })]);
// Só o responsável e a moderação veem os títulos e pedem; o responsável só escolhe título do próprio cliente (CPF ou e-mail).
await assert.rejects(() => como(ana, 'SELECT sala_crise_reembolso_titulos($1,$2)', [casoR, null]), /responsável ou a moderação/);
const tits = (await como<{ r: any[] }>(beto, 'SELECT sala_crise_reembolso_titulos($1,$2) r', [casoR, 'Terceiro']))[0].r;
assert.deepEqual(tits.map((t) => t.id).sort(), [tit, titB].sort());
assert.equal((await como<{ r: any[] }>(mod, 'SELECT sala_crise_reembolso_titulos($1,$2) r', [casoR, 'Terceiro']))[0].r.length, 3); // a moderação pode buscar
await assert.rejects(() => pedir(ana, casoR, tit, 1500), /responsável ou a moderação/);
await assert.rejects(() => pedir(beto, casoR, titOutro, 900), /não é do cliente/);
await assert.rejects(() => pedir(beto, casoR, tit, 0), /valor de reembolso válido/);
const sBetoR = await sinais(beto);
const reemb = (await pedir(beto, casoR, tit, 1500))[0].r;
// O pedido fica "Aguardando aprovação" ligado ao caso e NÃO mexe no título nem nas parcelas; só histórico do título, auditoria e evento.
const tituloDe = async (t: string) => (await q<any>('SELECT status FROM ar_titulos WHERE id=$1', [t]))[0].status;
const parcelasDe = (t: string) => q<any>('SELECT status, valor_pago::int vp FROM ar_parcelas WHERE titulo_id=$1 ORDER BY valor DESC', [t]);
const linha = (await q<any>('SELECT * FROM ar_reembolsos WHERE id=$1', [reemb]))[0];
assert.equal(linha.status, 'solicitado'); assert.equal(linha.sala_crise_caso_id, casoR); assert.equal(linha.created_by, beto);
assert.equal(await tituloDe(tit), 'quitado');
assert.deepEqual(await parcelasDe(tit), [{ status: 'pago', vp: 1000 }, { status: 'pendente', vp: null }]);
assert.equal((await q<any>(`SELECT count(*)::int n FROM ar_historico WHERE titulo_id=$1 AND tipo='reembolso_pedido_sala_crise' AND descricao LIKE 'Pedido de reembolso da Sala de crise (SC-2026-000110) — aguardando aprovação%'`, [tit]))[0].n, 1);
assert.equal((await q<any>(`SELECT count(*)::int n FROM audit_logs WHERE table_name='ar_reembolsos' AND record_id=$1 AND user_id=$2`, [reemb, beto]))[0].n, 1);
assert.deepEqual(await evR(), [{ evento: 'reembolso_solicitado', para: 'R$ 1.500,00 · forma: credit_card · previsto para 20/12/2026 · solicitado por Beto · aguardando aprovação do Financeiro' }]);
assert.ok((await sinais(beto)) > sBetoR);
// O pedido conta como reembolso ativo (um por caso); o alerta do responsável vai para o estágio 3 "Aguardando aprovação do Financeiro".
await assert.rejects(() => pedir(beto, casoR, titB, 700), /já tem um reembolso em andamento/);
await assert.rejects(() => q(`INSERT INTO ar_reembolsos(titulo_id,valor,sala_crise_caso_id) VALUES('${titB}',700,'${casoR}')`), /ar_reembolsos_sala_crise_ativo_uq/);
const alR = (await alertas(beto)).find((x) => x.id === casoR);
assert.equal(alR.reembolso_status, 'solicitado'); assert.ok(alR.reembolso_desde);
assert.equal(estagioCaso(alR)?.estagio, 'em_tratativa'); assert.equal(estagioCaso(alR)?.aguardandoAprovacao, true); assert.equal(estagioCaso(alR)?.aguardandoReembolso, undefined);
// Quem vê o caso vê o resumo; quem não é do Financeiro não lê nem altera a tabela de reembolsos.
const det = (await como<{ r: any }>(beto, 'SELECT sc_private.caso($1) r', [casoR]))[0].r;
assert.equal(det.reembolso.status, 'solicitado'); assert.equal(Number(det.reembolso.valor), 1500); assert.equal(det.reembolso.data_prevista_pagamento, '2026-12-20'); assert.equal(det.pode_reembolso, false);
assert.equal((await como<{ r: any }>(ana, 'SELECT sc_private.caso($1) r', [casoR]))[0].r.reembolso, undefined); // quem só abriu vê a versão limitada
assert.equal((await como<any>(beto, 'SELECT count(*)::int n FROM ar_reembolsos'))[0].n, 0);
await como(beto, `UPDATE ar_reembolsos SET status='pago', data_pagamento='2026-12-11' WHERE id='${reemb}'`);
assert.equal((await casoDe()).status, 'delegado');
assert.deepEqual((await como<{ r: any[] }>(fin, 'SELECT sala_crise_protocolos($1) r', [[casoR]]))[0].r.map((x) => x.protocolo), ['SC-2026-000110']);
assert.deepEqual((await como<{ r: any[] }>(ana, 'SELECT sala_crise_protocolos($1) r', [[casoR]]))[0].r, []);

// Pedido aguardando aprovação só sai desse estado por Aprovar ou Recusar, e só o Financeiro decide.
const aprovar = (uid: string, id: string, p: Record<string, unknown> = {}) => como(uid, 'SELECT sala_crise_reembolso_aprovar($1,$2)', [id, JSON.stringify(p)]);
const recusar = (uid: string, id: string, motivo: string) => como(uid, 'SELECT sala_crise_reembolso_recusar($1,$2)', [id, motivo]);
await assert.rejects(() => como(fin, `UPDATE ar_reembolsos SET status='pendente' WHERE id='${reemb}'`), /Aprovar ou Recusar/);
await assert.rejects(() => como(fin, `UPDATE ar_reembolsos SET status='pago', data_pagamento='2026-12-11' WHERE id='${reemb}'`), /Aprovar ou Recusar/);
await assert.rejects(() => aprovar(beto, reemb), /Só o Financeiro/);
await assert.rejects(() => recusar(beto, reemb, 'Fora do prazo de devolução'), /Só o Financeiro/);
await assert.rejects(() => recusar(fin, reemb, '  '), /motivo da recusa/);
// Recusado: exige motivo, o pedido vai para cancelado, o título continua intacto, o caso segue aberto e o alerta volta a pedir tratativa (estágio 2).
await recusar(fin, reemb, 'Fora do prazo de devolução');
assert.equal((await q<any>('SELECT status FROM ar_reembolsos WHERE id=$1', [reemb]))[0].status, 'cancelado');
assert.equal(await tituloDe(tit), 'quitado'); assert.deepEqual(await parcelasDe(tit), [{ status: 'pago', vp: 1000 }, { status: 'pendente', vp: null }]);
assert.equal((await casoDe()).status, 'delegado');
assert.deepEqual((await evR()).at(-1), { evento: 'reembolso_recusado', para: 'Fora do prazo de devolução · R$ 1.500,00 · recusado por Financeiro · o caso volta a pedir tratativa' });
assert.equal((await q<any>(`SELECT count(*)::int n FROM ar_historico WHERE titulo_id=$1 AND tipo='reembolso_recusado' AND descricao LIKE '%Fora do prazo de devolução'`, [tit]))[0].n, 1);
assert.equal((await q<any>(`SELECT new_data->>'motivo_recusa' m FROM audit_logs WHERE record_id=$1 AND user_id=$2`, [reemb, fin]))[0].m, 'Fora do prazo de devolução');
const alRec = (await alertas(beto)).find((x) => x.id === casoR);
assert.equal(alRec.reembolso_status, null); assert.equal(estagioCaso(alRec)?.estagio, 'aberto_sem_tratativa');
const detRec = (await como<{ r: any }>(beto, 'SELECT sc_private.caso($1) r', [casoR]))[0].r;
assert.equal(detRec.reembolso.status, 'cancelado'); assert.equal(detRec.reembolso.recusa_motivo, 'Fora do prazo de devolução'); assert.equal(detRec.pode_reembolso, true);
await assert.rejects(() => aprovar(fin, reemb), /não está aguardando aprovação/);

// Aprovado: o Financeiro ajusta valor e data, a baixa de sempre acontece só agora e o pedido vira "A pagar" ("Aguardando reembolso").
const reembA = (await pedir(beto, casoR, tit, 1500))[0].r;
assert.equal(await tituloDe(tit), 'quitado');
await assert.rejects(() => aprovar(fin, reembA, { valor: 0 }), /valor de reembolso válido/);
await aprovar(fin, reembA, { valor: 1200, data_prevista_pagamento: '2026-12-22' });
const linhaA = (await q<any>('SELECT status, valor::int v, data_prevista_pagamento::text d FROM ar_reembolsos WHERE id=$1', [reembA]))[0];
assert.deepEqual(linhaA, { status: 'pendente', v: 1200, d: '2026-12-22' });
assert.equal(await tituloDe(tit), 'reembolsado');
assert.deepEqual(await parcelasDe(tit), [{ status: 'cancelado', vp: 0 }, { status: 'cancelado', vp: null }]);
assert.equal((await q<any>(`SELECT count(*)::int n FROM ar_historico WHERE titulo_id=$1 AND tipo='reembolso_aprovado' AND valor=1200 AND descricao LIKE '%SC-2026-000110%'`, [tit]))[0].n, 1);
assert.deepEqual((await evR()).at(-1), { evento: 'reembolso_aprovado', para: 'R$ 1.200,00 · previsto para 22/12/2026 · aprovado por Financeiro' });
assert.equal((await casoDe()).status, 'delegado');
const alA = (await alertas(beto)).find((x) => x.id === casoR);
assert.equal(alA.reembolso_status, 'pendente'); assert.equal(estagioCaso(alA)?.aguardandoReembolso, true);
await assert.rejects(() => aprovar(fin, reembA), /não está aguardando aprovação/);
await assert.rejects(() => como(fin, `UPDATE ar_reembolsos SET status='solicitado' WHERE id='${reembA}'`), /não volta para/);

// Cancelado depois de aprovado: o caso não encerra, fica o evento e o alerta volta a pedir tratativa (sem tratativa registrada, estágio 2).
await como(fin, `UPDATE ar_reembolsos SET status='cancelado' WHERE id='${reembA}'`);
assert.equal((await casoDe()).status, 'delegado');
assert.equal((await evR()).at(-1)!.evento, 'reembolso_cancelado');
const alC = (await alertas(beto)).find((x) => x.id === casoR);
assert.equal(alC.reembolso_status, null); assert.equal(estagioCaso(alC)?.estagio, 'aberto_sem_tratativa');
assert.equal((await como<{ r: any }>(beto, 'SELECT sc_private.caso($1) r', [casoR]))[0].r.pode_reembolso, true);

// Novo pedido, aprovação sem ajustes e baixa no Financeiro: eventos, tratativa automática, caso encerrado, alerta some e quem abriu é avisado.
await como(beto, 'SELECT sc_private.interagir($1,$2,$3)', [casoR, 'contato', 'Falei com o cliente']);
await como(beto, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoR, 'em_tratativa', '{}']);
const reemb2 = (await pedir(beto, casoR, titB, 700, null))[0].r;
assert.match((await evR()).at(-1)!.para, /R\$ 700,00 · forma: pix · sem data prevista/);
await aprovar(fin, reemb2);
assert.equal(await tituloDe(titB), 'reembolsado'); assert.equal((await casoDe()).status, 'em_tratativa');
const sAnaR = await sinais(ana);
await como(fin, `UPDATE ar_reembolsos SET status='pago', data_pagamento='2026-12-15' WHERE id='${reemb2}'`);
let cr = await casoDe();
assert.equal(cr.status, 'encerrado'); assert.ok(cr.resolvido_em && cr.encerrado_em); assert.equal(cr.encerrado_por_reembolso_id, reemb2); assert.equal(cr.status_antes_reembolso, 'em_tratativa');
assert.equal(cr.solucao, 'Reclamação encerrada por reembolso pago em 15/12/2026 — R$ 700,00');
assert.deepEqual((await evR()).at(-1), { evento: 'reembolso_pago', para: 'R$ 700,00 · pago em 15/12/2026 · baixa por Financeiro' });
const tr = (await q<any>(`SELECT texto, autor_id FROM sala_crise_interacoes WHERE caso_id=$1 ORDER BY created_at DESC, id DESC LIMIT 1`, [casoR]))[0];
assert.equal(tr.texto, 'Reclamação encerrada por reembolso pago em 15/12/2026 — R$ 700,00'); assert.equal(tr.autor_id, fin);
assert.equal((await alertas(beto)).find((x) => x.id === casoR), undefined);
assert.ok((await sinais(ana)) > sAnaR);
const avR = (await avisos(ana)).filter((x) => x.id === casoR);
assert.equal(avR.length, 1); assert.equal(avR[0].tipo, 'encerrado_reembolso'); assert.equal(avR[0].protocolo, 'SC-2026-000110');
assert.deepEqual((await avisos(beto)).filter((x) => x.id === casoR), []);
// Só quem abriu confirma a ciência do encerramento, uma vez, com evento na trilha.
const cienteEnc = async (uid: string) => (await como<{ r: Date | null }>(uid, 'SELECT sala_crise_confirmar_ciencia_encerramento($1) r', [casoR]))[0].r;
assert.equal(await cienteEnc(beto), null);
const e1 = await cienteEnc(ana), e2 = await cienteEnc(ana); assert.ok(e1); assert.equal(+e1!, +e2!);
assert.deepEqual((await avisos(ana)).filter((x) => x.id === casoR), []);
assert.equal((await evR()).filter((e) => e.evento === 'ciencia_encerramento').length, 1);

// Pagamento corrigido (volta para "A pagar"): caso reaberto no status em que estava, alerta volta como "Aguardando reembolso".
await como(fin, `UPDATE ar_reembolsos SET status='pendente', data_pagamento=NULL WHERE id='${reemb2}'`);
cr = await casoDe();
assert.equal(cr.status, 'em_tratativa'); assert.equal(cr.resolvido_em, null); assert.equal(cr.encerrado_em, null); assert.equal(cr.encerrado_por_reembolso_id, null); assert.equal(cr.solucao, null);
assert.match((await evR()).at(-1)!.para, /^caso reaberto/); assert.equal((await evR()).at(-1)!.evento, 'reembolso_estornado');
const alV = (await alertas(beto)).find((x) => x.id === casoR);
assert.equal(estagioCaso(alV)?.estagio, 'em_tratativa'); assert.equal(estagioCaso(alV)?.aguardandoReembolso, true);
// Pago de novo encerra de novo e pede nova ciência; o histórico anterior continua intacto.
await como(fin, `UPDATE ar_reembolsos SET status='pago', data_pagamento='2026-12-18' WHERE id='${reemb2}'`);
assert.equal((await casoDe()).status, 'encerrado'); assert.equal((await avisos(ana)).filter((x) => x.id === casoR).length, 1);
assert.deepEqual((await evR()).map((e) => e.evento), ['reembolso_solicitado', 'reembolso_recusado', 'reembolso_solicitado', 'reembolso_aprovado', 'reembolso_cancelado', 'reembolso_solicitado', 'reembolso_aprovado', 'reembolso_pago', 'ciencia_encerramento', 'reembolso_estornado', 'reembolso_pago']);
await assert.rejects(() => q(`UPDATE ar_reembolsos SET sala_crise_caso_id='${casoS}' WHERE id='${reemb2}'`), /não pode ser trocado/);

// Vincular reembolso que já existia no Financeiro: só os do mesmo cliente e ainda sem caso; já pago encerra na hora.
const reemb3 = (await q<{ id: string }>(`INSERT INTO ar_reembolsos(titulo_id,valor,status,data_pagamento) VALUES('${titC}',300,'pago','2026-12-01') RETURNING id`))[0].id;
assert.deepEqual(await evR(casoS), []); // sem vínculo, nada acontece na Sala de crise
await como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [casoS, beto, 'credito', null]);
assert.deepEqual((await como<{ r: any[] }>(beto, 'SELECT sala_crise_reembolso_candidatos($1) r', [casoS]))[0].r.map((x) => x.id), [reemb3]);
assert.deepEqual((await como<{ r: any[] }>(beto, 'SELECT sala_crise_reembolso_candidatos($1) r', [casoR]))[0].r, []);
await assert.rejects(() => como(beto, 'SELECT sala_crise_reembolso_vincular($1,$2)', [casoS, reemb2]), /já está vinculado/);
await como(beto, 'SELECT sala_crise_reembolso_vincular($1,$2)', [casoS, reemb3]);
assert.deepEqual((await evR(casoS)).map((e) => e.evento).sort(), ['reembolso_pago', 'reembolso_vinculado']); // gravados no mesmo instante: a ordem entre os dois não é garantida
assert.equal((await casoDe(casoS)).status, 'encerrado');
// Caso reaberto à mão pela moderação deixa de ser "encerrado por reembolso": uma correção posterior do pagamento só registra o evento.
await como(mod, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoS, 'reaberto', '{}']);
await como(beto, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoS, 'resolvido', JSON.stringify({ causa_raiz: 'Prazo', solucao: 'Outra solução', satisfeito: 'sim', desfecho: 'retido' })]);
await como(fin, `UPDATE ar_reembolsos SET status='pendente', data_pagamento=NULL WHERE id='${reemb3}'`);
assert.equal((await casoDe(casoS)).status, 'resolvido'); assert.match((await evR(casoS)).at(-1)!.para, /^caso mantido como estava/);
await assert.rejects(() => como(ana, 'SELECT sc_private.tg_reembolso()'), /permission denied|trigger/);
console.log('reembolso ligado à Sala de crise: ok');

// ---- Indicadores gravados na resolução (tabela nova, sem alterar casos nem histórico) ----
const MIGRACAO_METRICAS = process.env.MIGRACAO_METRICAS_TESTE || new URL('../../supabase/migrations/20261216192609_2b228800-a7cc-45c7-b7a6-193d30d3ec6d.sql', import.meta.url);
const antes = await q<{ h: string }>(`SELECT md5(string_agg(c::text, '|' ORDER BY id)) h FROM sala_crise_casos c`);
const evAntes = (await q<{ n: number }>('SELECT count(*)::int n FROM sala_crise_eventos'))[0].n;
await db.exec(readFileSync(MIGRACAO_METRICAS, 'utf8'));
// A carga só preenche a tabela nova: casos e histórico ficam idênticos; um registro por caso resolvido/encerrado (inclusive o encerrado por reembolso).
assert.deepEqual(await q(`SELECT md5(string_agg(c::text, '|' ORDER BY id)) h FROM sala_crise_casos c`), antes);
assert.equal((await q<{ n: number }>('SELECT count(*)::int n FROM sala_crise_eventos'))[0].n, evAntes);
const resolvidos = (await q<{ n: number }>(`SELECT count(*)::int n FROM sala_crise_casos WHERE resolvido_em IS NOT NULL AND status IN ('resolvido','encerrado')`))[0].n;
assert.ok(resolvidos >= 2);
assert.equal((await q<{ n: number }>(`SELECT count(*)::int n FROM sala_crise_metricas WHERE origem='backfill'`))[0].n, resolvidos);
assert.equal((await q<{ n: number }>(`SELECT count(*)::int n FROM sala_crise_metricas m JOIN sala_crise_casos c ON c.id=m.caso_id WHERE c.id='${casoR}' AND m.resolvido_em=c.resolvido_em`))[0].n, 1);

const casoM = u(300), casoN = u(301);
await q(`INSERT INTO sala_crise_casos(id,protocolo,nome,bu,created_at,prazo_delegacao,prazo_solucao) VALUES
  ('${casoM}','SC-2026-000300','Cliente Métrica','credito',now()-interval '10 hours',now()+interval '14 hours',now()+interval '62 hours'),
  ('${casoN}','SC-2026-000301','Cliente Atrasado','credito',now()-interval '80 hours',now()-interval '56 hours',now()-interval '8 hours')`);
const met = async (uid: string, c = casoM) => (await como<{ r: any }>(uid, 'SELECT sala_crise_caso_metricas($1) r', [c]))[0].r;
const gravado = async (c = casoM) => (await q<any>('SELECT * FROM sala_crise_metricas WHERE caso_id=$1', [c]))[0];
const fim = JSON.stringify({ causa_raiz: 'Prazo', solucao: 'Resolvido com o cliente', satisfeito: 'sim', desfecho: 'retido' });
await como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [casoM, ana, 'credito', null]);
await como(ana, 'SELECT sc_private.interagir($1,$2,$3)', [casoM, 'contato', 'Liguei para o cliente']);
await q(`UPDATE sala_crise_casos SET sla_pausado_segundos=3600 WHERE id='${casoM}'`); // 1h aguardando o cliente
// Prévia antes de gravar: delegado em 10h (dentro das 24h), solução 10h - 1h de pausa = 9h (dentro das 72h); quem não vê o caso não lê.
let pm = await met(ana);
assert.equal(pm.previa, true); assert.equal(pm.min_delegacao, 600); assert.equal(pm.dentro_sla_delegacao, true);
assert.equal(pm.min_solucao, 540); assert.equal(pm.min_pausado, 60); assert.equal(pm.dentro_sla_solucao, true);
assert.equal(pm.min_primeira_tratativa, 0); assert.equal(pm.interacoes, 1); assert.equal(pm.reaberturas, 0);
await assert.rejects(() => met(beto), /sem_permissao/);
assert.equal(await gravado(), undefined); // nada gravado antes de resolver
// Resolver grava os valores; o caso passa a devolver o gravado.
await como(ana, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoM, 'resolvido', fim]);
let g = await gravado();
assert.equal(g.origem, 'resolucao'); assert.equal(g.min_delegacao, 600); assert.equal(g.min_solucao, 540); assert.equal(g.dentro_sla_delegacao, true); assert.equal(g.dentro_sla_solucao, true);
assert.equal(g.reaberturas, 0); assert.equal(g.interacoes, 1); assert.equal(g.sla_solucao_horas, 72);
pm = await met(ana); assert.equal(pm.previa, false); assert.equal(pm.min_solucao, 540);
// Reaberto pela moderação volta a ser prévia e conta a reabertura; resolvido de novo regrava com a reabertura.
await como(mod, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoM, 'reaberto', '{}']);
pm = await met(ana); assert.equal(pm.previa, true); assert.equal(pm.reaberturas, 1);
await como(ana, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoM, 'resolvido', fim]);
g = await gravado(); assert.equal(g.reaberturas, 1); assert.equal(g.origem, 'resolucao');
// Fora do prazo: delegado com 80h (SLA 24h) e resolvido com 80h (SLA 72h).
await como(mod, 'SELECT sc_private.delegar($1,$2,$3,$4)', [casoN, ana, 'credito', null]);
await como(ana, 'SELECT sc_private.mudar_status($1,$2,$3)', [casoN, 'resolvido', fim]);
g = await gravado(casoN);
assert.equal(g.min_delegacao, 4800); assert.equal(g.dentro_sla_delegacao, false); assert.equal(g.min_solucao, 4800); assert.equal(g.dentro_sla_solucao, false); assert.equal(g.min_primeira_tratativa, null);
// A tabela não é lida nem escrita direto pela API; o cálculo interno e o gatilho também não.
await assert.rejects(() => como(ana, 'SELECT * FROM sala_crise_metricas'), /permission denied/);
await assert.rejects(() => como(ana, `SELECT sc_private.metricas_calcular(c) FROM sala_crise_casos c`), /permission denied/);
// Aba Indicadores: só moderação/gestão; traz os casos do período com os indicadores e o que está em aberto hoje.
await assert.rejects(() => como(ana, `SELECT sala_crise_indicadores_casos(CURRENT_DATE-30, CURRENT_DATE+1)`), /Sem permissão/);
const ind = (await como<{ r: any }>(mod, `SELECT sala_crise_indicadores_casos(CURRENT_DATE-30, CURRENT_DATE+1) r`))[0].r;
const iM = ind.casos.find((x: any) => x.id === casoM), iN = ind.casos.find((x: any) => x.id === casoN);
assert.equal(iM.metricas.dentro_sla_solucao, true); assert.equal(iM.reaberturas, 1); assert.equal(iM.responsavel, 'Ana'); assert.equal(iM.desfecho, 'retido');
assert.equal(iN.metricas.dentro_sla_solucao, false);
assert.ok(ind.backlog.every((x: any) => !['resolvido', 'encerrado', 'mesclado'].includes(x.status) && x.metricas === null));
assert.ok(!ind.casos.some((x: any) => x.status === 'mesclado'));
console.log('indicadores gravados na resolução: ok');

// ---- Avisos de andamento e de conclusão a quem abriu a reclamação ----
const MIGRACAO_AVISOS = process.env.MIGRACAO_AVISOS_TESTE || new URL('../../supabase/migrations/20261223144914_c3538cbf-3792-4cca-9699-38317d40cf83.sql', import.meta.url);
await db.exec(readFileSync(MIGRACAO_AVISOS, 'utf8'));
const novos = async (uid: string, c?: string) => (await avisos(uid)).filter((x) => ['andamento', 'conclusao'].includes(x.tipo) && (!c || x.id === c));
const evCaso = async (c: string, ev: string) => (await q<{ para: string }>('SELECT para FROM sala_crise_eventos WHERE caso_id=$1 AND evento=$2 ORDER BY created_at, id', [c, ev])).map((e) => e.para);
const cienteAnd = async (uid: string, c: string, ate: string | null) => (await como<{ r: Date | null }>(uid, 'SELECT sala_crise_confirmar_ciencia_andamento($1,$2) r', [c, ate]))[0].r;
const cienteConc = async (uid: string, c: string) => (await como<{ r: Date | null }>(uid, 'SELECT sala_crise_confirmar_ciencia_conclusao($1) r', [c]))[0].r;
const tratar = (uid: string, c: string, tipo: string, texto: string) => como(uid, 'SELECT sc_private.interagir($1,$2,$3)', [c, tipo, texto]);
const status = (uid: string, c: string, st: string, p = '{}') => como(uid, 'SELECT sc_private.mudar_status($1,$2,$3)', [c, st, p]);
// O que já existia antes desta etapa não vira aviso (nem os casos já resolvidos, nem as tratativas antigas).
assert.deepEqual(await novos(ana), []); assert.deepEqual(await novos(beto), []); assert.deepEqual(await novos(mod), []);
const casoP = u(400), casoQ = u(401), casoT = u(402), casoU = u(403), casoW = u(404);
await q(`INSERT INTO sala_crise_casos(id,protocolo,nome,bu,autor_id) VALUES('${casoP}','SC-2026-000400','Cliente Andamento','credito','${ana}'),('${casoQ}','SC-2026-000401','Cliente do Link','credito',NULL),
  ('${casoT}','SC-2026-000402','Cliente do Beto','credito','${beto}'),('${casoU}','SC-2026-000403','Cliente Dois Avisos','credito','${ana}'),('${casoW}','SC-2026-000404','Cliente Mesclado','credito','${ana}')`);
for (const c of [casoP, casoQ, casoT, casoU, casoW]) await delegarC(c, beto, null);
for (const c of [casoP, casoU, casoW]) await ciente(ana, c);

// Andamento: nota da moderação não avisa; tratativa do responsável avisa só quem abriu, com quem registrou, tipo e texto, e chega pelo sinal.
await tratar(mod, casoP, 'nota', 'Nota interna da moderação');
assert.deepEqual(await novos(ana, casoP), []);
const sAnaAv = await sinais(ana);
await tratar(beto, casoP, 'contato', 'Liguei para o cliente');
assert.ok((await sinais(ana)) > sAnaAv);
let nv = await novos(ana, casoP);
assert.equal(nv.length, 1); assert.equal(nv[0].tipo, 'andamento'); assert.equal(nv[0].protocolo, 'SC-2026-000400'); assert.equal(nv[0].pode_ver, false);
assert.equal(nv[0].itens.length, 1); assert.ok(nv[0].itens[0].quando);
assert.deepEqual({ por: nv[0].itens[0].por, tipo: nv[0].itens[0].tipo, texto: nv[0].itens[0].texto }, { por: 'Beto', tipo: 'contato', texto: 'Liguei para o cliente' });
assert.deepEqual(await novos(beto, casoP), []); assert.deepEqual(await novos(mod, casoP), []);
// Várias tratativas e mudança de status sem ciência: um aviso só por caso, do mais recente para o mais antigo, sem a nota da moderação.
await tratar(beto, casoP, 'acao', 'Enviei o boleto corrigido');
await status(beto, casoP, 'aguardando_cliente');
await tratar(mod, casoP, 'nota', 'Outra nota interna');
nv = await novos(ana, casoP);
assert.equal(nv.length, 1);
assert.deepEqual(nv[0].itens.map((i: any) => i.tipo), ['status', 'acao', 'contato']);
assert.deepEqual({ de: nv[0].itens[0].de, para: nv[0].itens[0].para }, { de: 'delegado', para: 'aguardando_cliente' });
assert.ok(!JSON.stringify(nv[0].itens).includes('interna'));
// Só quem abriu confirma. A ciência cobre o que foi mostrado: o que chegou depois continua pendente; confirmado, o aviso não volta.
assert.equal(await cienteAnd(beto, casoP, null), null); assert.equal(await cienteAnd(mod, casoP, null), null);
const visto = nv[0].itens[0].quando;
await tratar(beto, casoP, 'contato', 'Cliente respondeu');
assert.ok(await cienteAnd(ana, casoP, visto));
nv = await novos(ana, casoP);
assert.equal(nv.length, 1); assert.deepEqual(nv[0].itens.map((i: any) => i.texto), ['Cliente respondeu']);
assert.ok(await cienteAnd(ana, casoP, nv[0].itens[0].quando));
assert.deepEqual(await novos(ana, casoP), []);
assert.equal(await cienteAnd(ana, casoP, null) !== null, true); assert.deepEqual(await novos(ana, casoP), []); // repetir não cria nada
assert.deepEqual(await evCaso(casoP, 'ciencia_andamento'), ['3 andamentos', '1 andamento']);
await assert.rejects(() => q(`UPDATE sala_crise_eventos SET para='x' WHERE caso_id=$1 AND evento='ciencia_andamento'`, [casoP]), /imutável/);

// Quem abriu e também trata o caso não recebe aviso do que ele mesmo registrou ou finalizou.
const fimAv = JSON.stringify({ causa_raiz: 'Prazo', causa_raiz_detalhe: 'Boleto vencido', solucao: 'Boleto reemitido e pago', satisfeito: 'sim', desfecho: 'retido' });
await tratar(beto, casoT, 'contato', 'Tratativa do próprio autor'); await status(beto, casoT, 'em_tratativa'); await status(beto, casoT, 'resolvido', fimAv);
assert.deepEqual(await novos(beto, casoT), []);
await status(mod, casoE, 'em_tratativa'); await status(mod, casoE, 'resolvido', fimAv); // caso que a moderadora abriu e ela mesma finaliza
assert.deepEqual(await novos(mod, casoE), []);
// Formulário público (sem autor logado): nada é marcado, ninguém é avisado.
const sTodos = (await q<{ n: number }>(`SELECT count(*)::int n FROM sala_crise_alerta_sinais WHERE user_id NOT IN ('${beto}','${mod}')`))[0].n;
await tratar(beto, casoQ, 'contato', 'Tratativa no caso do link'); await status(beto, casoQ, 'resolvido', fimAv); await status(mod, casoQ, 'encerrado');
assert.deepEqual((await q<any>('SELECT aviso_andamento_desde a, aviso_conclusao_desde b FROM sala_crise_casos WHERE id=$1', [casoQ]))[0], { a: null, b: null });
assert.equal((await q<{ n: number }>(`SELECT count(*)::int n FROM sala_crise_alerta_sinais WHERE user_id NOT IN ('${beto}','${mod}')`))[0].n, sTodos);
for (const uid of [ana, beto, mod]) assert.deepEqual(await novos(uid, casoQ), []);

// Conclusão: resolvido avisa quem abriu com os dados do resumo e o tempo até a solução.
await status(beto, casoP, 'resolvido', fimAv);
nv = await novos(ana, casoP);
assert.equal(nv.length, 1); assert.equal(nv[0].tipo, 'conclusao'); assert.equal(nv[0].status, 'resolvido'); assert.equal(nv[0].responsavel, 'Beto');
assert.deepEqual({ a: nv[0].causa_raiz, b: nv[0].causa_raiz_detalhe, c: nv[0].solucao, d: nv[0].satisfeito, e: nv[0].desfecho }, { a: 'Prazo', b: 'Boleto vencido', c: 'Boleto reemitido e pago', d: 'sim', e: 'retido' });
assert.equal(typeof nv[0].min_solucao, 'number'); assert.ok(nv[0].concluido_em); assert.deepEqual(nv[0].itens, []);
assert.deepEqual(await novos(beto, casoP), []);
// Encerrado antes da ciência do "Resolvido": continua um aviso só, agora como Encerrado.
await status(mod, casoP, 'encerrado');
nv = await novos(ana, casoP);
assert.equal(nv.length, 1); assert.equal(nv[0].tipo, 'conclusao'); assert.equal(nv[0].status, 'encerrado');
assert.equal(await cienteConc(beto, casoP), null); assert.equal(await cienteConc(mod, casoP), null);
const k1 = await cienteConc(ana, casoP), k2 = await cienteConc(ana, casoP);
assert.ok(k1); assert.equal(+k1!, +k2!);
assert.deepEqual(await novos(ana, casoP), []);
assert.deepEqual(await evCaso(casoP, 'ciencia_conclusao'), ['Encerrado']);
// Reaberto depois de concluído: avisa como andamento; resolvido de novo pede nova ciência.
await status(mod, casoP, 'reaberto');
nv = await novos(ana, casoP);
assert.equal(nv.length, 1); assert.equal(nv[0].tipo, 'andamento');
assert.deepEqual(nv[0].itens.map((i: any) => [i.tipo, i.de, i.para, i.por]), [['status', 'encerrado', 'reaberto', 'Moderadora']]);
await status(beto, casoP, 'resolvido', fimAv);
nv = await novos(ana, casoP);
assert.equal(nv.length, 1); assert.equal(nv[0].tipo, 'conclusao'); assert.equal(nv[0].itens.length, 1); // a reabertura não lida vai junto, sem segundo aviso
await cienteConc(ana, casoP);
assert.deepEqual(await novos(ana, casoP), []);
assert.deepEqual(await evCaso(casoP, 'ciencia_conclusao'), ['Encerrado', 'Resolvido']);

// Resolvido com ciência e encerrado depois: o encerramento avisa de novo. Tratativa não lida entra no aviso de conclusão e sai com a mesma ciência.
await tratar(beto, casoU, 'acao', 'Ajuste feito'); await status(beto, casoU, 'resolvido', fimAv);
nv = await novos(ana, casoU);
assert.equal(nv.length, 1); assert.equal(nv[0].tipo, 'conclusao'); assert.deepEqual(nv[0].itens.map((i: any) => i.texto), ['Ajuste feito']);
await cienteConc(ana, casoU);
assert.deepEqual(await novos(ana, casoU), []);
await status(mod, casoU, 'encerrado');
nv = await novos(ana, casoU);
assert.equal(nv.length, 1); assert.equal(nv[0].status, 'encerrado'); assert.deepEqual(nv[0].itens, []);
await cienteConc(ana, casoU);
assert.deepEqual(await evCaso(casoU, 'ciencia_conclusao'), ['Resolvido', 'Encerrado']);

// Caso mesclado não gera aviso (o que estava pendente some).
await tratar(beto, casoW, 'contato', 'Antes de mesclar');
assert.equal((await novos(ana, casoW)).length, 1);
await q(`UPDATE sala_crise_casos SET status='mesclado', mesclado_em_id='${casoP}' WHERE id='${casoW}'`);
assert.deepEqual(await novos(ana, casoW), []);
assert.equal(await cienteAnd(ana, casoW, null), null);

// Encerramento por reembolso pago continua com o aviso próprio, sem um segundo aviso de conclusão; delegação também não muda.
const avReemb = (await avisos(ana)).filter((x) => x.id === casoR);
assert.deepEqual(avReemb.map((x) => x.tipo), ['encerrado_reembolso']);
// Ninguém grava a ciência direto nem chama as rotinas internas pela API.
await assert.rejects(() => como(ana, `UPDATE sala_crise_casos SET autor_ciente_conclusao_em=now(), aviso_andamento_desde=NULL WHERE id='${casoP}'`), /permission denied/);
await assert.rejects(() => como(ana, `SELECT sc_private.aviso_andamento_itens(c) FROM sala_crise_casos c`), /permission denied/);
await assert.rejects(() => como(ana, 'SELECT sc_private.tg_aviso_autor_sinal()'), /permission denied|trigger/);
console.log('avisos de andamento e conclusão a quem abriu: ok');
