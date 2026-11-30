import { strict as assert } from 'node:assert';
import { acessoVinculado } from './acessoVinculado';

const cf = { acesso_autorizado_por_titular: true, vinculo_terceiro_id: '253a670b-faf4-4387-afd9-9b655718f2c1', titular_transacao_id: 'ea51a179-37a6-4fc9-84d4-b7b3c1accdbe' };
assert.deepEqual(acessoVinculado({ origin_id: 'b05a0000-0000-4000-8000-000000000002', custom_fields: cf }), {
  vinculoId: cf.vinculo_terceiro_id, transacaoId: cf.titular_transacao_id,
});
assert.equal(acessoVinculado({ origin_id: 'outra-bu', custom_fields: cf }), null);
assert.equal(acessoVinculado({ origin_id: 'b05a0000-0000-4000-8000-000000000002', custom_fields: {} }), null);
console.log('acessoVinculado: ok');