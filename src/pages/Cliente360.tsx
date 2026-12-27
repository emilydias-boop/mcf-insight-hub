import { statusAporte } from '@/components/cliente360/tipos';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Phone, Mail, MapPin, Wallet, Package, Clock, AlertTriangle, Search, ArrowLeft, ArrowRight, HeartPulse, Check, Pencil, MoreHorizontal, Copy, Sparkles, Award, Siren, MessageSquare, Briefcase, Route, Landmark, Gauge, Lightbulb, FileText, History, RefreshCw, RotateCcw, Target, UserX, CircleHelp, Lock, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { EncaminharBuDialog } from '@/components/pos-venda/EncaminharBuDialog';
import { RegistrarReclamacaoDialog } from '@/components/sala-crise/RegistrarReclamacaoDialog';
import { CriarRenovacaoButton } from '@/components/cliente360/CriarRenovacaoButton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CreditoTab, compraEntrada, corStatusOS } from '@/components/cliente360/CreditoTab';
import { EcossistemaCard } from '@/components/cliente360/EcossistemaCard';
import { brl, dt, mesAno, statusOS, type Dados360, type Extra360, type Evento, TIPO_BEM } from '@/components/cliente360/tipos';
import { calcularIndice, rotuloSaude } from '@/lib/indiceRelacionamento';
import { ehTheClub, rotuloFunil, statusNegocio, temVendaSolar } from '@/lib/cliente360Carteira';
import { SalaCriseBloco, WarRoomCards, eventosSalaCrise, useSalaCriseCliente } from '@/components/cliente360/WarRoomSalaCrise';
import { Bloco, Chip, Kpi, Pill, Status, Tela360, Vazio, type Tema } from '@/components/cliente360/ui360';
import { EstadoTela, Kbd, SeletorDensidade, Skel, ehSemPermissao, mensagemErro, useDebounced } from '@/components/cliente360/dsMcf';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const TIPOS: Record<string, string> = { lead: 'Lead', atividade: 'Atividade', etapa: 'Etapa', ligacao: 'Ligação', reuniao: 'Reunião', contrato: 'Contrato A000', venda: 'Compra', reembolso: 'Reembolso', consorcio: 'Consórcio', credito: 'Crédito (operação)', credito_os: 'OS aberta', credito_status: 'Mudança de status da OS', credito_transf: 'Troca de responsável', preanalise: 'Pré-análise', aporte: 'Aporte holding', troca_gerente: 'Troca de gerente', sala_crise: 'Sala de crise' };
const ABAS = ['visao', 'produtos', 'financeiro', 'interacoes', 'documentos', 'historico', 'oportunidades', 'credito'] as const;

type ClienteBusca = { id: string; name: string; email: string | null; phone: string | null; emails: string[] | null; phones: string[] | null; cadastros: number };
type CompradorSemContato = { email: string; nome: string; telefone: string | null; produto: string; data: string };
const MIN_LETRAS = 3;
const ESPERA_MS = 280;
const FRESCO_BUSCA = 60_000;
const FRESCO_CLIENTE = 30_000;

// Leituras da tela. O sinal cancela a requisição quando a busca muda antes da resposta.
// c360_buscar_agrupado_v2 devolve o mesmo que c360_buscar_agrupado, lendo pelos índices; c360_buscar segue por contato na Sala de crise.
const comSinal = (r: { abortSignal: (s: AbortSignal) => unknown }, signal?: AbortSignal) => (signal ? r.abortSignal(signal) : r) as Promise<{ data: unknown; error: unknown }>;
async function lerBusca(termo: string, signal?: AbortSignal) {
  const { data, error } = await comSinal(db.rpc('c360_buscar_agrupado_v2', { _q: termo }), signal);
  if (error) throw error;
  return data as ClienteBusca[];
}
async function lerSemContato(termo: string, signal?: AbortSignal) {
  const { data, error } = await comSinal(db.rpc('c360_compradores_sem_contato', { _q: termo }), signal);
  if (error) throw error;
  return data as CompradorSemContato[];
}
async function lerDados360(contactId: string, signal?: AbortSignal) {
  const { data, error } = await comSinal(db.rpc('cliente_360', { _contact_id: contactId }), signal);
  if (error) throw error;
  return data as Dados360;
}
async function lerExtra360(contactId: string, signal?: AbortSignal) {
  const { data, error } = await comSinal(db.rpc('cliente_360_extra', { _contact_id: contactId }), signal);
  if (error) throw error;
  return data as Extra360;
}

const ehMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

