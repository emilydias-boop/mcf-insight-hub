// WhatsApp dos SDRs (espelho, somente leitura): formatação e filtros da tela. Nada aqui envia mensagem nem grava dados.
const TZ = 'America/Sao_Paulo';
export const WA_MENSAGENS_POR_PAGINA = 100;

export interface ConversaEspelho {
  id: string; instancia_id: string | null; owner_profile_id: string | null; contact_id: string | null; deal_id: string | null;
  vinculo_metodo: string | null; phone_e164: string | null; nome_contato: string | null; lid: string | null;
  primeira_msg_em: string | null; ultima_msg_em: string | null; ultima_direcao: string | null; aguardando_resposta_desde: string | null;
  total_in: number | null; total_out: number | null;
  // Enriquecimento feito em consultas separadas.
  sdr: string | null; contato: string | null; deal: string | null; etapa: string | null;
}
export interface FiltrosEspelho { busca: string; sdr: string; vinculo: '' | 'com' | 'sem'; aguardando: boolean }

const digitos = (v: string | null | undefined) => (v || '').replace(/\D/g, '');
const semAcento = (v: string | null | undefined) => (v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** +5511912345678 → +55 (11) 91234-5678. Fora do padrão brasileiro, devolve +dígitos. */
export function telefoneFormatado(e164: string | null | undefined): string | null {
  const d = digitos(e164);
  if (!d) return null;
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return `+55 (${d.slice(2, 4)}) ${d.slice(4, d.length - 4)}-${d.slice(-4)}`;
  return `+${d}`;
}
export const nomeConversa = (c: Pick<ConversaEspelho, 'contato' | 'nome_contato' | 'phone_e164'>) =>
  c.contato?.trim() || c.nome_contato?.trim() || telefoneFormatado(c.phone_e164) || 'Contato sem telefone';

const VINCULOS: Record<string, string> = { dono: 'Deal do SDR', unico: 'Deal único', recente: 'Deal recente', manual: 'Vínculo manual', sem_deal: 'Sem deal', pendente: 'Pendente' };
export const rotuloVinculo = (m: string | null | undefined) => VINCULOS[m || ''] || 'Pendente';

export const diaSP = (iso: string | Date) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ });
export const horaSP = (iso: string | Date) => new Date(iso).toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const dataBR = (dia: string, comAno: boolean) => { const [a, m, d] = dia.split('-'); return comAno ? `${d}/${m}/${a}` : `${d}/${m}`; };
const ontemDe = (hoje: string) => { const d = new Date(`${hoje}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };

/** Lista: hoje → "14:32", ontem → "ontem", senão "09/12". */
export function quandoLista(iso: string | null | undefined, agora: Date = new Date()): string {
  if (!iso) return '';
  const dia = diaSP(iso), hoje = diaSP(agora);
  return dia === hoje ? horaSP(iso) : dia === ontemDe(hoje) ? 'ontem' : dataBR(dia, false);
}
/** Separador da conversa: "Hoje", "Ontem" ou "09/12/2026". */
export function separadorDia(iso: string, agora: Date = new Date()): string {
  const dia = diaSP(iso), hoje = diaSP(agora);
  return dia === hoje ? 'Hoje' : dia === ontemDe(hoje) ? 'Ontem' : dataBR(dia, true);
}
const minutosDesde = (iso: string, agora: Date) => Math.max(0, Math.floor((agora.getTime() - new Date(iso).getTime()) / 60000));
/** "aguardando há 45min" / "aguardando há 3h". */
export function textoAguardando(desde: string | null | undefined, agora: Date = new Date()): string | null {
  if (!desde) return null;
  const min = minutosDesde(desde, agora);
  return `aguardando há ${min < 60 ? `${min}min` : `${Math.floor(min / 60)}h`}`;
}
export function ultimoEvento(iso: string | null | undefined, agora: Date = new Date()): string {
  if (!iso) return 'sem eventos';
  const min = minutosDesde(iso, agora);
  return `último evento há ${min < 60 ? `${min} min` : min < 1440 ? `${Math.floor(min / 60)}h` : `${Math.floor(min / 1440)}d`}`;
}
export const duracaoMidia = (s: number | null | undefined) => s && s > 0 ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : null;

/** Busca por nome do contato/deal ou dígitos do telefone; filtros combinam (E). */
export function filtrarConversas(conversas: ConversaEspelho[], f: FiltrosEspelho): ConversaEspelho[] {
  const texto = semAcento(f.busca.trim()), numeros = digitos(f.busca);
  return conversas.filter(c => {
    if (f.sdr && c.owner_profile_id !== f.sdr) return false;
    if (f.vinculo === 'com' && !c.deal_id) return false;
    if (f.vinculo === 'sem' && c.deal_id) return false;
    if (f.aguardando && !c.aguardando_resposta_desde) return false;
    if (!texto) return true;
    if (semAcento(`${c.contato ?? ''} ${c.nome_contato ?? ''} ${c.deal ?? ''}`).includes(texto)) return true;
    return numeros.length > 0 && digitos(c.phone_e164).includes(numeros);
  });
}

export const TIPOS_MIDIA = ['audio', 'imagem', 'video', 'documento', 'sticker'] as const;
export type TipoMidia = typeof TIPOS_MIDIA[number];
export const ehMidia = (tipo: string | null | undefined): tipo is TipoMidia => (TIPOS_MIDIA as readonly string[]).includes(tipo || '');
export const rotuloCarregarMidia = (tipo: TipoMidia) =>
  tipo === 'audio' ? 'Carregar áudio' : tipo === 'imagem' ? 'Carregar imagem' : tipo === 'video' ? 'Carregar vídeo' : 'Carregar arquivo';

/** Separa o texto em trechos comuns e links (só http/https), para a bolha renderizar links clicáveis. */
export function partesComLinks(texto: string): { texto: string; link: boolean }[] {
  const partes: { texto: string; link: boolean }[] = [];
  const re = /https?:\/\/[^\s<>"']+/g;
  let ultimo = 0, m: RegExpExecArray | null;
  while ((m = re.exec(texto))) {
    const url = m[0].replace(/[.,;:!?)\]]+$/, '');
    if (m.index > ultimo) partes.push({ texto: texto.slice(ultimo, m.index), link: false });
    partes.push({ texto: url, link: true });
    ultimo = m.index + url.length; re.lastIndex = ultimo;
  }
  if (ultimo < texto.length) partes.push({ texto: texto.slice(ultimo), link: false });
  return partes;
}
