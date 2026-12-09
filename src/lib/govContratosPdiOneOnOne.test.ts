// Contratos PJ, admissão a partir do contrato, PDI por função e 1:1 mensal.
// SQL real da migração em PostgreSQL isolado: nunca toca o banco conectado. Rode com: bun src/lib/govContratosPdiOneOnOne.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';

const MIGRACAO = process.env.MIGRACAO_TESTE || new URL('../../supabase/migrations/20261209203404_4cfbd4c7-1f20-4f9f-ab34-d6e714575283.sql', import.meta.url);
const MIGRACAO_DISTRATO = process.env.MIGRACAO_DISTRATO || new URL('../../supabase/migrations/20261209221403_bf62a1e3-b381-4960-9998-343fc885b94c.sql', import.meta.url);
const db = new PGlite({ extensions: { unaccent } });
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const rh = u(1), gestorU = u(2), bruno = u(3), cleiton = u(4), rodrigoU = u(5), outro = u(6);
const eGestor = u(102), eBruno = u(103), eCleiton = u(104), eRodrigo = u(105), eJoao = u(106), eGiulio = u(107), eLet1 = u(108), eLet2 = u(109), eAlex = u(110), eElna = u(111);
await db.exec(`
CREATE EXTENSION unaccent;
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated; CREATE SCHEMA gov_private; GRANT USAGE ON SCHEMA gov_private TO authenticated;
CREATE SCHEMA storage; CREATE TABLE storage.objects(bucket_id text, name text); ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
INSERT INTO auth.users VALUES('${rh}'),('${gestorU}'),('${bruno}'),('${cleiton}'),('${rodrigoU}'),('${outro}');
CREATE TYPE app_role AS ENUM('admin','rh','manager','sdr');
CREATE TABLE user_roles(user_id uuid, role app_role); INSERT INTO user_roles VALUES('${rh}','rh');
CREATE FUNCTION has_role(_u uuid, _r app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r) $$;
CREATE FUNCTION gov_is_rh_admin(_uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT has_role(_uid,'admin') OR has_role(_uid,'rh') $$;
CREATE TABLE employees(id uuid PRIMARY KEY, user_id uuid, profile_id uuid, nome_completo text NOT NULL, status text DEFAULT 'ativo', data_admissao date, data_demissao date, cargo text, departamento text, gestor_id uuid);
CREATE TABLE employee_documents(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), tipo_documento text NOT NULL, titulo text NOT NULL, descricao text, storage_path text, data_emissao date, status text, obrigatorio boolean, visivel_colaborador boolean, uploaded_by uuid);
CREATE TABLE employee_pdi(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), titulo text NOT NULL, descricao text, categoria text, status text NOT NULL DEFAULT 'nao_iniciado', prioridade text, data_inicio date, data_prevista date, progresso int, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(), created_by uuid);
CREATE TABLE audit_logs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, action text NOT NULL, table_name text NOT NULL, record_id uuid, old_data jsonb, new_data jsonb, created_at timestamptz DEFAULT now());
CREATE TABLE alertas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text NOT NULL, titulo text NOT NULL, descricao text, user_id uuid NOT NULL REFERENCES auth.users(id), metadata jsonb);
CREATE TABLE feriados(data date);
CREATE FUNCTION _auditoria_dia_util(p_data date) RETURNS boolean LANGUAGE sql STABLE AS $$ select extract(isodow from p_data) between 1 and 5 and not exists(select 1 from feriados f where f.data = p_data) $$;
CREATE FUNCTION gov_meu_employee() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT id FROM employees WHERE status='ativo' AND user_id=auth.uid() LIMIT 1 $$;
CREATE FUNCTION gov_superior_imediato(_e uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT g.id FROM employees e JOIN employees g ON g.id=e.gestor_id AND g.status='ativo' WHERE e.id=_e $$;
CREATE FUNCTION gov_dossie_gestor(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT gov_is_rh_admin(auth.uid()) OR gov_superior_imediato(p)=gov_meu_employee() $$;
CREATE TABLE gov_dossie_registros(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL, tipo text NOT NULL, titulo text NOT NULL, conteudo text NOT NULL, ocorrido_em timestamptz NOT NULL DEFAULT now(), status text NOT NULL DEFAULT 'registrado', confidencial boolean NOT NULL DEFAULT false, anexos jsonb NOT NULL DEFAULT '[]', original_id uuid, created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON gov_dossie_registros TO authenticated; ALTER TABLE gov_dossie_registros ENABLE ROW LEVEL SECURITY;
CREATE POLICY ler ON gov_dossie_registros FOR SELECT TO authenticated USING (gov_dossie_gestor(employee_id) OR employee_id=gov_meu_employee());
CREATE POLICY criar ON gov_dossie_registros FOR INSERT TO authenticated WITH CHECK (gov_dossie_gestor(employee_id));
CREATE TABLE gov_dossie_ciencias(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), registro_id uuid NOT NULL REFERENCES gov_dossie_registros(id), user_id uuid NOT NULL DEFAULT auth.uid(), decisao text NOT NULL, comentario text NOT NULL DEFAULT '');
GRANT SELECT, INSERT ON gov_dossie_ciencias TO authenticated;
GRANT SELECT ON employees TO authenticated;
INSERT INTO employees(id,user_id,nome_completo,status,data_admissao,data_demissao,departamento,gestor_id) VALUES
 ('${eGestor}','${gestorU}','Gestora Teste','ativo','2024-01-01',NULL,'BU - Consórcio',NULL),
 ('${eBruno}','${bruno}','Bruno de Souza Albuquerque','ativo','2026-06-01',NULL,'BU - Consórcio','${eGestor}'),
 ('${eCleiton}','${cleiton}','Cleiton Lima','ativo',NULL,NULL,'BU - Consórcio','${eGestor}'),
 ('${eRodrigo}','${rodrigoU}','  rodrigo dos santos MARTINHO ','ativo',NULL,NULL,NULL,'${eGestor}'),
 ('${eJoao}',NULL,'João Pedro Martins Vieira','ativo','2024-08-01',NULL,NULL,NULL),
 ('${eGiulio}',NULL,'Giulio Carlo Carotti','desligado','2026-08-03',NULL,'BU - Solar',NULL),
 ('${eLet1}',NULL,'Leticia Faustino','ativo',NULL,NULL,NULL,NULL),('${eLet2}',NULL,'Leticia Faustino','ativo',NULL,NULL,NULL,NULL),
 ('${eAlex}',NULL,'Alexsandro Dias dos Santos','ativo',NULL,NULL,NULL,NULL),
 ('${eElna}',NULL,'ELNATHAN GONÇALVES DO NASCIMENTO','ativo',NULL,NULL,'BU - Solar',NULL);
INSERT INTO employee_pdi(employee_id,titulo,status) VALUES('${eElna}','PDI já aberto','em_andamento');
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));

const q = async <T,>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const como = async <T,>(uid: string, sql: string, p: unknown[] = []) => {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid}'`);
  try { return (await db.query<T>(sql, p)).rows; } finally { await db.exec(`RESET ROLE; SET test.uid=''`); }
};
const nega = async (uid: string, sql: string, p: unknown[], motivo: RegExp) => assert.rejects(() => como(uid, sql, p), motivo);

