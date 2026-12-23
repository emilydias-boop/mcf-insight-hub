import { strict as a } from 'node:assert';
import { urlCaixa, percentualAbaixoAvaliacao, lerRadarResumo, rotuloContagemRadar, isRadarLeiloesDeal, RADAR_LEILOES_ORIGIN_ID } from './radarLeiloes';

// Botão "Abrir na Caixa": imovel_id só com dígitos
a.equal(urlCaixa('878770-0000.011'), 'https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=8787700000011');
a.equal(urlCaixa('abc'), null);
a.equal(urlCaixa(null), null);

// % abaixo da avaliação
a.equal(percentualAbaixoAvaliacao(100000, 150000), 33.3);
a.equal(percentualAbaixoAvaliacao(150000, 150000), 0);
a.equal(percentualAbaixoAvaliacao(180000, 150000), -20);
a.equal(percentualAbaixoAvaliacao(100000, 0), null);
a.equal(percentualAbaixoAvaliacao(null, 150000), null);

// Card: "X imóveis pedidos · Y na carteira"
a.equal(rotuloContagemRadar(1, 4), '1 imóvel pedido · 4 na carteira');
a.equal(rotuloContagemRadar(3, 3), '3 imóveis pedidos · 3 na carteira');

const r = lerRadarResumo({ radar: { pedidos_ativos: 2, carteira_total: 5, pedido_retirado: false, novo_pedido_em: '2026-12-23T12:00:00Z',
  ultimo_pedido: { imovel_id: '1', titulo: 'Apto', cidade: 'Goiânia', uf: 'GO', preco: 100000, pedido_em: '2026-12-23T11:00:00Z' } } });
a.equal(r?.pedidosAtivos, 2);
a.equal(r?.carteiraTotal, 5);
a.equal(r?.ultimoPedido?.titulo, 'Apto');
a.equal(r?.novoPedidoEm, '2026-12-23T12:00:00Z');
a.equal(lerRadarResumo({ radar: { pedido_retirado: true } })?.pedidoRetirado, true);
a.equal(lerRadarResumo({}), null);

// Isolamento: só a pipeline do Radar
a.equal(isRadarLeiloesDeal({ origin_id: RADAR_LEILOES_ORIGIN_ID }), true);
a.equal(isRadarLeiloesDeal({ origin_id: 'b05a0000-0000-4000-8000-000000000002' }), false);
console.log('ok radarLeiloes');
