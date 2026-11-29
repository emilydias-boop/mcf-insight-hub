import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { etapaMovivel, podeMoverCota, etapasCobranca } from './consorcioCobrancaQuadro';

// Executes the installed SQL against an isolated PostgreSQL, never the connected database.
const db = new PGlite();
const collector = '00000000-0000-0000-0000-000000000001';
const manager = '00000000-0000-0000-0000-000000000002';
const other = '00000000-0000-0000-0000-000000000003';
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth; CREATE SCHEMA consorcio_cobranca_private;
GRANT USAGE ON SCHEMA auth,consorcio_cobranca_private TO authenticated,service_role;
CREATE TABLE public.test_roles(user_id uuid,role text);
INSERT INTO test_roles VALUES('${collector}','cobranca_consorcio'),('${manager}','manager'),('${other}','cobranca_consorcio');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM test_roles WHERE user_id=u AND role=r) $$;
CREATE FUNCTION public.consorcio_cobranca_acesso() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT auth.uid() IS NOT NULL AND (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') OR has_role(auth.uid(),'cobranca_consorcio')) $$;
CREATE FUNCTION public.can_access_consorcio_pii(u uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT has_role(u,'admin') OR has_role(u,'manager') OR has_role(u,'cobranca_consorcio') $$;
CREATE FUNCTION public.consorcio_cobradores() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT user_id,'Cobrador' FROM test_roles WHERE role='cobranca_consorcio' AND consorcio_cobranca_acesso() $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY,tipo_pessoa text,razao_social text,nome_completo text,telefone text,telefone_comercial text,grupo text,cota text,status text,vendedor_name text,valor_credito numeric,observacoes text);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),card_id uuid,tipo text,status text,data_pagamento date,data_vencimento date,valor_parcela numeric);
CREATE TABLE consorcio_cobranca_responsavel(card_id uuid PRIMARY KEY,responsavel_id uuid);
CREATE TABLE consorcio_cobranca_contatos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),card_id uuid,criado_em timestamptz DEFAULT now(),criado_por uuid DEFAULT auth.uid(),criado_nome text DEFAULT 'Cobrador',resultado text,data_promessa date,proxima_acao_em date);
CREATE TABLE consortium_card_activity_log(card_id uuid,event_type text,after_value jsonb,created_at timestamptz DEFAULT now());
GRANT SELECT ON consortium_cards,consortium_installments,consorcio_cobranca_responsavel,consorcio_cobranca_contatos,consortium_card_activity_log TO authenticated;
GRANT INSERT ON consorcio_cobranca_contatos TO authenticated;
ALTER TABLE consortium_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY cards_ler ON consortium_cards FOR SELECT TO authenticated USING(can_access_consorcio_pii(auth.uid()));
ALTER TABLE consortium_installments ENABLE ROW LEVEL SECURITY;
CREATE POLICY installments_ler ON consortium_installments FOR SELECT TO authenticated USING(can_access_consorcio_pii(auth.uid()));
`);
for (const name of [
  '20261129015824_96ec688c-0b91-48d2-9543-28f011df93fd.sql',
  '20261129015859_5b97a83d-3aca-4952-87e1-93deef24ed81.sql',
  '20261129020154_b1807fb5-aad6-4e0d-b008-092a521a6419.sql',
]) await db.exec(readFileSync(new URL(`../../supabase/migrations/${name}`, import.meta.url), 'utf8'));

const cases: [string, unknown[], string][] = [
  ['cancelamento tem prioridade', ['cancelado', 2, 100, 'escalado', null, null, null, null], 'cancelada'],
  ['sem vencidas regulariza', ['ativo', 0, 100, 'escalado', null, null, null, null], 'regularizado'],
  ['escalado manual vence promessa', ['ativo', 2, 10, 'escalado', null, 'promessa_pagamento', null, '2026-11-28'], 'escalado'],
  ['mais de 90 dias escala novo', ['ativo', 1, 91, null, null, null, null, null], 'escalado'],
  ['90 dias não escala', ['ativo', 1, 90, null, null, null, null, null], 'novo'],
  ['mais de 90 dias escala tentando', ['ativo', 1, 91, null, null, 'sem_resposta', null, null], 'escalado'],
  ['negociação não escala automaticamente', ['ativo', 1, 100, null, null, 'negociando', null, null], 'negociando'],
  ['promessa hoje permanece', ['ativo', 1, 100, null, null, 'promessa_pagamento', null, '2026-11-28'], 'promessa'],
  ['promessa futura permanece', ['ativo', 1, 100, null, null, 'promessa_pagamento', null, '2026-11-29'], 'promessa'],
  ['promessa vencida volta a tentar', ['ativo', 1, 10, null, null, 'promessa_pagamento', null, '2026-11-27'], 'tentando'],
  ['promessa vencida e mais de 90 dias escala', ['ativo', 1, 91, null, null, 'promessa_pagamento', null, '2026-11-27'], 'escalado'],
  ['manual novo mais recente vence negociação', ['ativo', 1, 10, 'novo', '2026-11-28T12:00:00Z', 'negociando', '2026-11-28T11:00:00Z', null], 'novo'],
  ['contato mais recente vence manual', ['ativo', 1, 10, 'novo', '2026-11-28T11:00:00Z', 'negociando', '2026-11-28T12:00:00Z', null], 'negociando'],
  ['empate vale contato', ['ativo', 1, 10, 'novo', '2026-11-28T11:00:00Z', 'negociando', '2026-11-28T11:00:00Z', null], 'negociando'],
  ['sem resposta tenta', ['ativo', 1, 10, null, null, 'sem_resposta', null, null], 'tentando'],
  ['número errado tenta', ['ativo', 1, 10, null, null, 'numero_errado', null, null], 'tentando'],
  ['recusou negocia', ['ativo', 1, 10, null, null, 'recusou', null, null], 'negociando'],
  ['já pagou precisa conferir', ['ativo', 1, 10, null, null, 'ja_pagou_conferir', null, null], 'negociando'],
  ['sem contato nem manual é novo', ['ativo', 1, 10, null, null, null, null, null], 'novo'],
  ['manual sem contato vale', ['ativo', 1, 10, 'negociando', '2026-11-28T11:00:00Z', null, null, null], 'negociando'],
];
for (const [rule, args, expected] of cases) {
  const { rows } = await db.query<{ etapa: string }>('SELECT public.consorcio_cobranca_etapa_calcular($1,$2,$3,$4,$5,$6,$7,$8,$9) etapa', [...args, '2026-11-28']);
  assert.equal(rows[0].etapa, expected, rule);
}
assert.equal(etapasCobranca.length, 7);
assert.equal(etapaMovivel('regularizado'), false);
assert.equal(etapaMovivel('cancelada'), false);
assert.equal(podeMoverCota(false, collector, collector), true);
assert.equal(podeMoverCota(false, collector, other), false);
assert.equal(podeMoverCota(false, collector, null), false);
assert.equal(podeMoverCota(true, manager, other), true);

await db.exec(`
INSERT INTO consortium_cards(id,nome_completo,grupo,cota,status,valor_credito) SELECT md5(n::text)::uuid,'Cliente '||n,'1',n::text,'ativo',10000 FROM generate_series(1,55) n;
INSERT INTO consortium_installments(card_id,tipo,status,data_vencimento,valor_parcela) SELECT id,'cliente','pendente',(now() AT TIME ZONE 'America/Sao_Paulo')::date-10,cota::numeric*10 FROM consortium_cards;
INSERT INTO consortium_installments(card_id,tipo,status,data_vencimento,valor_parcela) SELECT id,'empresa','pendente',(now() AT TIME ZONE 'America/Sao_Paulo')::date-100,999999 FROM consortium_cards;
INSERT INTO consortium_installments(card_id,tipo,status,data_vencimento,valor_parcela) SELECT id,'cliente','pendente',(now() AT TIME ZONE 'America/Sao_Paulo')::date+1,999999 FROM consortium_cards;
INSERT INTO consorcio_cobranca_responsavel SELECT id,'${collector}' FROM consortium_cards;
`);
const id = (await db.query<{ id: string }>("SELECT id FROM consortium_cards WHERE cota='1'")).rows[0].id;
const fingerprint = async () => (await db.query("SELECT md5(string_agg(to_jsonb(i)::text,'' ORDER BY id)) h FROM consortium_installments i")).rows[0];
const before = await fingerprint();
const login = async (user: string) => { await db.exec('RESET ROLE'); await db.query("SELECT set_config('test.uid',$1,false)", [user]); await db.exec('SET ROLE authenticated'); };
await login(collector);
const board = async (params: unknown[] = []) => (await db.query<{ result: { colunas: { etapa: string; total: number; valor: number; cartoes: { card_id: string; vencidas_qtd: number; vencidas_valor: number }[] }[] } }>('SELECT consorcio_cobranca_quadro($1,$2,$3,$4,$5,$6,$7) result', params.length ? params : ['', '', '', '', null, null, 1])).rows[0].result;
const initial = await board();
assert.equal(initial.colunas.length, 7);
const first = initial.colunas.find(c => c.etapa === 'novo');
assert.equal(first?.total, 55);
assert.equal(first?.cartoes.length, 50, 'máximo 50 por coluna');
assert.equal(first?.valor, 15400, 'só vencidas cliente; exclui MCF e futuras');
assert.equal(first?.cartoes[0].vencidas_valor, 550, 'ordem por valor descendente');
const second = (await board(['', '', '', '', null, 'novo', 2])).colunas[0];
assert.equal(second.cartoes.length, 5);
assert.equal(new Set([...(first?.cartoes || []), ...second.cartoes].map(c => c.card_id)).size, 55);
assert.equal((await board(['Cliente 55', '', '', '', null, null, 1])).colunas.find(c => c.etapa === 'novo')?.total, 1, 'busca no servidor');
assert.equal((await board(['', 'outro', '', '', null, null, 1])).colunas.find(c => c.etapa === 'novo')?.total, 0, 'grupo no servidor');
assert.equal((await board(['', '', other, '', null, null, 1])).colunas.find(c => c.etapa === 'novo')?.total, 0, 'responsável no servidor');
assert.equal((await board(['', '', '', '31-60', null, null, 1])).colunas.find(c => c.etapa === 'novo')?.total, 0, 'atraso no servidor');
await assert.rejects(db.query('SELECT consorcio_cobranca_mover($1,$2)', [id, 'regularizado']), /automática/);
await assert.rejects(db.query('SELECT consorcio_cobranca_mover($1,$2)', [id, 'cancelada']), /automática/);
await login(other);
await assert.rejects(db.query('SELECT consorcio_cobranca_mover($1,$2)', [id, 'negociando']), /responsável/);
await login(collector);
await db.query('SELECT consorcio_cobranca_mover($1,$2)', [id, 'negociando']);
assert.equal((await db.query<{ etapa: string }>('SELECT etapa FROM consorcio_cobranca_etapa WHERE card_id=$1', [id])).rows[0].etapa, 'negociando');
await db.query("INSERT INTO consorcio_cobranca_contatos(card_id,resultado) VALUES($1,'sem_resposta')", [id]);
assert.equal((await board()).colunas.find(c => c.etapa === 'tentando')?.total, 1, 'contato move a etapa');
assert.equal((await db.query<{ motivo: string; para: string }>('SELECT motivo,para FROM consorcio_cobranca_etapa_hist WHERE card_id=$1 ORDER BY em DESC LIMIT 1', [id])).rows[0].motivo, 'contato');
await login(manager);
await db.query('SELECT consorcio_cobranca_mover($1,$2)', [id, 'escalado']);
assert.equal((await board()).colunas.find(c => c.etapa === 'escalado')?.total, 1, 'gestor move qualquer responsável');
await assert.rejects(db.query("UPDATE consorcio_cobranca_etapa_hist SET motivo='manual'"), /permission denied/);
await assert.rejects(db.query('DELETE FROM consorcio_cobranca_etapa_hist'), /permission denied/);
await assert.rejects(db.query("UPDATE consorcio_cobranca_etapa SET etapa='novo'"), /permission denied/);
await db.exec('RESET ROLE');
assert.deepEqual(await fingerprint(), before, 'nenhuma movimentação altera parcelas');
await db.query("UPDATE consortium_installments SET status='pago',data_pagamento=(now() AT TIME ZONE 'America/Sao_Paulo')::date WHERE card_id=$1 AND tipo='cliente' AND data_vencimento<(now() AT TIME ZONE 'America/Sao_Paulo')::date", [id]);
await login(collector);
assert.equal((await board()).colunas.find(c => c.etapa === 'regularizado')?.total, 1, 'baixa real regulariza automaticamente');
await db.query('SELECT consorcio_cobranca_quadro_sincronizar()');
assert.equal((await db.query<{ para: string }>('SELECT para FROM consorcio_cobranca_etapa_hist WHERE card_id=$1 ORDER BY em DESC LIMIT 1', [id])).rows[0].para, 'regularizado');
const historyCount = (await db.query<{ n: number }>('SELECT count(*)::int n FROM consorcio_cobranca_etapa_hist')).rows[0].n;
await db.query('SELECT consorcio_cobranca_quadro_sincronizar()');
assert.equal((await db.query<{ n: number }>('SELECT count(*)::int n FROM consorcio_cobranca_etapa_hist')).rows[0].n, historyCount, 'sincronização não duplica histórico');
await db.exec('RESET ROLE');
await db.query("UPDATE consortium_cards SET status='cancelado' WHERE id=$1", [id]);
await db.query(`INSERT INTO consortium_card_activity_log(card_id,event_type,after_value) VALUES($1,'card_status_changed','{"status":"cancelado"}')`, [id]);
await login(collector);
assert.equal((await board()).colunas.find(c => c.etapa === 'cancelada')?.total, 1, 'cancelamento tem prioridade');
await db.exec('RESET ROLE');
await db.query("UPDATE consortium_card_activity_log SET created_at=now()-interval '31 days' WHERE card_id=$1", [id]);
await login(collector);
assert.equal((await board()).colunas.find(c => c.etapa === 'cancelada')?.total, 0, 'canceladas fora de 30 dias não aparecem');
await login('00000000-0000-0000-0000-000000000099');
assert.equal((await board()).colunas.reduce((sum,c) => sum+c.total,0), 0, 'papel fora da cobrança não lê');
await assert.rejects(db.query('SELECT consorcio_cobranca_mover($1,$2)', [id, 'novo']), /Acesso negado/);
await db.close();
console.log('Quadro Consórcio: regras SQL, permissões, histórico e paginação verificados em banco isolado.');