function Busca() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(() => sp.get('q') ?? '');
  const termo = useDebounced(q.trim(), ESPERA_MS);
  const ativo = termo.length >= MIN_LETRAS;
  const nav = useNavigate();
  const qc = useQueryClient();
  const campo = useRef<HTMLInputElement>(null);
  const [sel, setSel] = useState(-1);
  const espera = useRef<number>();

  const res = useQuery({ queryKey: ['c360-busca', termo], enabled: ativo, staleTime: FRESCO_BUSCA, placeholderData: keepPreviousData, queryFn: ({ signal }) => lerBusca(termo, signal) });
  const semContato = useQuery({ queryKey: ['c360-busca-sem-contato', termo], enabled: ativo, staleTime: FRESCO_BUSCA, placeholderData: keepPreviousData, queryFn: ({ signal }) => lerSemContato(termo, signal) });

  // A busca fica no endereço (?q=), para o botão Voltar do navegador devolver a mesma lista.
  useEffect(() => {
    setSp((p) => { const n = new URLSearchParams(p); if (termo) n.set('q', termo); else n.delete('q'); return n; }, { replace: true });
    setSel(-1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo]);

  // ⌘K / Ctrl+K foca a busca; ao abrir a tela no computador o campo já fica pronto para digitar.
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); campo.current?.focus(); campo.current?.select(); }
    };
    window.addEventListener('keydown', aoTeclar);
    try { if (window.matchMedia('(pointer: fine)').matches) campo.current?.focus(); } catch { /* sem matchMedia */ }
    return () => { window.removeEventListener('keydown', aoTeclar); window.clearTimeout(espera.current); };
  }, []);

  const digitando = q.trim() !== termo;
  const erro = ativo ? (res.error ?? semContato.error) : null;
  const clientes = ativo && !erro ? res.data ?? [] : [];
  const compradores = ativo && !erro ? semContato.data ?? [] : [];
  const primeiraCarga = ativo && !erro && (res.data === undefined || semContato.data === undefined);
  // Lista antiga na tela enquanto a nova não chega: fica esmaecida e ↵ não abre nada dela.
  const atualizando = digitando || (ativo && (res.isFetching || semContato.isFetching || res.isPlaceholderData || semContato.isPlaceholderData));
  const pronto = ativo && !erro && !primeiraCarga;
  const nada = pronto && !atualizando && !clientes.length && !compradores.length;

  // Ao passar o mouse, focar ou escolher pelo teclado, a Visão 360 já começa a carregar.
  const preparar = (id: string) => {
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => {
      qc.prefetchQuery({ queryKey: ['c360', id], staleTime: FRESCO_CLIENTE, queryFn: ({ signal }) => lerDados360(id, signal) });
      qc.prefetchQuery({ queryKey: ['c360-extra', id], staleTime: FRESCO_CLIENTE, queryFn: ({ signal }) => lerExtra360(id, signal) });
    }, 150);
  };
  const abrir = (id: string) => nav(`/clientes/${id}/360`);
  const escolher = (i: number) => {
    setSel(i);
    const c = clientes[i]; if (!c) return;
    preparar(c.id);
    document.getElementById(`c360-op-${i}`)?.scrollIntoView({ block: 'nearest' });
  };
  const limpar = () => { setQ(''); setSel(-1); campo.current?.focus(); };
  const aoTeclarCampo = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { if (q) { e.preventDefault(); limpar(); } return; }
    if (!clientes.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); escolher(Math.min(sel + 1, clientes.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); escolher(Math.max(sel - 1, 0)); }
    else if (e.key === 'Enter' && !atualizando) { e.preventDefault(); abrir(clientes[sel >= 0 ? sel : 0].id); }
  };

  const faltam = MIN_LETRAS - q.trim().length;
  return (
    <Tela360>
      <div className="ds-pagina">
        <header className="ds-cabecalho">
          <div className="min-w-0 space-y-2">
            <div className="ds-label">MCF · Relacionamento</div>
            <h1 className="break-words">Cliente 360 <span className="ds-cinza">- Consulta</span></h1>
            <p className="text-[0.9375rem] text-muted-foreground">Busque por nome, CPF, e-mail ou telefone.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/cliente-360/ajuda" className="ds-link"><CircleHelp className="h-4 w-4" />Como ler a Visão 360</Link>
            <SeletorDensidade />
          </div>
        </header>

        <div className="space-y-2">
          <div className="ds-busca">
            <Search />
            <input ref={campo} type="search" inputMode="search" autoComplete="off" spellCheck={false} enterKeyHint="search"
              role="combobox" aria-label="Buscar cliente por nome, CPF, e-mail ou telefone" aria-autocomplete="list" aria-controls="c360-resultados" aria-expanded={clientes.length > 0}
              aria-activedescendant={sel >= 0 && clientes[sel] ? `c360-op-${sel}` : undefined}
              placeholder="Nome, CPF, e-mail ou telefone" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={aoTeclarCampo} />
            <span className="ds-busca-fim">
              {q ? <button type="button" onClick={limpar} aria-label="Limpar busca"><X className="h-4 w-4" /><span className="ds-teclado"><Kbd>Esc</Kbd></span></button>
                : <span className="ds-teclado" aria-hidden><Kbd>{ehMac ? '⌘K' : 'Ctrl K'}</Kbd></span>}
            </span>
          </div>
          <div className="ds-progresso" data-ativo={ativo && atualizando ? 'true' : 'false'} />
          <div className="ds-dicas">
            <span className="ds-label" role="status" aria-live="polite">
              {!ativo ? (q.trim() ? `Faltam ${faltam} caractere${faltam > 1 ? 's' : ''}` : `Mínimo de ${MIN_LETRAS} caracteres`)
                : erro ? 'Busca não concluída'
                : primeiraCarga || atualizando ? 'Buscando…'
                : `${clientes.length} cliente${clientes.length === 1 ? '' : 's'}${compradores.length ? ` · ${compradores.length} comprador${compradores.length === 1 ? '' : 'es'} sem contato` : ''}`}
            </span>
            <span className="ds-label ds-teclado" aria-hidden><Kbd>↑</Kbd><Kbd>↓</Kbd>navegar<Kbd>↵</Kbd>abrir<Kbd>Esc</Kbd>limpar</span>
          </div>
        </div>

        {!ativo && (
          <EstadoTela icone={Search} titulo="Busque um cliente para abrir a Visão 360">
            {q.trim() ? `Digite mais ${faltam} caractere${faltam > 1 ? 's' : ''} para começar a busca.` : `Digite pelo menos ${MIN_LETRAS} letras ou números: nome, CPF, e-mail ou telefone. Clientes com mais de um cadastro aparecem uma vez só.`}
          </EstadoTela>)}

        {erro && (ehSemPermissao(erro)
          ? <EstadoTela erro icone={Lock} titulo="Você não tem acesso a esta consulta" acao={<Link to="/home" className="ds-btn-sec"><ArrowLeft className="h-4 w-4" />Voltar ao início</Link>}>Peça a liberação a um administrador. Nenhuma informação foi alterada.</EstadoTela>
          : <EstadoTela erro icone={AlertTriangle} titulo="Nada foi perdido. Tente de novo." acao={<button type="button" className="ds-btn" onClick={() => { res.refetch(); semContato.refetch(); }}><RefreshCw className="h-4 w-4" />Tentar de novo</button>}>A busca por “{termo}” não foi concluída{mensagemErro(erro) ? `: ${mensagemErro(erro)}` : '.'}</EstadoTela>)}

        {primeiraCarga && (
          <div className="ds-lista" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="ds-item fixo">
                <Skel className="redondo h-11 w-11 shrink-0" />
                <span className="min-w-0 flex-1 space-y-2"><Skel className="h-4" style={{ width: `${46 - i * 6}%` }} /><Skel className="h-3.5" style={{ width: `${68 - i * 5}%` }} /></span>
                <Skel className="h-4 w-14 shrink-0" />
              </div>))}
          </div>)}

        {nada && (
          <EstadoTela icone={UserX} titulo={<>Nenhum cliente encontrado para “{termo}”</>} acao={<button type="button" className="ds-btn-sec" onClick={limpar}>Limpar busca<Kbd>Esc</Kbd></button>}>
            Confira a grafia ou tente o e-mail, o telefone ou o CPF do cliente.
          </EstadoTela>)}

        {pronto && clientes.length > 0 && (
          <div id="c360-resultados" role="listbox" aria-label="Clientes encontrados" aria-busy={atualizando} className="ds-lista ds-entrar">
            {clientes.map((c, i) => {
              // Dados do cadastro principal primeiro; os demais vêm da identidade unificada.
              const pe = (c.email ?? '').trim().toLowerCase();
              const emails = [...(pe ? [pe] : []), ...(c.emails ?? []).filter((e) => e !== pe)];
              const d9 = (f: string) => f.replace(/\D/g, '').slice(-9);
              const fones = [...(c.phone ? [c.phone] : []), ...(c.phones ?? []).filter((f) => !c.phone || d9(f) !== d9(c.phone))];
              const visiveis = Math.min(emails.length, 2) + Math.min(fones.length, 2);
              return (
                <button key={c.id} id={`c360-op-${i}`} type="button" role="option" aria-selected={sel === i} className="ds-item"
                  onClick={() => abrir(c.id)} onMouseEnter={() => preparar(c.id)} onFocus={() => { setSel(i); preparar(c.id); }}>
                  <span className="c360-avatar" aria-hidden>{iniciaisDe(c.name)}</span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex flex-wrap items-center gap-2"><span className="ds-item-nome">{c.name}</span>{c.cadastros > 1 && <Pill title="Cadastros deste cliente com o mesmo e-mail ou telefone, reunidos na Visão 360"><span className="ds-mono">{c.cadastros}</span> cadastros</Pill>}</span>
                    <span className="ds-item-contatos">
                      {emails.slice(0, 2).map((e) => <span key={e} className="break-all min-w-0">{e}</span>)}
                      {fones.slice(0, 2).map((f) => <span key={f} className="ds-mono whitespace-nowrap">{f}</span>)}
                      {emails.length + fones.length > visiveis && <span className="whitespace-nowrap">+{emails.length + fones.length - visiveis} na Visão 360</span>}
                    </span>
                  </span>
                  <span className="ds-item-abrir"><span>Abrir</span><Kbd>↵</Kbd><ArrowRight className="h-4 w-4" /></span>
                </button>
              );
            })}
          </div>)}
        {pronto && !atualizando && clientes.length >= 30 && <p className="ds-label">Limite de 30 clientes por busca, em ordem de nome. Refine para ver outros.</p>}

        {pronto && compradores.length > 0 && (
          <section className="space-y-2" aria-busy={atualizando}>
            <div className="ds-label">Compradores sem contato no CRM</div>
            <div className="ds-lista">
              {compradores.map((c) => (
                <div key={c.email} className="ds-item fixo t-ambar">
                  <span className="c360-icone redondo" aria-hidden><UserX className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="ds-item-nome">{c.nome}</span><Pill className="quebra"><span className="c360-ponto" />Comprador sem contato no CRM</Pill></div>
                    <div className="ds-item-contatos"><span className="break-all min-w-0">{c.email}</span>{c.telefone && <span className="ds-mono whitespace-nowrap">{c.telefone}</span>}</div>
                    <div className="text-xs text-muted-foreground">{c.produto} · {dt(c.data)}. Não há Visão 360 sem contato no CRM.</div>
                  </div>
                </div>))}
            </div>
          </section>)}
      </div>
    </Tela360>
  );
}

