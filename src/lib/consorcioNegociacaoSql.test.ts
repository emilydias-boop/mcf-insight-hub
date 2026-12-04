import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Only isolated PostgreSQL fixtures: never writes to the connected database.
const db = new PGlite();
const cobrador = '00000000-0000-0000-0000-000000000001';
const operador = '00000000-0000-0000-0000-000000000002';
const card = '00000000-0000-0000-0000-000000000010';
const outro = '00000000-0000-0000-0000-000000000011';
const parcela = '00000000-0000-0000-0000-000000000020';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE FUNCTION consorcio_cobranca_acesso() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT auth.uid()='${cobrador}'::uuid $$;
CREATE FUNCTION consorcio_cobradores() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE AS $$ SELECT '${cobrador}'::uuid,'Cobrador' WHERE consorcio_cobranca_acesso() $$;
CREATE TABLE profiles(id uuid PRIMARY KEY,full_name text);
INSERT INTO profiles VALUES('${cobrador}','Cobrador'),('${operador}','Operador');
CREATE TABLE consortium_cards(id uuid PRIMARY KEY,tipo_pessoa text,razao_social text,nome_completo text,grupo text,cota text);
INSERT INTO consortium_cards VALUES('${card}','pj','Empresa teste','Pessoa teste','7270','3466'),('${outro}','pf',null,'Sem responsável','7270','3467');
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),card_id uuid,tipo text,status text,data_pagamento date,data_vencimento date,valor_parcela numeric,pagamento_confirmado_em timestamptz);
INSERT INTO consortium_installments VALUES('${parcela}','${card}','cliente','pago','2026-10-01','2026-10-01',100,'2026-11-01 03:00Z');
INSERT INTO consortium_installments(card_id,tipo,status,data_pagamento,data_vencimento,valor_parcela,pagamento_confirmado_em) VALUES
('${card}','cliente','pago','2026-10-02','2026-10-02',200,'2026-12-01 02:59:59Z'),
('${card}','cliente','pago','2026-11-01','2026-11-01',300,'2026-12-01 03:00Z'),
('${card}','cliente','pago','2026-11-03','2026-11-03',999,'2026-11-03 15:00Z'),
('${card}','empresa','pago','2026-10-01','2026-10-01',999,'2026-11-02 15:00Z'),
('${card}','cliente','pendente',null,'2026-10-01',400,null),
('${outro}','cliente','pago','2026-10-01','2026-10-01',50,'2026-11-05 15:00Z');
CREATE TABLE consorcio_cobranca_responsavel(card_id uuid PRIMARY KEY,responsavel_id uuid);
INSERT INTO consorcio_cobranca_responsavel VALUES('${card}','${cobrador}');
CREATE TABLE consorcio_cobranca_contatos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),card_id uuid,criado_por uuid,criado_em timestamptz);
INSERT INTO consorcio_cobranca_contatos(card_id,criado_por,criado_em) VALUES('${card}','${cobrador}','2026-10-15 15:00Z');
GRANT SELECT ON profiles,consortium_cards,consortium_installments,consorcio_cobranca_responsavel,consorcio_cobranca_contatos TO authenticated;
`);
await db.exec(readFileSync(new URL('../../supabase/migrations/20261204175117_4efa58d0-cc42-49b5-b63f-12975e137c12.sql',import.meta.url),'utf8'));
const login = async (id: string) => { await db.exec('RESET ROLE'); await db.query("SELECT set_config('test.uid',$1,false)",[id]); await db.exec('SET ROLE authenticated'); };
const recuperar = async (mes: string) => (await db.query<{ r: any }>('SELECT consorcio_cobranca_recuperado($1) r',[mes])).rows[0].r;
await login(cobrador);
const antes = await recuperar('2026-11');
assert.equal(antes.total.parcelas,3); assert.equal(antes.total.valor,350);
await db.exec('RESET ROLE');
await db.exec(readFileSync(new URL('../../supabase/migrations/20261204181652_9849ef94-74a4-4e2e-9034-177f64557f58.sql',import.meta.url),'utf8'));
await db.exec(readFileSync(new URL('../../supabase/migrations/20261204182120_b2e846ec-60d5-4f48-9816-a5263e283325.sql',import.meta.url),'utf8'));
await db.exec(readFileSync(new URL('../../supabase/migrations/20261204182645_a6ea61b9-c1f3-4a17-9b5b-130caec7b786.sql',import.meta.url),'utf8'));
await login(cobrador);
const novo = await recuperar('2026-11');
for (const campo of Object.keys(antes.total)) assert.equal(novo.total[campo],antes.total[campo],`Total original preservado: ${campo}`);
for (const linha of antes.linhas) for (const campo of Object.keys(linha)) assert.deepEqual(novo.linhas.find((l: any) => l.id===linha.id)[campo],linha[campo],`Linha original preservada: ${campo}`);
assert.equal(novo.total.valor_negociacao,0);
assert.equal((await recuperar('2026-12')).total.valor,300,'Corte do mês em São Paulo');
await login(operador);
// A payer without the collection role can insert, but cannot read the table.
await db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao,motivo_atraso,canal,parcelas_pagas,parcelas_abertas,conversa,criado_por,criado_nome,criado_em) VALUES($1,ARRAY[$2::uuid],true,'sem_dinheiro','ligacao',1,0,'O cliente explicou o atraso e confirmou o pagamento.',$3,'Nome forjado','2000-01-01')`,[card,parcela,cobrador]);
assert.equal((await db.query('SELECT * FROM consorcio_cobranca_negociacoes')).rows.length,0,'Sem cobrança não lê');
assert.equal((await recuperar('2026-11')).total.parcelas,0,'Guard do relatório');
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,ARRAY[$2::uuid],false)`,[outro,parcela]),/Parcelas de cliente inválidas/);
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao,motivo_atraso,canal,parcelas_pagas,parcelas_abertas,conversa) VALUES($1,ARRAY[$2::uuid],true,'outro','email',1,1,'A conversa tem mais de vinte caracteres.')`,[card,parcela]),/negociacao_campos/);
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao,conversa) VALUES($1,ARRAY[$2::uuid],false,'Não deve existir')`,[card,parcela]),/negociacao_campos/);
await assert.rejects(db.query(`UPDATE consorcio_cobranca_negociacoes SET conversa='Outro texto'`),/permission denied/);
await assert.rejects(db.query(`DELETE FROM consorcio_cobranca_negociacoes`),/permission denied/);
await login(cobrador);
const registro = (await db.query<{ criado_por: string; criado_nome: string; criado_em: Date }>('SELECT * FROM consorcio_cobranca_negociacoes')).rows[0];
assert.equal(registro.criado_por,operador,'Autor verdadeiro vem da sessão'); assert.equal(registro.criado_nome,'Operador'); assert.notEqual(String(registro.criado_em),'2000-01-01');
const recuperado = await recuperar('2026-11');
assert.equal(recuperado.total.parcelas_negociacao,1); assert.equal(recuperado.total.valor_negociacao,100);
assert.equal(recuperado.linhas.find((l: any) => l.id===operador).valor_negociacao,100,'Crédito para autor, não responsável');
const detalhe = (await db.query<{ r: any[] }>('SELECT consorcio_cobranca_recuperado_detalhe($1,$2) r',['2026-11',cobrador])).rows[0].r;
assert.equal(detalhe.length,1); assert.equal(detalhe[0].cliente,'Empresa teste'); assert.equal(detalhe[0].parcelas_pagas,2); assert.equal(detalhe[0].valor_pago,300); assert.equal(detalhe[0].ainda_vencidas,1); assert.equal(detalhe[0].maior_atraso_dias,59); assert.equal(detalhe[0].ultima_baixa,'2026-11-30'); assert.equal(detalhe[0].negociacoes[0].criado_nome,'Operador');
assert.equal((await db.query<{ r: any[] }>('SELECT consorcio_cobranca_recuperado_detalhe($1) r',['2026-11'])).rows[0].r[0].valor_pago,50,'NULL retorna somente sem responsável');
await db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,ARRAY[$2::uuid],false)`,[card,parcela]);
const emDia = await recuperar('2026-11');
assert.equal(emDia.total.parcelas_em_dia,1); assert.equal(emDia.total.valor_em_dia,100,'Pago em dia: mesma parcela do conjunto');
assert.equal(emDia.total.valor_negociacao,100,'Registro falso não apaga negociação anterior');
await db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao,motivo_atraso,canal,parcelas_pagas,parcelas_abertas,conversa) VALUES($1,ARRAY[$2::uuid],true,'esqueceu','email',1,0,'O cliente confirmou pagamento depois da nossa conversa.')`,[card,parcela]);
const semDuplicar = await recuperar('2026-11');
assert.equal(semDuplicar.total.parcelas_negociacao,1,'Vários registros não multiplicam a parcela');
assert.equal(semDuplicar.linhas.find((l: any) => l.id===cobrador).valor_negociacao,100,'Mais recente negociação recebe crédito');
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,'{}',false)`,[card]),/Parcelas de cliente inválidas/);
const empresa = (await db.query<{ id: string }>("SELECT id FROM consortium_installments WHERE tipo='empresa'")).rows[0].id;
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,ARRAY[$2::uuid],false)`,[card,empresa]),/Parcelas de cliente inválidas/);
const pendente = (await db.query<{ id: string }>("SELECT id FROM consortium_installments WHERE status='pendente'")).rows[0].id;
const quantidadeAntes = (await db.query<{ total: number }>('SELECT count(*)::integer total FROM consorcio_cobranca_negociacoes')).rows[0].total;
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,ARRAY[$2::uuid],false)`,[card,pendente]),/A parcela ainda não está baixada/);
await assert.rejects(db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,ARRAY[$2::uuid,$3::uuid],false)`,[card,parcela,pendente]),/A parcela ainda não está baixada/);
assert.equal((await db.query<{ total: number }>('SELECT count(*)::integer total FROM consorcio_cobranca_negociacoes')).rows[0].total,quantidadeAntes,'Uma parcela sem baixa rejeita todo o registro');
await db.exec('RESET ROLE');
const casosBaixa = (await db.query<{ id: string; status: string | null }>(`INSERT INTO consortium_installments(card_id,tipo,status,data_pagamento,data_vencimento,valor_parcela) VALUES
($1,'cliente','pago',NULL,'2026-10-01',10),
($1,'cliente','pendente','2026-10-01','2026-10-01',10),
($1,'cliente',NULL,NULL,'2026-10-01',10)
RETURNING id,status`,[card])).rows;
await login(operador);
for (const caso of casosBaixa) {
  const inserir = () => db.query(`INSERT INTO consorcio_cobranca_negociacoes(card_id,installment_ids,houve_negociacao) VALUES($1,ARRAY[$2::uuid],false)`,[card,caso.id]);
  if (caso.status === null) await assert.rejects(inserir(),/A parcela ainda não está baixada/);
  else assert.equal((await inserir()).affectedRows,1,'Status pago OU data de pagamento permite registro sem papel de cobrança');
}
await db.exec('RESET ROLE; SET ROLE anon;');
await assert.rejects(db.query('SELECT * FROM consorcio_cobranca_negociacoes'),/permission denied/);
await assert.rejects(db.query("SELECT consorcio_cobranca_recuperado_detalhe('2026-11')"),/permission denied/);
console.log('consorcioNegociacaoSql: permissões, validações, autoria, mês SP, retorno preservado e detalhe OK');
await db.close();