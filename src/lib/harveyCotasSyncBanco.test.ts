// Execute com: bun src/lib/harveyCotasSyncBanco.test.ts — PostgreSQL isolado (PGlite); nada sai para o HARVEY.
import { strict as a } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const MIGRACAO = process.env.HARVEY_SYNC_SQL ?? new URL('../../supabase/migrations/20261214182208_eca2c541-2aa0-4d22-8da2-4b91d52a04e1.sql', import.meta.url);
const db = new PGlite();
const admin = '00000000-0000-4000-8000-000000000001', comum = '00000000-0000-4000-8000-000000000002';
const id = (n: number) => `10000000-0000-4000-8000-00000000000${n}`;
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA net;
CREATE TYPE public.app_role AS ENUM ('admin','sdr');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE user_roles(user_id uuid, role app_role); CREATE TABLE profiles(id uuid PRIMARY KEY, full_name text);
CREATE FUNCTION has_role(_user_id uuid, _role app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_user_id AND role=_role) $$;
CREATE FUNCTION can_access_consorcio_pii(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT has_role(_user_id,'admin') $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY, tipo_pessoa text, status text, grupo text, cota text, valor_credito numeric, tipo_produto text, data_contratacao date,
  nome_completo text, cpf text, email text, razao_social text, cnpj text, email_comercial text, data_contemplacao date, motivo_contemplacao varchar);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid, numero_parcela int, tipo text, valor_parcela numeric, data_vencimento date, data_pagamento date, status text);
CREATE TABLE consorcio_tipo_produto_options(name text, label text);
INSERT INTO consorcio_tipo_produto_options VALUES ('select','Select'),('parcelinha','Parcelinha');
CREATE TABLE consorcio_harvey_envios(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid NOT NULL REFERENCES consortium_cards(id) ON DELETE CASCADE, mes_referencia text NOT NULL,
  status text NOT NULL DEFAULT 'pendente', http_status int, erro text, payload jsonb, enviado_por uuid, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(card_id, mes_referencia));
CREATE FUNCTION consorcio_relatorio_cota(p_card_id uuid) RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT '{"cota":{},"meses":[{"mes":"2999-01"},{"mes":"2026-11"},{"mes":"2026-10"}]}'::jsonb $$;
CREATE TABLE net.chamadas(url text, headers jsonb, body jsonb);
CREATE FUNCTION net.http_post(url text, body jsonb DEFAULT '{}', params jsonb DEFAULT '{}', headers jsonb DEFAULT '{}', timeout_milliseconds int DEFAULT 5000) RETURNS bigint LANGUAGE sql AS $$ INSERT INTO net.chamadas VALUES (url, headers, body); SELECT 1::bigint $$;
INSERT INTO user_roles VALUES ('${admin}','admin'); INSERT INTO profiles VALUES ('${admin}','Admin');
INSERT INTO consortium_cards(id,tipo_pessoa,status,grupo,cota,valor_credito,tipo_produto,nome_completo,cpf,email,razao_social,cnpj,email_comercial) VALUES
 ('${id(1)}','pf','ativo','7272','929',120000,'parcelinha','CLIENTE UM','123.456.789-01','um@x.com',NULL,NULL,NULL),
 ('${id(2)}','pj','contemplado','7272','930',200000,'select',NULL,NULL,NULL,'EMPRESA DOIS','12.345.678/0001-90','pj@x.com'),
 ('${id(3)}','pf','ativo','7272','931',90000,'select','SEM DOCUMENTO',NULL,NULL,NULL,NULL,NULL),
 ('${id(4)}','pf','cancelado','7272','932',90000,'select','CANCELADA ANTIGA','11111111111',NULL,NULL,NULL,NULL),
 ('${id(5)}','pf','ativo','7272','933',90000,'select','QUITADA','22222222222',NULL,NULL,NULL,NULL);
