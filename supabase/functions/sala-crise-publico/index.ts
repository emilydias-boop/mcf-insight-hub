// Formulário público da Sala de crise. Sem login: valida CPF, honeypot, tempo mínimo e limite de envios (no banco).
// Devolve apenas o número de protocolo; nunca expõe dados de clientes.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { Corpo, pareceRobo, MAX_ANEXO } from "./validar.ts";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function sha256(t: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (req.method === "GET") {
    const { data } = await db.from("sala_crise_tipos").select("id,nome").eq("ativo", true).order("ordem");
    return json({ tipos: data ?? [] });
  }
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  const bruto = await req.text();
  if (bruto.length > 8_000_000) return json({ error: "Envio muito grande" }, 413);
  let corpo: unknown;
  try { corpo = JSON.parse(bruto); } catch { return json({ error: "Formato inválido" }, 400); }
  const p = Corpo.safeParse(corpo);
  if (!p.success) return json({ error: "Dados inválidos", campos: p.error.flatten().fieldErrors }, 400);
  const b = p.data;
  // Robôs recebem uma resposta neutra, sem gravar nada.
  if (pareceRobo(b)) return json({ protocolo: null, ok: true });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sem-ip";
  const ipHash = await sha256("sala-crise:" + ip);

  const { data, error } = await db.rpc("sala_crise_abrir_publico", {
    p: { nome: b.nome, cpf: b.cpf, telefone: b.telefone, email: b.email, bu: b.bu, produto: b.produto, tipo_id: b.tipo_id ?? null, descricao: b.descricao, gravidade: "media" },
    _ip_hash: ipHash,
  });
  if (error) {
    const msg = error.message ?? "";
    if (msg.startsWith("limite:")) return json({ error: msg.replace(/^limite:\s*/, "") }, 429);
    if (msg.includes("CPF inválido") || msg.includes("Informe")) return json({ error: msg }, 400);
    console.error("sala-crise-publico", msg);
    return json({ error: "Não foi possível registrar agora. Tente novamente." }, 500);
  }
  const caso = data as { id: string; protocolo: string };

  for (const a of b.anexos) {
    try {
      const bytes = Uint8Array.from(atob(a.base64), (c) => c.charCodeAt(0));
      if (bytes.byteLength > MAX_ANEXO) continue;
      const nomeSeguro = a.nome.replace(/[^\w.\-]+/g, "_").slice(0, 120);
      const path = `${caso.id}/${crypto.randomUUID()}-${nomeSeguro}`;
      const up = await db.storage.from("sala-crise").upload(path, bytes, { contentType: a.tipo || "application/octet-stream" });
      if (!up.error) await db.rpc("sala_crise_anexo_publico", { _caso: caso.id, _path: path, _nome: a.nome, _tamanho: bytes.byteLength });
    } catch (e) { console.error("anexo", String(e)); }
  }
  return json({ ok: true, protocolo: caso.protocolo });
});
