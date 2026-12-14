// Execute com: bun src/lib/rhSegurancaPermissoes.test.ts — somente PostgreSQL isolado (PGlite).
import { strict as a } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const MIGRACAO = new URL('../../supabase/migrations/20261214152935_8b73b1ce-22ca-48cb-a703-0368952a81be.sql', import.meta.url);
const db = new PGlite();
const U = { admin: 'a0000000-0000-4000-8000-000000000001', rh: 'a0000000-0000-4000-8000-000000000002', gestor: 'a0000000-0000-4000-8000-000000000003', colab: 'a0000000-0000-4000-8000-000000000004', outro: 'a0000000-0000-4000-8000-000000000005', perfil: 'a0000000-0000-4000-8000-000000000006' };
const E = { gestor: 'e0000000-0000-4000-8000-000000000003', colab: 'e0000000-0000-4000-8000-000000000004', outro: 'e0000000-0000-4000-8000-000000000005', perfil: 'e0000000-0000-4000-8000-000000000006' };
const X = { p1: 'b0000000-0000-4000-8000-000000000001', p2: 'b0000000-0000-4000-8000-000000000002' };

// Estado ANTES da correção: as mesmas políticas abertas que existiam em produção.
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE SCHEMA storage; CREATE SCHEMA gov_private;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$SELECT current_user::text$$;
CREATE TYPE public.app_role AS ENUM ('admin','rh','manager','coordenador','sdr');
CREATE TABLE user_roles(user_id uuid, role app_role);
CREATE FUNCTION has_role(_u uuid,_r app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r)$$;
CREATE FUNCTION gov_is_rh_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$SELECT has_role(_u,'admin') OR has_role(_u,'rh')$$;
CREATE FUNCTION update_updated_at_column() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN NEW.updated_at=now(); RETURN NEW; END$$;
CREATE TABLE employees(id uuid PRIMARY KEY, user_id uuid, profile_id uuid, nome_completo text, telefone text, email_pessoal text, gestor_id uuid, observacao_geral text,
  salario_base numeric, ote_mensal numeric, tipo_variavel text, descricao_comissao text, modelo_fechamento text, fechamento_manual boolean, banco text, agencia text, conta text, tipo_conta text, pix text,
  cargo text, cargo_catalogo_id uuid, nivel text, departamento text, data_admissao date, data_demissao date, tipo_contrato text, jornada_trabalho text, status text DEFAULT 'ativo', squad text, sdr_id uuid, updated_at timestamptz);
