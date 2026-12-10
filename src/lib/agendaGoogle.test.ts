// Agenda MCF (Google Agenda incorporado): endereço do calendário e validação da lista. Rode com: bun src/lib/agendaGoogle.test.ts
import { strict as assert } from 'node:assert';
import { emailAgendaValido, normalizarEmailAgenda, urlAbrirGoogleAgenda, urlEmbedGoogleAgenda, visaoValida, type AgendaGoogle } from './agendaGoogle';

const ag = (x: Partial<AgendaGoogle>): AgendaGoogle => ({ id: 'a', email_agenda: 'thobson.motta@minhacasafinanciada.com', rotulo: 'Thobson Motta', cor: '#7CB342', ativo: true, ordem: 0, ...x });

// padrão Semana; fuso de São Paulo, português, sem imprimir e sem título
const u = new URL(urlEmbedGoogleAgenda([ag({})], visaoValida(null))!);
assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/embed');
assert.equal(u.searchParams.get('mode'), 'WEEK'); assert.equal(u.searchParams.get('ctz'), 'America/Sao_Paulo'); assert.equal(u.searchParams.get('hl'), 'pt_BR');
assert.equal(u.searchParams.get('showPrint'), '0'); assert.equal(u.searchParams.get('showTitle'), '0');
assert.deepEqual(u.searchParams.getAll('src'), ['thobson.motta@minhacasafinanciada.com']); assert.deepEqual(u.searchParams.getAll('color'), ['#7CB342']);
assert.equal(new URL(urlEmbedGoogleAgenda([ag({})], 'mes')!).searchParams.get('mode'), 'MONTH');
assert.equal(new URL(urlEmbedGoogleAgenda([ag({})], 'lista')!).searchParams.get('mode'), 'AGENDA');
assert.equal(visaoValida('qualquer'), 'semana');

// só agendas ativas entram, na ordem configurada, cada uma com a sua cor
const varias = new URL(urlEmbedGoogleAgenda([ag({ id: 'c', email_agenda: 'c@mcf.com', ordem: 2, cor: '#D50000' }), ag({ id: 'b', email_agenda: 'b@mcf.com', ordem: 1, ativo: false }), ag({ ordem: 0 })], 'semana')!);
assert.deepEqual(varias.searchParams.getAll('src'), ['thobson.motta@minhacasafinanciada.com', 'c@mcf.com']);
assert.deepEqual(varias.searchParams.getAll('color'), ['#7CB342', '#D50000']);
assert.equal(urlEmbedGoogleAgenda([ag({ ativo: false })], 'semana'), null);
assert.equal(urlEmbedGoogleAgenda([], 'semana'), null);
// um e-mail malformado nunca muda o destino do iframe
const ruim = urlEmbedGoogleAgenda([ag({ email_agenda: 'x@y.com&src=evil#' }), ag({})], 'semana')!;
assert.deepEqual(new URL(ruim).searchParams.getAll('src'), ['thobson.motta@minhacasafinanciada.com']);

// validação de e-mail
assert.equal(normalizarEmailAgenda('  Fulano@MCF.com '), 'fulano@mcf.com');
for (const ok of ['fulano@mcf.com', 'a.b+c@sub.dominio.com.br']) assert.ok(emailAgendaValido(ok), ok);
for (const no of ['', 'fulano', 'fulano@', '@mcf.com', 'fulano@mcf', 'a b@mcf.com', 'Fulano@MCF.com', 'a@b.com<script>']) assert.equal(emailAgendaValido(no), false, no);
assert.equal(urlAbrirGoogleAgenda('mes'), 'https://calendar.google.com/calendar/u/0/r/month');
console.log('agendaGoogle: ok');
