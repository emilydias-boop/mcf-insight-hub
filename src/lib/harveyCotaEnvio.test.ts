// Testa o helper Deno com fetch/RPC simulados; não envia nenhum dado para fora.
import { strict as a } from 'node:assert';
import { createHmac } from 'node:crypto';
import { assinar, hashToken, enviarCota, type HarveyItem } from '../../supabase/functions/_shared/harveyCota';
const secret = 'chave-so-do-teste', body = '{"a":1}';
a.equal(await assinar(secret, body), createHmac('sha256', secret).update(body).digest('hex'));
a.equal((await hashToken('abc')).length, 64);
const item: HarveyItem = { card_id: 'id-teste', hash: 'hash-teste', payload: { tipo: 'consorcio.relatorio_cota.v2', mes_referencia: '2026-12', cota: { id: 'id-teste', documento: '12345678901' }, adimplencia: {}, meses: [] } };
const config = { destino: 'https://destino.test', secret, execucao: null, user: null, origem: 'manual' as const };
const calls: any[] = [];
const admin = { rpc: async (nome: string, args: any) => { calls.push([nome, args]); return { error: null }; } };
const sucesso: typeof fetch = async (input, init) => {
  a.equal(input, config.destino); a.equal(init?.method, 'POST');
  const b = String(init?.body); a.equal(b, JSON.stringify(item.payload));
  a.equal((init?.headers as Record<string, string>)['X-MCF-Signature'], createHmac('sha256', secret).update(b).digest('hex'));
  return new Response('{}', { status: 200 });
};
a.equal((await enviarCota(admin, item, config, sucesso)).status, 'enviado');
a.equal(calls[0][0], 'consorcio_harvey_sync_registrar'); a.equal(calls[0][1].p_ok, true); a.equal(calls[0][1].p_hash, item.hash);
const falha: typeof fetch = async () => new Response('Erro de teste', { status: 409 });
a.deepEqual(await enviarCota(admin, item, config, falha), { card_id: item.card_id, status: 'erro', http_status: 409, erro: 'Erro de teste' });
a.equal(calls[1][1].p_ok, false);
const rede: typeof fetch = async () => { throw new Error('sem rede'); };
a.equal((await enviarCota(admin, item, config, rede)).erro, 'sem rede'); a.equal(calls[2][1].p_http, null);
await a.rejects(() => enviarCota({ rpc: async () => ({ error: { message: 'registro falhou' } }) }, item, config, sucesso), /Falha ao registrar/);
console.log('OK HMAC, corpo v2, sucesso, HTTP 409, falha de rede e falha de registro');
