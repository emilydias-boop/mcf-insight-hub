// Linha do tempo do Cliente 360 (Últimas interações, Interações e Histórico): atividades do CRM guardam o
// negócio como texto e o resumo de IA das ligações é jsonb; a leitura não pode falhar por tipo.
// SQL real da migração em PostgreSQL isolado (nunca toca o banco conectado). Rode com: bun src/lib/cliente360Timeline.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../../supabase/migrations/', import.meta.url);
const MIGRACAO = new URL(readdirSync(dir).filter((f) => readFileSync(new URL(f, dir), 'utf8').includes('FUNCTION public.cliente_timeline(')).sort().pop()!, dir);
const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const PV = 'b05a0000-0000-4000-8000-000000000002';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE TABLE profiles(id uuid PRIMARY KEY, full_name text);
CREATE TABLE crm_origins(id uuid PRIMARY KEY, display_name text, name text);
CREATE TABLE crm_deals(id uuid PRIMARY KEY, contact_id uuid, origin_id uuid, owner_profile_id uuid, created_at timestamptz DEFAULT '2026-01-01');
CREATE TABLE deal_activities(deal_id text, activity_type text, from_stage text, to_stage text, description text, user_id uuid, created_at timestamptz DEFAULT '2026-02-01');
CREATE TABLE gerente_historico(deal_id uuid, alterado_em timestamptz, gerente_anterior_id uuid, gerente_novo_id uuid, alterado_por uuid);
CREATE TABLE calls(contact_id uuid, deal_id uuid, started_at timestamptz, created_at timestamptz DEFAULT '2026-03-01', outcome text, status text, ai_summary jsonb, summary text, notes text, user_id uuid);
CREATE TABLE closers(id uuid PRIMARY KEY, name text);
CREATE TABLE meeting_slots(id uuid PRIMARY KEY, scheduled_at timestamptz, meeting_type text, status text, closer_id uuid);
CREATE TABLE meeting_slot_attendees(meeting_slot_id uuid, contact_id uuid, deal_id uuid, status text, booked_by uuid, contract_paid_at timestamptz);
CREATE TABLE hubla_transactions(sale_date timestamptz, sale_status text, product_name text, source text, gross_override numeric, product_price numeric, linked_deal_id uuid, customer_email text, customer_phone text, installment_number int);
CREATE TABLE crm_cliente_timeline(created_at timestamptz, evento text, origin_de text, origin_para text, stage_de text, stage_para text, nota text, actor_id uuid, deal_id uuid, contact_id uuid);
CREATE TABLE consortium_cards(data_contratacao date, created_at timestamptz, status text, grupo text, cota text, valor_credito numeric, vendedor_name text, email text, telefone text);
CREATE TABLE credito_vendas(data_assinatura date, created_at timestamptz, status text, banco text, modalidade text, valor_credito numeric, deal_id uuid, contact_id uuid);
CREATE TABLE harvey_credito_os(harvey_os_id text, contact_id uuid, criado_em_harvey timestamptz, numero_os text, tipo_credito text, valor_solicitado numeric, responsavel_nome text);
CREATE TABLE harvey_credito_eventos(harvey_os_id text, ocorrido_em timestamptz, tipo text, numero_os text, acao text, de_nome text, para_nome text, motivo text, descricao text, autor_nome text);
CREATE TABLE harvey_preanalises(contact_id uuid, criado_em_harvey timestamptz, faixa text, valor_aprovado numeric);
CREATE TABLE harvey_holding_aportes(contact_id uuid, data_aporte timestamptz, criado_em_harvey timestamptz, status text, tipo text, valor numeric);
CREATE FUNCTION public._c360_ident(_contact_id uuid) RETURNS TABLE(contact_ids uuid[], emails text[], phones text[]) LANGUAGE sql STABLE AS $f$ SELECT ARRAY[_contact_id], ARRAY[]::text[], ARRAY[]::text[] $f$;
CREATE FUNCTION public.c360_pode_ler(_ids uuid[]) RETURNS boolean LANGUAGE sql STABLE AS $f$ SELECT coalesce(current_setting('test.pode',true),'') = 'sim' $f$;
INSERT INTO crm_deals(id,contact_id,origin_id) VALUES ('${u(100)}','${u(1)}',NULL), ('${u(101)}','${u(1)}','${PV}'), ('${u(200)}','${u(2)}',NULL);
INSERT INTO deal_activities(deal_id,activity_type,description,to_stage,from_stage) VALUES
 ('${u(100)}','note','Ligou e combinou retorno',NULL,NULL),
 ('${u(100)}','stage_change',NULL,'R1 Agendada','Novo Lead'),
 ('${u(100)}','owner_change','troca fora do Pós Venda',NULL,NULL),
 ('${u(101)}','owner_change','troca no Pós Venda',NULL,NULL),
 ('${u(101)}','note','Nota no Pós Venda',NULL,NULL),
 ('${u(200)}','note','de outro cliente',NULL,NULL),
 ('clint-12345','note','identificador antigo, não é uuid',NULL,NULL),
 (NULL,'note','sem negócio',NULL,NULL);
