// Descadastro de e-mails de divulgação. Função pública: a autorização é o token cifrado do link.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { readUnsubToken, unsubPageUrlFromToken } from '../_shared/emailUnsub.ts';

const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };

function page(body: string, status: number): Response {
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Descadastro de e-mails — MCF Capital</title>
</head>
<body style="margin:0;background:#ffffff;color:#1a1a1a;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:480px;margin:64px auto;padding:0 24px;font-size:16px;line-height:1.5;">
${body}
</div>
</body>
</html>`;
  return new Response(html, { status, headers: HTML_HEADERS });
}

const CORS_ORIGIN = { 'Access-Control-Allow-Origin': '*' };

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_ORIGIN, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 0) return '***';
  return `${email.slice(0, Math.min(2, at))}***@${email.slice(at + 1)}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...CORS_ORIGIN,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'accept, content-type',
      },
    });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, POST', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const token = new URL(req.url).searchParams.get('t') ?? '';
  const wantsJson = (req.headers.get('Accept') || '').toLowerCase().includes('application/json');

  if (req.method === 'GET') {
    // Navegador: a confirmação mora no site, que também trata link inválido ou ausente.
    if (!wantsJson) {
      return new Response(null, {
        status: 302,
        headers: { Location: unsubPageUrlFromToken(token), 'Cache-Control': 'no-store' },
      });
    }
    // Só consulta: nada é gravado no GET.
    const emailGet = await readUnsubToken(token);
    return emailGet ? json({ valid: true, email_masked: maskEmail(emailGet) }, 200) : json({ valid: false }, 200);
  }

  // POST: página do site (JSON) ou clique único do leitor de e-mail (List-Unsubscribe=One-Click, HTML).
  const email = await readUnsubToken(token);
  if (!email) {
    return wantsJson
      ? json({ ok: false, error: 'invalid_token' }, 400)
      : page('<p>Link inválido ou expirado.</p>', 400);
  }

  const erro = '<p>Não foi possível concluir agora. Tente de novo em alguns minutos.</p>';
  const falha = () => (wantsJson ? json({ ok: false, error: 'failed' }, 500) : page(erro, 500));
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceKey) {
      console.error('[EMAIL-DESCADASTRO] configuração ausente');
      return falha();
    }
    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await supabaseAdmin.rpc('email_descadastrar', { p_email: email });
    if (error) {
      console.error('[EMAIL-DESCADASTRO] rpc falhou:', error.code || 'sem_codigo');
      return falha();
    }
  } catch {
    console.error('[EMAIL-DESCADASTRO] erro inesperado');
    return falha();
  }

  return wantsJson
    ? json({ ok: true }, 200)
    : page('<p>Pronto. Você não recebe mais e-mails de divulgação da MCF Capital.</p>', 200);
});