/** Carregando a Visão 360: mesmas áreas e alturas do layout final, para nada pular quando os dados chegam. */
function EsqueletoVisao() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Carregando a Visão 360 do cliente">
      <div className="flex items-center justify-between gap-3 min-h-[2.75rem] lg:min-h-[2rem]"><Skel className="h-4 w-44" /><Skel className="redondo h-9 w-48" /></div>
      <section className="c360-hero p-4 sm:p-5 md:p-7">
        <div className="flex flex-col lg:flex-row gap-5 lg:gap-7">
          <div className="flex gap-4 sm:gap-5 flex-1 min-w-0">
            <Skel className="redondo h-14 w-14 sm:h-[4.5rem] sm:w-[4.5rem] shrink-0" />
            <div className="space-y-3 flex-1 min-w-0">
              <Skel className="h-3 w-24" /><Skel className="h-8 w-3/5" /><Skel className="h-4 w-4/5" /><Skel className="h-4 w-2/3" />
              <div className="flex flex-wrap gap-2">{[5, 7, 6, 6, 9, 9].map((w, i) => <Skel key={i} className="redondo h-7" style={{ width: `${w}rem` }} />)}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col gap-2 w-full lg:w-60 shrink-0">{[0, 1, 2, 3].map((i) => <Skel key={i} className="redondo h-11" />)}</div>
        </div>
      </section>
      <div className="c360-kpis grid grid-cols-1 min-[401px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="c360-card c360-kpi space-y-3"><div className="flex items-center gap-3"><Skel className="redondo h-7 w-7" /><Skel className="h-3 w-28" /></div><Skel className="h-9 w-3/4" /><Skel className="h-3 w-4/5" /></div>)}
      </div>
      <Skel className="redondo h-[3.25rem]" />
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4 gap-4">
        <div className="space-y-4"><Skel className="h-80" style={{ borderRadius: 'var(--radius-card)' }} /><Skel className="h-48" style={{ borderRadius: 'var(--radius-card)' }} /></div>
        <div className="space-y-4 lg:col-span-2 lg:order-first 2xl:order-none"><Skel className="h-72" style={{ borderRadius: 'var(--radius-card)' }} /><Skel className="h-96" style={{ borderRadius: 'var(--radius-card)' }} /></div>
        <div className="space-y-4"><Skel className="h-56" style={{ borderRadius: 'var(--radius-card)' }} /><Skel className="h-56" style={{ borderRadius: 'var(--radius-card)' }} /></div>
      </div>
    </div>
  );
}

const VoltarBusca = () => <Link to="/clientes/360" className="ds-btn-sec"><ArrowLeft className="h-4 w-4" />Buscar outro cliente</Link>;

const iniciaisDe = (nome: string) => (nome ?? '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';


function useRegistrarConsulta(contactId?: string) {
  useEffect(() => {
    if (!contactId) return;
    // Auditoria tolerante a falhas: nunca bloqueia a tela.
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      db.from('c360_consultas').insert({ contact_id: contactId, user_id: data.user.id, origem: 'visao_360' }).then(() => undefined, () => undefined);
    }, () => undefined);
  }, [contactId]);
}

export function usePermissoes360() {
  return useQuery({
    queryKey: ['c360-permissoes'], staleTime: 300_000,
    queryFn: async () => { const { data, error } = await db.rpc('c360_permissoes'); if (error) throw error; return data as { pode_editar: boolean; pode_renovar: boolean }; },
  });
}

export default function Cliente360() {
  const { contactId: param } = useParams();
  const [sp] = useSearchParams();
  const email = sp.get('email');

  const resolvido = useQuery({
    queryKey: ['c360-email', email], enabled: !param && !!email,
    queryFn: async () => {
      const { data } = await db.from('crm_contacts').select('id').ilike('email', email).is('merged_into_contact_id', null).order('created_at').limit(1);
      return (data?.[0]?.id as string) ?? null;
    },
  });
  const contactId = param ?? resolvido.data ?? undefined;

  const dados = useQuery({
    queryKey: ['c360', contactId], enabled: !!contactId, staleTime: FRESCO_CLIENTE,
    queryFn: ({ signal }) => lerDados360(contactId!, signal),
  });
  const extra = useQuery({
    queryKey: ['c360-extra', contactId], enabled: !!contactId, staleTime: FRESCO_CLIENTE,
    queryFn: ({ signal }) => lerExtra360(contactId!, signal),
  });
  const linha = useQuery({
    queryKey: ['c360-tl', contactId], enabled: !!contactId, staleTime: FRESCO_CLIENTE,
    queryFn: async ({ signal }) => { const { data, error } = await comSinal(db.rpc('cliente_timeline', { _contact_id: contactId }), signal); if (error) throw error; return (data as Evento[]).filter((e) => e.ts).sort((a, b) => b.ts.localeCompare(a.ts)); },
  });

  const sc = useSalaCriseCliente(contactId ?? '');
  useRegistrarConsulta(contactId);
  if (!param && !email) return <Busca />;
  const tentar = <button type="button" className="ds-btn" onClick={() => { resolvido.refetch(); dados.refetch(); extra.refetch(); }}><RefreshCw className="h-4 w-4" />Tentar de novo</button>;
  if (email && !param && resolvido.isSuccess && !resolvido.data) return <Tela360><div className="ds-pagina"><EstadoTela icone={UserX} titulo="Nenhum contato com este e-mail" acao={<VoltarBusca />}>Nenhum contato do CRM encontrado com o e-mail {email}. Busque pelo nome, telefone ou CPF.</EstadoTela></div></Tela360>;
  if (dados.error) return <Tela360><div className="ds-pagina">{ehSemPermissao(dados.error)
    ? <EstadoTela erro icone={Lock} titulo="Você não tem acesso a este cliente" acao={<VoltarBusca />}>{mensagemErro(dados.error)}</EstadoTela>
    : <EstadoTela erro icone={AlertTriangle} titulo="Nada foi perdido. Tente de novo." acao={<div className="flex flex-wrap gap-2">{tentar}<VoltarBusca /></div>}>A Visão 360 não carregou{mensagemErro(dados.error) ? `: ${mensagemErro(dados.error)}` : '.'}</EstadoTela>}</div></Tela360>;
  if (extra.error) return <Tela360><div className="ds-pagina"><EstadoTela erro icone={AlertTriangle} titulo="Não foi possível carregar o selo e o cadastro HARVEY" acao={<div className="flex flex-wrap gap-2">{tentar}<VoltarBusca /></div>}>{mensagemErro(extra.error) || 'Erro desconhecido'}. A Visão 360 não usará o cálculo antigo como substituto. Nada foi perdido. Tente de novo.</EstadoTela></div></Tela360>;
  if (!dados.data || !extra.data) return <Tela360><EsqueletoVisao /></Tela360>;

  return <Tela360><Visao d={dados.data} x={extra.data} eventos={[...(linha.data ?? []), ...eventosSalaCrise(contactId ? sc.data : undefined)].sort((a, b) => b.ts.localeCompare(a.ts))} carregandoTl={linha.isLoading} erroTl={!!linha.error} refazerTl={() => linha.refetch()} /></Tela360>;
}

const SELO: Record<string, string> = {
  ATIVO: 'bg-primary/15 text-primary border-primary/40', ADIMPLENTE: 'bg-primary/15 text-primary border-primary/40',
  'THE CLUB': 'bg-primary text-primary-foreground border-primary', PARCELADO: 'bg-secondary text-secondary-foreground',
  ATRASADO: 'bg-destructive/15 text-destructive border-destructive/40', REEMBOLSADO: 'bg-destructive/15 text-destructive border-destructive/40', CANCELADA: 'bg-muted text-muted-foreground border-border',
  QUITADO: 'bg-primary/15 text-primary border-primary/40', ALERTA: 'bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)]',
};
const Selo = ({ s }: { s: string }) => <Badge variant="outline" className={`shrink-0 self-start rounded-full px-2.5 text-[0.6875rem] ${SELO[s] ?? ''}`}>{s}</Badge>;

/** Cartão de um produto dentro da carteira. Só aparência. */
function ItemProduto({ tema, titulo, selo, valor, sub, extra, onClick }: { tema: Tema; titulo: ReactNode; selo: ReactNode; valor?: ReactNode; sub: ReactNode; extra?: ReactNode; onClick?: () => void }) {
  const corpo = (<>
    <div className="flex flex-wrap justify-between gap-x-2 gap-y-1.5"><span className="text-sm font-semibold break-words min-w-0 basis-[9rem] grow">{titulo}</span>{selo}</div>
    {valor != null && <div className="c360-valor text-xl">{valor}</div>}
    <div className="text-xs text-muted-foreground">{sub}</div>
    {extra}
  </>);
  return onClick
    ? <button type="button" onClick={onClick} className={`c360-item t-${tema} text-left space-y-1.5`}>{corpo}</button>
    : <div className={`c360-item t-${tema} space-y-1.5`}>{corpo}</div>;
}

function Medidor({ valor, rotulo, sub }: { valor: number | null; rotulo: string; sub?: string }) {
  const v = valor ?? 0; const r = 52; const c = Math.PI * r;
  const cor = valor == null ? 'hsl(var(--muted))' : v >= 65 ? 'hsl(var(--primary))' : v >= 50 ? 'hsl(var(--warning))' : 'hsl(var(--destructive))';
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 120 70" className="w-52 max-w-full"><path d="M8 62 A52 52 0 0 1 112 62" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" strokeLinecap="round" />
        <path d="M8 62 A52 52 0 0 1 112 62" fill="none" stroke={cor} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
        <text x="60" y="56" textAnchor="middle" fontSize="24" fontWeight="700" fill="hsl(var(--foreground))">{valor == null ? '—' : valor}</text></svg>
      <div className="text-base font-semibold" style={{ color: valor == null ? 'hsl(var(--muted-foreground))' : cor }}>{rotulo}</div>
      {sub && <div className="text-xs text-muted-foreground text-center">{sub}</div>}
    </div>
  );
}