INSERT INTO calls(contact_id,deal_id,outcome,ai_summary,summary,notes) VALUES
 ('${u(1)}','${u(100)}','atendida','{"bullets":["Quer consórcio","Retornar sexta"],"discovery":{},"next_steps":"x"}','resumo simples',NULL),
 ('${u(1)}',NULL,'atendida',NULL,'resumo simples',NULL),
 (NULL,'${u(100)}',NULL,'{"bullets":[]}',NULL,'só nota');
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));

type L = { tipo: string; titulo: string; detalhe: string | null; deal_id: string | null };
const ler = async (c: string) => (await db.query<L>(`SELECT tipo,titulo,detalhe,deal_id FROM public.cliente_timeline('${c}')`)).rows;

// sem acesso: continua recusando
await assert.rejects(ler(u(1)), /sem_permissao/);
await db.exec(`SET test.pode='sim'`);

const linhas = await ler(u(1));
const de = (tipo: string) => linhas.filter((l) => l.tipo === tipo);

// atividades do CRM aparecem (antes a leitura inteira falhava por comparar texto com uuid)
const atividades = de('atividade');
assert.deepEqual(atividades.map((a) => a.detalhe).sort(), ['Ligou e combinou retorno', 'Nota no Pós Venda', 'troca fora do Pós Venda']);
assert.ok(atividades.every((a) => a.deal_id === u(100) || a.deal_id === u(101)), 'atividade devolve o negócio como uuid');
// troca de dono do Pós Venda fica fora (vem do histórico de gerente); a de outros funis fica
assert.ok(!linhas.some((l) => l.detalhe === 'troca no Pós Venda'));
// mudança de etapa
assert.deepEqual(de('etapa').map((e) => [e.titulo, e.detalhe]), [['Mudou de etapa', 'Novo Lead → R1 Agendada']]);
// identificador que não é uuid, atividade sem negócio e atividade de outro cliente não entram nem quebram
assert.ok(!linhas.some((l) => ['identificador antigo, não é uuid', 'sem negócio', 'de outro cliente'].includes(l.detalhe ?? '')));
// ligações: tópicos do resumo de IA primeiro; sem eles, resumo; depois notas
assert.deepEqual(de('ligacao').map((l) => l.detalhe).sort(), ['Quer consórcio · Retornar sexta', 'resumo simples', 'só nota']);
// entrada como lead continua, uma por negócio
assert.equal(de('lead').length, 2);
// outro cliente só enxerga o que é dele
assert.deepEqual((await ler(u(2))).map((l) => l.detalhe).filter(Boolean), ['de outro cliente']);

console.log('ok cliente_timeline');
