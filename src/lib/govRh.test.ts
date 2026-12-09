// Rode com: bun src/lib/govRh.test.ts
import { strict as assert } from 'node:assert';
import { planejarImportacao, caminhoContrato, aderenciaPor, filtrarPessoas, competenciaRotulo, csvContratos, statusContratualRotulo, temPendencia, distratoComCadastroAtivo, type PessoaContrato } from './govRh';

const contratos = [
  { id: 'a', arquivo: 'Caroline Aparecida Teixeira Corrêa Panhan - SDR Nivel 02 - 2026-05-14.pdf', storage_path: null },
  { id: 'b', arquivo: 'João Pedro Martins Vieira - Closer Nivel 01 - 2026-05-27.pdf', storage_path: 'x/contratos-pj/b.pdf' },
  { id: 'c', arquivo: 'Bruno de Souza Albuquerque - v2 Closer Consorcio - 2026-09-09.pdf', storage_path: null },
];
const nfd = (s: string) => s.normalize('NFD');
// Nome exato, vindo de dentro de pasta do .zip e com acento decomposto (macOS): casa.
let p = planejarImportacao([{ nome: `1 Contratos - parceiros ativos/${nfd(contratos[0].arquivo)}` }], contratos);
assert.equal(p.anexar.length, 1); assert.equal(p.anexar[0].contrato.id, 'a');
// Quem já tem PDF não é reenviado; arquivo sem registro fica listado; o .xlsx do pacote não é contrato.
p = planejarImportacao([{ nome: contratos[1].arquivo }, { nome: 'Fulano - SDR - 2026-01-01.pdf' }, { nome: contratos[2].arquivo }, { nome: contratos[2].arquivo }], contratos);
assert.deepEqual(p.jaExistentes, [contratos[1].arquivo, contratos[2].arquivo]); assert.deepEqual(p.semRegistro, ['Fulano - SDR - 2026-01-01.pdf']); assert.equal(p.anexar.length, 1);
// .zip que estragou os acentos ainda casa.
p = planejarImportacao([{ nome: 'Caroline Aparecida Teixeira Corr├¬a Panhan - SDR Nivel 02 - 2026-05-14.pdf' }], contratos);
assert.equal(p.anexar[0].contrato.id, 'a');
// Sem vínculo, o PDF fica guardado em "sem-vinculo/".
assert.equal(caminhoContrato(null, 'a'), 'sem-vinculo/contratos-pj/a.pdf'); assert.equal(caminhoContrato('emp', 'a'), 'emp/contratos-pj/a.pdf');

// Aderência: % concluído no mês, atrasados e cobranças por gestor.
const ad = aderenciaPor([
  { nome: 'A', bu: 'Consórcio', gestor_nome: 'Luis', status: 'concluido', cobranca_gestor_em: null },
  { nome: 'B', bu: 'Consórcio', gestor_nome: 'Luis', status: 'pendente', cobranca_gestor_em: '2026-12-05' },
  { nome: 'C', bu: null, gestor_nome: null, status: 'atrasado', cobranca_gestor_em: null },
  { nome: 'D', bu: 'Consórcio', gestor_nome: 'Luis', status: 'realizado', cobranca_gestor_em: null },
], 'gestor_nome');
assert.deepEqual(ad.map(g => [g.grupo, g.total, g.pct, g.atrasados, g.cobrancas]), [['Sem gestor definido', 1, 0, 1, 0], ['Luis', 3, 33, 0, 1]]);
assert.equal(competenciaRotulo('2026-12'), 'dezembro/2026');

const pessoa = (o: Partial<PessoaContrato>): PessoaContrato => ({ pessoa_chave: 'x', employee_id: 'e', nome: 'X', parceiro_nome: 'X', vinculo_status: 'vinculado', status_contratual: 'ativo', documento_atual: null, funcao_atual: null, bu_atual: null, etapa_atual: null, nivel_atual: null, admissao_sugerida: null, admissao_fonte: null, admissao_cadastrada: null, admissao_divergente: false, demissao_cadastrada: null, rescisao_em: null, cadastro_status: 'ativo', total: 1, anexados: 1, alertas: [], contratos: [], ...o });
const ps = [pessoa({ nome: 'Ok' }), pessoa({ nome: 'Ex', status_contratual: 'distrato' }), pessoa({ nome: 'Pend', vinculo_status: 'pendente' }), pessoa({ nome: 'SemPdf', anexados: 0 }), pessoa({ nome: 'Div', admissao_divergente: true })];
assert.deepEqual(filtrarPessoas(ps, 'ativos').map(x => x.nome), ['Ok', 'Pend', 'SemPdf', 'Div']);
assert.deepEqual(filtrarPessoas(ps, 'ex').map(x => x.nome), ['Ex']);
assert.deepEqual(filtrarPessoas(ps, 'pendencias').map(x => x.nome), ['Pend', 'SemPdf', 'Div']);
assert.equal(csvContratos(ps).split('\r\n').length, 6);
// Desligados com distrato: com cadastro → "Desligado — distrato assinado"; sem cadastro → ex-parceiro, fora das pendências de vínculo.
const semCad = pessoa({ nome: 'SemCad', employee_id: null, vinculo_status: 'pendente', status_contratual: 'distrato', rescisao_em: '2026-05-19', cadastro_status: null });
const deslig = pessoa({ nome: 'Deslig', status_contratual: 'distrato', rescisao_em: '2026-09-04', cadastro_status: 'ativo' });
assert.equal(statusContratualRotulo(semCad), 'Ex-parceiro (sem cadastro)'); assert.equal(temPendencia(semCad), false);
assert.equal(statusContratualRotulo(deslig), 'Desligado — distrato assinado'); assert.equal(distratoComCadastroAtivo(deslig), true);
assert.equal(temPendencia(pessoa({ employee_id: null, vinculo_status: 'pendente' })), true); // sem distrato, vínculo pendente continua pendência
assert.equal(temPendencia(pessoa({ vinculo_status: 'divergente', status_contratual: 'distrato' })), true); // cadastro encontrado, mas ainda a confirmar
assert.deepEqual(filtrarPessoas([...ps, semCad, deslig], 'desligados').map(x => x.nome), ['SemCad', 'Deslig']);
console.log('ok — regras de tela do RH');
