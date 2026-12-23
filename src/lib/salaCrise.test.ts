// Rode com: bun src/lib/salaCrise.test.ts
import { strict as assert } from 'node:assert';
import { aguardandoAprovacao, seloReembolso, aguardandoReembolso, dtDia, estagioTexto, alertaComoModal, alertaUrgente, estagioCaso, fmtDecorrido, textoAvisoAbertura, rotuloSemDelegacao, semDelegacao } from './salaCrise';

const base = { id: 'a', status: 'delegado', created_at: '2026-12-09T10:00:00Z', responsavel_id: 'u', delegado_em: '2026-12-09T11:00:00Z', responsavel_desde: '2026-12-09T12:00:00Z' };
// Sem responsável não há estágio; delegado e não aberto = estágio 1 desde a delegação ao responsável atual.
assert.equal(estagioCaso({ ...base, responsavel_id: null }), null);
assert.deepEqual(estagioCaso(base), { estagio: 'nao_visualizado', desde: '2026-12-09T12:00:00Z' });
const visto = { ...base, visualizado_pelo_responsavel_em: '2026-12-09T13:00:00Z' };
assert.deepEqual(estagioCaso(visto), { estagio: 'aberto_sem_tratativa', desde: '2026-12-09T13:00:00Z' });
const tratando = { ...visto, status: 'aguardando_cliente', primeira_tratativa_em: '2026-12-09T14:00:00Z' };
assert.deepEqual(estagioCaso(tratando), { estagio: 'em_tratativa', desde: '2026-12-09T14:00:00Z' });
assert.deepEqual(estagioCaso({ ...tratando, status: 'resolvido', resolvido_em: '2026-12-09T15:00:00Z' }), { estagio: 'resolvido', desde: '2026-12-09T15:00:00Z' });
assert.equal(alertaUrgente(base), true); assert.equal(alertaUrgente(visto), true); assert.equal(alertaUrgente(tratando), false);

const t0 = Date.parse('2026-12-09T12:00:00Z');
assert.equal(fmtDecorrido('2026-12-09T11:55:00Z', t0), '5min'); assert.equal(fmtDecorrido('2026-12-09T08:40:00Z', t0), '3h 20min'); assert.equal(fmtDecorrido('2026-12-07T08:00:00Z', t0), '2d 4h');

// Modal: aparece em qualquer tela para pendência urgente; minimizar vale só para a tela atual (volta ao navegar);
// na tela do próprio caso e quando só há tratativa em andamento fica como faixa; sem pendência não aparece.
assert.equal(alertaComoModal([base], '/crm', null), true);
assert.equal(alertaComoModal([base], '/crm', '/crm'), false);
assert.equal(alertaComoModal([base], '/financeiro', '/crm'), true);
assert.equal(alertaComoModal([base], '/sala-crise/caso/a', null), false);
assert.equal(alertaComoModal([tratando], '/crm', null), false);
assert.equal(alertaComoModal([tratando], '/crm', null, true), true);
assert.equal(alertaComoModal([], '/crm', null, true), false);
// Aviso a quem abriu: delegação e redelegação, sempre com o responsável atual.
assert.equal(textoAvisoAbertura({ protocolo: 'SC-2026-000009', responsavel: 'Bruna Carielo', redelegado: false }), 'Sua reclamação SC-2026-000009 foi delegada a Bruna Carielo');
assert.equal(textoAvisoAbertura({ protocolo: 'SC-2026-000009', responsavel: 'Vitor Ferreira', redelegado: true }), 'Sua reclamação SC-2026-000009 foi redelegada a Vitor Ferreira');
// Aviso do menu: conta só reclamação em aberto sem responsável; delegada ou encerrada sai.
assert.equal(semDelegacao({ responsavel_id: null, status: 'novo' }), true);
assert.equal(semDelegacao({ responsavel_id: 'u', status: 'delegado' }), false);
for (const st of ['resolvido', 'encerrado', 'mesclado']) assert.equal(semDelegacao({ responsavel_id: null, status: st }), false);
assert.equal(rotuloSemDelegacao(1), 'Sala de crise · 1 reclamação sem delegação');
assert.equal(rotuloSemDelegacao(3), 'Sala de crise · 3 reclamações sem delegação');
console.log('ok — estágios e exibição do alerta da Sala de crise');