CREATE FUNCTION is_my_employee_folder(_f text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$SELECT EXISTS(SELECT 1 FROM employees e WHERE e.id::text=_f AND (e.user_id=auth.uid() OR e.profile_id=auth.uid()))$$;
-- Gestor: admin/RH ou superior do colaborador (aqui, gestor_id), nunca o próprio.
CREATE FUNCTION gov_dossie_gestor(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$SELECT auth.uid() IS NOT NULL AND (gov_is_rh_admin(auth.uid()) OR EXISTS(SELECT 1 FROM employees e JOIN employees g ON g.id=e.gestor_id WHERE e.id=p AND g.user_id=auth.uid()))$$;
CREATE TABLE employee_exams(id uuid PRIMARY KEY, titulo text);
CREATE TABLE employee_exam_scores(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), exam_id uuid, employee_id uuid, nota numeric);
CREATE TABLE employee_pdi(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid, titulo text, progresso int DEFAULT 0);
CREATE TABLE employee_notes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid, conteudo text, privada boolean DEFAULT false);
CREATE TABLE user_flags(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, title text);
CREATE TABLE employee_documents(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid, titulo text, storage_path text, status text DEFAULT 'pendente', obrigatorio boolean DEFAULT false, visivel_colaborador boolean DEFAULT true, uploaded_by uuid);
CREATE TABLE rh_nfse(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid, storage_path text);
CREATE TABLE storage.objects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text, owner_id text, conteudo text, UNIQUE(bucket_id,name));
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$SELECT (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY; ALTER TABLE employee_exams ENABLE ROW LEVEL SECURITY; ALTER TABLE employee_exam_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_pdi ENABLE ROW LEVEL SECURITY; ALTER TABLE employee_notes ENABLE ROW LEVEL SECURITY; ALTER TABLE user_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_documents ENABLE ROW LEVEL SECURITY; ALTER TABLE rh_nfse ENABLE ROW LEVEL SECURITY; ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Colaborador pode ver seus dados" ON employees FOR SELECT USING (user_id=auth.uid());
CREATE POLICY "RH e Admin podem ver todos colaboradores" ON employees FOR SELECT USING (gov_is_rh_admin(auth.uid()));
CREATE POLICY "Colaborador pode atualizar seus dados pessoais" ON employees FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
CREATE POLICY "RH e Admin podem atualizar colaboradores" ON employees FOR UPDATE USING (gov_is_rh_admin(auth.uid()));
CREATE POLICY "Auth read exams" ON employee_exams FOR SELECT USING (auth.role()='authenticated');
CREATE POLICY "Auth insert exams" ON employee_exams FOR INSERT WITH CHECK (auth.role()='authenticated');
CREATE POLICY "Auth update exams" ON employee_exams FOR UPDATE USING (auth.role()='authenticated');
CREATE POLICY "Auth delete exams" ON employee_exams FOR DELETE USING (auth.role()='authenticated');
CREATE POLICY "Auth read scores" ON employee_exam_scores FOR SELECT USING (auth.role()='authenticated');
CREATE POLICY "Auth insert scores" ON employee_exam_scores FOR INSERT WITH CHECK (auth.role()='authenticated');
CREATE POLICY "Auth update scores" ON employee_exam_scores FOR UPDATE USING (auth.role()='authenticated');
CREATE POLICY "Auth delete scores" ON employee_exam_scores FOR DELETE USING (auth.role()='authenticated');
CREATE POLICY "Authenticated can insert PDI" ON employee_pdi FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update PDI" ON employee_pdi FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Employee can view own PDIs" ON employee_pdi FOR SELECT TO authenticated USING (employee_id IN (SELECT id FROM employees WHERE user_id=auth.uid()));
CREATE POLICY "RH e Admin podem gerenciar notas" ON employee_notes FOR ALL USING (gov_is_rh_admin(auth.uid()));
CREATE POLICY "Colaborador pode ver notas nao privadas" ON employee_notes FOR SELECT USING (EXISTS(SELECT 1 FROM employees e WHERE e.id=employee_id AND e.user_id=auth.uid()) AND privada=false);
CREATE POLICY "Admins and managers can manage flags" ON user_flags FOR ALL USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager'));
CREATE POLICY "Users can view own flags" ON user_flags FOR SELECT USING (user_id=auth.uid());
CREATE POLICY "RH e Admin podem gerenciar documentos" ON employee_documents FOR ALL USING (gov_is_rh_admin(auth.uid()));
CREATE POLICY "Colaborador pode enviar seus documentos" ON employee_documents FOR INSERT WITH CHECK (EXISTS(SELECT 1 FROM employees e WHERE e.id=employee_id AND e.user_id=auth.uid()));
CREATE POLICY "Colaborador pode ver seus documentos visiveis" ON employee_documents FOR SELECT USING (EXISTS(SELECT 1 FROM employees e WHERE e.id=employee_id AND e.user_id=auth.uid()) AND visivel_colaborador=true);
CREATE POLICY "RH e Admin podem gerenciar NFSe" ON rh_nfse FOR ALL USING (gov_is_rh_admin(auth.uid()));
CREATE POLICY "Colaborador pode ver suas NFSe" ON rh_nfse FOR SELECT USING (EXISTS(SELECT 1 FROM employees e WHERE e.id=employee_id AND e.user_id=auth.uid()));
CREATE POLICY "RH e admins podem visualizar arquivos user-files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='user-files' AND (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'rh') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador')));
CREATE POLICY "Admin/Manager/Coordenador upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id='user-files' AND (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'coordenador')));
CREATE POLICY "RH envia contratos PJ user-files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='user-files' AND has_role(auth.uid(),'rh') AND (storage.foldername(name))[2]='contratos-pj');
CREATE POLICY "Colaborador visualiza apenas seus arquivos user-files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='user-files' AND is_my_employee_folder((storage.foldername(name))[1]));
CREATE POLICY "Colaboradores podem atualizar suas NFSe" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='user-files' AND (storage.foldername(name))[1] IN (SELECT id::text FROM employees WHERE user_id=auth.uid()));
CREATE POLICY "Colaboradores podem fazer upload de suas NFSe" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='user-files' AND (storage.foldername(name))[1] IN (SELECT id::text FROM employees WHERE user_id=auth.uid()));
CREATE FUNCTION employees_block_self_sensitive_update() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RETURN NEW; END$$;
CREATE TRIGGER trg_employees_block_self_sensitive_update BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION employees_block_self_sensitive_update();
-- Simula as RPCs de PDI por função (gov_private, SECURITY DEFINER).
CREATE FUNCTION gov_private.pdi_gerar_teste(p uuid) RETURNS uuid LANGUAGE sql SECURITY DEFINER AS $$INSERT INTO public.employee_pdi(employee_id,titulo) VALUES (p,'PDI do modelo') RETURNING id$$;
INSERT INTO user_roles VALUES ('${U.admin}','admin'),('${U.rh}','rh'),('${U.gestor}','manager');
INSERT INTO employees(id,user_id,profile_id,nome_completo,gestor_id,observacao_geral) VALUES
 ('${E.gestor}','${U.gestor}',NULL,'Gestor',NULL,NULL),('${E.colab}','${U.colab}',NULL,'Colaborador','${E.gestor}','Observação sigilosa do RH'),
 ('${E.outro}','${U.outro}',NULL,'Outro',NULL,NULL),('${E.perfil}',NULL,'${U.perfil}','Só perfil','${E.gestor}',NULL);
