// Bolha do espelho de WhatsApp: só exibe. Mídia só é buscada quando a pessoa clica, e o link (60 s) fica apenas no estado local.
import { useState } from 'react';
import { Check, CheckCheck, Clock, Forward, MapPin, Megaphone, Phone, Contact, FileQuestion, Loader2, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { MensagemEspelho } from '@/hooks/useWaEspelho';
import { duracaoMidia, ehMidia, horaSP, partesComLinks, rotuloCarregarMidia, type TipoMidia } from '@/lib/waEspelho';

function Texto({ children, className }: { children: string; className?: string }) {
  return <p className={cn('whitespace-pre-wrap break-words text-sm', className)}>{partesComLinks(children).map((p, i) => p.link
    ? <a key={i} href={p.texto} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{p.texto}</a>
    : <span key={i}>{p.texto}</span>)}</p>;
}
function Ack({ ack }: { ack: string | null }) {
  const a = (ack || '').toUpperCase();
  if (a === 'PENDING') return <Clock className="h-3.5 w-3.5" aria-label="Pendente" />;
  if (a === 'SENT') return <Check className="h-3.5 w-3.5" aria-label="Enviada" />;
  if (a === 'RECEIVED') return <CheckCheck className="h-3.5 w-3.5" aria-label="Entregue" />;
  if (a === 'READ' || a === 'PLAYED') return <CheckCheck className="h-3.5 w-3.5 text-sky-500" aria-label="Lida" />;
  return null;
}
function Midia({ m, tipo }: { m: MensagemEspelho; tipo: TipoMidia }) {
  const [url, setUrl] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  if (!m.tem_midia) return <p className="text-sm text-muted-foreground">mídia não baixada</p>;
  const carregar = async () => {
    setCarregando(true); setErro(null);
    try {
      const { data, error } = await supabase.functions.invoke('wa-espelho-instancia', { body: { acao: 'midia', mensagem_id: m.id } });
      if (error || !data?.ok || !data?.url) setErro(typeof data?.erro === 'string' ? data.erro : 'Não foi possível carregar a mídia.');
      else setUrl(data.url as string);
    } catch { setErro('Não foi possível carregar a mídia.'); }
    finally { setCarregando(false); }
  };
  // O link expira em 60 s: se o player falhar, volta o botão.
  const expirou = () => { setUrl(null); setErro('O link expirou. Carregue de novo.'); };
  if (url) {
    if (tipo === 'audio') return <audio controls src={url} onError={expirou} className="max-w-full" />;
    if (tipo === 'imagem') return <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt="Imagem da conversa" onError={expirou} className="max-h-80 max-w-full rounded-md" /></a>;
    if (tipo === 'video') return <video controls src={url} onError={expirou} className="max-h-80 max-w-full rounded-md" />;
    return <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline underline-offset-2"><ExternalLink className="h-4 w-4" />Abrir{m.media_nome_arquivo ? ` ${m.media_nome_arquivo}` : ''}</a>;
  }
  const detalhe = tipo === 'audio' ? duracaoMidia(m.media_duracao_s) : tipo === 'documento' ? m.media_nome_arquivo : null;
  return <div className="space-y-1">
    <Button type="button" size="sm" variant="outline" className="h-auto max-w-full whitespace-normal break-words bg-background/60 py-1.5 text-left" disabled={carregando} onClick={carregar}>
      {carregando && <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />}{rotuloCarregarMidia(tipo)}{detalhe ? ` · ${detalhe}` : ''}
    </Button>
    {erro && <p role="alert" className="text-xs text-destructive">{erro}</p>}
  </div>;
}
const ICONES: Record<string, typeof Phone> = { contato: Contact, localizacao: MapPin, ligacao: Phone };
interface Versao { versao?: number | string; body?: string | null; em?: string | null }

export function MensagemBolha({ m }: { m: MensagemEspelho }) {
  const [verVersoes, setVerVersoes] = useState(false);
  const saida = m.direcao === 'out';
  const versoes: Versao[] = Array.isArray(m.versoes) ? (m.versoes as unknown as Versao[]) : [];
  const anuncio = m.anuncio && typeof m.anuncio === 'object' && !Array.isArray(m.anuncio) ? m.anuncio as Record<string, unknown> : null;
  const Icone = ICONES[m.tipo] || FileQuestion;
  if (m.tipo === 'reacao' && !m.expurgada) return <div className={cn('flex', saida ? 'justify-end' : 'justify-start')}>
    <p className="text-xs text-muted-foreground">reagiu {m.body} · {horaSP(m.enviada_em)}</p>
  </div>;
  return <div className={cn('flex', saida ? 'justify-end' : 'justify-start')}>
    <div className={cn('max-w-[85%] space-y-1 rounded-lg border px-3 py-2 shadow-sm sm:max-w-[70%]',
      saida ? 'border-emerald-200 bg-emerald-100 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-50' : 'bg-card text-card-foreground')}>
      {anuncio && <div className="rounded-md border bg-background/60 p-2 text-xs">
        <p className="flex items-center gap-1 font-medium"><Megaphone className="h-3.5 w-3.5" />Veio de anúncio</p>
        {typeof anuncio.title === 'string' && anuncio.title && <p className="break-words font-medium">{anuncio.title}</p>}
        {typeof anuncio.body === 'string' && anuncio.body && <p className="break-words opacity-80">{anuncio.body}</p>}
      </div>}
      {m.encaminhada && <p className="flex items-center gap-1 text-xs italic opacity-70"><Forward className="h-3.5 w-3.5" />Encaminhada</p>}
      {m.expurgada ? <p className="text-sm text-muted-foreground">conteúdo removido pela política de retenção</p>
        : m.tipo === 'texto' ? (m.body ? <Texto>{m.body}</Texto> : null)
        : ehMidia(m.tipo) ? <>
            <Midia m={m} tipo={m.tipo} />
            {m.body && <Texto>{m.body}</Texto>}
            {m.transcricao && <p className="whitespace-pre-wrap break-words text-sm italic"><span className="text-xs font-medium not-italic opacity-70">Transcrição: </span>{m.transcricao}</p>}
          </>
        : <p className="flex items-start gap-1.5 text-sm text-muted-foreground"><Icone className="mt-0.5 h-4 w-4 shrink-0" /><span className="whitespace-pre-wrap break-words">{m.body || m.tipo}</span></p>}
      {m.apagada_em && <p className="text-xs text-destructive">apagada no WhatsApp às {horaSP(m.apagada_em)}</p>}
      {verVersoes && versoes.length > 0 && <ul className="space-y-1 rounded-md border bg-background/60 p-2 text-xs">
        {versoes.map((v, i) => <li key={i} className="break-words"><span className="font-medium">Versão {v.versao ?? i + 1}</span>{v.em ? ` · ${horaSP(v.em)}` : ''}<br /><span className="whitespace-pre-wrap">{v.body || '—'}</span></li>)}
      </ul>}
      <p className="flex flex-wrap items-center justify-end gap-1.5 text-[11px] opacity-70">
        {m.editada_em && <span>editada</span>}
        {m.editada_em && versoes.length > 0 && <button type="button" className="underline underline-offset-2" aria-expanded={verVersoes} onClick={() => setVerVersoes(v => !v)}>{verVersoes ? 'ocultar versões' : 'ver versões'}</button>}
        <span>{horaSP(m.enviada_em)}</span>
        {saida && <Ack ack={m.ack} />}
      </p>
    </div>
  </div>;
}
