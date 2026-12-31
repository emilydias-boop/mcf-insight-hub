import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const db=new PGlite();
await db.exec('create schema ceo_private');
const sql=readFileSync('supabase/migrations/20261231155448_7a3ecfb7-8bb1-469b-82a6-132e2c1ddb10.sql','utf8');
await db.exec(sql.slice(0,sql.indexOf('DO $patch$')));
for(const [nome,esperado] of [
 ['Radar De Leilões + Renovação 2026','A006'],[' radar de leilões + renovação 2026 ','A006'],
 ['A006 - Renovação Parceiro MCF','A006'],['A009 - Incorporador','A009'],['R009 - Produto','R009'],
 ['A010 - Consultoria',null],['Radar De Leilões',null],['Outro produto renovação',null],[null,null],
] as const){
 const r=await db.query<{codigo:string|null}>('select ceo_private.produto_codigo($1) codigo',[nome]);
 assert.equal(r.rows[0].codigo,esperado);console.log('OK:',nome,'→',esperado);
}
await db.close();
