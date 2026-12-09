// Carteira por cliente: atribuição propaga para todas as cotas do cliente e o banco recusa dividir o cliente.
// SQL real da migração em PostgreSQL isolado: nunca toca o banco conectado. Rode com: bun src/lib/consorcioCobrancaClienteUnico.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { chaveClienteCarteira, cotasPorCliente, textoCotasCliente, textoConfirmarAtribuicao, type CotaCarteira } from './consorcioCobrancaCarteira';

const MIGRACAO = process.env.MIGRACAO_TESTE || new URL('../../supabase/migrations/20261209175448_845122f2-702b-4450-9f00-ad19adb633c8.sql', import.meta.url);
const db = new PGlite();
const admin = '00000000-0000-0000-0000-0000000000a1', gestor = '00000000-0000-0000-0000-0000000000a2';
const rodrigo = '00000000-0000-0000-0000-000000000001', ithaline = '00000000-0000-0000-0000-000000000002', antony = '00000000-0000-0000-0000-000000000003';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE papeis(user_id uuid, role text);
INSERT INTO papeis VALUES('${admin}','admin'),('${gestor}','manager'),('${rodrigo}','cobranca_consorcio'),('${ithaline}','cobranca_consorcio'),('${antony}','cobranca_consorcio');
CREATE FUNCTION has_role(_u uuid, _r text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM papeis WHERE user_id=_u AND role=_r) $$;
CREATE TABLE profiles(id uuid PRIMARY KEY, full_name text);
INSERT INTO profiles VALUES('${rodrigo}','Rodrigo dos Santos'),('${ithaline}','Ithaline Clara'),('${antony}','Antony Nicolas');
CREATE TABLE consortium_cards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome_completo text, razao_social text, tipo_pessoa text, cpf text, cnpj text, status text);
CREATE TABLE consorcio_cobranca_responsavel(card_id uuid PRIMARY KEY REFERENCES consortium_cards(id), responsavel_id uuid NOT NULL, atribuido_por uuid, atribuido_em timestamptz NOT NULL DEFAULT now());
-- Mesmas regras de escrita do banco real: só admin/gestor grava direto, e o gatilho antigo carimba autor e data.
GRANT SELECT, INSERT, UPDATE ON consorcio_cobranca_responsavel TO authenticated;
ALTER TABLE consorcio_cobranca_responsavel ENABLE ROW LEVEL SECURITY;
CREATE POLICY ler ON consorcio_cobranca_responsavel FOR SELECT TO authenticated USING (true);
CREATE POLICY criar ON consorcio_cobranca_responsavel FOR INSERT TO authenticated WITH CHECK ((has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager')) AND atribuido_por=auth.uid());
CREATE POLICY editar ON consorcio_cobranca_responsavel FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager')) WITH CHECK ((has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager')) AND atribuido_por=auth.uid());
CREATE FUNCTION consorcio_cobranca_validar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN
  IF NOT has_role(NEW.responsavel_id,'cobranca_consorcio') THEN RAISE EXCEPTION 'Selecione um cobrador Consórcio'; END IF;
  NEW.atribuido_por:=auth.uid(); NEW.atribuido_em:=now(); RETURN NEW; END $$;
CREATE TRIGGER cobranca_responsavel_validar BEFORE INSERT OR UPDATE ON consorcio_cobranca_responsavel FOR EACH ROW EXECUTE FUNCTION consorcio_cobranca_validar();
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));
// Reforço: a gravação direta entra na mesma fila da atribuição por cliente.
await db.exec(readFileSync(new URL('../../supabase/migrations/20261209180043_8064334a-44ab-44b4-a522-972bc5cd31a4.sql', import.meta.url), 'utf8'));

const cota = async (nome: string | null, doc: string | null, status = 'ativo', pj = false) => (await db.query<{ id: string }>(
  `INSERT INTO consortium_cards(nome_completo,razao_social,tipo_pessoa,cpf,cnpj,status) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
  [pj ? 'Sócio' : nome, pj ? nome : null, pj ? 'pj' : 'pf', pj ? null : doc, pj ? doc : null, status])).rows[0].id;
const como = async <T,>(uid: string, sql: string, p: unknown[] = []) => {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid}'`);
  try { return (await db.query<T>(sql, p)).rows; } finally { await db.exec('RESET ROLE'); }
};
const resp = async (id: string) => (await db.query<{ responsavel_id: string; atribuido_por: string }>('SELECT responsavel_id, atribuido_por FROM consorcio_cobranca_responsavel WHERE card_id=$1', [id])).rows[0];
const atribuir = (uid: string, id: string, cobrador: string) => como<{ n: number }>(uid, 'SELECT consorcio_cobranca_atribuir_cliente($1,$2) n', [id, cobrador]);
const direto = (uid: string, id: string, cobrador: string) => como(uid, `INSERT INTO consorcio_cobranca_responsavel(card_id,responsavel_id,atribuido_por) VALUES($1,$2,$3) ON CONFLICT (card_id) DO UPDATE SET responsavel_id=EXCLUDED.responsavel_id, atribuido_por=EXCLUDED.atribuido_por`, [id, cobrador, uid]);

