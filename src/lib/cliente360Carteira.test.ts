// Cliente 360: carteira só com compras. Rode com: bun src/lib/cliente360Carteira.test.ts
import { strict as assert } from 'node:assert';
import { ehTheClub, rotuloFunil, statusNegocio, temVendaSolar } from './cliente360Carteira';

const c = (product_code: string | null, product_name: string | null, reembolsado = false) => ({ product_code, product_name, reembolsado });

{ // The Club só com compra não reembolsada de A008/A009 ou nome com THE CLUB
    assert.equal(ehTheClub(c('A008', 'A008 - The CLUB')), true);
    assert.equal(ehTheClub(c('A009', 'A009 - MCF INCORPORADOR COMPLETO + THE CLUB')), true);
    assert.equal(ehTheClub(c(null, 'Incorporador + The Club')), true);
    assert.equal(ehTheClub(c('A009', null)), true);
    assert.equal(ehTheClub(c('A008', 'A008 - The CLUB', true)), false);
    assert.equal(ehTheClub(c('A009', 'A009 - Renovação Parceiro MCF')), false);
    assert.equal(ehTheClub(c('A001', 'A001 - MCF INCORPORADOR COMPLETO')), false);
}
{ // Solar só conta com compra Solar não reembolsada
    assert.equal(temVendaSolar([]), false);
    assert.equal(temVendaSolar([c('A001', 'A001 - MCF INCORPORADOR COMPLETO')]), false);
    assert.equal(temVendaSolar([c(null, 'MCF Solar')]), true);
    assert.equal(temVendaSolar([c(null, 'MCF Solar', true)]), false);
}
{ // negócio mostra BU e status, sem virar produto
    const hebert = { pipeline: 'Efeito Alavanca + Clube', etapa: 'R1 Realizada', arquivado: false, bu_rotulo: 'Consórcio' };
    assert.equal(rotuloFunil(hebert), 'Consórcio · Efeito Alavanca + Clube');
    assert.equal(statusNegocio(hebert), 'Em andamento');
    assert.equal(rotuloFunil({ pipeline: 'Outro', etapa: null, arquivado: false, bu_rotulo: null }), 'Outro');
    assert.equal(statusNegocio({ pipeline: 'x', etapa: 'Venda realizada', arquivado: false }), 'Ganho');
    assert.equal(statusNegocio({ pipeline: 'x', etapa: 'Sem Interesse', arquivado: false }), 'Perdido');
    assert.equal(statusNegocio({ pipeline: 'x', etapa: 'Venda realizada', arquivado: true }), 'Arquivado');
}
console.log('cliente360Carteira: ok');
