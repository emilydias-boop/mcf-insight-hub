/** Envio HMAC das cotas: uso exclusivo das duas funções HARVEY. Nunca logar ficha/documento. */
export type HarveyItem = { card_id: string; hash: string; payload: { tipo: string; mes_referencia: string; cota: Record<string, unknown>; adimplencia: Record<string, unknown>; meses: unknown[] } };
export type ResultadoEnvio = { card_id: string; status: 'enviado' | 'erro'; http_status: number | null; erro?: string };
export type ClienteRPC = { rpc: (nome: string, args: Record<string, unknown>) => PromiseLike<{ error: { message: string } | null }> };

const hex = (v: ArrayBuffer) => Array.from(new Uint8Array(v)).map((b) => b.toString(16).padStart(2, '0')).join('');
export async function hashToken(token: string) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}
export async function assinar(secret: string, body: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
}

export async function enviarCota(admin: ClienteRPC, item: HarveyItem, config: { destino: string; secret: string; execucao: string | null; user: string | null; origem: 'manual' | 'automatico' }, fetcher: typeof fetch = fetch): Promise<ResultadoEnvio> {
  const body = JSON.stringify(item.payload);
  let ok = false, http: number | null = null, erro: string | null = null;
  try {
    const r = await fetcher(config.destino, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-MCF-Signature': await assinar(config.secret, body) },
      body, signal: AbortSignal.timeout(12_000),
    });
    http = r.status;
    ok = r.ok;
    if (!ok) erro = (await r.text()).slice(0, 500) || `HARVEY HTTP ${http}`;
  } catch (e) { erro = e instanceof Error ? e.message.slice(0, 500) : 'Falha de conexão com o HARVEY'; }

  const { error } = await admin.rpc('consorcio_harvey_sync_registrar', {
    p_execucao: config.execucao, p_card_id: item.card_id, p_payload: item.payload, p_hash: item.hash,
    p_ok: ok, p_http: http, p_erro: erro, p_user: config.user, p_origem: config.origem,
  });
  // Um HTTP aceito sem registro não pode ser marcado como concluído: será tentado de novo.
  if (error) throw new Error(`Falha ao registrar resultado do HARVEY: ${error.message}`);
  return { card_id: item.card_id, status: ok ? 'enviado' : 'erro', http_status: http, ...(erro ? { erro } : {}) };
}