// Ana: 3 cotas no universo (CPF com e sem pontuação), 1 cancelada. Outro cliente com CPF diferente.
const ana1 = await cota('Ana Lima', '111.222.333-44'), ana2 = await cota('ANA LIMA', '11122233344', 'contemplado'), ana3 = await cota('Ana L.', '11122233344', 'descontemplado');
const anaCancelada = await cota('Ana Lima', '11122233344', 'cancelado');
const bia = await cota('Bia Souza', '99988877766');

// 1. Atribuição propaga para todas as cotas do cliente (e só dele); a cancelada fica de fora.
assert.equal((await como<{ n: number }>(admin, 'SELECT consorcio_cobranca_cliente_cotas($1) n', [ana1]))[0].n, 3);
assert.equal((await atribuir(admin, ana1, rodrigo))[0].n, 3);
for (const id of [ana1, ana2, ana3]) assert.deepEqual(await resp(id), { responsavel_id: rodrigo, atribuido_por: admin });
assert.equal(await resp(anaCancelada), undefined, 'cota cancelada não entra na carteira do cliente');
assert.equal(await resp(bia), undefined, 'outro cliente não é tocado');
// Trocar o cobrador pela função move todas de uma vez, sem ser barrada pelo gatilho; gestor também pode.
assert.equal((await atribuir(gestor, ana2, ithaline))[0].n, 3);
for (const id of [ana1, ana2, ana3]) assert.deepEqual(await resp(id), { responsavel_id: ithaline, atribuido_por: gestor });
// Pela cota cancelada: ela e as do universo vão juntas.
assert.equal((await atribuir(admin, anaCancelada, rodrigo))[0].n, 4);
assert.equal((await resp(anaCancelada)).responsavel_id, rodrigo);
assert.equal((await resp(ana3)).responsavel_id, rodrigo);

// 2. Cliente sem documento: agrupa por nome sem acento, minúsculas e espaços das pontas; PJ usa a razão social.
const jose1 = await cota('José da Conceição', null), jose2 = await cota('  JOSE DA CONCEICAO ', ''), outroNome = await cota('Jose da Conceicao Filho', null);
assert.equal((await atribuir(admin, jose1, antony))[0].n, 2);
assert.equal((await resp(jose2)).responsavel_id, antony);
assert.equal(await resp(outroNome), undefined);
const pj1 = await cota('Capital Patrimonial', null, 'ativo', true), pj2 = await cota('CAPITAL PATRIMONIAL', '', 'ativo', true);
assert.equal((await atribuir(admin, pj1, antony))[0].n, 2);
assert.equal((await resp(pj2)).responsavel_id, antony);
// Mesmo nome com documento não se mistura com o cadastro sem documento.
const joseDoc = await cota('José da Conceição', '55544433322');
assert.equal((await atribuir(admin, joseDoc, rodrigo))[0].n, 1);
assert.equal((await resp(jose1)).responsavel_id, antony);
// Cotas "Sem nome" e sem documento são clientes separados, uma por cota.
const sem1 = await cota(null, null), sem2 = await cota('', null);
assert.equal((await atribuir(admin, sem1, rodrigo))[0].n, 1);
assert.equal(await resp(sem2), undefined);

// 3. Gatilho recusa dividir o cliente em gravação direta (inserção e alteração); o mesmo cobrador passa.
const ana4 = await cota('Ana Lima', '11122233344');
await assert.rejects(direto(admin, ana4, ithaline), /Cliente já está na carteira de Rodrigo dos Santos\. Atribua pelo cliente\./);
assert.equal(await resp(ana4), undefined);
await assert.rejects(direto(admin, ana1, ithaline), /Cliente já está na carteira de Rodrigo dos Santos\. Atribua pelo cliente\./);
assert.equal((await resp(ana1)).responsavel_id, rodrigo);
await direto(admin, ana4, rodrigo);
assert.equal((await resp(ana4)).responsavel_id, rodrigo);
// Cliente de uma cota só e cota fora do universo continuam podendo ser gravados direto.
await direto(admin, bia, ithaline); await direto(admin, bia, antony);
assert.equal((await resp(bia)).responsavel_id, antony);
const anaCancelada2 = await cota('Ana Lima', '11122233344', 'cancelado');
await direto(admin, anaCancelada2, ithaline);
// A cancelada com outro cobrador não trava nem divide a carteira do cliente.
assert.equal((await atribuir(admin, ana1, ithaline))[0].n, 4);
// Nem a função deixa escolher quem não é cobrador.
await assert.rejects(atribuir(admin, ana1, admin), /Selecione um cobrador Consórcio/);