// 1. Carga: 45 documentos; a coluna Documento define a função; função atual = contrato mais recente (empate → maior início).
assert.equal((await q<{ n: number }>('SELECT count(*)::int n FROM gov_contratos_pj'))[0].n, 45);
const pessoas = await q<any>('SELECT * FROM gov_private.contratos_pessoas()');
assert.equal(pessoas.length, 29);
const p = (chave: string) => pessoas.find(x => x.pessoa_chave === chave);
assert.equal(p('rodrigo dos santos martinho').funcao_atual, 'Closer R01');
assert.equal(p('caroline aparecida teixeira correa panhan').documento_atual, 'v2 SDR R01 Incorporador (substituicao)');
assert.equal(p('caroline aparecida teixeira correa panhan').nivel_atual, 'SDR03');
assert.equal(p('ithaline clara dos santos').modelo_chave, null); assert.equal(p('ithaline clara dos santos').so_modelo_antigo, true);
assert.equal(p('antony elias monteiro da silva').total, 2); // Barbosa e Monteiro são a mesma pessoa
const dia = (d: Date) => d.toISOString().slice(0, 10);
assert.equal(dia(p('caroline rodrigues de souza alves').admissao_sugerida), '2025-09-24'); // distrato "firmado em" é a menor data
assert.equal(dia(p('mayara souza bernasconi').admissao_sugerida), '2026-03-10'); // v2 sem início não conta
assert.equal(p('giulio carlo carotti').status_contratual, 'distrato'); assert.equal(p('andre dos santos duarte').status_contratual, 'distrato');
assert.equal(p('bruno de souza albuquerque').status_contratual, 'ativo'); assert.equal(p('ygor ferreira macedo').status_contratual, 'ex_parceiro');

