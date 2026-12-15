// Execute com: bun src/lib/harveyCategoriaLancesBanco.test.ts — PostgreSQL isolado (PGlite); nada toca produção nem o HARVEY.
import { strict as a } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../../supabase/migrations/', import.meta.url);
const MIGRACOES = readdirSync(dir).filter((f) => readFileSync(new URL(f, dir), 'utf8').includes('FUNCTION harvey_private.categoria_bem')).sort();
const db = new PGlite();
const id = (n: number) => `10000000-0000-4000-8000-00000000000${n}`;
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA harvey_private;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULL::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT 'service_role' $$;
CREATE FUNCTION can_access_consorcio_pii(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
CREATE FUNCTION consorcio_periodo_mes(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT NULL::text $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY, tipo_pessoa text, status text, grupo text, cota text, valor_credito numeric, tipo_produto text, data_contratacao date,
  nome_completo text, cpf text, email text, razao_social text, cnpj text, email_comercial text, data_contemplacao date, motivo_contemplacao varchar,
  categoria text, objetivo text, percentual_lance numeric, valor_lance numeric);
CREATE TABLE consortium_installments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid, numero_parcela int, tipo text, valor_parcela numeric, data_vencimento date, data_pagamento date, status text);
CREATE TABLE consorcio_tipo_produto_options(name text, label text);
CREATE TABLE consorcio_calendario_assembleia(grupo text, numero int, data_assembleia date, sorteio text);
CREATE TABLE consorcio_consulta_loteria(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), grupo text, periodo text, numero_loteria text, numero_aplicado text, created_at timestamptz);
CREATE TABLE consorcio_consulta_loteria_resultado(consulta_id uuid, card_id uuid, numero_loteria text, numero_aplicado text, distancia int, faixa_aplicada text, posicao int, vagas int,
  chance_label text, chance_percent numeric, percentual_lance_sugerido numeric, valor_lance numeric);
CREATE TABLE consorcio_lance_history(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid, created_at timestamptz, tipo_lance text, percentual_lance numeric, valor_lance numeric,
  chance_classificacao text, posicao_estimada int, salvo boolean NOT NULL DEFAULT false);
CREATE TABLE consorcio_assembleia_resultados(grupo text, cota text, data_assembleia date, modalidade text, percentual_lance numeric, dt_contemplacao date);
INSERT INTO consortium_cards(id,tipo_pessoa,status,grupo,cota,valor_credito,tipo_produto,data_contratacao,nome_completo,categoria,objetivo,motivo_contemplacao,data_contemplacao,percentual_lance) VALUES
 ('${id(1)}','pf','ativo','9945','862',50000,'select','2026-01-10','AUTO','inside','auto',NULL,NULL,NULL),
 ('${id(2)}','pf','ativo','7272','100',120000,'select','2026-01-10','IMOVEL','life','imovel',NULL,NULL,NULL),
 ('${id(3)}','pf','ativo','7272','101',120000,'select','2026-01-10','VAZIO GRUPO UNANIME','inside',NULL,NULL,NULL,NULL),
 ('${id(4)}','pf','ativo','7274','200',120000,'select','2026-01-10','VAZIO GRUPO MISTO','inside','  ',NULL,NULL,NULL),
 ('${id(5)}','pf','ativo','7274','201',120000,'select','2026-01-10','A','inside','imovel',NULL,NULL,NULL),
 ('${id(6)}','pf','ativo','7274','202',120000,'select','2026-01-10','B','inside','auto',NULL,NULL,NULL),
 ('${id(7)}','pf','ativo','9932','300',350000,'select','2026-01-10','PESADO','inside','pesado',NULL,NULL,NULL),
 ('${id(8)}','pf','ativo','8888','400',90000,'select','2026-01-10','GRUPO SEM OBJETIVO','inside',NULL,NULL,NULL,NULL),
 ('${id(9)}','pf','contemplado','7272','102',100000,'select','2026-01-10','CONTEMPLADA POR LANCE','inside','imovel','lance','2026-09-10',30);