// 4. Cobrador (sem admin/manager) e visitante não atribuem, nem pela função nem direto; nada muda.
await assert.rejects(atribuir(rodrigo, ana1, rodrigo), /Acesso negado/);
await assert.rejects(como(rodrigo, 'SELECT consorcio_cobranca_cliente_cotas($1)', [ana1]), /Acesso negado/);
await assert.rejects(direto(rodrigo, bia, rodrigo), /row-level security/);
await db.exec(`SET ROLE authenticated; SET test.uid=''`);
await assert.rejects(db.query('SELECT consorcio_cobranca_atribuir_cliente($1,$2)', [ana1, rodrigo]), /Acesso negado/);
await assert.rejects(db.query(`SELECT set_config('x','1',false), consorcio_cobranca_private.cotas_do_cliente($1)`, [ana1]), /permission denied/);
await db.exec('RESET ROLE');
assert.equal((await resp(ana1)).responsavel_id, ithaline);
assert.equal((await db.query<{ n: number }>(`SELECT count(*)::int n FROM (SELECT consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj) k FROM consortium_cards c JOIN consorcio_cobranca_responsavel r ON r.card_id=c.id WHERE c.status IN ('ativo','contemplado','descontemplado') GROUP BY 1 HAVING count(DISTINCT r.responsavel_id)>1) s`)).rows[0].n, 0, 'nenhum cliente dividido');

