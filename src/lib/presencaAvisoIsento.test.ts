// Regra da isenção da barra "Confirme a presença do dia" (presenca_aviso_isentos). Rode com: bun src/lib/presencaAvisoIsento.test.ts
import { strict as assert } from 'node:assert';
import { avisoIsento } from './presencaDia';

// Esconde só quando a consulta deu certo e achou o usuário.
assert.equal(avisoIsento({ isSuccess: true, data: true }), true);
// Quem não está na lista continua vendo a barra.
assert.equal(avisoIsento({ isSuccess: true, data: false }), false);
// Erro, carregando ou sem resposta nunca esconde a barra.
assert.equal(avisoIsento({ isSuccess: false, data: undefined }), false);
assert.equal(avisoIsento({ isSuccess: false, data: true }), false);
assert.equal(avisoIsento({ isSuccess: true, data: null }), false);

console.log('presencaAvisoIsento: ok');
