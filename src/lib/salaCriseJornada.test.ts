// Rode com: bun src/lib/salaCriseJornada.test.ts
import { strict as assert } from 'node:assert';
import { backlogPorIdade, calcularIndicadores, casosDoDrill, faltaParaFinalizar, filtrarInd, fmtMin, folgaSolucao, jornadaCaso, rankingResponsaveis, FILTRO_IND_VAZIO, type CasoInd, type MetricasSC } from './salaCriseJornada';

// Tempos e folga do prazo de solução.
assert.equal(fmtMin(45), '45min'); assert.equal(fmtMin(135), '2h 15min'); assert.equal(fmtMin(4560), '3d 4h'); assert.equal(fmtMin(null), '—');
assert.equal(folgaSolucao({ min_solucao: 540, sla_solucao_horas: 72 }), 'sobraram 2d 15h');
assert.equal(folgaSolucao({ min_solucao: 4800, sla_solucao_horas: 72 }), 'estourou 8h 0min');

// Jornada: etapa, quem age e o que falta.
const c0 = { status: 'novo', responsavel_id: null, responsavel: null };
assert.deepEqual([jornadaCaso(c0, 'u', false).etapa, jornadaCaso(c0, 'u', false).quem], [0, 'Moderação']);
assert.match(jornadaCaso(c0, 'u', true).texto, /delegue o caso/);
const c1 = { status: 'delegado', responsavel_id: 'u', responsavel: 'Ana', pode_tratar: true };
assert.equal(jornadaCaso(c1, 'u', false).etapa, 1);
assert.equal(jornadaCaso(c1, 'u', false).texto, 'Você é o responsável: registre a tratativa e finalize o atendimento abaixo.');
assert.match(jornadaCaso(c1, 'outro', false).texto, /^Ana precisa registrar a tratativa/);
assert.match(jornadaCaso(c1, 'mod', true).texto, /Como moderação, você também pode/);
assert.equal(jornadaCaso({ ...c1, status: 'em_tratativa' }, 'u', false).etapa, 2);
// Aguardando cliente: prazo pausado e botão de retomar só para quem trata.
const pausa = jornadaCaso({ ...c1, status: 'aguardando_cliente', pausado_desde: '2026-12-15T19:00:00Z' }, 'u', false);
assert.equal(pausa.etapa, 2); assert.equal(pausa.pausado, true); assert.equal(pausa.podeRetomar, true); assert.match(pausa.texto, /prazo de solução está pausado desde/);
assert.equal(jornadaCaso({ ...c1, status: 'aguardando_cliente', pode_tratar: false }, 'x', false).podeRetomar, false);
// Reembolso em aberto: quem age é o Financeiro.
assert.equal(jornadaCaso({ ...c1, status: 'em_tratativa', reembolso_status: 'pendente' }, 'u', false).quem, 'Financeiro');
// Resolvido: falta a moderação encerrar; encerrado: nada pendente.
assert.equal(jornadaCaso({ ...c1, status: 'resolvido' }, 'u', false).texto.startsWith('Aguardando a moderação encerrar.'), true);
assert.match(jornadaCaso({ ...c1, status: 'resolvido' }, 'm', true).texto, /encerre o caso, ou reabra/);
assert.equal(jornadaCaso({ ...c1, status: 'encerrado', encerrado_em: '2026-12-10T20:00:00Z' }, 'u', false).etapa, 4);
assert.equal(jornadaCaso({ ...c1, status: 'mesclado', mesclado_em: 'SC-2026-000001' }, 'u', false).etapa, -1);

// Finalizar: lista exatamente o que falta; solução precisa de 5 caracteres.
assert.equal(faltaParaFinalizar({ causa_raiz: '', causa_raiz_detalhe: '', solucao: 'ok', satisfeito: '', desfecho: '' }).length, 4);
assert.deepEqual(faltaParaFinalizar({ causa_raiz: 'Prazo', causa_raiz_detalhe: '', solucao: 'abcd ', satisfeito: 'sim', desfecho: 'retido' }), ['Descrever a solução aplicada (mínimo 5 caracteres)']);
assert.deepEqual(faltaParaFinalizar({ causa_raiz: 'Prazo', causa_raiz_detalhe: '', solucao: 'Feito', satisfeito: 'sem_retorno', desfecho: 'indefinido' }), []);

// Indicadores.
const m = (p: Partial<MetricasSC>): MetricasSC => ({ min_delegacao: 60, min_primeira_tratativa: null, min_solucao: 100, min_pausado: 0, dentro_sla_delegacao: true, dentro_sla_solucao: true,
  sla_delegacao_horas: 24, sla_solucao_horas: 72, reaberturas: 0, interacoes: 1, resolvido_em: '2026-12-10T00:00:00Z', previa: false, ...p });