function Visao({ d, x, eventos, carregandoTl, erroTl, refazerTl }: { d: Dados360; x: Extra360; eventos: Evento[]; carregandoTl: boolean; erroTl: boolean; refazerTl: () => void }) {
  const [sp, setSp] = useSearchParams();
  const aba = (ABAS as readonly string[]).includes(sp.get('aba') ?? '') ? sp.get('aba')! : 'visao';
  const setAba = (v: string) => setSp((p) => { const n = new URLSearchParams(p); n.set('aba', v); return n; }, { replace: true });
  const [fBu, setFBu] = useState('todas');
  const [fTipo, setFTipo] = useState('todos');
  const [encaminhar, setEncaminhar] = useState(false);
  const perm = usePermissoes360().data;
  // Só aparência: mantém a aba ativa visível dentro da barra rolável (sem rolar a página).
  const abasRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const barra = abasRef.current; const ativa = barra?.querySelector<HTMLElement>('[data-state="active"]');
    if (!barra || !ativa) return;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    barra.scrollTo({ left: ativa.offsetLeft - (barra.clientWidth - ativa.offsetWidth) / 2, behavior: suave ? 'smooth' : 'auto' });
  }, [aba]);

  const cartaInfo = new Map((x.cartas ?? []).map((c) => [c.id, c]));
  const cotasValidas = d.cotas.filter((c) => !(cartaInfo.get(c.id)?.cancelada ?? c.status === 'cancelado'));
  const canceladas = (x.cartas ?? []).filter((c) => c.cancelada);
  const bem = (id: string) => { const c = cartaInfo.get(id); return c ? TIPO_BEM[c.tipo_bem] : null; };
  const cad = x.cadastro;
  const etiquetaCadastro = !cad ? null : cad.inativo ? `Inativa desde ${dt(cad.inativado_em)}` : cad.vitalicio ? 'Vitalício'
    : cad.ativo ? `Ativa · renova em ${cad.dias_restantes} dias` : `Expirada em ${dt(cad.expirada_em)}`;
  const ativos = d.titulos.filter((t) => !t.reembolsado);
  const aportesValidos = x.aportes.filter((a) => (a.status ?? '').toLowerCase() === 'valido');
  const investido = ativos.reduce((s, t) => s + Number(t.contratado || 0), 0) + cotasValidas.reduce((s, c) => s + Number(c.valor_credito || 0), 0) + aportesValidos.reduce((s, a) => s + Number(a.valor || 0), 0);
  // Carteira lista só compras: negócio do CRM nunca vira produto (fica em Oportunidades).
  const vendaSolar = temVendaSolar(d.titulos);
  const codigos = new Set(ativos.map((t) => t.product_code).filter(Boolean));
  const adquiridos = d.titulos.length + d.cotas.length + d.creditos.length + (aportesValidos.length ? 1 : 0) + x.os.length;
  const ativosQtd = codigos.size + cotasValidas.length + d.creditos.length + (aportesValidos.length ? 1 : 0) + x.os.filter((o) => !['rejeitado', 'desistencia'].includes(o.status ?? '')).length;
  const totalParc = ativos.reduce((s, t) => s + t.n_pagas + t.n_atras, 0) + cotasValidas.reduce((s, c) => s + c.n_pagas + c.n_atras, 0);
  const atrasadas = ativos.reduce((s, t) => s + t.n_atras, 0) + cotasValidas.reduce((s, c) => s + c.n_atras, 0);
  const adimplencia = totalParc ? Math.round(((totalParc - atrasadas) / totalParc) * 100) : null;
  const inicio = d.primeira_compra;
  const meses = inicio ? Math.max(0, Math.floor((Date.now() - new Date(inicio).getTime()) / (30.44 * 86400000))) : null;
  const tempo = meses == null ? 'sem dado' : meses >= 12 ? `${Math.floor(meses / 12)} ano(s) e ${meses % 12} mês(es)` : `${meses} mês(es)`;
  const seloDisponivel = !!x.selo?.selo;
  const indiceDisponivel = seloDisponivel && !!x.pesos?.length;
  const indice = indiceDisponivel
    ? calcularIndice(x.pesos!, { temHolding: x.selo!.tem_holding, temConsorcio: x.selo!.tem_consorcio, adimplencia, meses, harveyAtivo: x.selo!.harvey_ativo })
    : { total: null, fatores: [] };
  const erroIndice = !seloDisponivel ? 'O servidor não retornou o selo de perfil. O cálculo antigo foi desativado.' : !x.pesos?.length ? 'Os pesos do índice não foram carregados. O cálculo antigo foi desativado.' : null;
  const nota = x.selo?.selo ?? '—';
  const perfil = x.selo ? (['A+', 'A'].includes(x.selo.selo) ? x.selo.rotulo : `Perfil ${x.selo.selo}`) : null;
  const osAtual = x.os[0];
  const ent = compraEntrada(d.titulos);

  const patrimonio = useMemo(() => {
    const ev = [
      ...ativos.filter((t) => t.sale_date).map((t) => ({ d: t.sale_date!, v: Number(t.contratado) })),
      ...cotasValidas.filter((c) => c.data_contratacao).map((c) => ({ d: c.data_contratacao!, v: Number(c.valor_credito || 0) })),
      ...aportesValidos.filter((a) => a.data_aporte).map((a) => ({ d: a.data_aporte!, v: Number(a.valor || 0) })),
    ].sort((a, b) => a.d.localeCompare(b.d));
    let acc = 0; const m = new Map<string, number>();
    ev.forEach((e) => { acc += e.v; m.set(e.d.slice(0, 7), acc); });
    return [...m.entries()].map(([mes, v]) => ({ mes, v }));
  }, [d, x]);

  const primeiro = <T,>(arr: T[], f: (t: T) => string | null | undefined) => arr.map(f).filter(Boolean).sort()[0] ?? null;
  const osAprov = x.os.flatMap((o) => o.eventos.filter((e) => /aprovado|contrato_assinado/.test(e.acao ?? '')).map((e) => e.ts)).filter(Boolean).sort()[0]
    ?? (x.os.find((o) => ['aprovado', 'contrato_assinado'].includes(o.status ?? ''))?.atualizado_em ?? null);
  const marcos = [
    { t: 'Primeira compra', d: ent?.sale_date ?? null, p: ent?.product_code ?? ent?.product_name },
    { t: 'Entrou no Pós-Venda', d: x.pos_venda_entrada, p: 'Onboarding' },
    { t: 'Gerente atribuído', d: x.gerente_onboarding?.gerente.desde ?? x.gerente_atribuido_em, p: x.gerente_onboarding ? (x.gerente_onboarding.gerente.nome ?? undefined) : d.pos_venda?.gerente },
    { t: 'Abriu OS de crédito', d: primeiro(x.os, (o) => o.criado_em), p: x.os[x.os.length - 1]?.numero_os },
    { t: 'Crédito aprovado / contrato', d: osAprov, p: x.os.find((o) => o.status === 'contrato_assinado') ? 'Contrato assinado' : 'Aprovado' },
    { t: 'Comprou consórcio', d: primeiro(d.cotas, (c) => c.data_contratacao), p: d.cotas[0] ? `Grupo ${d.cotas[0].grupo}` : undefined },
    { t: 'Aporte holding', d: primeiro(aportesValidos, (a) => a.data_aporte), p: aportesValidos.length ? `${aportesValidos.length} aporte(s)` : undefined },
  ];

  const bus = [...new Set(eventos.map((e) => e.bu))];
  const filtrados = eventos.filter((e) => (fBu === 'todas' || e.bu === fBu) && (fTipo === 'todos' || e.tipo === fTipo));
  const interacoes = eventos.filter((e) => ['atividade', 'ligacao', 'reuniao'].includes(e.tipo));
  const iniciais = d.contato.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const proxParc = [...ativos.map((t) => t.prox), ...d.cotas.map((c) => c.prox)].filter(Boolean).sort()[0] ?? null;
  const cotasParc = cotasValidas.reduce((s, c) => s + c.n_pagas + c.n_atras, 0);
  const cotasEmDia = cotasParc ? Math.round(((cotasParc - cotasValidas.reduce((s, c) => s + c.n_atras, 0)) / cotasParc) * 100) : null;

  const upsell = [
    !cotasValidas.length && { k: 'Consórcio', motivo: 'Ainda não tem carta de consórcio' },
    !x.os.length && { k: 'Crédito Imobiliário', motivo: x.preanalises.length ? 'Tem pré-análise mas nenhuma OS aberta' : 'Nenhuma OS de crédito' },
    !aportesValidos.length && { k: 'Sócio Investidor Holding', motivo: 'Nenhum aporte registrado' },
    !vendaSolar && { k: 'Solar', motivo: 'Nenhuma venda Solar registrada' },
  ].filter(Boolean) as { k: string; motivo: string }[];


  const [reclamar, setReclamar] = useState(false);
  const kpis: { i: typeof HeartPulse; tema: Tema; t: string; v: string; s: string; bar?: number | null }[] = [
    { i: HeartPulse, tema: 'lima', t: 'Saúde do Relacionamento', v: indice.total == null ? 'sem dado' : `${indice.total}/100`, s: indiceDisponivel ? `${rotuloSaude(indice.total)} · selo ${nota}` : 'Índice não calculado', bar: indice.total },
    { i: Wallet, tema: 'ambar', t: 'Valor Total Investido', v: brl(investido), s: 'Compras sem reembolso + cartas + aportes' },
    { i: Package, tema: 'azul', t: 'Produtos Ativos', v: String(ativosQtd), s: `${ativosQtd} de ${adquiridos} adquiridos` },
    { i: Clock, tema: 'roxo', t: 'Tempo de Relacionamento', v: tempo, s: inicio ? `Desde ${dt(inicio)}` : 'Sem compra registrada' },
    { i: AlertTriangle, tema: atrasadas > 0 ? 'vermelho' : 'esmeralda', t: 'Pendências Financeiras', v: String(atrasadas), s: atrasadas ? 'Parcela(s) vencida(s)' : 'Nada vencido' },
  ];
  // Menus abrem fora da área ampliada da tela, por isso usam medidas fixas em px.
  const itemPop = 'text-[14px] leading-[20px] py-[9px]';
  const iconePop = '!h-[16px] !w-[16px] mr-[8px]';
  const btnAcao = 'c360-btn h-11 w-full justify-start gap-2 px-4 text-sm';
  const aba360 = 'h-11 lg:h-10 shrink-0 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:hover:bg-primary data-[state=active]:shadow-none';
  const linhaEvento = (e: Evento, i: number, abrir?: boolean) => (
    <div key={i} className="c360-linha flex-col sm:flex-row sm:items-start">
      <div className="sm:w-36 shrink-0 text-xs text-muted-foreground tabular-nums sm:pt-1">{dt(e.ts, true)}</div>
      <div className="flex-1 min-w-0">
        <div className="flex gap-2 items-center flex-wrap"><Badge variant="outline" className="rounded-full text-[0.6875rem]">{e.bu}</Badge><span className="text-sm font-semibold break-words">{e.titulo}</span></div>
        {e.detalhe && <div className="text-[0.8125rem] text-muted-foreground mt-1 break-words">{e.detalhe}</div>}
        {e.ator && <div className="text-xs c360-cor mt-1">{e.ator}</div>}
      </div>
      {abrir && e.deal_id && <Button asChild size="sm" variant="ghost" className="self-start min-h-[2.75rem] lg:min-h-0 -ml-3 sm:ml-0"><Link to={`/crm/negocios?deal=${e.deal_id}`}>Abrir card<ArrowRight className="h-4 w-4 ml-1" /></Link></Button>}
    </div>
  );

  // A leitura das interações e do histórico falhou: avisa em vez de mostrar "sem dado".
  const avisoTl = erroTl && (
    <EstadoTela erro compacto icone={AlertTriangle} titulo="Interações e histórico não carregaram" acao={<button type="button" className="ds-btn-sec" onClick={refazerTl}><RefreshCw className="h-4 w-4" />Tentar de novo</button>}>
      Nada foi perdido. Tente de novo.
    </EstadoTela>);

  return (
    <div className="space-y-5 ds-entrar">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link to="/clientes/360" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-2 min-h-[2.75rem] lg:min-h-[2rem]"><ArrowLeft className="h-4 w-4" />Buscar outro cliente</Link>
        <SeletorDensidade />
      </div>
      {erroIndice && <Alert variant="destructive"><AlertTriangle /><AlertTitle>Selo ou índice indisponível</AlertTitle><AlertDescription>{erroIndice}</AlertDescription></Alert>}

      <section className="c360-hero t-lima p-4 sm:p-5 md:p-7">
        <div className="flex flex-col lg:flex-row gap-5 lg:gap-7">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 flex-1 min-w-0">
            <div className="hidden sm:block shrink-0"><div className="c360-avatar h-[4.5rem] w-[4.5rem] text-2xl">{iniciais}</div></div>
            <div className="space-y-3 flex-1 min-w-0">
              <div className="space-y-2.5 sm:space-y-1.5">
                <div className="flex items-center gap-3 sm:block sm:space-y-1.5">
                  <div aria-hidden className="sm:hidden shrink-0"><div className="c360-avatar h-14 w-14 text-xl">{iniciais}</div></div>
                  <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
                    <div className="c360-eyebrow">Cliente 360</div>
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 sm:flex-wrap">
                      <h1 className="text-[1.5rem] sm:text-[1.75rem] md:text-[2rem] leading-tight font-bold break-words min-w-0 max-w-full">{d.contato.name}</h1>
                      {perfil && <Pill icone={Award} title={x.selo?.dica ?? x.selo?.motivo} className="ds-lima quebra text-[0.8125rem] px-3 py-1">{perfil}</Pill>}
                    </div>
                  </div>
                </div>
                {(x.selo?.dica ?? x.selo?.motivo) && <p className="text-[0.8125rem] text-muted-foreground">{perfil}: {x.selo?.dica_resumida ?? x.selo?.dica ?? x.selo?.motivo}</p>}
              </div>
              {(etiquetaCadastro || d.pos_venda) && (
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-5 gap-y-2">
                  {etiquetaCadastro && <Status tema={cad?.ativo ? 'lima' : 'ambar'} title={cad?.produto ? `Assinatura liberada por ${cad.produto}` : undefined}>Cadastro HARVEY: <span className="font-semibold c360-cor">{etiquetaCadastro}</span></Status>}
                  {d.pos_venda && <Status tema="esmeralda">Pós Venda · <span className="font-semibold c360-cor">{d.pos_venda.stage_name}</span></Status>}
                </div>)}
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-2 break-all"><Phone className="h-4 w-4 text-primary shrink-0" />{d.contato.phone ?? 'sem dado'}</span>
                <span className="flex items-center gap-2 break-all"><Mail className="h-4 w-4 text-primary shrink-0" />{d.contato.email ?? 'sem dado'}</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary shrink-0" />sem dado</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Chip rotulo="Desde">{mesAno(d.primeira_compra)}</Chip>
                <Chip rotulo="ID Cliente:">{d.contato.id.slice(0, 8)}</Chip>
                <Chip rotulo="SDR:" tema="azul" ponto>{d.sdr ?? 'sem dado'}</Chip>
                <Chip rotulo="Closer:" tema="ambar" ponto>{d.closer ?? 'sem dado'}</Chip>
                <Chip rotulo="Gerente de contas:" tema="roxo" ponto>{d.pos_venda?.gerente ?? 'sem dado'}</Chip>
                <Chip rotulo="Analista de crédito:" tema="esmeralda" ponto>{osAtual?.responsavel ?? 'sem dado'}</Chip>
                {d.registros_unificados > 1 && <Chip tema="neutro" ponto>{d.registros_unificados} cadastros unificados</Chip>}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col gap-2 w-full lg:w-60 shrink-0">
            {perm?.pode_editar && (d.pos_venda ? <Button asChild variant="outline" className={`${btnAcao} t-azul`}><Link to={`/crm/negocios?deal=${d.pos_venda.id}`}><Pencil className="h-4 w-4" />Editar<ArrowRight className="h-4 w-4 ml-auto" /></Link></Button>
              : <Button variant="outline" className={`${btnAcao} t-azul`} disabled title="Sem cartão no Pós-Venda"><Pencil className="h-4 w-4" />Editar</Button>)}
            {perm?.pode_renovar && <Button variant="outline" className={`${btnAcao} cheio t-lima`} disabled={!x.pos_venda_deal_id} title={x.pos_venda_deal_id ? undefined : 'Disponível para clientes com cartão no Pós-Venda'} onClick={() => setEncaminhar(true)}><Sparkles className="h-4 w-4" />Criar oportunidade<ArrowRight className="h-4 w-4 ml-auto" /></Button>}
            <Button variant="outline" className={`${btnAcao} t-vermelho`} onClick={() => setReclamar(true)}><Siren className="h-4 w-4" />Registrar reclamação<ArrowRight className="h-4 w-4 ml-auto" /></Button>
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" className={`${btnAcao} t-neutro`}><MoreHorizontal className="h-4 w-4" />Ações</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[220px]">
                {perm?.pode_renovar && <DropdownMenuItem className={itemPop} disabled={!x.pos_venda_deal_id} onClick={() => setEncaminhar(true)}><Sparkles className={iconePop} />Criar oportunidade</DropdownMenuItem>}
                <DropdownMenuItem className={itemPop} onClick={() => setAba('credito')}>Ver crédito</DropdownMenuItem>
                <DropdownMenuItem className={itemPop} onClick={() => { navigator.clipboard.writeText(d.contato.id); toast.success('ID copiado'); }}><Copy className={iconePop} />Copiar ID do cliente</DropdownMenuItem>
              </DropdownMenuContent></DropdownMenu>
          </div>
        </div>
      </section>

      <div className="c360-kpis grid grid-cols-1 min-[401px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3">
        {kpis.map((k) => <Kpi key={k.t} tema={k.tema} icone={k.i} titulo={k.t} valor={k.v} legenda={k.s} barra={k.bar} />)}
      </div>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList ref={abasRef} className="c360-abas relative h-auto w-full justify-start gap-1.5 rounded-full border border-border bg-card p-1.5 overflow-x-auto">
          <TabsTrigger className={aba360} value="visao">Visão 360°</TabsTrigger><TabsTrigger className={aba360} value="produtos">Produtos</TabsTrigger>
          <TabsTrigger className={aba360} value="financeiro">Financeiro</TabsTrigger><TabsTrigger className={aba360} value="interacoes">Interações</TabsTrigger>
          <TabsTrigger className={aba360} value="documentos">Documentos</TabsTrigger><TabsTrigger className={aba360} value="historico">Histórico</TabsTrigger>
          <TabsTrigger className={aba360} value="oportunidades">Oportunidades</TabsTrigger><TabsTrigger className={aba360} value="credito">Crédito</TabsTrigger>
        </TabsList>

        <TabsContent value="visao" className="data-[state=inactive]:hidden grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4 gap-4 mt-4">
          <div className="contents lg:block lg:space-y-4 min-w-0">
            <Bloco className="order-1 lg:order-none" tema="lima" eyebrow="Relacionamento" titulo="Índice de Relacionamento" icone={HeartPulse} corpo="space-y-4">
              <Medidor valor={indice.total} rotulo={seloDisponivel ? `Selo ${nota}` : 'Selo indisponível'} sub={indiceDisponivel ? rotuloSaude(indice.total) : 'Índice não calculado'} />
              <table className="c360-tabela"><thead><tr><th>Fator</th><th className="c">Peso</th><th className="n">Score</th></tr></thead>
                <tbody>{indice.fatores.map((f) => (<tr key={f.fator}><td>{f.rotulo}</td>
                  <td className="c">{f.peso}%{f.score != null && Math.round(f.pesoEfetivo) !== Math.round(f.peso) ? ` (${Math.round(f.pesoEfetivo)}%)` : ''}</td>
                  <td className="n font-semibold">{f.score == null ? 'sem dado' : f.score}</td></tr>))}</tbody></table>
            </Bloco>
            <SalaCriseBloco className="order-2 lg:order-none" cliente={{ contact_id: d.contato.id, nome: d.contato.name, email: d.contato.email, telefone: d.contato.phone }} />
            <Bloco className="order-4 lg:order-none" tema="roxo" eyebrow="Interações" titulo="Últimas Interações" icone={MessageSquare} corpo="space-y-4">
              {interacoes.slice(0, 6).map((e, i) => (
                <div key={i} className="border-l-2 pl-3 space-y-0.5" style={{ borderColor: 'hsl(var(--t))' }}>
                  <div className="text-xs text-muted-foreground flex gap-2 items-center flex-wrap">{dt(e.ts)} <Badge variant="outline" className="rounded-full text-[0.6875rem]">{e.bu}</Badge></div>
                  <div className="text-sm font-semibold break-words">{e.titulo}</div>
                  {e.ator && <div className="text-xs c360-cor">{e.ator}</div>}
                </div>))}
              {avisoTl}
              {carregandoTl && !interacoes.length && <Skeleton className="h-24 rounded-xl" />}
              {!interacoes.length && !erroTl && !carregandoTl && <Vazio>sem dado</Vazio>}
            </Bloco>
            <EcossistemaCard className="order-5 lg:order-none" d={d} x={x} />
          </div>

          <div className="contents lg:block lg:col-span-2 lg:order-first 2xl:order-none lg:space-y-4 min-w-0">
            <Bloco className="order-3 lg:order-none" tema="azul" eyebrow="Carteira" titulo="Carteira de Produtos" icone={Briefcase} corpo="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {d.titulos.map((t) => (
                <ItemProduto key={t.id} tema="azul" titulo={<>{t.product_code ? `${t.product_code} · ` : ''}{t.product_name ?? ''}</>}
                  selo={<span className="flex shrink-0 flex-wrap justify-end gap-1 self-start">{ehTheClub(t) && <Selo s="THE CLUB" />}<Selo s={t.reembolsado ? 'REEMBOLSADO' : t.n_atras ? 'ATRASADO' : t.n_parc > t.n_pagas ? 'PARCELADO' : 'ATIVO'} /></span>}
                  valor={brl(t.contratado)} sub={<>{t.n_pagas}/{t.n_parc} pagas · {dt(t.sale_date)}</>} />))}
              <WarRoomCards contactId={d.contato.id} />
              {d.cotas.map((c) => (
                <ItemProduto key={c.id} tema="ambar" titulo={<>Consórcio{bem(c.id) ? ` ${bem(c.id)}` : ''} · {c.grupo}/{c.cota}</>}
                  selo={<Selo s={cartaInfo.get(c.id)?.cancelada ? 'CANCELADA' : c.n_atras ? 'ATRASADO' : 'ADIMPLENTE'} />}
                  valor={brl(Number(c.valor_credito || 0))} sub={<>{c.n_pagas} parcelas pagas · próx. venc. {dt(c.prox)}</>} />))}
              {aportesValidos.length > 0 && (
                <ItemProduto tema="lima" titulo="Sócio Investidor Holding" selo={<Selo s="ATIVO" />}
                  valor={brl(aportesValidos.reduce((s, a) => s + Number(a.valor || 0), 0))}
                  sub={<>{aportesValidos.length} aporte(s) · último {dt(aportesValidos[aportesValidos.length - 1].data_aporte)}</>} />)}
              {x.os.map((o) => (
                <ItemProduto key={o.id} tema="esmeralda" onClick={() => setAba('credito')} titulo={<>Crédito Imobiliário · {o.numero_os}</>}
                  selo={<Badge variant="outline" className={`shrink-0 self-start rounded-full px-2.5 text-[0.6875rem] ${corStatusOS(o.status)}`}>{statusOS(o.status).toUpperCase()}</Badge>}
                  valor={o.valor_solicitado != null ? brl(o.valor_solicitado) : 'sem dado'} sub={<>{o.tipo_credito ?? 'sem dado'} · analista {o.responsavel ?? 'sem dado'}</>} />))}
              {x.preanalises.slice(0, 1).map((p) => (
                <ItemProduto key={p.id} tema="esmeralda" titulo={<>Pré-análise · faixa {p.faixa ?? '—'}</>}
                  selo={<Selo s={p.expira_em && new Date(p.expira_em) < new Date() ? 'ALERTA' : 'ATIVO'} />}
                  valor={p.valor_aprovado != null ? brl(p.valor_aprovado) : 'sem dado'} sub={<>validade {dt(p.expira_em)}</>} />))}
              {!adquiridos && !x.preanalises.length && <Vazio>Nenhum produto encontrado.</Vazio>}
            </Bloco>

            <Bloco className="order-6 lg:order-none" tema="roxo" eyebrow="Jornada" titulo="Linha do Tempo do Cliente" icone={Route} corpo="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-2 gap-y-5 lg:flex lg:gap-2 lg:overflow-x-auto lg:pb-2">
                {marcos.map((m) => (
                  <div key={m.t} className="min-w-0 lg:min-w-[7.75rem] flex-1 text-center space-y-1.5">
                    <div className={`ds-etapa mx-auto h-9 w-9 rounded-full flex items-center justify-center ${m.d ? 'ok' : ''}`}>{m.d && <Check className="h-4 w-4" aria-label="Concluído" />}</div>
                    <div className="text-[0.8125rem] font-semibold leading-tight">{m.t}</div>
                    <div className={`text-xs tabular-nums ${m.d ? 'text-primary' : 'text-muted-foreground'}`}>{m.d ? dt(m.d) : 'sem dado'}</div>
                    {m.d && m.p && <div className="text-[0.6875rem] text-muted-foreground break-words lg:truncate">{m.p}</div>}
                  </div>))}
              </div>
              <div><div className="c360-sub">Evolução do Patrimônio Investido (R$)</div>
                {patrimonio.length ? (
                  <div className="h-60 sm:h-56 -ml-1 sm:ml-0"><ResponsiveContainer><AreaChart data={patrimonio} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <XAxis dataKey="mes" fontSize="0.75rem" stroke="hsl(var(--muted-foreground))" minTickGap={24} tickMargin={6} /><YAxis width={40} fontSize="0.75rem" stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => brl(v)} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem' }} />
                    <Area dataKey="v" stroke="hsl(var(--primary))" strokeWidth={1.5} fill="hsl(var(--primary) / 0.2)" />
                  </AreaChart></ResponsiveContainer></div>) : <Vazio>sem dado</Vazio>}
              </div>
            </Bloco>
          </div>

          <div className="contents lg:block lg:space-y-4 min-w-0">
            <Bloco className="order-7 lg:order-none" tema="ambar" eyebrow="Financeiro" titulo="Resumo Financeiro" icone={Landmark} corpo="space-y-3 text-sm">
              <div className="c360-item"><div className="c360-rotulo mb-0.5">App MCF / assinatura</div><span className="font-medium">sem dado</span></div>
              <div className="c360-item"><div className="c360-rotulo mb-0.5">Parcelamentos</div>
                <span className="font-medium">{ativos.filter((t) => t.n_parc > t.n_pagas).length} em aberto · próx. venc. {dt(proxParc)}</span></div>
              <div className="c360-item"><div className="c360-rotulo mb-0.5">Consórcios</div>
                <span className="font-medium">{d.cotas.length ? `${d.cotas.length} carta(s) · ${cotasEmDia ?? '—'}% em dia` : 'sem dado'}</span></div>
            </Bloco>
            <Bloco className="order-8 lg:order-none" tema="ambar" eyebrow="Financeiro" titulo="Adimplência Geral" icone={Gauge}>
              <Medidor valor={adimplencia} rotulo={adimplencia == null ? 'sem dado' : `${adimplencia}% em dia`} sub={`${totalParc} parcela(s) vencidas ou pagas`} />
            </Bloco>
            <Bloco className="order-9 lg:order-none" tema="azul" eyebrow="Oportunidades" titulo="Produtos Sugeridos (Upsell)" icone={Lightbulb} corpo="space-y-3">
              {upsell.map((u) => (<div key={u.k} className="c360-item flex items-start gap-3"><span className="c360-ponto mt-1.5" /><div className="min-w-0"><div className="text-sm font-semibold">{u.k}</div><div className="text-xs text-muted-foreground">{u.motivo}</div></div></div>))}
              {!upsell.length && <Vazio>Cliente já tem todos os produtos.</Vazio>}
              <Button variant="outline" className={`${btnAcao} cheio t-lima justify-center`} disabled={!x.pos_venda_deal_id} onClick={() => setEncaminhar(true)}><Sparkles className="h-4 w-4" />Criar oportunidade</Button>
              {!x.pos_venda_deal_id && <p className="text-[0.6875rem] text-muted-foreground">Disponível para clientes com cartão no Pós-Venda.</p>}
            </Bloco>
          </div>
        </TabsContent>

        <TabsContent value="produtos" className="data-[state=inactive]:hidden mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {d.titulos.map((t) => (
            <div key={t.id} className="c360-card t-azul p-4 sm:p-5 space-y-2">
              <div className="c360-eyebrow">Produto</div>
              <div className="flex justify-between gap-2"><span className="text-base font-semibold break-words min-w-0">{t.product_name ?? t.product_code}</span>
                <Selo s={t.reembolsado ? 'REEMBOLSADO' : t.n_atras ? 'ATRASADO' : t.n_parc > t.n_pagas ? 'PARCELADO' : 'QUITADO'} /></div>
              <div className="c360-valor text-[1.625rem] leading-8 break-words">{brl(t.contratado)}</div>
              <div className="text-[0.8125rem] text-muted-foreground">{t.n_pagas}/{t.n_parc} parcelas pagas · compra {dt(t.sale_date)}</div>
              {t.prox && <div className="text-[0.8125rem]">Próx. parcela: <span className="font-semibold">{dt(t.prox)}</span></div>}
            </div>))}
          {d.cotas.map((c) => (
            <div key={c.id} className="c360-card t-ambar p-4 sm:p-5 space-y-2">
              <div className="c360-eyebrow">Consórcio</div>
              <div className="flex justify-between gap-2"><span className="text-base font-semibold break-words min-w-0">Consórcio{bem(c.id) ? ` ${bem(c.id)}` : ''} · grupo {c.grupo} cota {c.cota}</span><Selo s={cartaInfo.get(c.id)?.cancelada ? 'CANCELADA' : c.n_atras ? 'ATRASADO' : 'ADIMPLENTE'} /></div>
              <div className="c360-valor text-[1.625rem] leading-8 break-words">{brl(Number(c.valor_credito || 0))}</div>
              <div className="text-[0.8125rem] text-muted-foreground">{c.n_pagas} parcelas pagas · contratada {dt(c.data_contratacao)}</div>
              {c.prox && <div className="text-[0.8125rem]">Próx. venc.: <span className="font-semibold">{dt(c.prox)}</span></div>}
            </div>))}
          {d.creditos.map((c) => (
            <div key={c.id} className="c360-card t-esmeralda p-4 sm:p-5 space-y-2">
              <div className="c360-eyebrow">Crédito</div>
              <div className="flex justify-between gap-2"><span className="text-base font-semibold break-words min-w-0">Crédito · {c.banco ?? 'sem dado'}</span><Badge variant="secondary" className="shrink-0 self-start rounded-full">{c.status}</Badge></div>
              <div className="c360-valor text-[1.625rem] leading-8 break-words">{brl(Number(c.valor_credito || 0))}</div>
              <div className="text-[0.8125rem] text-muted-foreground">{c.modalidade} · assinatura {dt(c.data_assinatura)}</div>
            </div>))}
          {x.aportes.map((a) => (
            <div key={a.id} className="c360-card t-lima p-4 sm:p-5 space-y-2">
              <div className="c360-eyebrow">Holding</div>
              <div className="flex justify-between gap-2"><span className="text-base font-semibold break-words min-w-0">Aporte holding · {a.tipo ?? 'sem dado'}</span><Badge variant="secondary" className="shrink-0 self-start rounded-full">{statusAporte(a.status)}</Badge></div>
              <div className="c360-valor text-[1.625rem] leading-8 break-words">{brl(a.valor)}</div>
              <div className="text-[0.8125rem] text-muted-foreground">aporte {dt(a.data_aporte)} · pago {dt(a.pago_em)}</div>
            </div>))}
          {!d.titulos.length && !d.cotas.length && !d.creditos.length && !x.aportes.length && <Vazio>Nenhum produto encontrado.</Vazio>}
        </TabsContent>

        <TabsContent value="financeiro" className="mt-4">
          <Bloco tema="ambar" eyebrow="Financeiro" titulo="Contratos e parcelas" icone={Landmark} corpo="overflow-x-auto">
            <table className="c360-tabela cartoes lg:min-w-[40rem]">
              <thead><tr><th>Produto</th><th className="n">Contratado</th><th className="n">Recebido</th><th className="n">Pagas</th><th className="n">Atrasadas</th><th className="n">Próx. vencimento</th></tr></thead>
              <tbody>{d.titulos.map((t) => (<tr key={t.id}><td className="font-medium">{t.product_name ?? t.product_code}</td><td data-label="Contratado" className="n">{brl(t.contratado)}</td><td data-label="Recebido" className="n">{brl(Math.min(t.pago, t.contratado || t.pago))}</td><td data-label="Pagas" className="n">{t.n_pagas}/{t.n_parc}</td><td data-label="Atrasadas" className={`n ${t.n_atras ? 'text-destructive font-semibold' : ''}`}>{t.n_atras}</td><td data-label="Próx. vencimento" className="n">{dt(t.prox)}</td></tr>))}
                {d.cotas.map((c) => (<tr key={c.id}><td className="font-medium">Consórcio {c.grupo}/{c.cota}</td><td data-label="Contratado" className="n">{brl(Number(c.valor_credito || 0))}</td><td data-label="Recebido" className="n">—</td><td data-label="Pagas" className="n">{c.n_pagas}</td><td data-label="Atrasadas" className={`n ${c.n_atras ? 'text-destructive font-semibold' : ''}`}>{c.n_atras}</td><td data-label="Próx. vencimento" className="n">{dt(c.prox)}</td></tr>))}
                {x.aportes.map((a) => (<tr key={a.id}><td className="font-medium">Aporte holding</td><td data-label="Contratado" className="n">{brl(a.valor)}</td><td data-label="Recebido" className="n">{a.pago_em ? brl(a.valor) : '—'}</td><td data-label="Pagas" className="n">—</td><td data-label="Atrasadas" className="n">—</td><td data-label="Próx. vencimento" className="n">—</td></tr>))}</tbody>
            </table>
          </Bloco>
        </TabsContent>

        <TabsContent value="interacoes" className="mt-4">
          <Bloco tema="roxo" eyebrow="Interações" titulo="Atividades, ligações e reuniões" icone={MessageSquare} corpo="pt-2">
            {avisoTl}
            {interacoes.map((e, i) => linhaEvento(e, i))}
            {carregandoTl && !interacoes.length && <Skeleton className="h-40 rounded-xl" />}
            {!interacoes.length && !erroTl && !carregandoTl && <Vazio>sem dado</Vazio>}
          </Bloco>
        </TabsContent>

        <TabsContent value="documentos" className="mt-4">
          <Bloco tema="azul" eyebrow="Documentos" titulo="Documentos do cliente" icone={FileText} corpo="pt-2">
            {x.documentos.map((doc) => (<div key={doc.id} className="c360-linha flex-col sm:flex-row sm:items-center justify-between !gap-1 sm:!gap-3 text-sm"><span className="flex items-center gap-3 min-w-0"><FileText className="h-4 w-4 c360-cor shrink-0" /><span className="break-words min-w-0"><span className="font-medium">{doc.nome ?? 'Documento'}</span> <span className="text-xs text-muted-foreground">· {doc.tipo ?? 'consórcio'}</span></span></span><span className="text-xs text-muted-foreground tabular-nums shrink-0 pl-7 sm:pl-0">{dt(doc.criado)}</span></div>))}
            {!x.documentos.length && <Vazio>sem dado — nenhum documento encontrado nas cartas de consórcio do cliente.</Vazio>}
          </Bloco>
        </TabsContent>

        <TabsContent value="historico" className="mt-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2 sm:flex-wrap sm:items-center">
            <Select value={fBu} onValueChange={setFBu}><SelectTrigger className="w-full sm:w-48 h-11 rounded-xl bg-card"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem className={itemPop} value="todas">Todas as áreas</SelectItem>{bus.map((b) => <SelectItem className={itemPop} key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select>
            <Select value={fTipo} onValueChange={setFTipo}><SelectTrigger className="w-full sm:w-56 h-11 rounded-xl bg-card"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem className={itemPop} value="todos">Todos os eventos</SelectItem>{Object.entries(TIPOS).map(([k, v]) => <SelectItem className={itemPop} key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
            <Pill tema="neutro" className="self-start sm:self-auto">{filtrados.length} evento(s)</Pill>
          </div>
          {avisoTl}
          {carregandoTl ? <Skeleton className="h-64 rounded-2xl" /> : (
            <Bloco tema="roxo" eyebrow="Histórico" titulo="Todos os eventos do cliente" icone={History} corpo="pt-2">
              {filtrados.map((e, i) => linhaEvento(e, i, true))}
              {!filtrados.length && !erroTl && <Vazio>Nenhum evento.</Vazio>}
            </Bloco>)}
        </TabsContent>

        <TabsContent value="oportunidades" className="mt-4 space-y-4">
          <div className="flex justify-end"><Button variant="outline" className={`${btnAcao} cheio t-lima w-full sm:w-auto`} disabled={!x.pos_venda_deal_id} onClick={() => setEncaminhar(true)}><Sparkles className="h-4 w-4" />Criar oportunidade</Button></div>
          {x.renovacao?.elegivel && (
            <Bloco tema="lima" eyebrow="Renovação" titulo="Renovação do acesso (A006)" icone={RefreshCw} corpo="flex flex-wrap items-center justify-between gap-3 [&>button]:min-h-[2.75rem] [&>button]:w-full sm:[&>button]:w-auto">
              <div className="text-sm min-w-0">
                <div className="font-semibold text-base">{x.renovacao.situacao === 'inativo' ? 'Cadastro inativo' : x.renovacao.situacao === 'expirado' ? 'Cadastro expirado' : `Acesso vence em ${x.renovacao.dias_restantes ?? '—'} dias`}</div>
                <div className="text-[0.8125rem] text-muted-foreground">Expiração: {dt(x.renovacao.expirada_em)}{x.renovacao.a006_em ? ` · última A006: ${dt(x.renovacao.a006_em)}` : ' · nunca comprou A006'}</div>
              </div>
              {perm?.pode_renovar ? <CriarRenovacaoButton dealId={x.pos_venda_deal_id} /> : <span className="text-xs text-muted-foreground">Somente leitura</span>}
            </Bloco>)}
          {canceladas.length > 0 && (
            <Bloco tema="ambar" eyebrow="Consórcio" titulo="Possível reativação de carta" icone={RotateCcw} corpo="overflow-x-auto">
              <table className="c360-tabela cartoes lg:min-w-[40rem]">
                <thead><tr><th>Grupo/cota</th><th>Bem</th><th className="n">Valor</th><th className="n">Cancelada em</th><th>Motivo</th><th /></tr></thead>
                <tbody>{canceladas.map((c) => (<tr key={c.id}><td data-label="Grupo/cota" className="font-medium">{c.grupo ?? '—'}/{c.cota ?? '—'}</td><td data-label="Bem">{TIPO_BEM[c.tipo_bem]}</td>
                  <td data-label="Valor" className="n">{c.valor_credito != null ? brl(c.valor_credito) : 'sem dado'}</td><td data-label="Cancelada em" className="n">{c.cancelada_em ? dt(c.cancelada_em) : 'sem dado'}</td><td data-label="Motivo">{c.motivo_cancelamento ?? 'sem dado'}</td>
                  <td className="n"><Button size="sm" variant="outline" className="c360-btn" disabled={!x.pos_venda_deal_id} title={x.pos_venda_deal_id ? 'Encaminhar para Consórcio' : 'Cliente sem cartão no Pós-Venda'} onClick={() => setEncaminhar(true)}>Criar oportunidade</Button></td></tr>))}</tbody>
              </table>
            </Bloco>)}
          <Bloco tema="azul" eyebrow="Negócios" titulo="Negócios no CRM" icone={Target} corpo="overflow-x-auto">
            <table className="c360-tabela cartoes lg:min-w-[35rem]">
              <thead><tr><th>BU · Funil</th><th>Etapa</th><th>Status</th><th>Responsável</th><th className="n">Criado</th><th /></tr></thead>
              <tbody>{x.negocios.map((n) => (<tr key={n.id}><td data-label="BU · Funil" className="font-medium">{rotuloFunil(n)}</td><td data-label="Etapa">{n.etapa ?? 'sem dado'}</td><td data-label="Status"><Badge variant="outline" className="rounded-full text-[0.6875rem]">{statusNegocio(n)}</Badge></td><td data-label="Responsável">{n.dono ?? 'sem dado'}</td><td data-label="Criado" className="n">{dt(n.criado)}</td>
                <td className="n"><Button asChild size="sm" variant="ghost" className="c360-cor"><Link to={`/crm/negocios?deal=${n.id}`}>Abrir<ArrowRight className="h-4 w-4 ml-1" /></Link></Button></td></tr>))}</tbody>
            </table>{!x.negocios.length && <Vazio>Nenhum negócio.</Vazio>}
          </Bloco>
        </TabsContent>

        <TabsContent value="credito" className="mt-4"><CreditoTab d={d} x={x} /></TabsContent>
      </Tabs>
      {encaminhar && x.pos_venda_deal_id && <EncaminharBuDialog dealId={x.pos_venda_deal_id} clienteNome={d.contato.name} onClose={() => setEncaminhar(false)} />}
      <RegistrarReclamacaoDialog open={reclamar} onOpenChange={setReclamar} cliente={{ contact_id: d.contato.id, nome: d.contato.name, email: d.contato.email, telefone: d.contato.phone }} />
    </div>
  );
}
