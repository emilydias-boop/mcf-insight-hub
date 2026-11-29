import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Real migrations, isolated database: no connection to customer data.
const db = new PGlite();
await db.exec(`
CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE user_roles(user_id uuid,role text);
INSERT INTO user_roles SELECT md5(role)::uuid,role FROM unnest(ARRAY['admin','manager','cobranca_consorcio','sdr']) role;
CREATE FUNCTION can_access_consorcio_pii(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=u AND role IN ('admin','manager','cobranca_consorcio','sdr')) $$;
CREATE FUNCTION consorcio_cobranca_acesso() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=auth.uid() AND role IN ('admin','manager','cobranca_consorcio')) $$;
CREATE FUNCTION consorcio_cobradores() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT user_id,'Cobrador' FROM user_roles WHERE role='cobranca_consorcio' AND consorcio_cobranca_acesso() $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY,tipo_pessoa text,razao_social text,nome_completo text,telefone text,telefone_comercial text,grupo text,cota text,status text,vendedor_name text,valor_credito numeric,observacoes text,prazo_meses integer);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),card_id uuid,numero_parcela integer,tipo text,status text,data_pagamento date,data_vencimento date,valor_parcela numeric,pagamento_confirmado_por uuid);
CREATE TABLE consorcio_cobranca_responsavel(card_id uuid PRIMARY KEY,responsavel_id uuid);
CREATE TABLE consorcio_cobranca_contatos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),card_id uuid,criado_em timestamptz DEFAULT now(),criado_por uuid,criado_nome text,resultado text,data_promessa date,proxima_acao_em date);
CREATE TABLE consortium_card_activity_log(card_id uuid,event_type text,after_value jsonb,created_at timestamptz);
GRANT SELECT ON consortium_cards,consortium_installments,consorcio_cobranca_responsavel,consorcio_cobranca_contatos,consortium_card_activity_log TO authenticated;
ALTER TABLE consortium_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Consorcio staff can view consortium_cards" ON consortium_cards FOR SELECT TO authenticated USING(can_access_consorcio_pii(auth.uid()));
ALTER TABLE consortium_installments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Consorcio staff can view consortium_installments" ON consortium_installments FOR SELECT TO authenticated USING(can_access_consorcio_pii(auth.uid()));
INSERT INTO consortium_cards(id,nome_completo,grupo,cota,status,prazo_meses) VALUES(md5('ativa')::uuid,'Ativa','1','1','ativo',240),(md5('cancelada')::uuid,'Cancelada','1','2','cancelado',240),(md5('sem_data')::uuid,'Sem data','1','3','cancelado',240),(md5('descontemplada')::uuid,'Descontemplada','1','4','descontemplado',240);
INSERT INTO consortium_installments(card_id,numero_parcela,tipo,status,data_pagamento,data_vencimento,valor_parcela)
SELECT id,n,CASE WHEN n=1 THEN 'empresa' ELSE 'cliente' END,
CASE WHEN n=1 THEN 'pago' WHEN n=4 THEN 'pago' ELSE 'pendente' END,
CASE WHEN n=1 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date-10 WHEN n=4 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date-5 ELSE NULL END,
CASE n WHEN 1 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date-10 WHEN 2 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date-4 WHEN 3 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date+30 WHEN 4 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date-5 WHEN 5 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date WHEN 6 THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date-3 ELSE (now() AT TIME ZONE 'America/Sao_Paulo')::date-1 END,
n*100 FROM consortium_cards CROSS JOIN generate_series(1,7) n;
INSERT INTO consortium_card_activity_log VALUES(md5('cancelada')::uuid,'card_status_changed','{"status":"cancelado"}',(now() AT TIME ZONE 'America/Sao_Paulo')::date-3+interval '12 hours');
INSERT INTO consorcio_cobranca_responsavel SELECT id,md5('cobranca_consorcio')::uuid FROM consortium_cards;
INSERT INTO consorcio_cobranca_contatos(card_id,criado_nome,resultado,data_promessa) VALUES(md5('ativa')::uuid,'Cobrador','promessa_pagamento',(now() AT TIME ZONE 'America/Sao_Paulo')::date+3);
`);
const old = readFileSync(new URL('../../supabase/migrations/20261128233604_f6f43075-f467-49fb-9381-65a723c55b7a.sql', import.meta.url), 'utf8');
await db.exec(old);
const login = async (role: string) => {
  await db.exec('RESET ROLE');
  await db.query("SELECT set_config('test.uid',md5($1)::uuid::text,false)", [role]);
  await db.exec('SET ROLE authenticated');
};
interface CotaTeste {
  cliente: string; vencidas_cancelamento_qtd: number; vencidas_cancelamento_valor: string;
  parcelas_geradas: number; abertas_qtd: number; pagas_qtd: number; mcf_pagas_valor: string;
  vencidas_qtd: number; vencidas_valor: string;
}
const read = async () => (await db.query<CotaTeste>('SELECT * FROM consorcio_cobranca_cotas ORDER BY card_id')).rows;
const fingerprints = async () => (await db.query(`SELECT 'cards' name,md5(jsonb_agg(to_jsonb(c) ORDER BY id)::text) h FROM consortium_cards c UNION ALL SELECT 'installments',md5(jsonb_agg(to_jsonb(i) ORDER BY id)::text) FROM consortium_installments i UNION ALL SELECT 'responsaveis',md5(jsonb_agg(to_jsonb(r) ORDER BY card_id)::text) FROM consorcio_cobranca_responsavel r UNION ALL SELECT 'contatos',md5(jsonb_agg(to_jsonb(ct) ORDER BY id)::text) FROM consorcio_cobranca_contatos ct ORDER BY name`)).rows;
const initialData = await fingerprints();
const before = new Map<string, unknown[]>();
for (const role of ['admin', 'manager', 'cobranca_consorcio', 'sdr', 'outsider']) { await login(role); before.set(role, await read()); }
await db.exec('RESET ROLE');
await db.exec(readFileSync(new URL('../../supabase/migrations/20261129021929_aed1f7cf-cf2a-49b7-9ff0-8e5706de4081.sql', import.meta.url), 'utf8'));
const optimization = readFileSync(new URL('../../supabase/migrations/20261129022121_50181c79-91ed-4e2e-9a54-2d317a80daf0.sql', import.meta.url), 'utf8');
const start = optimization.indexOf('CREATE OR REPLACE VIEW');
const end = optimization.indexOf('\nDO $$', start);
assert.ok(start >= 0 && end > start, 'migration must contain optimized view');
await db.exec(optimization.slice(start, end));
for (const role of ['admin', 'manager', 'cobranca_consorcio', 'sdr', 'outsider']) {
  await login(role);
  assert.deepEqual(await read(), before.get(role), `${role}: every field/row must remain identical`);
  const visible = (await db.query<{ n: number }>('SELECT count(*)::int n FROM consortium_installments')).rows[0].n;
  assert.equal(visible, role === 'outsider' ? 0 : 28, `${role}: PII read permissions unchanged`);
}
await login('admin');
const rows = await read();
assert.equal(rows.length, 4, 'same four quota states');
const cancelled = rows.find(r => r.cliente === 'Cancelada');
assert.equal(cancelled?.vencidas_cancelamento_qtd, 2, 'cancelled: due on cancellation date is included');
assert.equal(cancelled?.vencidas_cancelamento_valor, '800', 'cancelled: future and after-cancellation installments excluded');
const noDate = rows.find(r => r.cliente === 'Sem data');
assert.equal(noDate?.vencidas_cancelamento_qtd, 3, 'no date: only before today SP');
assert.equal(noDate?.vencidas_cancelamento_valor, '1500');
const active = rows.find(r => r.cliente === 'Ativa');
assert.equal(active?.parcelas_geradas, 7, 'generated count retains future installments');
assert.equal(active?.abertas_qtd, 5, 'legacy open count preserved');
assert.equal(active?.pagas_qtd, 2);
assert.equal(active?.mcf_pagas_valor, '100');
assert.equal(active?.vencidas_qtd, 3, 'only unpaid overdue client installments');
assert.equal(active?.vencidas_valor, '1500');
await db.exec('RESET ROLE');
assert.deepEqual(await fingerprints(), initialData, 'optimization modifies no application data');
await db.close();
console.log('Desempenho Consórcio: campos, cortes, acesso e dados preservados nas migrações reais em banco isolado.');