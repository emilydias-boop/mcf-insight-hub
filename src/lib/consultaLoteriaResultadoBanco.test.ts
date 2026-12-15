// Execute com: bun src/lib/consultaLoteriaResultadoBanco.test.ts — PostgreSQL isolado (PGlite); nada toca produção nem o HARVEY.
import { strict as a } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { calcularNumeroAplicado, calcularRecomendacoesPorFaixa } from './contemplacao';
import { linhasResultadoLoteria, rotuloLanceSugerido } from './consultaLoteriaResultado';

const dir = new URL('../../supabase/migrations/', import.meta.url);
const MIGRACAO = process.env.LOTERIA_RESULTADO_SQL
  ?? new URL(readdirSync(dir).filter((f) => readFileSync(new URL(f, dir), 'utf8').includes('CREATE TABLE public.consorcio_consulta_loteria_resultado')).sort()[0], dir);
const db = new PGlite();
const staff = '00000000-0000-4000-8000-000000000001', outro = '00000000-0000-4000-8000-000000000002', semAcesso = '00000000-0000-4000-8000-000000000003';
const id = (n: number) => `10000000-0000-4000-8000-00000000000${n}`;
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.role',true),'') $$;
CREATE TABLE staff(user_id uuid);
CREATE FUNCTION can_access_consorcio_pii(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM staff WHERE user_id=_user_id) $$;
CREATE FUNCTION consorcio_periodo_mes(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN length(d)=6 AND substr(d,1,2)::int BETWEEN 1 AND 12 AND substr(d,3,4) LIKE '20%' THEN substr(d,3,4)||'-'||substr(d,1,2) END
  FROM (SELECT regexp_replace(coalesce(p,''),'\\D','','g') d) x $$;
CREATE TABLE consortium_cards(id uuid PRIMARY KEY, status text, grupo text, cota text, valor_credito numeric, tipo_produto text, data_contratacao date,
  nome_completo text, cpf text, email text, razao_social text, cnpj text, data_contemplacao date, motivo_contemplacao varchar);
CREATE TABLE consorcio_consulta_loteria(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), grupo text NOT NULL, periodo text NOT NULL, numero_loteria text NOT NULL, numero_base text NOT NULL,
  cotas_match int NOT NULL DEFAULT 0, cotas_zona_50 int NOT NULL DEFAULT 0, cotas_zona_100 int NOT NULL DEFAULT 0, created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), numero_aplicado text);
GRANT SELECT, INSERT ON consorcio_consulta_loteria, consortium_cards TO authenticated;
CREATE TABLE consorcio_calendario_assembleia(grupo text, numero int, data_assembleia date, sorteio text);
CREATE TABLE consorcio_lance_history(card_id uuid, created_at timestamptz, tipo_lance text, percentual_lance numeric, valor_lance numeric, chance_classificacao text, posicao_estimada int);
CREATE TABLE consorcio_assembleia_resultados(grupo text, cota text, data_assembleia date, modalidade text, percentual_lance numeric, dt_contemplacao date);
INSERT INTO staff VALUES ('${staff}'),('${outro}');
INSERT INTO consortium_cards(id,status,grupo,cota,valor_credito,tipo_produto,data_contratacao,nome_completo,data_contemplacao,motivo_contemplacao) VALUES
 ('${id(1)}','ativo','7272','0100',120000,'select','2026-01-10','PERTO',NULL,NULL),
 ('${id(2)}','ativo','7272','0130',200000,'select','2026-01-10','MEIO',NULL,NULL),
 ('${id(3)}','ativo','7272','0900',90000,'select','2026-01-10','LONGE',NULL,NULL),
 ('${id(4)}','cancelado','7272','0101',90000,'select','2026-01-10','CANCELADA',NULL,NULL),
 ('${id(5)}','contemplado','7272','0102',90000,'select','2026-01-10','CONTEMPLADA','2026-05-01','sorteio'),
 ('${id(6)}','ativo','9999','0100',50000,'select','2026-01-10','OUTRO GRUPO',NULL,NULL);`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));
const q = async <T = any>(sql: string, p: unknown[] = []) => (await db.query<{ r: T }>(sql, p)).rows[0]?.r;
const como = async (uid: string | null, role = 'authenticated') => { await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid ?? ''}',false), set_config('test.role','${role}',false); SET ROLE ${role};`); };
const rejeita = async (f: () => Promise<unknown>, re: RegExp) => { await db.exec('SAVEPOINT s'); let e: any = null; try { await f(); } catch (x) { e = x; } await db.exec('ROLLBACK TO SAVEPOINT s'); a.ok(e, 'deveria falhar'); a.match(String(e.message), re); };
await db.exec('BEGIN');

