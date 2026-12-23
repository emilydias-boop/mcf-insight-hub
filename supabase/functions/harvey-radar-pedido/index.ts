// Recebe do HARVEY (MCF Capital App) a carteira do cliente no Radar de Leilões
// quando ele clica em "Quero que a MCF resolva pra mim". Mesmo par de sistemas
// e mesmo segredo de harvey-vinculo-terceiro. Nunca devolve dados pessoais.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { Body, safeEqual } from './schema.ts'

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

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
  const { data, error } = await sb.rpc('radar_leiloes_registrar_pedido', { p: parsed.data })
  if (error) { console.error('[harvey-radar-pedido]', error.code, error.message); return json({ error: 'erro_interno' }, 500) }
  const r = data as { ok?: boolean; acao?: string; motivo?: string; novos_pedidos?: number; pedidos_retirados?: number }
  return json({
    ok: !!r?.ok,
    acao: r?.acao ?? null,
    motivo: r?.motivo ?? null,
    novos_pedidos: r?.novos_pedidos ?? 0,
    pedidos_retirados: r?.pedidos_retirados ?? 0,
  }, r?.ok ? 200 : 422)
})
