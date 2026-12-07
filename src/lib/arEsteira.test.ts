import { strict as assert } from 'node:assert';
import { distribuirEsteira, normalizarBusca, tituloCasaBusca, type EsteiraTitulo } from './arEsteira';
import { ticketNumber } from './arTicketNumber';

const LEO = 'ddfdcc83-0a06-4a5b-a478-dca99a44ae6c';
const leo: EsteiraTitulo = {
  id: LEO, customer_name: 'Leo LADS', customer_email: 'leolads2003@gmail.com',
  customer_document: '83385215153', cobranca_stage: null, cobranca_responsavel_id: 'leticia',
};
const jose: EsteiraTitulo = { id: 'j', customer_name: 'José Conceição', customer_email: null, customer_document: null };
const jud: EsteiraTitulo = { id: 'x', customer_name: 'Caso Judicial', cobranca_stage: 'judicial' };
const titulos = new Map([[LEO, leo], ['j', jose], ['x', jud]]);
const hoje = new Date(2026, 11, 7); // 07/12/2026
const parcelas = [
  { id: 'p3', titulo_id: LEO, data_vencimento: '2026-11-05' },
  { id: 'p4', titulo_id: LEO, data_vencimento: '2026-12-05' },
  { id: 'p5', titulo_id: LEO, data_vencimento: '2027-01-05' },
  { id: 'pj', titulo_id: 'j', data_vencimento: '2026-12-20' },
  { id: 'x1', titulo_id: 'x', data_vencimento: '2026-10-01' },
  { id: 'x2', titulo_id: 'x', data_vencimento: '2027-03-01' },
  { id: 'orf', titulo_id: 'sem-titulo', data_vencimento: '2026-10-01' },
];

{ const _n = 'busca ignora acentos e maiúsculas'; (() => {
    assert.equal(normalizarBusca('  JOSÉ   Conceição '), 'jose conceicao');
    assert.equal(tituloCasaBusca(jose, 'jose conceicao'), true);
    assert.equal(tituloCasaBusca(leo, 'leo lads'), true);
    assert.equal(tituloCasaBusca(leo, 'LEO LADS'), true);
    assert.equal(tituloCasaBusca(leo, 'maria'), false);
  })(); }
{ const _n = 'busca aceita e-mail, CPF e número do título'; (() => {
    assert.equal(tituloCasaBusca(leo, 'leolads2003@gmail.com'), true);
    assert.equal(tituloCasaBusca(leo, '833.852.151-53'), true);
    assert.equal(tituloCasaBusca(leo, ticketNumber(LEO)), true);
    assert.equal(tituloCasaBusca(leo, `${ticketNumber(LEO)}-3`), true);
    assert.equal(tituloCasaBusca(jose, '83385215153'), false);
    assert.equal(tituloCasaBusca(leo, ''), true);
  })(); }
{ const _n = 'parcela vencida vai para Em atraso; a vencer fica na coluna do mês'; (() => {
    const r = distribuirEsteira(parcelas, titulos, { hoje });
    assert.deepEqual(r.atraso.map((i) => i.parcela.id), ['p3', 'p4']);
    assert.equal(r.atraso[0].diasAtraso, 32);
    assert.deepEqual(r.mes.map((i) => i.parcela.id), ['pj', 'p5']);
  })(); }
{ const _n = 'título judicial só leva parcelas vencidas ou do mês; parcela sem título é ignorada'; (() => {
    const r = distribuirEsteira(parcelas, titulos, { hoje });
    assert.deepEqual(r.judicial.map((i) => i.parcela.id), ['x1']);
    assert.equal([...r.mes, ...r.atraso, ...r.judicial].some((i) => i.parcela.id === 'orf'), false);
  })(); }
{ const _n = 'busca global e busca da esteira precisam casar juntas; filtro de responsável'; (() => {
    const r = distribuirEsteira(parcelas, titulos, { hoje, buscas: ['Leo LADS', ''] });
    assert.equal(r.atraso.length, 2);
    assert.equal(r.mes.length, 1);
    assert.equal(r.judicial.length, 0);
    const r2 = distribuirEsteira(parcelas, titulos, { hoje, buscas: ['leo', 'jose'] });
    assert.equal(r2.atraso.length + r2.mes.length + r2.judicial.length, 0);
    assert.equal(distribuirEsteira(parcelas, titulos, { hoje, responsavel: 'leticia' }).atraso.length, 2);
    assert.equal(distribuirEsteira(parcelas, titulos, { hoje, responsavel: 'none' }).atraso.length, 0);
  })(); }