const caso = (p: Partial<CasoInd>): CasoInd => ({ id: 'x', protocolo: 'SC', status: 'resolvido', gravidade: 'media', bu: 'credito', tipo: 'Cobrança', cliente: 'C', responsavel_id: 'a', responsavel: 'Ana', responsavel_bu: null,
  causa_raiz: 'Prazo', satisfeito: 'sim', desfecho: 'retido', created_at: '2026-12-09T00:00:00Z', delegado_em: null, resolvido_em: '2026-12-10T00:00:00Z', encerrado_em: null, reaberturas: 0, metricas: m({}), ...p });
const casos = [
  caso({ id: '1' }),
  caso({ id: '2', status: 'encerrado', satisfeito: 'nao', desfecho: 'perdido', metricas: m({ min_solucao: 300, dentro_sla_solucao: false, min_primeira_tratativa: 30 }) }),
  caso({ id: '3', responsavel_id: 'b', responsavel: 'Beto', bu: 'consorcio', satisfeito: 'sem_retorno', desfecho: 'indefinido', reaberturas: 1, metricas: m({ min_solucao: 200, dentro_sla_delegacao: false, min_primeira_tratativa: 90 }) }),
  caso({ id: '4', status: 'em_tratativa', resolvido_em: null, metricas: null, causa_raiz: null, satisfeito: null, desfecho: null, reaberturas: 1 }),
];
const i = calcularIndicadores(casos);
assert.equal(i.total, 4); assert.equal(i.resolvidos, 3);
assert.deepEqual(i.slaDelegacao, { dentro: 2, fora: 1, pct: 66.7 }); assert.deepEqual(i.slaSolucao, { dentro: 2, fora: 1, pct: 66.7 });
assert.equal(i.mediaSolucao, 200); assert.equal(i.medianaSolucao, 200); assert.equal(i.mediaPrimeiraTratativa, 60);
assert.deepEqual(i.satisfacao.map((s) => s.n), [1, 1, 1]); assert.deepEqual(i.retencao.map((s) => s.pct), [33.3, 33.3, 33.3]);
assert.deepEqual(i.reabertura, { reabertos: 2, base: 4, pct: 50 }); // 3 resolvidos + 1 reaberto ainda em aberto
assert.equal(calcularIndicadores([]).slaSolucao.pct, null); assert.equal(calcularIndicadores([]).medianaSolucao, null);
// Filtros e ranking.
assert.deepEqual(filtrarInd(casos, { ...FILTRO_IND_VAZIO, bu: 'consorcio' }).map((c) => c.id), ['3']);
assert.deepEqual(filtrarInd(casos, { ...FILTRO_IND_VAZIO, resp: 'a', causa: 'Prazo' }).map((c) => c.id), ['1', '2']);
assert.deepEqual(rankingResponsaveis(casos), [{ id: 'a', nome: 'Ana', resolvidos: 2, noSla: 1, pct: 50, mediaSolucao: 200 }, { id: 'b', nome: 'Beto', resolvidos: 1, noSla: 1, pct: 100, mediaSolucao: 200 }]);
// Em aberto por idade e a lista por trás de cada número.
const agora = Date.parse('2026-12-16T00:00:00Z');
const backlog = [caso({ id: 'n', status: 'novo', created_at: '2026-12-15T12:00:00Z', metricas: null }), caso({ id: 'v', status: 'delegado', created_at: '2026-12-01T00:00:00Z', metricas: null })];
assert.deepEqual(backlogPorIdade(backlog, agora).map((f) => f.n), [1, 0, 0, 1]);
assert.deepEqual(casosDoDrill('sol:fora', casos, backlog, agora)!.casos.map((c) => c.id), ['2']);
assert.deepEqual(casosDoDrill('del:fora', casos, backlog, agora)!.casos.map((c) => c.id), ['3']);
assert.deepEqual(casosDoDrill('reab', casos, backlog, agora)!.casos.map((c) => c.id), ['3', '4']);
assert.deepEqual(casosDoDrill('idade:3', casos, backlog, agora)!.casos.map((c) => c.id), ['v']);
assert.deepEqual(casosDoDrill('resp:b', casos, backlog, agora)!.casos.map((c) => c.id), ['3']);
assert.equal(casosDoDrill('nada', casos, backlog, agora), null);
console.log('ok — jornada, finalização e indicadores da Sala de crise');