// 2. Só RH/admin vincula; ninguém mais lê a conferência.
await nega(bruno, 'SELECT gov_contratos_vincular()', [], /Somente RH/);
await nega(bruno, 'SELECT gov_contratos_conferencia()', [], /Somente RH/);
const antes = (await q<{ n: number }>('SELECT count(*)::int n FROM employees'))[0].n;
const v = (await como<{ r: any }>(rh, 'SELECT gov_contratos_vincular() r'))[0].r;
// Nome completo: Bruno, Rodrigo (maiúsculas/espaços), João Pedro, Giulio, Alexsandro, Elnathan. Primeiro+último: Cleiton Lima. Leticia Faustino ×2: pendente.
assert.equal(v.vinculados, 6); assert.equal(v.divergentes, 1); assert.equal(v.pendentes, 22);
assert.equal((await q<{ n: number }>('SELECT count(*)::int n FROM employees'))[0].n, antes); // nunca cria colaborador
assert.equal((await q<any>(`SELECT DISTINCT vinculo_status s FROM gov_contratos_pj WHERE pessoa_chave='cleiton anacleto lima'`))[0].s, 'divergente');
assert.equal((await q<any>(`SELECT count(employee_id)::int n FROM gov_contratos_pj WHERE pessoa_chave='leticia correia faustino'`))[0].n, 0);

// 3. Admissão: preenche só quando vazia, nunca sobrescreve; demissão só para quem já está desligado; status nunca muda.
const emp = async (id: string) => (await q<any>('SELECT status, data_admissao::text adm, data_demissao::text dem FROM employees WHERE id=$1', [id]))[0];
assert.equal((await emp(eRodrigo)).adm, '2026-08-13'); // vazia → menor início
assert.equal((await emp(eBruno)).adm, '2026-06-01'); // já havia: fica divergente, não sobrescreve
assert.equal((await emp(eCleiton)).adm, null); // vínculo por primeiro+último nome ainda não confirmado
assert.equal((await emp(eGiulio)).dem, '2026-09-11'); assert.equal((await emp(eGiulio)).adm, '2026-08-03');
assert.equal((await emp(eAlex)).dem, null); assert.equal((await emp(eAlex)).status, 'ativo'); // distrato com cadastro ativo: só sinaliza
assert.equal(v.admissoes_preenchidas, 3); assert.equal(v.demissoes_preenchidas, 1);
const conf = (await como<{ r: any[] }>(rh, 'SELECT gov_contratos_conferencia() r'))[0].r;
const c = (chave: string) => conf.find(x => x.pessoa_chave === chave);
assert.equal(c('bruno de souza albuquerque').admissao_divergente, true);
assert.ok(c('alexsandro dias dos santos').alertas.includes('Distrato assinado, mas o cadastro está ativo.'));
assert.ok(c('mayara souza bernasconi').alertas.some((a: string) => a.includes('cláusula 6.1')));
await nega(bruno, 'SELECT gov_contrato_aplicar_admissao($1)', [eBruno], /Somente RH/);
await como(rh, 'SELECT gov_contrato_aplicar_admissao($1)', [eBruno]);
assert.equal((await emp(eBruno)).adm, '2026-09-01');
// RH confirma o vínculo por primeiro+último nome → passa a valer e preenche a admissão.
await como(rh, 'SELECT gov_contrato_vincular_manual($1,$2)', ['cleiton anacleto lima', eCleiton]);
assert.equal((await emp(eCleiton)).adm, '2025-05-27');
await nega(rh, 'SELECT gov_contrato_vincular_manual($1,$2)', ['leticia correia faustino', eCleiton], /já está vinculado/);

