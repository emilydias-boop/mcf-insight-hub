// WhatsApp dos SDRs (espelho): regras de exibição e filtros. Rode com: bun src/lib/waEspelho.test.ts
import { strict as assert } from 'node:assert';
import { telefoneFormatado, nomeConversa, rotuloVinculo, quandoLista, separadorDia, textoAguardando, ultimoEvento, duracaoMidia, filtrarConversas, partesComLinks, ehMidia, type ConversaEspelho, type FiltrosEspelho } from './waEspelho';

assert.equal(telefoneFormatado('+5511912345678'), '+55 (11) 91234-5678');
assert.equal(telefoneFormatado('551133334444'), '+55 (11) 3333-4444');
assert.equal(telefoneFormatado('+14155550100'), '+14155550100');
assert.equal(telefoneFormatado(null), null);
assert.equal(nomeConversa({ contato: 'Ana CRM', nome_contato: 'Aninha', phone_e164: '+5511912345678' }), 'Ana CRM');
assert.equal(nomeConversa({ contato: null, nome_contato: 'Aninha', phone_e164: '+5511912345678' }), 'Aninha');
assert.equal(nomeConversa({ contato: null, nome_contato: ' ', phone_e164: '+5511912345678' }), '+55 (11) 91234-5678');
assert.equal(nomeConversa({ contato: null, nome_contato: null, phone_e164: null }), 'Contato sem telefone');
assert.deepEqual(['dono', 'unico', 'recente', 'manual', 'sem_deal', 'pendente'].map(rotuloVinculo), ['Deal do SDR', 'Deal único', 'Deal recente', 'Vínculo manual', 'Sem deal', 'Pendente']);

// Datas no fuso de São Paulo: 09/12/2026 18:00 UTC = 15:00 em SP.
const agora = new Date('2026-12-09T18:00:00Z');
assert.equal(quandoLista('2026-12-09T17:32:00Z', agora), '14:32');
assert.equal(quandoLista('2026-12-09T02:30:00Z', agora), 'ontem', '23:30 do dia 08 em SP');
assert.equal(quandoLista('2026-12-01T15:00:00Z', agora), '01/12');
assert.equal(quandoLista(null, agora), '');
assert.equal(separadorDia('2026-12-09T03:00:00Z', agora), 'Hoje');
assert.equal(separadorDia('2026-12-08T15:00:00Z', agora), 'Ontem');
assert.equal(separadorDia('2026-11-30T15:00:00Z', agora), '30/11/2026');
assert.equal(textoAguardando('2026-12-09T17:15:00Z', agora), 'aguardando há 45min');
assert.equal(textoAguardando('2026-12-09T14:50:00Z', agora), 'aguardando há 3h');
assert.equal(textoAguardando(null, agora), null);
assert.equal(ultimoEvento('2026-12-09T17:53:00Z', agora), 'último evento há 7 min');
assert.equal(ultimoEvento(null, agora), 'sem eventos');
assert.equal(duracaoMidia(75), '01:15');
assert.equal(duracaoMidia(null), null);
assert.equal(ehMidia('audio'), true);
assert.equal(ehMidia('texto'), false);

const c = (id: string, p: Partial<ConversaEspelho>): ConversaEspelho => ({ id, instancia_id: null, owner_profile_id: null, contact_id: null, deal_id: null, vinculo_metodo: null, phone_e164: null, nome_contato: null, lid: null, primeira_msg_em: null, ultima_msg_em: null, ultima_direcao: null, aguardando_resposta_desde: null, total_in: 0, total_out: 0, sdr: null, contato: null, deal: null, etapa: null, ...p });
const lista = [
  c('a', { contato: 'José Conceição', phone_e164: '+5511912345678', owner_profile_id: 's1', deal_id: 'd1', deal: 'Negócio Alfa', aguardando_resposta_desde: '2026-12-09T17:00:00Z' }),
  c('b', { nome_contato: 'Bia', phone_e164: '+5521988887777', owner_profile_id: 's2' }),
  c('c', { owner_profile_id: 's1', deal_id: 'd2', deal: 'Beta' }),
];
const f = (p: Partial<FiltrosEspelho>): FiltrosEspelho => ({ busca: '', sdr: '', vinculo: '', aguardando: false, ...p });
const ids = (p: Partial<FiltrosEspelho>) => filtrarConversas(lista, f(p)).map(x => x.id);
assert.deepEqual(ids({}), ['a', 'b', 'c']);
assert.deepEqual(ids({ busca: 'jose conceicao' }), ['a'], 'busca ignora acento e maiúsculas');
assert.deepEqual(ids({ busca: 'alfa' }), ['a'], 'busca pelo nome do deal');
assert.deepEqual(ids({ busca: '(21) 98888' }), ['b'], 'busca pelos dígitos do telefone');
assert.deepEqual(ids({ sdr: 's1' }), ['a', 'c']);
assert.deepEqual(ids({ vinculo: 'com' }), ['a', 'c']);
assert.deepEqual(ids({ vinculo: 'sem' }), ['b']);
assert.deepEqual(ids({ aguardando: true }), ['a']);
assert.deepEqual(ids({ sdr: 's1', vinculo: 'com', aguardando: true, busca: 'beta' }), [], 'filtros combinam com E');

assert.deepEqual(partesComLinks('veja https://mcf.com/a?b=1. ok'), [{ texto: 'veja ', link: false }, { texto: 'https://mcf.com/a?b=1', link: true }, { texto: '. ok', link: false }]);
assert.deepEqual(partesComLinks('javascript:alert(1)'), [{ texto: 'javascript:alert(1)', link: false }], 'só http/https vira link');
console.log('ok — WhatsApp espelho');
