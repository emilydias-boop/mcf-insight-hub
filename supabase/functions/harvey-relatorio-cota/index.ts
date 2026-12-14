// Envio manual v2 do Relatório da Cota ao HARVEY. Só admin. Um registro por cota+mês.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { enviarCota, type HarveyItem } from '../_shared/harveyCota.ts';

const Body = z.object({ card_ids: z.array(z.string().uuid()).min(1).max(500), mes_referencia: z.string().regex(/^\d{4}-\d{2}$/) });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ erro: 'metodo_nao_permitido' }, 405);
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return json({ erro: 'nao_autenticado' }, 401);
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return json({ erro: 'nao_autenticado' }, 401);
  const { data: isAdmin } = await admin.rpc('has_role', { _user_id: u.user.id, _role: 'admin' });
  if (!isAdmin) return json({ erro: 'apenas_admin' }, 403);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ erro: parsed.error.flatten().fieldErrors }, 400);
  const destino = Deno.env.get('HARVEY_WEBHOOK_URL');
  const secret = Deno.env.get('HARVEY_WEBHOOK_SECRET');
  if (!destino || !secret) return json({ erro: 'harvey_nao_configurado' }, 412);

  const { mes_referencia } = parsed.data;
  const resultados: { card_id: string; status: string; erro?: string }[] = [];
  for (const card_id of parsed.data.card_ids) {
    const { data: item, error } = await admin.rpc('consorcio_harvey_sync_item', { p_card_id: card_id, p_mes: mes_referencia });
    if (error || !item) { resultados.push({ card_id, status: 'erro', erro: error?.message ?? 'cota_nao_encontrada' }); continue; }
    try {
      resultados.push(await enviarCota(admin, item as HarveyItem, { destino, secret, execucao: null, user: u.user.id, origem: 'manual' }));
    } catch (_e) { resultados.push({ card_id, status: 'erro', erro: 'Falha ao registrar envio. Tente de novo.' }); }
  }
  return json({ resultados });
});