// 4. Colaborador lê só os próprios contratos; outro usuário não lê nenhum.
assert.equal((await como<any>(bruno, 'SELECT count(*)::int n FROM gov_contratos_pj'))[0].n, 1);
assert.equal((await como<any>(outro, 'SELECT count(*)::int n FROM gov_contratos_pj'))[0].n, 0);
assert.equal((await como<any>(rh, 'SELECT count(*)::int n FROM gov_contratos_pj'))[0].n, 45);
assert.equal((await como<any>(bruno, 'SELECT gov_contrato_admissao_fonte($1) r', [eBruno]))[0].r.documento, 'v2 Closer Consorcio');
assert.equal((await como<any>(outro, 'SELECT gov_contrato_admissao_fonte($1) r', [eBruno]))[0].r, null);

// 5. PDI: gerado para ativo com modelo e sem PDI aberto; não duplica; quem já tinha PDI aberto ou está desligado não recebe.
const pdis = async (id: string) => q<any>(`SELECT d.titulo, d.status, a.ciclo FROM employee_pdi d LEFT JOIN gov_pdi_atribuicoes a ON a.pdi_id=d.id WHERE d.employee_id=$1`, [id]);
assert.equal((await pdis(eRodrigo)).length, 1); assert.match((await pdis(eRodrigo))[0].titulo, /^PDI Closer R01 · Incorporador/); assert.equal((await pdis(eRodrigo))[0].status, 'nao_iniciado');
assert.equal((await pdis(eCleiton)).length, 1); assert.match((await pdis(eCleiton))[0].titulo, /^PDI SDR · Consórcio/);
assert.equal((await pdis(eElna)).length, 1); assert.equal((await pdis(eElna))[0].titulo, 'PDI já aberto');
assert.equal((await pdis(eGiulio)).length, 0);
assert.equal((await como<any>(rh, 'SELECT gov_pdi_gerar() n'))[0].n, 0);
await nega(bruno, 'SELECT gov_pdi_gerar()', [], /Somente RH/);
await nega(bruno, `SELECT gov_pdi_modelo_salvar((SELECT id FROM gov_pdi_modelos LIMIT 1), '{}'::jsonb)`, [], /Somente RH/);
assert.equal((await como<any>(gestorU, 'SELECT gov_pdi_colaborador($1) r', [eBruno]))[0].r.length, 1);
await nega(outro, 'SELECT gov_pdi_colaborador($1)', [eBruno], /Sem acesso/);

// 6. Anexo: caminho tem de ser da pasta do colaborador; cria um documento visível a ele e não duplica.
const idBruno = (await q<any>(`SELECT id FROM gov_contratos_pj WHERE pessoa_chave='bruno de souza albuquerque'`))[0].id;
await nega(rh, 'SELECT gov_contrato_anexar($1,$2)', [idBruno, 'sem-vinculo/contratos-pj/x.pdf'], /Caminho/);
await como(rh, 'SELECT gov_contrato_anexar($1,$2)', [idBruno, `${eBruno}/contratos-pj/${idBruno}.pdf`]);
await como(rh, 'SELECT gov_contrato_anexar($1,$2)', [idBruno, `${eBruno}/contratos-pj/${idBruno}.pdf`]);
const docs = await q<any>('SELECT tipo_documento, visivel_colaborador FROM employee_documents WHERE employee_id=$1', [eBruno]);
assert.equal(docs.length, 1); assert.equal(docs[0].tipo_documento, 'contrato_pj'); assert.equal(docs[0].visivel_colaborador, true);
const idLet = (await q<any>(`SELECT id FROM gov_contratos_pj WHERE pessoa_chave='leticia correia faustino'`))[0].id;
await como(rh, 'SELECT gov_contrato_anexar($1,$2)', [idLet, `sem-vinculo/contratos-pj/${idLet}.pdf`]); // pendente: guarda sem criar documento
assert.equal((await q<any>('SELECT document_id FROM gov_contratos_pj WHERE id=$1', [idLet]))[0].document_id, null);

