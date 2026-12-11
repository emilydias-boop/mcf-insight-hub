import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { strict as a } from 'node:assert';
const db = new PGlite();
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA hc_private;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE profiles(id uuid PRIMARY KEY,access_status text,full_name text); CREATE TABLE user_roles(user_id uuid,role text);
CREATE TABLE harvey_credito_os(id uuid PRIMARY KEY,harvey_os_id text,numero_os text,contact_id uuid,cpf text,nome_cliente text,tipo_credito text,status text,valor_solicitado numeric,responsavel_nome text,criado_em_harvey timestamptz,atualizado_em_harvey timestamptz,email text,telefone text);
CREATE TABLE harvey_credito_eventos(harvey_os_id text,acao text,ocorrido_em timestamptz);
CREATE FUNCTION hc_private.cliente_selo(uuid[],text[],text[]) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"selo":"A"}'::jsonb $$;
INSERT INTO profiles VALUES ('00000000-0000-4000-8000-000000000001','ativo','Admin'),('094a75c9-7e87-4886-be1a-1dba4297173f','ativo','Marceline'),('067914c8-9fc7-4701-a330-42e5e89adb00','ativo','Raquel'),('7af57c44-7f4e-45e9-8845-a81337a8c818','ativo','Thayna');
INSERT INTO user_roles VALUES ('00000000-0000-4000-8000-000000000001','admin');
SELECT set_config('test.uid','00000000-0000-4000-8000-000000000001',false);`);
await db.exec(readFileSync(new URL('./credito-revisita/schema.sql',import.meta.url),'utf8'));
const rpc=async(acao:string,p:unknown={})=>(await db.query<{r:any}>(`select credito_revisita($1,$2::jsonb) r`,[acao,JSON.stringify(p)])).rows[0].r;
const reject=async(f:()=>Promise<any>)=>{await db.exec('SAVEPOINT rejeicao');let threw=false;try{await f()}catch{threw=true}await db.exec('ROLLBACK TO SAVEPOINT rejeicao');a.equal(threw,true)};
await db.exec(`BEGIN; INSERT INTO harvey_credito_os(id,harvey_os_id,numero_os,cpf,nome_cliente,status,criado_em_harvey,atualizado_em_harvey,responsavel_nome) VALUES
('10000000-0000-4000-8000-000000000001','1','OS-1','12345678901','Um','contrato_assinado','2025-01-01','2026-06-01','Marceline Cunha'),
('10000000-0000-4000-8000-000000000002','2','OS-2','12345678902','Dois','contrato_assinado','2025-01-01','2025-12-31','Stephany Martins'),
('10000000-0000-4000-8000-000000000003','3','OS-3','12345678902','Dois','contrato_assinado','2025-01-01','2026-01-01','Stephany Martins');
INSERT INTO harvey_credito_eventos VALUES('1','Status alterado para: Contrato assinado — concluído','2026-06-01 15:00+00'),('2','Status alterado para: Contrato assinado — concluído','2025-12-31 15:00+00'),('3','Status alterado para: Contrato assinado — concluído','2026-01-01 15:00+00');`);
const jan=(await db.query<{r:any}>(`select cr_private.elegiveis(6,12,false,'2026-12-11') r`)).rows[0].r;a.equal(jan.length,3);
a.equal((await db.query<{r:any}>(`select cr_private.elegiveis(6,12,false,'2027-01-01') r`)).rows[0].r.length,2);
console.log('OK janela móvel na virada de mês/ano');
const ids=jan.map((x:any)=>x.id);const previa=await rpc('previa',{ids});a.equal(previa.length,2);a.equal(previa.find((x:any)=>x.nome==='Um').motivo,'heranca_parcial');
const enviados=await rpc('enviar',{ids});a.equal(enviados.length,2);a.equal(new Set(enviados.map((x:any)=>x.dupla_id)).size,2);
await reject(()=>rpc('enviar',{ids})); console.log('OK cliente consolidado, distribuição equilibrada e duplicidade bloqueada');
const um=enviados.find((x:any)=>x.nome==='Um');
await db.exec(`SELECT set_config('test.uid','067914c8-9fc7-4701-a330-42e5e89adb00',false)`);a.equal((await rpc('lista')).length,1);await reject(()=>rpc('elegiveis'));await reject(()=>rpc('detalhe',{id:enviados.find((x:any)=>x.nome==='Dois').id}));
await rpc('interagir',{id:um.id,status:'em_contato',texto:'Cliente contatado',oportunidade:'home_equity'});console.log('OK responsável só vê suas revisitas e pode registrar interação');
await db.exec(`SELECT set_config('test.uid','00000000-0000-4000-8000-000000000001',false)`);
await db.exec(`INSERT INTO harvey_credito_os(id,harvey_os_id,numero_os,cpf,nome_cliente,status,criado_em_harvey,valor_solicitado) VALUES('20000000-0000-4000-8000-000000000001','4','OS-NOVA','12345678901','Um','em_analise',now()+interval '1 minute',250000)`);
const det=await rpc('detalhe',{id:um.id});a.equal(det.revisita.status,'nova_os');a.equal(det.revisita.valor_gerado,250000);a.equal(det.interacoes.at(-1).tipo,'nova_os');console.log('OK nova OS por CPF fecha a revisita e registra histórico');
await reject(()=>db.exec(`UPDATE credito_revisita_interacoes SET texto='alterado'`));
await db.exec(`SELECT set_config('test.uid','00000000-0000-4000-8000-000000000099',false)`);await reject(()=>rpc('lista'));console.log('OK histórico imutável e acesso negado a terceiro');
await db.exec('ROLLBACK');await db.close();
