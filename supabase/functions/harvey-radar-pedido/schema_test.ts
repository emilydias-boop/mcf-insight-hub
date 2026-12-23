import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts'
import { Body, safeEqual } from './schema.ts'

const base = {
  evento: 'radar.carteira.v1',
  id_evento: '11111111-1111-4111-8111-111111111111',
  gerado_em: '2026-12-23T12:00:00.000Z',
  cliente: { harvey_cliente_id: '22222222-2222-4222-8222-222222222222', nome: null, email: null, telefone: null },
  imoveis: [{ imovel_id: '8787700000011', titulo: null, preco: 100000, pedido_mcf: true, pedido_em: '2026-12-23T11:00:00Z', situacao_pedido: 'pedido' }],
}

Deno.test('aceita o contrato radar.carteira.v1', () => {
  assert(Body.safeParse(base).success)
  assert(Body.safeParse({ ...base, imoveis: [] }).success)
})

Deno.test('rejeita evento, ids e situação fora do contrato', () => {
  assert(!Body.safeParse({ ...base, evento: 'outro' }).success)
  assert(!Body.safeParse({ ...base, id_evento: 'x' }).success)
  assert(!Body.safeParse({ ...base, cliente: { ...base.cliente, harvey_cliente_id: '123' } }).success)
  assert(!Body.safeParse({ ...base, imoveis: [{ ...base.imoveis[0], situacao_pedido: 'outro' }] }).success)
  assert(!Body.safeParse({ ...base, imoveis: [{ ...base.imoveis[0], pedido_mcf: 'sim' }] }).success)
})

Deno.test('limita a carteira a 500 imóveis', () => {
  const muitos = Array.from({ length: 501 }, (_, i) => ({ imovel_id: String(i), pedido_mcf: false }))
  assert(!Body.safeParse({ ...base, imoveis: muitos }).success)
})

Deno.test('comparação do segredo', () => {
  assertEquals(safeEqual('abc', 'abc'), true)
  assertEquals(safeEqual('abc', 'abd'), false)
  assertEquals(safeEqual('abc', 'abcd'), false)
  assertEquals(safeEqual('', 'abc'), false)
})