// 7. 1:1 mensal. Abre a competência para todos os ativos, sem aviso retroativo; com aviso, não repete.
const mes = (await q<any>('SELECT gov_private.competencia_atual() c'))[0].c as string;
assert.equal((await q<any>('SELECT gov_private.one_on_one_abrir($1,false) r', [mes]))[0].r.criadas, 9); // 9 ativos (Giulio desligado fica fora)
assert.equal((await q<any>('SELECT count(*)::int n FROM alertas'))[0].n, 0);
await q('SELECT gov_private.one_on_one_abrir($1,true)', [mes]);
const avisos = (await q<any>('SELECT count(*)::int n FROM alertas'))[0].n;
assert.equal(avisos, 5); // Gestora (1 aviso como gestora + 1 como colaboradora), Bruno, Cleiton, Rodrigo
await q('SELECT gov_private.one_on_one_abrir($1,true)', [mes]);
assert.equal((await q<any>('SELECT count(*)::int n FROM alertas'))[0].n, avisos);
const st = async (id: string, comp = mes) => (await q<any>('SELECT status, cobranca_gestor_em FROM gov_one_on_one_competencias WHERE employee_id=$1 AND competencia=$2', [id, comp]))[0];
const registrar = (uid: string, id: string, campos: (string | null)[] = ['Fortes', 'Desenvolver', 'PDI ok', 'Combinados'], comp: string | null = null) =>
  como<{ id: string }>(uid, 'SELECT gov_one_on_one_registrar($1,$2,now(),$3,$4,$5,$6,$7) id', [id, comp, 'Pauta', ...campos]);
