// Recebe dados de crédito do HARVEY (MCF Capital App). Autenticação: HMAC-SHA256 do corpo bruto em X-MCF-Signature.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { assinaturaValida } from "./hmac.ts";

const TIPOS = ["credito.os.v1", "credito.os_transferencia.v1", "credito.os_evento.v1", "credito.preanalise.v1", "holding.aporte.v1", "cliente.cadastro.v1"] as const;
const MAX_BYTES = 5_000_000;
const MAX_ITENS = 500;

const Item = z.object({ tipo: z.enum(TIPOS) }).passthrough();
const Corpo = z.union([z.object({ itens: z.array(Item).min(1).max(MAX_ITENS) }), Item]);

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ erro: "metodo_nao_permitido" }, 405);

  const secret = Deno.env.get("HARVEY_CREDITO_WEBHOOK_SECRET");
  if (!secret) return json({ erro: "integracao_nao_configurada" }, 500);

  const body = await req.text();
  if (body.length > MAX_BYTES) return json({ erro: "corpo_muito_grande" }, 413);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (!(await assinaturaValida(secret, body, req.headers.get("x-mcf-signature")))) {
    // registra só um resumo (sem gravar corpo arbitrário de quem não se autenticou)
    await supabase.rpc("harvey_credito_receber", {
      _tipo: null, _item: { resumo: body.slice(0, 500), bytes: body.length }, _assinatura_ok: false,
    });
    return json({ erro: "assinatura_invalida" }, 401);
  }

  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return json({ erro: "json_invalido" }, 400); }
  const v = Corpo.safeParse(parsed);
  if (!v.success) return json({ erro: "payload_invalido", detalhes: v.error.flatten() }, 400);

  const itens = "itens" in v.data ? v.data.itens : [v.data];
  const resultados = [];
  for (const it of itens) {
    const { data, error } = await supabase.rpc("harvey_credito_receber", { _tipo: it.tipo, _item: it, _assinatura_ok: true });
    resultados.push(error ? { tipo: it.tipo, status: "erro", erro: error.message } : { tipo: it.tipo, ...(data as object) });
  }
  const resumo = resultados.reduce<Record<string, number>>((a, r: any) => ((a[r.status] = (a[r.status] ?? 0) + 1), a), {});
  return json({ recebidos: resultados.length, resumo, resultados });
});