// Mesma conta da tela "Calcular possibilidades" (motor de faixas real, sem alteração).
const cards = (await db.query<any>(`select * from consortium_cards where grupo='7272' order by cota`)).rows;
const faixas = [
  { tipo_produto: 'imovel', distancia_min: 0, distancia_max: 50, percentual_lance: 25 },
  { tipo_produto: 'imovel', distancia_min: 51, distancia_max: 100, percentual_lance: 50 },
  { tipo_produto: 'imovel', distancia_min: 101, distancia_max: null, percentual_lance: null },
];
const fb = calcularNumeroAplicado('00100', 900);
const recs = calcularRecomendacoesPorFaixa(cards, fb.numeroAplicado, 'imovel', faixas, 2);
const linhas = linhasResultadoLoteria(recs, '7272', 'imovel');
a.equal(linhas.length, 4, 'todas as cotas não contempladas do grupo, inclusive Fora e cancelada');
a.deepEqual(linhas.map((l) => [l.cota, l.distancia, l.faixa_aplicada, l.posicao, l.chance_label, l.percentual_lance_sugerido, l.valor_lance]), [
  ['0100', 0, '0–50', 1, 'Sorteio', 0, 0], ['0101', 1, '0–50', 2, 'Alta', 25, 22500], ['0130', 30, '0–50', 3, 'Média', 25, 50000], ['0900', 800, '>100', 4, 'Fora', null, 0]]);
a.deepEqual([rotuloLanceSugerido(linhas[0]), rotuloLanceSugerido(linhas[1]), rotuloLanceSugerido(linhas[3])], ['Sem lance', '25%', 'Não compensa']);
console.log('OK foto por cota copia distância, faixa, posição, chance e lance do cálculo atual (4 linhas, inclusive "Fora")');

const gravar = async (consulta: string, ls = linhas) => { for (const l of ls) await db.query(
  `insert into consorcio_consulta_loteria_resultado(consulta_id,card_id,grupo,cota,distancia,faixa_aplicada,posicao,vagas,chance_label,chance_percent,percentual_lance_sugerido,valor_lance,categoria,periodo,numero_loteria,created_by)
   values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'1999-01','FALSO',$14)`,
  [consulta, l.card_id, 'GRUPO-FALSO', l.cota, l.distancia, l.faixa_aplicada, l.posicao, l.vagas, l.chance_label, l.chance_percent, l.percentual_lance_sugerido, l.valor_lance, l.categoria, semAcesso]); };
const consulta = (quando: string, periodo = '11/2026', num = '00100') => q<string>(
  `insert into consorcio_consulta_loteria(grupo,periodo,numero_loteria,numero_base,numero_aplicado,created_by,created_at) values ('7272',$1,$2,$2,'100',auth.uid(),$3) returning id r`, [periodo, num, quando]);

// 1) Consultas antigas (sem detalhe) → posicionamento nulo, resto do relatório igual
await como(staff);
await consulta('2026-11-05T12:00:00Z');
let rel: any = await q(`select consorcio_relatorio_cota('${id(2)}') r`);
a.deepEqual(Object.keys(rel.meses[0]).sort(), ['assembleia', 'lances', 'loteria', 'mes', 'posicionamento', 'resultados']);
a.deepEqual([rel.meses[0].mes, rel.meses[0].loteria.numero, rel.meses[0].posicionamento], ['2026-11', '00100', null]);
console.log('OK consulta antiga sem detalhe: posicionamento null e demais campos preservados');

// 2) Nova consulta grava detalhe; dados da consulta vêm do resumo, não do navegador
const c2 = await consulta('2026-11-10T12:00:00Z');
await gravar(c2);
const g = (await db.query<any>(`select * from consorcio_consulta_loteria_resultado where consulta_id=$1 order by cota`, [c2])).rows;
a.equal(g.length, 4);
a.deepEqual([g[0].grupo, g[0].periodo, g[0].numero_loteria, g[0].numero_aplicado, g[0].created_by, g[0].categoria], ['7272', '2026-11', '00100', '100', staff, 'imovel']);
rel = await q(`select consorcio_relatorio_cota('${id(2)}') r`);
a.deepEqual(rel.meses[0].posicionamento, { numero_loteria: '00100', numero_aplicado: '100', distancia: 30, faixa_aplicada: '0–50', posicao: 3, vagas: 2,
  chance_label: 'Média', chance_percent: 45, percentual_lance_sugerido: 25, valor_lance: 50000, consultado_em: '2026-11-10' });