INSERT INTO employee_exams VALUES ('${X.p1}','Prova 1'),('${X.p2}','Prova 2');
INSERT INTO employee_exam_scores(exam_id,employee_id,nota) VALUES ('${X.p1}','${E.colab}',8),('${X.p1}','${E.outro}',5),('${X.p2}','${E.outro}',6),('${X.p2}','${E.perfil}',9);
INSERT INTO employee_pdi(employee_id,titulo) VALUES ('${E.colab}','Meta do colaborador'),('${E.outro}','Meta do outro');
INSERT INTO employee_notes(employee_id,conteudo,privada) VALUES ('${E.colab}','Nota antiga não privada',false);
INSERT INTO user_flags(user_id,title) VALUES ('${U.colab}','Flag antiga');
INSERT INTO employee_documents(employee_id,titulo,storage_path,status,visivel_colaborador) VALUES
 ('${E.colab}','Contrato PJ','${E.colab}/contratos-pj/c1.pdf','aprovado',true),('${E.colab}','Parecer interno','${E.colab}/parecer.pdf','aprovado',false);
INSERT INTO rh_nfse(employee_id,storage_path) VALUES ('${E.colab}','${E.colab}/nfse-rh.pdf');
INSERT INTO storage.objects(bucket_id,name,owner_id,conteudo) VALUES
 ('user-files','${E.colab}/nfse-2026-11.pdf','${U.colab}','original'),('user-files','${E.colab}/contratos-pj/c1.pdf','${U.rh}','original'),
 ('user-files','${E.colab}/contratos-pj/distrato-sem-registro.pdf','${U.rh}','original'),('user-files','${E.colab}/parecer.pdf','${U.rh}','original'),
 ('user-files','${E.colab}/nfse-rh.pdf','${U.rh}','original'),('user-files','${E.outro}/nfse-2026-11.pdf','${U.outro}','original');`);

await db.exec(readFileSync(MIGRACAO, 'utf8'));
await db.exec(`GRANT USAGE ON SCHEMA public, auth, storage, gov_private TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public, storage TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public, auth, storage, gov_private TO authenticated;`);

const como = async (uid: string) => { await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid}',false); SET ROLE authenticated;`); };
const linhas = async (sql: string) => (await db.query<any>(sql)).rows;
const afetadas = async (sql: string) => (await db.query(sql)).affectedRows ?? 0;
const recusa = async (sql: string, motivo = /row-level security|Apenas Admin ou RH/) => { await a.rejects(() => db.query(sql), motivo); };