INSERT INTO consortium_installments(card_id,numero_parcela,tipo,valor_parcela,data_vencimento,data_pagamento,status) VALUES
 ('${id(1)}',1,'empresa',500,current_date-60,current_date-60,'pago'),
 ('${id(1)}',2,'cliente',600,current_date-30,NULL,'atrasado'),
 ('${id(1)}',3,'cliente',600,current_date-5,current_date-4,'pendente'),
 ('${id(1)}',4,'cliente',700,current_date+25,NULL,'pendente'),
 ('${id(1)}',5,'cliente',700,current_date+55,NULL,'previsto'),
 ('${id(2)}',1,'cliente',900,current_date+10,NULL,'pendente'),
 ('${id(5)}',1,'cliente',900,current_date-10,current_date-10,'pago');`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));
await db.exec(readFileSync(new URL('../../supabase/migrations/20261214182832_4804ad6e-3a5b-41cf-8ef3-fec6d784f9ff.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../../supabase/migrations/20261214190322_8a0b433b-f8f2-48c3-bf9e-b8866b034e3a.sql', import.meta.url), 'utf8'));
const q = async <T = any>(sql: string, p: unknown[] = []) => (await db.query<{ r: T }>(sql, p)).rows[0]?.r;
const rejeita = async (f: () => Promise<unknown>, re?: RegExp) => { await db.exec('SAVEPOINT s'); let e: any = null; try { await f(); } catch (x) { e = x; } await db.exec('ROLLBACK TO SAVEPOINT s'); a.ok(e, 'deveria falhar'); if (re) a.match(String(e.message), re); };
await db.exec('BEGIN');

// 1) Conteúdo v2
const p1 = await q(`select harvey_private.payload_v2('${id(1)}','2026-12') r`);
a.equal(p1.tipo, 'consorcio.relatorio_cota.v2'); a.equal(p1.mes_referencia, '2026-12');
a.equal(p1.cota.documento, '12345678901'); a.equal(p1.cota.tipo_produto_label, 'Parcelinha'); a.equal(p1.cota.status, 'ativa'); a.equal(p1.cota.administradora, 'Embracon');
a.deepEqual([p1.adimplencia.situacao, p1.adimplencia.parcelas_total, p1.adimplencia.parcelas_pagas, p1.adimplencia.parcelas_em_atraso, Number(p1.adimplencia.valor_pago), Number(p1.adimplencia.valor_em_atraso)], ['em_atraso', 5, 2, 1, 1100, 600]);
a.equal(p1.adimplencia.proxima_parcela.numero, 4); a.equal(Number(p1.adimplencia.proxima_parcela.valor), 700);
a.deepEqual(p1.meses.map((m: any) => m.mes), ['2026-11', '2026-10']);
const p2 = await q(`select harvey_private.payload_v2('${id(2)}') r`);
a.deepEqual([p2.cota.cliente, p2.cota.documento, p2.cota.email, p2.cota.status, p2.cota.tipo_produto_label, p2.adimplencia.situacao], ['EMPRESA DOIS', '12345678000190', 'pj@x.com', 'contemplada', 'Select', 'adimplente']);
const p3 = await q(`select harvey_private.payload_v2('${id(3)}') r`);
a.deepEqual([p3.cota.documento, p3.adimplencia.situacao, p3.adimplencia.proxima_parcela, p3.adimplencia.parcelas_total], [null, 'sem_informacao', null, 0]);
a.equal((await q(`select harvey_private.payload_v2('${id(4)}') r`)).cota.status, 'cancelada');
a.equal((await q(`select harvey_private.payload_v2('${id(5)}') r`)).cota.status, 'quitada');
console.log('OK conteúdo v2: documento PF/PJ, rótulo, atraso, próxima parcela, quitada, cancelada, sem informação');
const h1 = await q<string>(`select harvey_private.hash_payload($1::jsonb) r`, [JSON.stringify(p1)]);
const outroHorario = { ...p1, adimplencia: { ...p1.adimplencia, atualizado_em: '2099-01-01T00:00:00Z' } };
a.equal(await q(`select harvey_private.hash_payload($1::jsonb) r`, [JSON.stringify(outroHorario)]), h1);
const outraProx = { ...p1, adimplencia: { ...p1.adimplencia, proxima_parcela: { ...p1.adimplencia.proxima_parcela, valor: 701 } } };
a.notEqual(await q(`select harvey_private.hash_payload($1::jsonb) r`, [JSON.stringify(outraProx)]), h1);
a.notEqual(await q(`select harvey_private.hash_payload($1::jsonb) r`, [JSON.stringify({ ...p1, mes_referencia: '2027-01' })]), h1);
console.log('OK hash ignora somente o horário; valor da próxima parcela e mês alterados exigem reenvio');


// 2) Só admin dispara; rotina é chamada com bilhete
await db.exec(`SELECT set_config('test.uid','${comum}',false)`);
await rejeita(() => db.query(`select consorcio_harvey_sync_iniciar()`), /Apenas administradores/);
await rejeita(() => db.query(`select consorcio_harvey_sync_painel()`), /Apenas administradores/);
await rejeita(() => db.query(`select consorcio_relatorio_cota_v2('${id(1)}')`), /sem acesso/);
await db.exec(`SELECT set_config('test.uid','${admin}',false)`);
const ex1 = await q<string>(`select consorcio_harvey_sync_iniciar() r`);
await rejeita(() => db.query(`select consorcio_harvey_sync_iniciar()`), /em andamento/);
const ch = (await db.query<any>(`select * from net.chamadas`)).rows;
a.equal(ch.length, 1); a.match(ch[0].url, /harvey-cotas-sync$/); a.equal(ch[0].headers['x-harvey-sync-token'].length, 72);
const tk = (await db.query<any>(`select * from consorcio_harvey_sync_tickets`)).rows;
a.equal(tk.length, 1); a.equal(tk[0].consumed_at, null);
a.equal(tk[0].token_hash, createHash('sha256').update(ch[0].headers['x-harvey-sync-token']).digest('hex'));
console.log('OK só admin dispara, uma execução por vez, bilhete com hash SHA-256');

// 3) Primeira varredura em blocos: envia a carteira, ignora cancelada nunca enviada
const varrer = async (ex: string, ok = (c: string) => true) => {
  let cursor: string | null = null; const enviados: any[] = [];
  do {
    const l: any = await q(`select harvey_private.lote($1,$2,2) r`, [ex, cursor]);
    for (const it of l.itens) { enviados.push(it); await db.query(`select harvey_private.registrar($1,$2,$3::jsonb,$4,$5,$6,$7,null,'automatico')`, [ex, it.card_id, JSON.stringify(it.payload), it.hash, ok(it.card_id), ok(it.card_id) ? 200 : 500, ok(it.card_id) ? null : 'falhou']); }
    cursor = l.proximo_cursor;
  } while (cursor);
  await db.query(`select harvey_private.encerrar($1,'concluida')`, [ex]);
  return enviados;
};
const v1 = await varrer(ex1, (c) => c !== id(2));
a.deepEqual(v1.map((x) => x.card_id).sort(), [id(1), id(2), id(3), id(5)]);
let e1: any = (await db.query(`select * from consorcio_harvey_sync_execucoes where id=$1`, [ex1])).rows[0];
a.deepEqual([e1.status, e1.examinadas, e1.enviadas, e1.erros, e1.sem_documento, e1.canceladas], ['concluida', 4, 3, 1, 1, 0]);
a.equal((await db.query(`select 1 from consorcio_harvey_envios where versao='v2' and origem='automatico'`)).rows.length, 4);
console.log('OK primeira carga: 3 aceitas, 1 erro, 1 sem documento; cancelada antiga fica de fora');

// 4) Segunda varredura: só reenvia o erro; nada muda → nada sai
const ex2 = await q<string>(`select harvey_private.iniciar('automatico',null,null) r`);
a.deepEqual((await varrer(ex2)).map((x) => x.card_id), [id(2)]);
const ex3 = await q<string>(`select harvey_private.iniciar('automatico',null,null) r`);
a.equal((await varrer(ex3)).length, 0);
console.log('OK erro é tentado de novo; sem mudança nada é reenviado');
const igual = await q(`select harvey_private.item('${id(2)}') r`);
await db.query(`select harvey_private.registrar(null,$1,$2::jsonb,$3,false,500,'falhou',null,'manual')`, [id(2), JSON.stringify(igual.payload), igual.hash]);
a.deepEqual((await varrer(await q<string>(`select harvey_private.iniciar('automatico',null,null) r`))).map((x) => x.card_id), [id(2)]);
console.log('OK erro posterior com conteúdo idêntico ao último aceito é tentado de novo');


// 5) Mudança de conteúdo, cancelamento (uma única vez), exclusão e reativação
await db.exec(`UPDATE consortium_installments SET data_pagamento=current_date, status='pago' WHERE card_id='${id(1)}' AND numero_parcela=2;
UPDATE consortium_cards SET status='cancelado' WHERE id='${id(3)}'; DELETE FROM consortium_cards WHERE id='${id(5)}';`);
const v4 = await varrer(await q<string>(`select harvey_private.iniciar('automatico',null,null) r`));
a.deepEqual(v4.map((x) => [x.card_id, x.payload.cota.status]).sort(), [[id(1), 'ativa'], [id(3), 'cancelada'], [id(5), 'cancelada']]);
a.equal(v4.find((x) => x.card_id === id(1)).payload.adimplencia.situacao, 'adimplente');
a.equal(v4.find((x) => x.card_id === id(5)).payload.cota.documento, '22222222222');
a.equal((await varrer(await q<string>(`select harvey_private.iniciar('automatico',null,null) r`))).length, 0);
await db.exec(`UPDATE consortium_cards SET status='ativo' WHERE id='${id(3)}'`);
const v6 = await varrer(await q<string>(`select harvey_private.iniciar('automatico',null,null) r`));
a.deepEqual(v6.map((x) => [x.card_id, x.payload.cota.status]), [[id(3), 'ativa']]);
a.equal((await db.query<any>(`select encerrado_em from consorcio_harvey_sync_estado where card_id='${id(3)}'`)).rows[0].encerrado_em, null);
console.log('OK mudança reenvia; cancelada e excluída vão uma única vez como cancelada; reativada volta');

// 6) Reenvio dirigido e painel
const v7 = await varrer(await q<string>(`select consorcio_harvey_sync_iniciar(array['${id(2)}']::uuid[]) r`));
a.deepEqual(v7.map((x) => x.card_id), [id(2)]);
const painel: any = await q(`select consorcio_harvey_sync_painel() r`);
a.deepEqual([painel.totais.carteira, painel.totais.no_harvey, painel.totais.com_erro, painel.totais.sem_documento, painel.totais.encerradas], [3, 3, 0, 1, 1]);
a.equal(painel.sem_documento[0].cliente, 'SEM DOCUMENTO'); a.equal(painel.execucao.disparado_por_nome, 'Admin');
console.log('OK reenvio dirigido e painel');

// 7) Permissões reais
await db.exec(`SET ROLE authenticated`);
await rejeita(() => db.query(`select consorcio_harvey_sync_lote('${ex1}',null,10)`), /permission denied/);
await rejeita(() => db.query(`select harvey_private.registrar(null,'${id(1)}','{}'::jsonb,'x',true,200,null,null,'manual')`), /permission denied/);
await rejeita(() => db.query(`select * from consorcio_harvey_sync_tickets`), /permission denied/);
await rejeita(() => db.query(`select harvey_private.iniciar('manual',null,null)`), /permission denied/);
await rejeita(() => db.query(`select harvey_private.payload_v2('${id(1)}')`), /permission denied/);
a.equal((await db.query<any>(`select consorcio_relatorio_cota_v2('${id(1)}') r`)).rows[0].r.cota.documento, '12345678901');
await rejeita(() => db.query(`insert into consorcio_harvey_sync_estado(card_id) values (gen_random_uuid())`), /permission denied/);
a.ok((await db.query(`select * from consorcio_harvey_sync_estado`)).rows.length > 0);
await db.exec(`SELECT set_config('test.uid','${comum}',false)`);
a.equal((await db.query(`select * from consorcio_harvey_sync_estado`)).rows.length, 0);
a.equal((await db.query(`select * from consorcio_harvey_sync_execucoes`)).rows.length, 0);
await db.exec(`RESET ROLE; SET ROLE anon`);
await rejeita(() => db.query(`select consorcio_harvey_sync_painel()`), /permission denied/);
await rejeita(() => db.query(`select consorcio_harvey_sync_iniciar()`), /permission denied/);
await db.exec(`RESET ROLE; ROLLBACK`);
await db.close();
console.log('OK permissões: rotina só service_role, bilhetes inacessíveis, leitura só admin, anônimo recusado');
