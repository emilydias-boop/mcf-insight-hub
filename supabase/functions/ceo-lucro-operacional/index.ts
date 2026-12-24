// Lucro Operacional do Painel do CEO: lê a aba "Resultado Mensal" da planilha A010 – Métricas pelo conector
// Google Sheets e guarda em ceo_private.lucro_operacional_cache. Só admin (mesma regra das outras leituras do CEO).
// A tela lê sempre por aqui: cache com menos de 30 min é devolvido direto; mais velho, ou a pedido, relê a planilha.
// Se a planilha falhar, devolve o último cache com aviso.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { lerResultadoMensal, type LinhaLucro } from '../_shared/ceoLucroPlanilha.ts';

const PLANILHA_ID = '1qNVZGwq61_eY39jGZbnLOeQZBxsZKiWUmCmpbGnTkng';
const ABA = 'Resultado Mensal';
const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_sheets/v4';
const VALIDADE_MS = 30 * 60_000;

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const Body = z.object({ forcar: z.boolean().optional() }).strict();

type Cache = { lido_em: string | null; linhas: LinhaLucro[] };

async function lerPlanilha(): Promise<LinhaLucro[]> {
  const lovableKey = Deno.env.get('LOVABLE_API_KEY');
  const sheetsKey = Deno.env.get('GOOGLE_SHEETS_API_KEY');
  if (!lovableKey || !sheetsKey) throw new Error('Conexão com o Google Sheets não configurada');
  // A aba é lida inteira pelo nome; aspas e "!" ficam como estão, só o espaço é codificado.
  const url = `${GATEWAY_URL}/spreadsheets/${PLANILHA_ID}/values/${encodeURI(`'${ABA}'`)}` +
    '?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING&majorDimension=ROWS';
  const resp = await fetch(url, { headers: { Authorization: `Bearer ${lovableKey}`, 'X-Connection-Api-Key': sheetsKey } });
  if (!resp.ok) {
    const corpo = await resp.text();
    console.error(`Google Sheets falhou [${resp.status}]: ${corpo}`);
    throw new Error(`Google Sheets respondeu ${resp.status}: ${corpo.slice(0, 300)}`);
  }
  const dados = await resp.json();
  const leitura = lerResultadoMensal(Array.isArray(dados?.values) ? dados.values : []);
  if (!leitura.linhas.length) throw new Error('A aba não trouxe nenhuma linha com "Data de Início" válida');
  if (leitura.duplicados.length) console.warn(`Meses repetidos na aba (ficou a primeira linha): ${leitura.duplicados.join(', ')}`);
  return leitura.linhas;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ erro: 'metodo_nao_permitido' }, 405);

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ erro: 'nao_autenticado' }, 401);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: u, error: uErr } = await admin.auth.getUser(token);
  if (uErr || !u?.user) return json({ erro: 'nao_autenticado' }, 401);
  const { data: ehAdmin, error: rErr } = await admin.rpc('has_role', { _user_id: u.user.id, _role: 'admin' });
  if (rErr || ehAdmin !== true) return json({ erro: 'Painel do CEO: acesso só para admin' }, 403);

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ erro: parsed.error.flatten().fieldErrors }, 400);

  try {
    const { data: lido, error: cErr } = await admin.rpc('ceo_lucro_operacional_cache_ler');
    if (cErr) throw new Error(`Cache indisponível: ${cErr.message}`);
    const cache = (lido ?? { lido_em: null, linhas: [] }) as Cache;
    const fresco = !!cache.lido_em && Date.now() - new Date(cache.lido_em).getTime() < VALIDADE_MS && cache.linhas.length > 0;
    if (fresco && !parsed.data.forcar) return json({ ...cache, origem: 'cache', aviso: null });

    try {
      const linhas = await lerPlanilha();
      const { error: gErr } = await admin.rpc('ceo_lucro_operacional_cache_gravar', { p_linhas: linhas });
      if (gErr) throw new Error(`Não foi possível guardar a leitura: ${gErr.message}`);
      return json({ lido_em: new Date().toISOString(), linhas, origem: 'planilha', aviso: null });
    } catch (e) {
      const motivo = e instanceof Error ? e.message : String(e);
      console.error('Leitura da planilha falhou:', motivo);
      if (cache.linhas.length) return json({ ...cache, origem: 'cache', aviso: `Não foi possível ler a planilha agora. ${motivo}` });
      return json({ erro: `Não foi possível ler a planilha e ainda não há leitura guardada. ${motivo}` }, 502);
    }
  } catch (e) {
    const motivo = e instanceof Error ? e.message : String(e);
    console.error('ceo-lucro-operacional:', motivo);
    return json({ erro: motivo }, 500);
  }
});