// 1) Provas e notas
await como(U.colab);
a.deepEqual((await linhas('SELECT employee_id FROM employee_exam_scores')).map(r => r.employee_id), [E.colab]);
a.deepEqual((await linhas('SELECT id FROM employee_exams')).map(r => r.id), [X.p1]);
await recusa(`INSERT INTO employee_exams VALUES (gen_random_uuid(),'Prova falsa')`);
await recusa(`INSERT INTO employee_exam_scores(exam_id,employee_id,nota) VALUES ('${X.p2}','${E.colab}',10)`);
a.equal(await afetadas('UPDATE employee_exam_scores SET nota=10'), 0);
a.equal(await afetadas('DELETE FROM employee_exam_scores'), 0);
a.equal(await afetadas(`UPDATE employee_exams SET titulo='x'`), 0);
a.equal(await afetadas('DELETE FROM employee_exams'), 0);
await como(U.perfil);
a.deepEqual((await linhas('SELECT exam_id FROM employee_exam_scores')).map(r => r.exam_id), [X.p2]);
a.deepEqual((await linhas('SELECT id FROM employee_exams')).map(r => r.id), [X.p2]);
await como(U.gestor);
a.equal((await linhas('SELECT 1 FROM employee_exam_scores')).length, 0);
for (const quem of [U.admin, U.rh]) {
  await como(quem);
  a.equal((await linhas('SELECT 1 FROM employee_exam_scores')).length, 4);
  a.equal((await linhas('SELECT 1 FROM employee_exams')).length, 2);
  a.equal(await afetadas(`INSERT INTO employee_exams VALUES (gen_random_uuid(),'Prova nova')`), 1);
  a.equal(await afetadas(`UPDATE employee_exam_scores SET nota=nota WHERE employee_id='${E.colab}'`), 1);
  a.equal(await afetadas(`DELETE FROM employee_exams WHERE titulo='Prova nova'`), 1);
}
console.log('OK 1 provas: colaborador só lê as próprias notas e provas; admin/RH fazem tudo');

// 2) PDI
await como(U.colab);
a.equal((await linhas('SELECT 1 FROM employee_pdi')).length, 1);
await recusa(`INSERT INTO employee_pdi(employee_id,titulo) VALUES ('${E.colab}','PDI inventado')`);
a.equal(await afetadas('UPDATE employee_pdi SET progresso=100'), 0);
a.ok((await linhas(`SELECT gov_private.pdi_gerar_teste('${E.colab}') id`))[0].id);
await como(U.gestor);
a.equal((await linhas('SELECT 1 FROM employee_pdi')).length, 2);
a.equal(await afetadas(`INSERT INTO employee_pdi(employee_id,titulo) VALUES ('${E.colab}','PDI do gestor')`), 1);
a.equal(await afetadas(`UPDATE employee_pdi SET progresso=50 WHERE employee_id='${E.colab}'`), 3);
await recusa(`INSERT INTO employee_pdi(employee_id,titulo) VALUES ('${E.outro}','Fora da equipe')`);
a.equal(await afetadas(`UPDATE employee_pdi SET progresso=50 WHERE employee_id='${E.outro}'`), 0);
for (const quem of [U.admin, U.rh]) {
  await como(quem);
  a.equal((await linhas('SELECT DISTINCT employee_id FROM employee_pdi')).length, 2);
  a.equal(await afetadas(`INSERT INTO employee_pdi(employee_id,titulo) VALUES ('${E.outro}','PDI do RH')`), 1);
  a.equal(await afetadas(`UPDATE employee_pdi SET progresso=10 WHERE employee_id='${E.outro}'`) >= 2, true);
}
console.log('OK 2 PDI: colaborador não insere nem altera; gestor só dos liderados; admin/RH qualquer; geração por função segue funcionando');

// 3) Arquivos
const nomes = async () => (await linhas(`SELECT name FROM storage.objects ORDER BY name`)).map(r => r.name);
await como(U.colab);
a.deepEqual(await nomes(), [`${E.colab}/contratos-pj/c1.pdf`, `${E.colab}/nfse-2026-11.pdf`, `${E.colab}/nfse-rh.pdf`]);
a.equal(await afetadas(`UPDATE storage.objects SET conteudo='reenviado' WHERE name='${E.colab}/nfse-2026-11.pdf'`), 1);
a.equal(await afetadas(`UPDATE storage.objects SET conteudo='adulterado' WHERE name<>'${E.colab}/nfse-2026-11.pdf'`), 0);
await recusa(`UPDATE storage.objects SET name='${E.colab}/contratos-pj/falso.pdf' WHERE name='${E.colab}/nfse-2026-11.pdf'`);
a.equal(await afetadas(`INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES ('user-files','${E.colab}/doc-1.pdf','${U.colab}')`), 1);
a.equal(await afetadas(`INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES ('user-files','rh-tickets/${E.colab}/1.pdf','${U.colab}')`), 1);
await recusa(`INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES ('user-files','${E.colab}/contratos-pj/falso.pdf','${U.colab}')`);
await recusa(`INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES ('user-files','${E.outro}/x.pdf','${U.colab}')`);
await recusa(`INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES ('user-files','rh-tickets/${E.outro}/1.pdf','${U.colab}')`);
a.equal((await nomes()).length, 5);
await como(U.outro);
a.deepEqual(await nomes(), [`${E.outro}/nfse-2026-11.pdf`]);
for (const quem of [U.admin, U.rh]) { await como(quem); a.equal((await nomes()).length, 8); }
await db.exec('RESET ROLE');
a.deepEqual((await linhas(`SELECT DISTINCT conteudo FROM storage.objects WHERE owner_id='${U.rh}'`)).map(r => r.conteudo), ['original']);
console.log('OK 3 arquivos: colaborador lê só o que enviou ou o que o RH liberou; não sobrescreve arquivo do RH; contratos-pj bloqueado');

