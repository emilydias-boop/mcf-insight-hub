// Token de descadastro de e-mail: AES-GCM 256 com chave derivada da service role.
// Funções puras (Web Crypto). Nunca lançam para token inválido e nunca logam e-mail nem token.

const enc = new TextEncoder();
const dec = new TextDecoder();
const IV_BYTES = 12;
const TAG_BYTES = 16;

let keyPromise: Promise<CryptoKey> | null = null;

function getKey(): Promise<CryptoKey> {
  if (!keyPromise) {
    keyPromise = (async () => {
      const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
      if (!secret) throw new Error('unsub_key_unavailable');
      const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${secret}:email-unsub`));
      return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    })();
    keyPromise.catch(() => { keyPromise = null; });
  }
  return keyPromise;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new Error('invalid');
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function makeUnsubToken(email: string): Promise<string> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const plain = enc.encode(String(email ?? '').trim().toLowerCase());
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const out = new Uint8Array(iv.length + cipher.length);
  out.set(iv, 0);
  out.set(cipher, iv.length);
  return toBase64Url(out);
}

export async function readUnsubToken(token: string): Promise<string | null> {
  try {
    if (typeof token !== 'string' || !token) return null;
    const bytes = fromBase64Url(token);
    if (bytes.length <= IV_BYTES + TAG_BYTES) return null;
    const key = await getKey();
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, IV_BYTES) },
      key,
      bytes.slice(IV_BYTES),
    );
    const email = dec.decode(plain).trim().toLowerCase();
    return email ? email : null;
  } catch {
    return null;
  }
}

export async function unsubUrl(email: string): Promise<string> {
  const base = (Deno.env.get('SUPABASE_URL') || '').replace(/\/+$/, '');
  const token = await makeUnsubToken(email);
  return `${base}/functions/v1/email-descadastro?t=${token}`;
}

function appBase(): string {
  return (Deno.env.get('APP_PUBLIC_URL') || 'https://consultoriamcf.com').replace(/\/+$/, '');
}

// Página de confirmação no site (link do rodapé dos e-mails).
export function unsubPageUrlFromToken(token: string): string {
  return `${appBase()}/descadastro/?t=${encodeURIComponent(token)}`;
}

export async function unsubPageUrl(email: string): Promise<string> {
  const token = await makeUnsubToken(email);
  return `${appBase()}/descadastro/?t=${token}`;
}
