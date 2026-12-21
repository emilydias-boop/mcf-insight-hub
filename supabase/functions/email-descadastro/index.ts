// Descadastro de e-mails de divulgação. Função pública: a autorização é o token cifrado do link.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { readUnsubToken } from '../_shared/emailUnsub.ts';

const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 0) return '***';
  return `${email.slice(0, Math.min(2, at))}***@${email.slice(at + 1)}`;
}

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, POST', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const token = new URL(req.url).searchParams.get('t') ?? '';
  const email = await readUnsubToken(token);
  if (!email) {
    return page('<p>Link inválido ou expirado.</p>', 400);
  }

  if (req.method === 'GET') {
    // Só mostra a confirmação: nada é gravado no GET.
    return page(
      `<h1 style="font-size:20px;margin:0 0 16px;">Descadastro de e-mails</h1>
<p>Deixar de receber e-mails de divulgação da MCF Capital em <strong>${escapeHtml(maskEmail(email))}</strong>?</p>
<form method="POST" action="?t=${encodeURIComponent(token)}">
<button type="submit" style="margin-top:16px;padding:12px 20px;font-size:16px;border:0;border-radius:6px;background:#1a1a1a;color:#ffffff;cursor:pointer;">Confirmar descadastro</button>
</form>`,
      200,
    );
  }

  // POST: formulário da página ou clique único do leitor de e-mail (List-Unsubscribe=One-Click).
  const erro = '<p>Não foi possível concluir agora. Tente de novo em alguns minutos.</p>';
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceKey) {
      console.error('[EMAIL-DESCADASTRO] configuração ausente');
      return page(erro, 500);
    }
    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await supabaseAdmin.rpc('email_descadastrar', { p_email: email });
    if (error) {
      console.error('[EMAIL-DESCADASTRO] rpc falhou:', error.code || 'sem_codigo');
      return page(erro, 500);
    }
  } catch {
    console.error('[EMAIL-DESCADASTRO] erro inesperado');
    return page(erro, 500);
  }

  return page('<p>Pronto. Você não recebe mais e-mails de divulgação da MCF Capital.</p>', 200);
});