a.equal((await q(`select consorcio_relatorio_cota('${id(3)}') r`)).meses[0].posicionamento.percentual_lance_sugerido, null);
a.equal((await q(`select consorcio_relatorio_cota('${id(1)}') r`)).meses[0].posicionamento.percentual_lance_sugerido, 0);
console.log('OK próxima consulta grava o detalhe e o relatório passa a trazer o posicionamento (25%, null = não compensa, 0 = sem lance)');

// 3) Cancelada e contemplada nunca recebem posicionamento
a.equal((await q(`select consorcio_relatorio_cota('${id(4)}') r`)).meses[0].posicionamento, null);
await db.exec('RESET ROLE'); await db.exec(`update consortium_cards set status='contemplado', motivo_contemplacao='lance' where id='${id(1)}'`); await como(staff);
a.equal((await q(`select consorcio_relatorio_cota('${id(1)}') r`)).meses[0].posicionamento, null);
console.log('OK cota cancelada ou contemplada fica sem posicionamento');

// 4) Vale a ÚLTIMA consulta do grupo no período; outro período não interfere
const c3 = await consulta('2026-11-20T12:00:00Z', '112026', '00130');
await gravar(c3, linhas.map((l) => ({ ...l, distancia: l.cota === '0130' ? 0 : 99, posicao: l.cota === '0130' ? 1 : 2 })));
const cDez = await consulta('2026-11-21T12:00:00Z', '12/2026', '00900');
await gravar(cDez, linhas.map((l) => ({ ...l, distancia: 770 })));
rel = await q(`select consorcio_relatorio_cota('${id(2)}') r`);
a.deepEqual(rel.meses.map((m: any) => [m.mes, m.posicionamento.numero_loteria, m.posicionamento.distancia, m.posicionamento.consultado_em]),
  [['2026-12', '00900', 770, '2026-11-21'], ['2026-11', '00130', 0, '2026-11-20']]);
await consulta('2026-11-25T12:00:00Z');
rel = await q(`select consorcio_relatorio_cota('${id(2)}') r`);
a.deepEqual([rel.meses[1].loteria.consultado_em, rel.meses[1].posicionamento], ['2026-11-25', null]);
console.log('OK vale a última consulta do grupo no mês; se ela não tem detalhe, posicionamento volta a null');

// 5) Permissões e integridade
await rejeita(() => gravar(c2), /unico|duplicate/);
await rejeita(() => db.query(`insert into consorcio_consulta_loteria_resultado(consulta_id,card_id,grupo,distancia) values ($1,$2,'7272',1)`, [c3, id(6)]), /não pertence ao grupo/);
await rejeita(() => db.query(`update consorcio_consulta_loteria_resultado set distancia=1`), /permission denied/);
await rejeita(() => db.query(`delete from consorcio_consulta_loteria_resultado`), /permission denied/);
await como(outro);
await rejeita(() => db.query(`insert into consorcio_consulta_loteria_resultado(consulta_id,card_id,grupo,distancia) values ($1,$2,'7272',1)`, [cDez, id(5)]), /Só quem fez a consulta/);
await como(semAcesso);
await rejeita(() => db.query(`insert into consorcio_consulta_loteria_resultado(consulta_id,card_id,grupo,distancia) values ($1,$2,'7272',1)`, [cDez, id(5)]), /row-level security|Só quem fez/);
a.ok((await db.query(`select 1 from consorcio_consulta_loteria_resultado`)).rows.length > 0, 'quem lê a consulta lê o detalhe');
await rejeita(() => db.query(`select consorcio_relatorio_cota('${id(2)}')`), /sem acesso/);
await como(null, 'anon');
await rejeita(() => db.query(`select 1 from consorcio_consulta_loteria_resultado`), /permission denied/);
await db.exec('RESET ROLE; ROLLBACK');
console.log('OK escrita só de quem fez a consulta com acesso ao Consórcio; foto imutável; anônimo sem acesso');
