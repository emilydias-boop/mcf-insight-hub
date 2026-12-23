import { z } from 'npm:zod@3'

const texto = (max: number) => z.string().max(max).nullable().optional()
const valor = z.number().finite().nullable().optional()

export const Imovel = z.object({
  imovel_id: z.string().trim().min(1).max(100),
  titulo: texto(500),
  endereco: texto(500),
  bairro: texto(200),
  cidade: texto(200),
  uf: texto(10),
  modalidade: texto(200),
  preco: valor,
  avaliacao: valor,
  etapa_cliente: texto(200),
  pedido_mcf: z.boolean(),
  pedido_em: z.string().datetime({ offset: true }).nullable().optional(),
  situacao_pedido: z.enum(['pedido', 'retirado']).nullable().optional(),
})

/** Contrato radar.carteira.v1: `imoveis` é sempre a foto completa da carteira do cliente. */
export const Body = z.object({
  evento: z.literal('radar.carteira.v1'),
  id_evento: z.string().uuid(),
  gerado_em: z.string().datetime({ offset: true }),
  cliente: z.object({
    harvey_cliente_id: z.string().uuid(),
    nome: texto(255),
    email: texto(255),
    telefone: texto(40),
  }),
  imoveis: z.array(Imovel).max(500),
})

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}