// Reembolso "A pagar": estágio 3 com o texto do Financeiro, mesmo sem tratativa registrada; pago/cancelado ou caso encerrado não contam.
const comReemb = { ...visto, reembolso_status: 'pendente', reembolso_desde: '2026-12-09T16:00:00Z' };
assert.deepEqual(estagioCaso(comReemb), { estagio: 'em_tratativa', desde: '2026-12-09T16:00:00Z', aguardandoReembolso: true });
assert.equal(estagioTexto(estagioCaso(comReemb)!).alerta, 'Aguardando pagamento do reembolso pelo Financeiro');
assert.equal(estagioTexto(estagioCaso(comReemb)!).rotulo, 'Aguardando reembolso');
assert.equal(alertaUrgente(comReemb), false);
assert.equal(estagioCaso({ ...visto, reembolso_status: 'cancelado' })?.estagio, 'aberto_sem_tratativa');
assert.equal(estagioCaso({ ...visto, reembolso_status: null })?.aguardandoReembolso, undefined);
assert.equal(aguardandoReembolso({ status: 'encerrado', reembolso_status: 'pendente' }), false);
assert.equal(aguardandoReembolso({ status: 'novo', reembolso_status: 'pendente' }), true);
// Pedido aguardando aprovação do Financeiro: estágio 3 com texto próprio; não é "Aguardando reembolso" e some com o caso encerrado.
const comPedido = { ...visto, reembolso_status: 'solicitado', reembolso_desde: '2026-12-09T16:00:00Z' };
assert.deepEqual(estagioCaso(comPedido), { estagio: 'em_tratativa', desde: '2026-12-09T16:00:00Z', aguardandoAprovacao: true });
assert.equal(estagioTexto(estagioCaso(comPedido)!).rotulo, 'Aguardando aprovação do Financeiro');
assert.equal(estagioTexto(estagioCaso(comPedido)!).alerta, 'Aguardando aprovação do reembolso pelo Financeiro');
assert.equal(aguardandoReembolso({ status: 'novo', reembolso_status: 'solicitado' }), false);
assert.equal(aguardandoAprovacao({ status: 'encerrado', reembolso_status: 'solicitado' }), false);
assert.equal(seloReembolso({ status: 'novo', reembolso_status: 'solicitado' })?.rotulo, 'Aguardando aprovação do Financeiro');
assert.equal(seloReembolso({ status: 'novo', reembolso_status: 'pendente' })?.rotulo, 'Aguardando reembolso');
assert.equal(seloReembolso({ status: 'novo', reembolso_status: 'cancelado' }), null);
assert.equal(textoAvisoAbertura({ protocolo: 'SC-2026-000012', responsavel: 'Ana', redelegado: false, tipo: 'encerrado_reembolso' }), 'Sua reclamação SC-2026-000012 foi encerrada: reembolso pago');
assert.equal(dtDia('2026-12-15'), '15/12/2026'); assert.equal(dtDia(null), '—');

// Avisos de andamento e conclusão a quem abriu: textos, rótulos e a regra de sumir enquanto o caso está aberto na tela.
{
  const { textoAvisoAbertura, rotuloAndamento, avisosNaTela, tituloAvisosAbertura } = await import('./salaCrise');
  const base = { protocolo: 'SC-2026-000001', responsavel: 'Beto', redelegado: false };
  assert.equal(textoAvisoAbertura({ ...base, tipo: 'andamento' }), 'Sua reclamação SC-2026-000001 teve andamento');
  assert.equal(textoAvisoAbertura({ ...base, tipo: 'conclusao' }), 'Sua reclamação SC-2026-000001 foi concluída');
  assert.equal(textoAvisoAbertura({ ...base, tipo: 'encerrado_reembolso' }), 'Sua reclamação SC-2026-000001 foi encerrada: reembolso pago');
  assert.equal(textoAvisoAbertura({ ...base, tipo: 'delegacao' }), 'Sua reclamação SC-2026-000001 foi delegada a Beto');
  assert.equal(rotuloAndamento({ tipo: 'contato' }), 'Contato feito');
  assert.equal(rotuloAndamento({ tipo: 'status', de: 'encerrado', para: 'reaberto' }), 'Status: Encerrado → Reaberto');
  const av = [{ id: 'a', tipo: 'andamento' as const }, { id: 'a', tipo: 'delegacao' as const }, { id: 'b', tipo: 'conclusao' as const }];
  assert.deepEqual(avisosNaTela(av, '/sala-crise/caso/a').map((x) => x.tipo), ['delegacao', 'conclusao']); // delegação continua exigindo a ciência
  assert.equal(avisosNaTela(av, '/crm').length, 3);
  assert.equal(tituloAvisosAbertura([{ tipo: 'delegacao' }, {}]), '2 reclamações que você abriu foram delegadas');
  assert.equal(tituloAvisosAbertura(av), '3 avisos sobre reclamações que você abriu');
  console.log('avisos de andamento e conclusão (textos): ok');
}
