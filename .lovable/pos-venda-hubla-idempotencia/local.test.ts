// Testes locais PostgreSQL/PGlite. Nunca se conectam ao Supabase ou a webhooks.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const dir='.lovable/pos-venda-hubla-idempotencia/';
const db=new PGlite();
await db.exec(`
create schema pv_private; create role anon; create role authenticated; create role service_role;
create table profiles(id uuid primary key,email text);
insert into profiles values('62c08305-137a-4373-8881-9a10ffc7d4f6','karen.nazario@minhacasafinanciada.com'),('11111111-1111-4111-8111-111111111111','atual@example.invalid');
create table crm_contacts(id uuid primary key default gen_random_uuid(),clint_id text,name text,email text,phone text,origin_id uuid,merged_into_contact_id uuid,is_archived boolean default false,created_at timestamptz default now());
create table crm_deals(id uuid primary key default gen_random_uuid(),clint_id text,name text,contact_id uuid,origin_id uuid,stage_id uuid,value numeric,product_name text,data_source text,tags text[],custom_fields jsonb,owner_profile_id uuid,owner_id text,cpf text,created_at timestamptz default now(),updated_at timestamptz default now(),last_worked_at timestamptz,is_archived boolean default false,merged_into_deal_id uuid);
create table crm_cliente_timeline(id uuid primary key default gen_random_uuid(),contact_id uuid,deal_id uuid,evento text,origin_para uuid,stage_de uuid,stage_para uuid,metadata jsonb,created_at timestamptz default now());
create table deal_activities(id uuid primary key default gen_random_uuid(),deal_id text,activity_type text,description text,to_stage text,metadata jsonb,created_at timestamptz default now());
create table pos_venda_reunioes(id uuid primary key default gen_random_uuid(),deal_id uuid);
create table pos_venda_distribuicao(profile_id uuid,recebidos int); insert into pos_venda_distribuicao values('11111111-1111-4111-8111-111111111111',0);
create table hubla_transactions(id uuid primary key default gen_random_uuid(),hubla_id text,customer_document text,customer_email text,product_name text,sale_date timestamptz,source text,dedupe_reason text,installment_number int,net_value numeric);
create view vw_vendas_base as select h.*,lower(btrim(customer_email)) email_norm from hubla_transactions h where dedupe_reason is distinct from 'newsale_notificacao';
create table backup_renovacao_pos_venda_20261231(id bigserial primary key,lote text,tabela text,registro_id text,dados jsonb);
create function pos_venda_gerente_atual(uuid,text,text,text,text,uuid) returns uuid language sql as $$select d.owner_profile_id from crm_deals d where d.contact_id=$1 and ($6 is null or d.id<>$6) and d.owner_profile_id is not null limit 1$$;
create function pos_venda_escolher_gerente() returns uuid language plpgsql as $$begin update pos_venda_distribuicao set recebidos=recebidos+1; return '11111111-1111-4111-8111-111111111111'::uuid; end$$;
create function pos_venda_aplicar_anamnese_pendente(uuid) returns void language sql as $$select$$;
`);
// Usa o código real da regra atual + patch preparado, não uma reimplementação em JS.
const trigger=readFileSync('supabase/migrations/20261231020135_bee26e30-23a8-4534-b7a6-53643d1e7735.sql','utf8');
const start=trigger.indexOf('create or replace function public.pos_venda_marcar_renovacao()');
await db.exec(trigger.slice(start,trigger.indexOf('end $f$;',start)+8));
await db.exec(`create trigger marcar before insert or update of custom_fields on crm_deals for each row execute function pos_venda_marcar_renovacao();`);
await db.exec(readFileSync(dir+'entrada-rascunho.sql','utf8'));
await db.exec(readFileSync(dir+'limpeza-rascunho.sql','utf8'));
const KAREN='62c08305-137a-4373-8881-9a10ffc7d4f6';
const NOVOS='b05a0001-0000-4000-8000-000000000000';
const RENOV='b05a0001-0000-4000-8000-000000000006';
const ATUAL='11111111-1111-4111-8111-111111111111';
async function one<T=any>(sql:string,args:any[]=[]):Promise<T>{return (await db.query<T>(sql,args)).rows[0];}
async function compra(email:string,tx:string,cod='A006',nome='A006 - Renovação Parceiro MCF',fonte='hubla'){
 const r=await one<any>('select pos_venda_registrar_cliente($1,null,$1,$2,$3,100,now(),$4,$5) r',[email,cod,nome,fonte,tx]);return r.r;
}
async function card(id:string){return one<any>('select * from crm_deals where id=$1',[id]);}
async function aviso(tx:string,email:string){await db.query('insert into hubla_transactions(hubla_id,customer_email,source,dedupe_reason) values($1,$2,\'hubla\',\'newsale_notificacao\')',[tx,email]);}
let tests=0;
async function test(name:string,fn:()=>Promise<void>){await db.exec('begin');try{await fn();tests++;console.log('OK:',name);}finally{await db.exec('rollback');}}
await test('Aviso antes da compra real não cria contato/cartão; compra real cria só uma',async()=>{
 await aviso('newsale-primeiro','primeiro@example.invalid');
 assert.equal((await compra('primeiro@example.invalid','newsale-primeiro')).acao,'notificacao_ignorada');
 assert.equal(Number((await one('select count(*) n from crm_contacts')).n),0);
 const r=await compra('primeiro@example.invalid','real-primeiro');const d=await card(r.deal_id);
 assert.equal(d.owner_profile_id,KAREN);assert.equal(d.stage_id,RENOV);assert.equal(d.custom_fields.pos_venda_compras.length,1);
 assert.equal((await one('select recebidos from pos_venda_distribuicao')).recebidos,0);
});
await test('Compra real antes do aviso preserva exatamente uma compra',async()=>{
 const r=await compra('depois@example.invalid','real-depois');await aviso('newsale-depois','depois@example.invalid');await compra('depois@example.invalid','newsale-depois');assert.equal((await card(r.deal_id)).custom_fields.pos_venda_compras.length,1);
});
await test('Repetição exata de transação é idempotente',async()=>{
 const r=await compra('retry@example.invalid','retry');assert.equal((await compra('retry@example.invalid','retry')).acao,'ja_registrado');assert.equal((await card(r.deal_id)).custom_fields.pos_venda_compras.length,1);
});
await test('Duas compras reais do mesmo produto permanecem distintas',async()=>{
 const r=await compra('duas@example.invalid','real-1');await compra('duas@example.invalid','real-2');assert.equal((await card(r.deal_id)).custom_fields.pos_venda_compras.length,2);
});
await test('A001 nova mantém entrada normal; A009 sem histórico não vira renovação',async()=>{
 for(const cod of ['A001','A009']){const r=await compra(cod+'@example.invalid',cod,cod,cod+' - Produto');const d=await card(r.deal_id);assert.equal(d.stage_id,NOVOS);assert.equal(d.owner_profile_id,ATUAL);assert(!d.tags.includes('Renovação de Parceria'));}
});
await test('A009+A006 vai para Renovação; A005 com compra anterior não muda regra',async()=>{
 const r=await compra('combo@example.invalid','combo9','A009','A009 - Produto');await compra('combo@example.invalid','combo6');const d=await card(r.deal_id);assert.equal(d.stage_id,RENOV);assert(d.tags.includes('Renovação de Parceria'));
 const r2=await compra('anterior@example.invalid','anterior1','A001','A001');await compra('anterior@example.invalid','anterior5','A005','A005');const d2=await card(r2.deal_id);assert.equal(d2.stage_id,NOVOS);assert(!d2.tags.includes('Renovação de Parceria'));assert.equal(d2.custom_fields.pos_venda_compras.length,2);
});
await test('Cliente em atendimento mantém etapa e gerente atual',async()=>{
 const r=await compra('atendimento@example.invalid','primeira','A001','A001');const stage='b05a0001-0000-4000-8000-000000000001';await db.query('update crm_deals set stage_id=$1 where id=$2',[stage,r.deal_id]);await compra('atendimento@example.invalid','renova');const d=await card(r.deal_id);assert.equal(d.stage_id,stage);assert.equal(d.owner_profile_id,ATUAL);assert(d.tags.includes('Renovação de Parceria'));
});
await test('Kiwify não é ignorada por nome semelhante a newsale',async()=>{
 await aviso('newsale-kiwi','kiwi@example.invalid');const r=await compra('kiwi@example.invalid','newsale-kiwi','A006','A006','kiwify');assert.equal((await card(r.deal_id)).stage_id,RENOV);
});
await test('Limpeza remove só aviso duplicado; preserva entrada e outra compra; rollback restaura a cópia',async()=>{
 const r=await compra('limpeza@example.invalid','real-clean');await compra('limpeza@example.invalid','outra-real');
 const ts='2026-12-21T12:00:00Z';await db.query(`insert into hubla_transactions(hubla_id,customer_email,product_name,sale_date,source,dedupe_reason,installment_number) values ('real-clean','limpeza@example.invalid','A006',$1,'hubla',null,1),('newsale-clean','limpeza@example.invalid','A006',$1,'hubla','newsale_notificacao',1)`,[ts]);
 const notif={transacao:'newsale-clean',produto_codigo:'A006',produto:'A006',valor:0};await db.query(`update crm_deals set custom_fields=custom_fields||jsonb_build_object('pos_venda_compras',(custom_fields->'pos_venda_compras')||$1::jsonb) where id=$2`,[JSON.stringify([notif]),r.deal_id]);
 await db.query(`insert into crm_cliente_timeline(deal_id,evento,metadata) values($1,'nova_compra',$2),($1,'entrada_venda',$2)`,[r.deal_id,JSON.stringify(notif)]);
 await db.query(`insert into deal_activities(deal_id,activity_type,metadata) values($1,'pos_venda_renovacao',$2),($1,'pos_venda_renovacao','{"transacao":"real-clean"}')`,[r.deal_id,JSON.stringify(notif)]);
 const before=await card(r.deal_id);const tlBefore=(await db.query('select * from crm_cliente_timeline order by id')).rows;const aBefore=(await db.query('select * from deal_activities order by id')).rows;
 assert.equal((await db.query('select * from pv_private.hubla_limpeza_plano()')).rows.length,1);
 await db.query("select pv_private.hubla_limpeza_backup('teste_limpeza')");
 const applied=await one<any>("select pv_private.hubla_limpeza_aplicar('teste_limpeza') r");assert.equal(applied.r.timeline_removidos,1);assert.equal(applied.r.atividades_removidas,1);assert.equal((await card(r.deal_id)).custom_fields.pos_venda_compras.length,2);
 assert.equal(Number((await one(`select count(*) n from crm_cliente_timeline where evento='entrada_venda'`)).n),1);
 await db.query("select pv_private.hubla_limpeza_rollback('teste_limpeza')");assert.deepEqual(await card(r.deal_id),before);assert.deepEqual((await db.query('select * from crm_cliente_timeline order by id')).rows,tlBefore);assert.deepEqual((await db.query('select * from deal_activities order by id')).rows,aBefore);
});
await test('Ambiguidade de vínculo não é limpa automaticamente',async()=>{
 const r=await compra('ambigua@example.invalid','canon1');await compra('ambigua@example.invalid','canon2');const ts='2026-12-21T12:00:00Z';
 await db.query(`insert into hubla_transactions(hubla_id,customer_email,product_name,sale_date,source,dedupe_reason,installment_number) values ('canon1','ambigua@example.invalid','A006',$1,'hubla',null,1),('canon2','ambigua@example.invalid','A006',$1,'hubla',null,1),('newsale-amb','ambigua@example.invalid','A006',$1,'hubla','newsale_notificacao',1)`,[ts]);
 await db.query(`update crm_deals set custom_fields=custom_fields||jsonb_build_object('pos_venda_compras',(custom_fields->'pos_venda_compras')||'[{"transacao":"newsale-amb"}]'::jsonb) where id=$1`,[r.deal_id]);assert.equal((await db.query('select * from pv_private.hubla_limpeza_plano()')).rows.length,0);
});
await test('Cartão existente sem dono recebe Karen na renovação',async()=>{
 const r=await compra('existente-sem@example.invalid','inicial','A001','A001');await db.query('update crm_deals set owner_profile_id=null,owner_id=null where id=$1',[r.deal_id]);await compra('existente-sem@example.invalid','renova-sem');const d=await card(r.deal_id);assert.equal(d.owner_profile_id,KAREN);assert.equal(d.stage_id,RENOV);
});
await test('Limpeza não pode ser aplicada sem backup',async()=>{
 await assert.rejects(()=>db.query("select pv_private.hubla_limpeza_aplicar('sem_backup')"),/Backup ausente/);
});
console.log(`TOTAL: ${tests} testes locais passaram. Nenhuma chamada externa.`);await db.close();