INSERT INTO consorcio_lance_history(card_id,created_at,tipo_lance,percentual_lance,valor_lance,chance_classificacao,posicao_estimada,salvo) VALUES
 ('${id(1)}','2026-07-14T21:32:56Z',NULL,25,12500,'alta',4,true),
 ('${id(1)}','2026-08-01T02:30:00Z','Livre',30,15000,'media',6,true),
 ('${id(1)}','2026-08-20T12:00:00Z','fixo',40,20000,'baixa',9,false),
 ('${id(9)}','2026-08-10T12:00:00Z','embutido',30,30000,'media',5,true),
 ('${id(9)}','2026-09-10T12:00:00Z','livre',30,30000,'alta',2,true),
 ('${id(9)}','2026-09-10T15:00:00Z','livre',45,45000,'alta',1,true);`);
for (const arquivo of MIGRACOES) await db.exec(readFileSync(new URL(arquivo, dir), 'utf8'));
if (process.env.HARVEY_CATEGORIA_SQL) await db.exec(readFileSync(process.env.HARVEY_CATEGORIA_SQL, 'utf8'));
const pl = async (n: number) => (await db.query<{ r: any }>(`select harvey_private.payload_v2('${id(n)}','2026-12') r`)).rows[0].r;
const cat = async (n: number) => { const p = await pl(n); return [p.cota.categoria, p.cota.categoria_label]; };

// 1) Categoria do bem: objetivo da cota; vazio herda do grupo só quando há consenso; nunca o canal inside/life
a.deepEqual(await cat(1), ['auto', 'Automóvel']);
a.deepEqual(await cat(2), ['imovel', 'Imóvel']);
a.deepEqual(await cat(3), ['imovel', 'Imóvel'], 'vazio em grupo unânime herda');
a.deepEqual(await cat(4), [null, null], 'vazio em grupo misto fica sem categoria');
a.deepEqual(await cat(7), ['pesados', 'Pesados'], 'objetivo pesado usa a nova categoria');
a.deepEqual(await cat(8), [null, null], 'grupo sem nenhuma cota com objetivo');
await db.exec(`UPDATE consortium_cards SET grupo='9932' WHERE id='${id(8)}'`);
a.deepEqual(await cat(8), ['pesados', 'Pesados'], 'objetivo vazio herda Pesados do grupo unânime');
a.deepEqual((await db.query<{ r: string | null }>(`select harvey_private.categoria_bem(x) r from unnest(array['Imóvel',' AUTO ','moto','Serviços','inside','life','']) x`)).rows.map((x) => x.r),
  ['imovel', 'auto', 'moto', 'servicos', null, null, null]);
console.log('OK categoria: pesado = pesados/Pesados; herança unânime preservada; misto/vazio = null');

// 2) Lances: só registrados (salvo), do mais recente para o mais antigo; lance_atual = primeiro
const p1 = await pl(1);
a.deepEqual(p1.cota.lances, [
  { data: '2026-07-31', mes: '2026-07', tipo: 'livre', percentual: 30, valor: 15000, chance: 'media', posicao_estimada: 6, resultado: null },
  { data: '2026-07-14', mes: '2026-07', tipo: null, percentual: 25, valor: 12500, chance: 'alta', posicao_estimada: 4, resultado: null }]);
a.deepEqual(p1.cota.lance_atual, p1.cota.lances[0]);
const julho = p1.meses.find((m: any) => m.mes === '2026-07');
a.deepEqual(julho.lances.map((l: any) => [l.data, l.percentual]), [['2026-07-14', 25], ['2026-07-31', 30]], 'meses[].lances mantém formato e ordem');
a.deepEqual(Object.keys(julho.lances[0]).sort(), ['chance', 'data', 'percentual', 'posicao_estimada', 'tipo', 'valor']);
a.equal(p1.meses.find((m: any) => m.mes === '2026-08'), undefined, 'lance não salvo não cria mês');
const p2 = await pl(2);
a.deepEqual([p2.cota.lances, p2.cota.lance_atual], [[], null]);
console.log('OK lances: só salvos, ordem decrescente, lance_atual, meses[].lances com o mesmo critério');

// 3) Resultado: "contemplou" só no lance que bate com a contemplação por lance da cota
const p9 = await pl(9);
a.deepEqual(p9.cota.lances.map((l: any) => [l.data, l.percentual, l.resultado]), [['2026-09-10', 45, null], ['2026-09-10', 30, 'contemplou'], ['2026-08-10', 30, null]]);
console.log('OK resultado: contemplou apenas no lance correspondente; demais null');

// 4) Resto do conteúdo preservado
a.deepEqual(Object.keys(p1.cota).sort(), ['administradora', 'categoria', 'categoria_label', 'cliente', 'cota', 'data_contemplacao', 'data_contratacao', 'documento', 'email', 'grupo', 'id',
  'lance_atual', 'lances', 'motivo_contemplacao', 'status', 'tipo_produto', 'tipo_produto_label', 'valor_credito']);
a.deepEqual(Object.keys(p1).sort(), ['adimplencia', 'cota', 'meses', 'mes_referencia', 'tipo'].sort());
await db.close();
console.log('OK demais campos do conteúdo v2 preservados');