// 4) Observação geral
a.equal((await linhas(`SELECT observacao_geral FROM employees WHERE id='${E.colab}'`))[0].observacao_geral, null);
await como(U.colab);
a.equal((await linhas('SELECT 1 FROM employee_observacoes_rh')).length, 0);
await recusa(`INSERT INTO employee_observacoes_rh(employee_id,observacao) VALUES ('${E.colab}','minha versão')`);
await recusa(`UPDATE employees SET observacao_geral='alterado por mim' WHERE id='${E.colab}'`);
a.equal(await afetadas(`UPDATE employees SET telefone='11999990000' WHERE id='${E.colab}'`), 1);
for (const quem of [U.admin, U.rh]) {
  await como(quem);
  a.equal((await linhas(`SELECT observacao FROM employee_observacoes_rh WHERE employee_id='${E.colab}'`))[0].observacao.startsWith('Observação'), true);
  a.equal(await afetadas(`UPDATE employee_observacoes_rh SET observacao='Observação revisada' WHERE employee_id='${E.colab}'`), 1);
  a.equal(await afetadas(`INSERT INTO employee_observacoes_rh(employee_id,observacao) VALUES ('${E.outro}','x') ON CONFLICT (employee_id) DO UPDATE SET observacao=excluded.observacao`), 1);
}
console.log('OK 4 observação: movida para tabela só de admin/RH; colaborador não lê nem altera; dados pessoais seguem editáveis');

// 5) Notas
await como(U.colab);
a.equal((await linhas('SELECT 1 FROM employee_notes')).length, 0);
await como(U.rh);
a.equal((await linhas('SELECT 1 FROM employee_notes')).length, 1);
a.equal(await afetadas(`INSERT INTO employee_notes(employee_id,conteudo,visivel_colaborador) VALUES ('${E.colab}','Feedback liberado',true),('${E.colab}','Nota interna',false)`), 2);
await como(U.colab);
a.deepEqual((await linhas('SELECT conteudo FROM employee_notes')).map(r => r.conteudo), ['Feedback liberado']);
await como(U.outro);
a.equal((await linhas('SELECT 1 FROM employee_notes')).length, 0);
console.log('OK 5 notas: existentes ficaram ocultas; colaborador só lê as marcadas como visíveis');

// 6) Flags
await como(U.colab);
a.equal((await linhas('SELECT 1 FROM user_flags')).length, 0);
for (const quem of [U.admin, U.gestor]) { await como(quem); a.equal((await linhas('SELECT 1 FROM user_flags')).length, 1); }
console.log('OK 6 flags: colaborador não lê; admin/manager como antes');

// 7) Documentos enviados pelo colaborador
await como(U.colab);
const doc = (extra: string, vals: string, emp = E.colab) => `INSERT INTO employee_documents(employee_id,titulo,uploaded_by${extra}) VALUES ('${emp}','RG','${U.colab}'${vals})`;
a.equal(await afetadas(doc('', '')), 1);
await recusa(doc(',status', `,'aprovado'`));
await recusa(doc(',visivel_colaborador', ',false'));
await recusa(doc(',obrigatorio', ',true'));
await recusa(doc('', '', E.outro));
await recusa(`INSERT INTO employee_documents(employee_id,titulo,uploaded_by) VALUES ('${E.colab}','RG','${U.rh}')`);
await recusa(`INSERT INTO employee_documents(employee_id,titulo) VALUES ('${E.colab}','RG')`);
await como(U.rh);
a.equal(await afetadas(`INSERT INTO employee_documents(employee_id,titulo,status,obrigatorio,visivel_colaborador,uploaded_by) VALUES ('${E.colab}','Advertência','aprovado',true,false,'${U.rh}')`), 1);
console.log('OK 7 documentos: colaborador só envia para si, pendente, visível e não obrigatório; RH sem restrição');
await db.close();