// Tela: mesma chave do banco e textos do card e da confirmação.
const c = (id: string, cliente: string, documento: string | null) => ({ card_id: id, cliente, documento } as CotaCarteira);
const lista = [c('1', 'Ana Lima', '111.222.333-44'), c('2', 'ANA', '11122233344'), c('3', 'José da Conceição', null), c('4', ' JOSE DA CONCEICAO ', ''), c('5', 'Sem nome', null), c('6', 'Sem nome', null), c('7', 'Bia', '999')];
const n = cotasPorCliente(lista);
assert.deepEqual(lista.map(x => n.get(chaveClienteCarteira(x))), [2, 2, 2, 2, 1, 1, 1]);
assert.equal(textoCotasCliente(1), null);
assert.equal(textoCotasCliente(5), 'cliente com 5 cotas');
assert.equal(textoConfirmarAtribuicao(5, 'Rodrigo'), 'Este cliente tem 5 cotas. Todas passarão para Rodrigo.');
assert.equal(textoConfirmarAtribuicao(1, 'Rodrigo'), 'Este cliente tem 1 cota. Ela passará para Rodrigo.');
// 5. Brechas vindas do cadastro da cota (consortium_cards): cota nova, cota reativada e documento/nome corrigido.
await db.exec(readFileSync(process.env.MIGRACAO_ALINHAR || new URL('../../supabase/migrations/20261209192753_fcc71a49-fc24-49b6-a052-17878a47a2d3.sql', import.meta.url), 'utf8'));
await db.exec('ALTER TABLE consorcio_cobranca_responsavel ALTER COLUMN atribuido_por SET NOT NULL'); // como no banco real
const comUid = async <T,>(uid: string, f: () => Promise<T>) => { await db.exec(`SET test.uid='${uid}'`); try { return await f(); } finally { await db.exec(`SET test.uid=''`); } };
const divididos = async () => (await db.query<{ n: number }>(`SELECT count(*)::int n FROM (SELECT consorcio_cobranca_private.cliente_chave(c.id,c.tipo_pessoa,c.razao_social,c.nome_completo,c.cpf,c.cnpj) k FROM consortium_cards c JOIN consorcio_cobranca_responsavel r ON r.card_id=c.id WHERE c.status IN ('ativo','contemplado','descontemplado') GROUP BY 1 HAVING count(DISTINCT r.responsavel_id)>1) s`)).rows[0].n;
const flag = async () => (await db.query<{ v: string | null }>(`SELECT current_setting('consorcio_cobranca.atribuicao_cliente', true) v`)).rows[0].v || '';
// a) Cota nova de cliente que já tem cobrador nasce com ele; o autor é quem criou a cota.
const ana5 = await comUid(gestor, () => cota('Ana Lima', '111.222.333-44'));
assert.deepEqual(await resp(ana5), { responsavel_id: ithaline, atribuido_por: gestor });
// Sem usuário logado (integração): vale o autor da atribuição mais recente do cliente (a de cima).
const ana6 = await cota('Ana Lima', '11122233344');
assert.deepEqual(await resp(ana6), { responsavel_id: ithaline, atribuido_por: gestor });
// Cliente novo e cota que nasce cancelada ficam sem responsável.
const caio1 = await cota('Caio Reis', '12312312312'), anaCancelada3 = await cota('Ana Lima', '11122233344', 'cancelado');
assert.equal(await resp(caio1), undefined); assert.equal(await resp(anaCancelada3), undefined);
// a) Cota cancelada com outro cobrador volta ao universo: passa para o cobrador do cliente.
assert.equal((await resp(anaCancelada)).responsavel_id, rodrigo);
await comUid(admin, () => db.query(`UPDATE consortium_cards SET status='ativo' WHERE id=$1`, [anaCancelada]));
assert.deepEqual(await resp(anaCancelada), { responsavel_id: ithaline, atribuido_por: admin });
// a) CPF corrigido para o de um cliente que está com outro cobrador: o cobrador do cliente vence.
assert.equal((await resp(bia)).responsavel_id, antony);
await comUid(admin, () => db.query(`UPDATE consortium_cards SET cpf='111.222.333-44' WHERE id=$1`, [bia]));
assert.equal((await resp(bia)).responsavel_id, ithaline);
// Nome corrigido em cadastro sem documento: entra no cliente de mesmo nome.
await db.query(`UPDATE consortium_cards SET nome_completo='José da Conceição' WHERE id=$1`, [outroNome]);
assert.equal((await resp(outroNome)).responsavel_id, antony);
// b) Cliente sem cobrador: o cobrador da cota reativada vai para as outras cotas sem responsável.
const caio2 = await cota('Caio Reis', '12312312312', 'cancelado');
await direto(admin, caio2, rodrigo);
assert.equal(await resp(caio1), undefined);
await comUid(gestor, () => db.query(`UPDATE consortium_cards SET status='contemplado' WHERE id=$1`, [caio2]));
assert.deepEqual(await resp(caio1), { responsavel_id: rodrigo, atribuido_por: gestor });
assert.equal((await resp(caio2)).responsavel_id, rodrigo);
// Sem mudança de fato, saída do universo e campo fora da lista não mexem em nada.
await db.query(`UPDATE consortium_cards SET cpf=cpf, status=status WHERE id=$1`, [caio1]);
await db.query(`UPDATE consortium_cards SET status='cancelado' WHERE id=$1`, [ana6]);
assert.equal((await resp(ana6)).responsavel_id, ithaline);
assert.equal(await divididos(), 0, 'nenhum cliente dividido depois dos ajustes');
// Erro no ajuste nunca impede a cota de gravar: cobrador do cliente perdeu o papel.
const fabi1 = await cota('Fabi Nunes', '32132132132');
await atribuir(admin, fabi1, antony);
await db.exec(`DELETE FROM papeis WHERE user_id='${antony}'`);
const fabi2 = await cota('Fabi Nunes', '32132132132');
assert.ok(fabi2); assert.equal(await resp(fabi2), undefined);
await db.exec(`INSERT INTO papeis VALUES('${antony}','cobranca_consorcio')`);
assert.equal(await flag(), '', 'a liberação da trava não fica ligada');
// A trava direta continua valendo depois do ajuste.
await assert.rejects(direto(admin, caio1, ithaline), /Cliente já está na carteira de Rodrigo dos Santos/);
// c) Cliente já dividido (não deveria existir): não mexe e não bloqueia a cota.
const edu1 = await cota('Edu Paz', '45645645645', 'cancelado'), edu2 = await cota('Edu Paz', '45645645645', 'cancelado');
await direto(admin, edu1, rodrigo); await direto(admin, edu2, ithaline);
await db.exec(`ALTER TABLE consortium_cards DISABLE TRIGGER consorcio_cobranca_alinhar_cota_ao_cliente`);
await db.query(`UPDATE consortium_cards SET status='ativo' WHERE id IN ($1,$2)`, [edu1, edu2]);
await db.exec(`ALTER TABLE consortium_cards ENABLE TRIGGER consorcio_cobranca_alinhar_cota_ao_cliente`);
const edu3 = await cota('Edu Paz', '45645645645');
assert.equal(await resp(edu3), undefined);
assert.equal((await resp(edu1)).responsavel_id, rodrigo); assert.equal((await resp(edu2)).responsavel_id, ithaline);
console.log('ok — carteira por cliente');
