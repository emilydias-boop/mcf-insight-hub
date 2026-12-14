// Rotina em blocos. Só roda com bilhete de uso único emitido pelo banco; não recebe IDs nem payload do chamador.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { hashToken, enviarCota, type HarveyItem } from '../_shared/harveyCota.ts';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const Body = z.object({}).strict();
const Ticket = z.string().regex(/^[a-f0-9-]{72}$/);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ erro: 'metodo_nao_permitido' }, 405);
  const token = Ticket.safeParse(req.headers.get('x-harvey-sync-token'));
  if (!token.success) return json({ erro: 'nao_autenticado' }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ erro: parsed.error.flatten().fieldErrors }, 400);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const tokenHash = await hashToken(token.data);
  // Consumo atômico: um segundo uso do mesmo bilhete não consegue rodar.
  const { data: ticket, error: ticketError } = await admin.from('consorcio_harvey_sync_tickets')
    .update({ consumed_at: new Date().toISOString() }).eq('token_hash', tokenHash).is('consumed_at', null)
    .gt('expires_at', new Date().toISOString()).select('execucao_id,cursor_id').maybeSingle();
  if (ticketError || !ticket) return json({ erro: 'bilhete_invalido_ou_expirado' }, 401);

  const execucao = ticket.execucao_id as string;
  const { data: ex, error: exError } = await admin.from('consorcio_harvey_sync_execucoes').select('status,origem,disparado_por').eq('id', execucao).single();
  if (exError || !ex || ex.status !== 'em_andamento') return json({ erro: 'execucao_invalida' }, 409);
  const destino = Deno.env.get('HARVEY_WEBHOOK_URL'), secret = Deno.env.get('HARVEY_WEBHOOK_SECRET');
  if (!destino || !secret) {
    await admin.rpc('consorcio_harvey_sync_encerrar', { p_execucao: execucao, p_status: 'interrompida', p_mensagem: 'HARVEY não configurado' });
    return json({ erro: 'harvey_nao_configurado' }, 412);
  }

  try {
    // 24 cotas por chamada, 4 envios simultâneos: termina antes do limite de duração mesmo com timeout no destino.
    const { data: lote, error } = await admin.rpc('consorcio_harvey_sync_lote', { p_execucao: execucao, p_cursor: ticket.cursor_id, p_tamanho: 24 });
    if (error) throw error;
    const itens = lote.itens as HarveyItem[];
    for (let i = 0; i < itens.length; i += 4) {
      await Promise.all(itens.slice(i, i + 4).map((item) => enviarCota(admin, item, { destino, secret, execucao, user: ex.disparado_por, origem: ex.origem })));
    }
    const proximo = lote.proximo_cursor as string | null;
    const { error: fimError } = proximo
      ? await admin.rpc('consorcio_harvey_sync_continuar', { p_execucao: execucao, p_cursor: proximo })
      : await admin.rpc('consorcio_harvey_sync_encerrar', { p_execucao: execucao, p_status: 'concluida', p_mensagem: null });
    if (fimError) throw fimError;
    return json({ execucao_id: execucao, examinadas: lote.examinadas, processadas: itens.length, continua: !!proximo });
  } catch (_e) {
    await admin.rpc('consorcio_harvey_sync_encerrar', { p_execucao: execucao, p_status: 'interrompida', p_mensagem: 'Falha ao processar bloco. Tente sincronizar de novo.' });
    return json({ erro: 'falha_no_bloco', execucao_id: execucao }, 500);
  }
});