// Colega ou o próprio não registram; sem fechamento mensal não registra.
await assert.rejects(() => registrar(cleiton, eBruno), /gestor direto ou o RH/);
await assert.rejects(() => registrar(bruno, eBruno), /gestor direto ou o RH/);
await assert.rejects(() => registrar(gestorU, eBruno, ['Fortes', ' ', 'PDI', 'Combinados']), /fechamento mensal/);
// 1:1 comum do dossiê (sem fechamento) não muda a competência.
await como(gestorU, `INSERT INTO gov_dossie_registros(employee_id,tipo,titulo,conteudo) VALUES($1,'one_on_one','Conversa','sem fechamento')`, [eBruno]);
assert.equal((await st(eBruno)).status, 'pendente');
// Cobrança do gestor: uma vez, só pendente.
await como(bruno, 'SELECT gov_one_on_one_cobrar($1)', [mes]);
assert.ok((await st(eBruno)).cobranca_gestor_em);
assert.equal((await q<any>(`SELECT count(*)::int n FROM alertas WHERE metadata->>'kind'='one_on_one_cobranca' AND user_id=$1`, [gestorU]))[0].n, 1);
await nega(bruno, 'SELECT gov_one_on_one_cobrar($1)', [mes], /já cobrou/);
// Gestor direto registra com fechamento → Realizado; ciência do colaborador → Concluído.
const reg = (await registrar(gestorU, eBruno))[0].id;
assert.equal((await st(eBruno)).status, 'realizado');
assert.match((await q<any>('SELECT conteudo FROM gov_dossie_registros WHERE id=$1', [reg]))[0].conteudo, /FECHAMENTO MENSAL/);
await nega(bruno, 'SELECT gov_one_on_one_cobrar($1)', [mes], /pendente do mês atual/);
await como(bruno, `INSERT INTO gov_dossie_ciencias(registro_id,decisao) VALUES($1,'recusou')`, [reg]);
assert.equal((await st(eBruno)).status, 'realizado'); // recusa não conclui
await como(bruno, `INSERT INTO gov_dossie_ciencias(registro_id,decisao) VALUES($1,'ciente')`, [reg]);
assert.equal((await st(eBruno)).status, 'concluido');
await assert.rejects(() => registrar(gestorU, eBruno), /já está concluído/);
// RH registra em nome do gestor.
const regRh = (await registrar(rh, eCleiton))[0].id;
assert.equal((await q<any>('SELECT em_nome_do_gestor e FROM gov_one_on_one_fechamentos WHERE registro_id=$1', [regRh]))[0].e, true);
// Mês anterior sem conclusão aparece como Atrasado; meses sem competência ficam "sem registro".
const anterior = (await q<any>(`SELECT to_char(to_date($1,'YYYY-MM') - interval '1 month','YYYY-MM') c`, [mes]))[0].c;
await q('SELECT gov_private.one_on_one_abrir($1,false)', [anterior]);
const resumo = (await como<any>(rodrigoU, 'SELECT gov_one_on_one_resumo($1) r', [eRodrigo]))[0].r;
assert.equal(resumo.meses.length, 12); assert.equal(resumo.meses[11].status, 'pendente'); assert.equal(resumo.meses[10].status, 'atrasado'); assert.equal(resumo.meses[0].status, 'sem_registro');
assert.equal(resumo.gestor_nome, 'Gestora Teste'); assert.equal(resumo.pode_cobrar, true); assert.equal(resumo.pode_registrar, false);
await nega(bruno, 'SELECT gov_one_on_one_resumo($1)', [eRodrigo], /Sem acesso/);
// Gestor vê os liderados; RH vê a aderência; colaborador comum não vê o painel.
const lid = (await como<any>(gestorU, 'SELECT gov_one_on_one_liderados(NULL) r'))[0].r;
assert.deepEqual(lid.map((x: any) => x.status).sort(), ['concluido', 'pendente', 'realizado']);
assert.equal((await como<any>(rh, 'SELECT gov_one_on_one_aderencia(NULL) r'))[0].r.length, 9);
await nega(bruno, 'SELECT gov_one_on_one_aderencia(NULL)', [], /Somente RH/);
// Funções internas não ficam expostas a usuários logados.
await nega(bruno, 'SELECT gov_private.contratos_vincular_core()', [], /permission denied/);
await nega(bruno, `SELECT gov_private.one_on_one_abrir('2026-12', true)`, [], /permission denied/);
// 8. Desligados com distrato (segunda migração). Demissão vazia recebe a rescisão mesmo com cadastro ativo; o status nunca muda sozinho.
await db.exec(readFileSync(MIGRACAO_DISTRATO, 'utf8'));
assert.equal((await st(eAlex)).status, 'pendente'); // tinha competência aberta antes da regra
await q('SELECT gov_private.contratos_aplicar_datas(NULL)');
assert.equal((await emp(eAlex)).dem, '2026-05-25'); assert.equal((await emp(eAlex)).status, 'ativo');
// Quem tem distrato sai do 1:1 mensal: a competência pendente é retirada, não é recriada e ninguém é avisado.
const avisosAntes = (await q<any>('SELECT count(*)::int n FROM alertas'))[0].n;
assert.equal((await q<any>('SELECT gov_private.one_on_one_abrir($1,true) r', [mes]))[0].r.criadas, 0);
assert.equal(await st(eAlex), undefined);
assert.equal((await q<any>('SELECT count(*)::int n FROM alertas'))[0].n, avisosAntes);
assert.equal((await st(eBruno)).status, 'concluido'); // os demais ficam como estavam
// PDI automático continua sem alcançar quem tem distrato.
await como(rh, 'SELECT gov_pdi_gerar()'); assert.equal((await pdis(eAlex)).length, 0);
// Conferência: quem só tem distrato não leva a falta do contrato original como alerta; o cadastro ativo continua sinalizado.
const conf2 = (await como<{ r: any[] }>(rh, 'SELECT gov_contratos_conferencia() r'))[0].r;
const c2 = (chave: string) => conf2.find(x => x.pessoa_chave === chave);
assert.equal(c2('andre dos santos duarte').so_distrato, true); assert.deepEqual(c2('andre dos santos duarte').alertas, []);
assert.equal(c2('alexsandro dias dos santos').so_distrato, false);
assert.ok(c2('alexsandro dias dos santos').alertas.includes('Distrato assinado, mas o cadastro está ativo.'));
assert.ok(c2('mayara souza bernasconi').alertas.some((a: string) => a.includes('cláusula 6.1')));
console.log('ok — contratos PJ, admissão, PDI por função e 1:1 mensal');
