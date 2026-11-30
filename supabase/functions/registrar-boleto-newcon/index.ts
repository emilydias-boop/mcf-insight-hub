import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

// Registers a boleto issued in Newcon (single or grouped over several installments).
// Writes only consorcio_boletos / consorcio_boleto_itens / storage. Never sends messages or calls externals.

const Body = z.object({
  boleto_id: z.string().uuid().optional(),
  pdf_base64: z.string().min(10).optional(),
  linha_digitavel: z.string().max(80).optional(),
  codigo_barras: z.string().max(60).optional(),
  nosso_numero: z.string().max(40).optional(),
  vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  valor: z.number().nonnegative().optional(),
  pagador_nome: z.string().max(200).optional(),
  pagador_documento: z.string().max(20).optional(),
  itens: z.array(z.object({ installment_id: z.string().uuid(), valor: z.number().nonnegative().optional() })).max(100).optional(),
});

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

function decodePdf(b64: string): Uint8Array {
  const clean = b64.replace(/^data:application\/pdf;base64,/, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ success: false, error: 'Método não permitido' }, 405);

  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return json({ success: false, error: 'Unauthorized' }, 401);
  const url = Deno.env.get('SUPABASE_URL')!;
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: claims, error: claimsErr } = await userClient.auth.getClaims(auth.replace('Bearer ', ''));
  if (claimsErr || !claims?.claims?.sub) return json({ success: false, error: 'Unauthorized' }, 401);
  const userId = claims.claims.sub as string;

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: allowed, error: accErr } = await admin.rpc('can_access_consorcio_pii', { _user_id: userId });
  if (accErr || !allowed) return json({ success: false, error: 'Sem acesso ao Consórcio' }, 403);

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ success: false, error: 'JSON inválido' }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ success: false, error: parsed.error.flatten().fieldErrors }, 400);
  const b = parsed.data;

  try {
    // Locate existing boleto (explicit id, or idempotency by nosso_numero / linha_digitavel)
    let existing: any = null;
    if (b.boleto_id) {
      const { data } = await admin.from('consorcio_boletos').select('*').eq('id', b.boleto_id).maybeSingle();
      if (!data) return json({ success: false, error: 'Boleto não encontrado' }, 404);
      existing = data;
    } else {
      if (b.nosso_numero) {
        const { data } = await admin.from('consorcio_boletos').select('*').eq('nosso_numero', b.nosso_numero).neq('status', 'failed').order('created_at').limit(1);
        existing = data?.[0] ?? null;
      }
      if (!existing && b.linha_digitavel) {
        const { data } = await admin.from('consorcio_boletos').select('*').eq('linha_digitavel', b.linha_digitavel).neq('status', 'failed').order('created_at').limit(1);
        existing = data?.[0] ?? null;
      }
    }

    // Validate items
    const itens = b.itens ?? [];
    if (!existing && itens.length === 0) return json({ success: false, error: 'Informe ao menos um item' }, 400);
    let inst: any[] = [];
    if (itens.length) {
      const ids = [...new Set(itens.map((i) => i.installment_id))];
      const { data, error } = await admin.from('consortium_installments')
        .select('id, card_id, numero_parcela, data_vencimento, consortium_cards(grupo, cota)').in('id', ids);
      if (error) throw error;
      if ((data?.length ?? 0) !== ids.length) return json({ success: false, error: 'Parcela(s) inexistente(s)' }, 400);
      const vencs = new Set(data!.map((d) => d.data_vencimento));
      const venc = b.vencimento ?? existing?.vencimento_extraido;
      if (vencs.size !== 1 || (venc && !vencs.has(venc))) return json({ success: false, error: 'Parcelas com vencimentos diferentes' }, 400);
      inst = data!;
    }
    const byId = new Map(inst.map((i) => [i.id, i]));

    // PDF upload
    let storagePath: string | null = existing?.storage_path ?? null;
    if (b.pdf_base64) {
      const venc = b.vencimento ?? existing?.vencimento_extraido;
      const nn = b.nosso_numero ?? existing?.nosso_numero;
      if (!venc || !nn) return json({ success: false, error: 'Vencimento e nosso_numero são necessários para gravar o PDF' }, 400);
      const path = `newcon/${venc}/${nn}.pdf`;
      const { error } = await admin.storage.from('consorcio-boletos').upload(path, decodePdf(b.pdf_base64), { contentType: 'application/pdf', upsert: true });
      if (error) throw error;
      storagePath = path;
    }

    let boletoId: string;
    if (existing) {
      boletoId = existing.id;
      if (storagePath !== existing.storage_path) {
        const { error } = await admin.from('consorcio_boletos').update({ storage_path: storagePath }).eq('id', boletoId);
        if (error) throw error;
      }
    } else {
      if (!b.vencimento || !b.linha_digitavel) return json({ success: false, error: 'vencimento e linha_digitavel são obrigatórios' }, 400);
      const first = byId.get(itens[0].installment_id);
      const { data, error } = await admin.from('consorcio_boletos').insert({
        origem: 'newcon', match_confidence: 'exact', status: 'matched',
        card_id: first.card_id, installment_id: first.id,
        agrupado: itens.length > 1, qtd_itens: itens.length,
        pagador_nome: b.pagador_nome ?? null, pagador_documento: b.pagador_documento ?? null,
        valor_extraido: b.valor ?? null, vencimento_extraido: b.vencimento,
        linha_digitavel: b.linha_digitavel, codigo_barras: b.codigo_barras ?? null, nosso_numero: b.nosso_numero ?? null,
        nome_extraido: b.pagador_nome ?? null,
        grupo_extraido: first.consortium_cards?.grupo ?? null, cota_extraida: first.consortium_cards?.cota ?? null,
        storage_path: storagePath, uploaded_by: userId,
      }).select('id').single();
      if (error) throw error;
      boletoId = data.id;
    }

    // Complete missing items
    if (itens.length) {
      const rows = itens.map((i) => ({ boleto_id: boletoId, installment_id: i.installment_id, card_id: byId.get(i.installment_id).card_id, valor: i.valor ?? null }));
      const { error } = await admin.from('consorcio_boleto_itens').upsert(rows, { onConflict: 'boleto_id,installment_id', ignoreDuplicates: true });
      if (error) throw error;
      if (existing) {
        const { count } = await admin.from('consorcio_boleto_itens').select('id', { count: 'exact', head: true }).eq('boleto_id', boletoId);
        if ((count ?? 0) !== (existing.qtd_itens ?? 1) || (count ?? 0) > 1 !== existing.agrupado) {
          await admin.from('consorcio_boletos').update({ qtd_itens: count, agrupado: (count ?? 0) > 1 }).eq('id', boletoId);
        }
      }
    }

    const { data: saved } = await admin.from('consorcio_boleto_itens').select('installment_id, card_id, valor').eq('boleto_id', boletoId);
    return json({ success: true, boleto_id: boletoId, storage_path: storagePath, itens: saved ?? [] });
  } catch (e: any) {
    console.error('[registrar-boleto-newcon]', e?.message);
    return json({ success: false, error: e?.message ?? 'Erro' }, 500);
  }
});
