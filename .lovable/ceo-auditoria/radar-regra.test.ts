// Regra do Thobson (31/12/2026 17:23 UTC): o código decide antes do nome.
// A006 continua renovação; A009 e demais códigos finais são produto final mesmo com "renova" no nome.
// A regra por nome vale apenas para produto sem código.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const db=new PGlite();
await db.exec('create schema ceo_private');
const sql=readFileSync('supabase/migrations/20261231172605_fec6782c-d652-4937-a189-76f1df80e7cc.sql','utf8');
await db.exec(sql.slice(0,sql.indexOf('revoke all')));
for(const [nome,final,renov] of [
 ['Radar De Leilões + Renovação 2026',null,true],[' radar de leilões + renovação 2026 ',null,true],
 ['A006 - Renovação Parceiro MCF',null,true],['a006 qualquer nome',null,true],['Renovação Parceiro MCF',null,true],
 ['A009 - Renovação Parceiro MCF','A009',false],['Outro produto renovação',null,true],
 ['A009 - Incorporador','A009',false],['A001 - MCF Incorporador Completo','A001',false],['A005 - P2','A005',false],['A005 - Renovação com código','A005',false],['A010 - Renovação com código',null,false],
 ['R001 - Produto','R001',false],['R009 - Produto','R009',false],['R013 - Fora',null,false],
 ['A010 - Consultoria',null,false],['Radar De Leilões',null,false],[null,null,false],
] as const){
 const r=await db.query<{f:string|null;r:boolean}>('select ceo_private.produto_final_codigo($1) f, ceo_private.produto_renovacao($1) r',[nome]);
 assert.equal(r.rows[0].f,final,`produto final: ${nome}`);assert.equal(r.rows[0].r,renov,`renovação: ${nome}`);
 console.log('OK:',nome,'→ final',final,'· renovação',renov);
}
await db.close();
