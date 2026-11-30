import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'

const Pessoa = z.object({
  nome: z.string().max(255).optional(),
  cpf: z.string().max(20).optional(),
  email: z.string().email().max(255).optional(),
  telefone: z.string().max(30).optional(),
})
const Body = z.object({
  evento: z.enum(['vinculo_criado', 'vinculo_revogado']),
  vinculo_id: z.string().min(1).max(200),
  criado_em: z.string().max(50).optional(),
  titular: Pessoa.extend({ cpf: z.string().regex(/^\D*(\d\D*){11}$/) }),
  terceiro: Pessoa.refine((t) => t.email || t.telefone, 'email ou telefone obrigatório'),
  consentimento: z.record(z.unknown()).optional(),
})

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  const secret = Deno.env.get('HARVEY_VINCULO_SECRET')
  const got = req.headers.get('x-harvey-secret') ?? ''
  if (!secret || !safeEqual(got, secret)) return json({ error: 'unauthorized' }, 401)

  let raw: unknown
  try { raw = await req.json() } catch { return json({ error: 'json_invalido' }, 400) }
  const parsed = Body.safeParse(raw)
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data, error } = await sb.rpc('pos_venda_registrar_vinculo_terceiro', { p: parsed.data })
  if (error) { console.error(error); return json({ error: 'erro_interno' }, 500) }
  // Never echo personal data back
  const r = data as { ok?: boolean; acao?: string; motivo?: string }
  return json({ ok: !!r?.ok, acao: r?.acao ?? null, motivo: r?.motivo ?? null })
})
