import { statusAporte } from '@/components/cliente360/tipos';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Phone, Mail, MapPin, Wallet, Package, Clock, AlertTriangle, Search, ArrowLeft, HeartPulse, Check, Pencil, MoreHorizontal, Copy, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { EncaminharBuDialog } from '@/components/pos-venda/EncaminharBuDialog';
import { CriarRenovacaoButton } from '@/components/cliente360/CriarRenovacaoButton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CreditoTab, compraEntrada, corStatusOS } from '@/components/cliente360/CreditoTab';
import { EcossistemaCard } from '@/components/cliente360/EcossistemaCard';
import { brl, dt, mesAno, statusOS, type Dados360, type Extra360, type Evento, TIPO_BEM } from '@/components/cliente360/tipos';
import { calcularIndice, rotuloSaude } from '@/lib/indiceRelacionamento';
import { SalaCriseBloco, WarRoomCards, eventosSalaCrise, useSalaCriseCliente } from '@/components/cliente360/WarRoomSalaCrise';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const TIPOS: Record<string, string> = { lead: 'Lead', atividade: 'Atividade', etapa: 'Etapa', ligacao: 'Ligação', reuniao: 'Reunião', contrato: 'Contrato A000', venda: 'Compra', reembolso: 'Reembolso', consorcio: 'Consórcio', credito: 'Crédito (operação)', credito_os: 'OS aberta', credito_status: 'Mudança de status da OS', credito_transf: 'Troca de responsável', preanalise: 'Pré-análise', aporte: 'Aporte holding', troca_gerente: 'Troca de gerente', sala_crise: 'Sala de crise' };
const ABAS = ['visao', 'produtos', 'financeiro', 'interacoes', 'documentos', 'historico', 'oportunidades', 'credito'] as const;

function Busca() {
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const res = useQuery({
    queryKey: ['c360-busca', q], enabled: q.trim().length >= 3,
    queryFn: async () => {
      const { data, error } = await db.rpc('c360_buscar', { _q: q.trim() });
      if (error) throw error;
      return data as { id: string; name: string; email: string; phone: string }[];
    },
  });
  const semContato = useQuery({
    queryKey: ['c360-busca-sem-contato', q], enabled: q.trim().length >= 3,
    queryFn: async () => {
      const { data, error } = await db.rpc('c360_compradores_sem_contato', { _q: q.trim() });
      if (error) throw error;
      return data as { email: string; nome: string; telefone: string | null; produto: string; data: string }[];
    },
  });
  return (
    <div className="max-w-2xl mx-auto space-y-4 py-8">
      <h1 className="text-2xl font-semibold">Cliente 360 - Consulta</h1>
      <p className="text-sm text-muted-foreground">Busque por nome, CPF, e-mail ou telefone. <Link to="/cliente-360/ajuda" className="text-primary underline">Como ler a Visão 360</Link></p>
      <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Nome, CPF, e-mail ou telefone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {res.data?.map((c) => (
        <button key={c.id} onClick={() => nav(`/clientes/${c.id}/360`)} className="w-full text-left rounded-lg border p-3 hover:bg-muted">
          <div className="font-medium">{c.name}</div><div className="text-sm text-muted-foreground">{c.email} · {c.phone}</div>
        </button>
      ))}
      {semContato.data?.map((c) => (
        <div key={c.email} className="w-full rounded-lg border border-dashed p-3">
          <div className="flex flex-wrap items-center gap-2"><span className="font-medium break-words">{c.nome}</span><Badge variant="outline">Comprador sem contato no CRM</Badge></div>
          <div className="text-sm text-muted-foreground break-all">{c.email}{c.telefone ? ` · ${c.telefone}` : ''}</div>
          <div className="text-xs text-muted-foreground">{c.produto} · {dt(c.data)}. Não há Visão 360 sem contato no CRM.</div>
        </div>
      ))}
      {res.isSuccess && semContato.isSuccess && !res.data?.length && !semContato.data?.length && <p className="text-sm text-muted-foreground">Nenhum cliente encontrado.</p>}
    </div>
  );
}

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
    queryKey: ['c360', contactId], enabled: !!contactId,
    queryFn: async () => { const { data, error } = await db.rpc('cliente_360', { _contact_id: contactId }); if (error) throw error; return data as Dados360; },
  });
  const extra = useQuery({
    queryKey: ['c360-extra', contactId], enabled: !!contactId,
    queryFn: async () => { const { data, error } = await db.rpc('cliente_360_extra', { _contact_id: contactId }); if (error) throw error; return data as Extra360; },
  });
  const linha = useQuery({
    queryKey: ['c360-tl', contactId], enabled: !!contactId,
    queryFn: async () => { const { data, error } = await db.rpc('cliente_timeline', { _contact_id: contactId }); if (error) throw error; return (data as Evento[]).filter((e) => e.ts).sort((a, b) => b.ts.localeCompare(a.ts)); },
  });

  const sc = useSalaCriseCliente(contactId ?? '');
  useRegistrarConsulta(contactId);
  if (!param && !email) return <Busca />;
  if (email && !param && resolvido.isSuccess && !resolvido.data) return <div className="p-8 text-muted-foreground">Nenhum contato do CRM encontrado com o e-mail {email}.</div>;
  if (dados.error) return <div className="p-8 text-destructive">{String((dados.error as { message?: string }).message ?? '').replace(/^sem_permissao:\s*/, '')}</div>;
  if (extra.error) return <div className="p-8"><Alert variant="destructive"><AlertTriangle /><AlertTitle>Não foi possível carregar o selo e o cadastro HARVEY</AlertTitle><AlertDescription>{String((extra.error as { message?: string }).message ?? 'Erro desconhecido').replace(/^sem_permissao:\s*/, '')}. A Visão 360 não usará o cálculo antigo como substituto.</AlertDescription></Alert></div>;
  if (!dados.data || !extra.data) return <div className="p-6 space-y-4"><Skeleton className="h-24" /><Skeleton className="h-32" /><Skeleton className="h-96" /></div>;

  return <div className="dark -m-4 md:-m-6 min-h-screen bg-background text-foreground p-4 md:p-6"><Visao d={dados.data} x={extra.data} eventos={[...(linha.data ?? []), ...eventosSalaCrise(contactId ? sc.data : undefined)].sort((a, b) => b.ts.localeCompare(a.ts))} carregandoTl={linha.isLoading} /></div>;
}

const SELO: Record<string, string> = {
  ATIVO: 'bg-primary/15 text-primary border-primary/40', ADIMPLENTE: 'bg-primary/15 text-primary border-primary/40',
  VIP: 'bg-primary text-primary-foreground border-primary', PARCELADO: 'bg-secondary text-secondary-foreground',
  ATRASADO: 'bg-destructive/15 text-destructive border-destructive/40', REEMBOLSADO: 'bg-destructive/15 text-destructive border-destructive/40', CANCELADA: 'bg-muted text-muted-foreground border-border',
  QUITADO: 'bg-primary/15 text-primary border-primary/40', ALERTA: 'bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)]',
};
const Selo = ({ s }: { s: string }) => <Badge variant="outline" className={`text-[10px] ${SELO[s] ?? ''}`}>{s}</Badge>;

function Medidor({ valor, rotulo, sub }: { valor: number | null; rotulo: string; sub?: string }) {
  const v = valor ?? 0; const r = 52; const c = Math.PI * r;
  const cor = valor == null ? 'hsl(var(--muted))' : v >= 65 ? 'hsl(var(--primary))' : v >= 50 ? 'hsl(var(--warning))' : 'hsl(var(--destructive))';
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 70" className="w-44"><path d="M8 62 A52 52 0 0 1 112 62" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" strokeLinecap="round" />
        <path d="M8 62 A52 52 0 0 1 112 62" fill="none" stroke={cor} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
        <text x="60" y="55" textAnchor="middle" fontSize="22" fontWeight="600" fill="hsl(var(--foreground))">{valor == null ? '—' : valor}</text></svg>
      <div className="text-sm font-medium" style={{ color: cor }}>{rotulo}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function Visao({ d, x, eventos, carregandoTl }: { d: Dados360; x: Extra360; eventos: Evento[]; carregandoTl: boolean }) {
  const [sp, setSp] = useSearchParams();
  const aba = (ABAS as readonly string[]).includes(sp.get('aba') ?? '') ? sp.get('aba')! : 'visao';
  const setAba = (v: string) => setSp((p) => { const n = new URLSearchParams(p); n.set('aba', v); return n; }, { replace: true });
  const [fBu, setFBu] = useState('todas');
  const [fTipo, setFTipo] = useState('todos');
  const [encaminhar, setEncaminhar] = useState(false);
  const perm = usePermissoes360().data;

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
  const club = x.negocios.filter((n) => /club|clube/i.test(n.pipeline ?? ''));
  const solar = x.negocios.filter((n) => /solar/i.test(n.pipeline ?? ''));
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
    !solar.length && { k: 'Solar', motivo: 'Sem negócio na pipeline Solar' },
  ].filter(Boolean) as { k: string; motivo: string }[];

  const kpis = [
    { i: HeartPulse, t: 'Saúde do Relacionamento', v: indice.total == null ? 'sem dado' : `${indice.total}/100`, s: indiceDisponivel ? `${rotuloSaude(indice.total)} · selo ${nota}` : 'Índice não calculado', bar: indice.total },
    { i: Wallet, t: 'Valor Total Investido', v: brl(investido), s: 'Compras sem reembolso + cartas + aportes' },
    { i: Package, t: 'Produtos Ativos', v: String(ativosQtd), s: `${ativosQtd} de ${adquiridos} adquiridos` },
    { i: Clock, t: 'Tempo de Relacionamento', v: tempo, s: inicio ? `Desde ${dt(inicio)}` : 'Sem compra registrada' },
    { i: AlertTriangle, t: 'Pendências Financeiras', v: String(atrasadas), s: atrasadas ? 'Parcela(s) vencida(s)' : 'Nada vencido', warn: atrasadas > 0 },
  ];

  return (
    <div className="space-y-5">
      <Link to="/clientes/360" className="text-sm text-muted-foreground inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" />Buscar outro cliente</Link>
      {erroIndice && <Alert variant="destructive"><AlertTriangle /><AlertTitle>Selo ou índice indisponível</AlertTitle><AlertDescription>{erroIndice}</AlertDescription></Alert>}
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative">
          <div className="h-20 w-20 rounded-full border-2 border-primary flex items-center justify-center text-2xl font-semibold text-primary bg-card">{iniciais}</div>
          {perfil && <Badge title={x.selo?.dica ?? x.selo?.motivo} className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px]">{perfil}</Badge>}
        </div>
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap"><h1 className="text-3xl font-semibold">{d.contato.name}</h1>
            {d.pos_venda && <Badge variant="outline" className="border-primary/40 text-primary">Pós Venda · {d.pos_venda.stage_name}</Badge>}
            {etiquetaCadastro && <Badge variant="outline" title={cad?.produto ? `Assinatura liberada por ${cad.produto}` : undefined} className={cad?.ativo ? 'border-primary/40 text-primary' : 'border-amber-500/50 text-amber-500'}>Cadastro HARVEY: {etiquetaCadastro}</Badge>}</div>
          {(x.selo?.dica ?? x.selo?.motivo) && <p className="text-xs text-muted-foreground">{perfil}: {x.selo?.dica_resumida ?? x.selo?.dica ?? x.selo?.motivo}</p>}
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Phone className="h-4 w-4" />{d.contato.phone ?? 'sem dado'}</span>
            <span className="flex items-center gap-1"><Mail className="h-4 w-4" />{d.contato.email ?? 'sem dado'}</span>
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />sem dado</span>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="outline">Desde {mesAno(d.primeira_compra)}</Badge>
            <Badge variant="outline">ID Cliente: {d.contato.id.slice(0, 8)}</Badge>
            <Badge variant="outline">SDR: {d.sdr ?? 'sem dado'}</Badge>
            <Badge variant="outline">Closer: {d.closer ?? 'sem dado'}</Badge>
            <Badge variant="outline">Gerente de contas: {d.pos_venda?.gerente ?? 'sem dado'}</Badge>
            <Badge variant="outline" className="border-primary/40">Analista de crédito: {osAtual?.responsavel ?? 'sem dado'}</Badge>
            {d.registros_unificados > 1 && <Badge variant="secondary">{d.registros_unificados} cadastros unificados</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          {perm?.pode_editar && (d.pos_venda ? <Button asChild variant="outline" size="sm"><Link to={`/crm/negocios?deal=${d.pos_venda.id}`}><Pencil className="h-4 w-4 mr-1" />Editar</Link></Button>
            : <Button variant="outline" size="sm" disabled title="Sem cartão no Pós-Venda"><Pencil className="h-4 w-4 mr-1" />Editar</Button>)}
          <DropdownMenu><DropdownMenuTrigger asChild><Button size="sm"><MoreHorizontal className="h-4 w-4 mr-1" />Ações</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {perm?.pode_renovar && <DropdownMenuItem disabled={!x.pos_venda_deal_id} onClick={() => setEncaminhar(true)}><Sparkles className="h-4 w-4 mr-2" />Criar oportunidade</DropdownMenuItem>}
              <DropdownMenuItem onClick={() => setAba('credito')}>Ver crédito</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { navigator.clipboard.writeText(d.contato.id); toast.success('ID copiado'); }}><Copy className="h-4 w-4 mr-2" />Copiar ID do cliente</DropdownMenuItem>
            </DropdownMenuContent></DropdownMenu>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {kpis.map((k) => (
          <Card key={k.t}><CardContent className="p-4 space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><k.i className={`h-4 w-4 ${k.warn ? 'text-destructive' : 'text-primary'}`} />{k.t}</div>
            <div className={`text-2xl font-semibold ${k.warn ? 'text-destructive' : 'text-primary'}`}>{k.v}</div>
            {'bar' in k && k.bar != null && <Progress value={k.bar} className="h-1.5" />}
            <div className="text-xs text-muted-foreground">{k.s}</div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="visao">Visão 360°</TabsTrigger><TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiro</TabsTrigger><TabsTrigger value="interacoes">Interações</TabsTrigger>
          <TabsTrigger value="documentos">Documentos</TabsTrigger><TabsTrigger value="historico">Histórico</TabsTrigger>
          <TabsTrigger value="oportunidades">Oportunidades</TabsTrigger><TabsTrigger value="credito">Crédito</TabsTrigger>
        </TabsList>

        <TabsContent value="visao" className="grid lg:grid-cols-4 gap-4 mt-4">
          <div className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">Índice de Relacionamento</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Medidor valor={indice.total} rotulo={seloDisponivel ? `Selo ${nota}` : 'Selo indisponível'} sub={indiceDisponivel ? rotuloSaude(indice.total) : 'Índice não calculado'} />
                <table className="w-full text-xs"><thead className="text-muted-foreground"><tr><th className="text-left py-1">Fator</th><th>Peso</th><th className="text-right">Score</th></tr></thead>
                  <tbody>{indice.fatores.map((f) => (<tr key={f.fator} className="border-t"><td className="py-1">{f.rotulo}</td>
                    <td className="text-center">{f.peso}%{f.score != null && Math.round(f.pesoEfetivo) !== Math.round(f.peso) ? ` (${Math.round(f.pesoEfetivo)}%)` : ''}</td>
                    <td className="text-right">{f.score == null ? 'sem dado' : f.score}</td></tr>))}</tbody></table>
              </CardContent></Card>
            <SalaCriseBloco cliente={{ contact_id: d.contato.id, nome: d.contato.name, email: d.contato.email, telefone: d.contato.phone }} />
            <Card><CardHeader><CardTitle className="text-base">Últimas Interações</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {interacoes.slice(0, 6).map((e, i) => (
                  <div key={i} className="border-l-2 border-primary pl-3">
                    <div className="text-xs text-muted-foreground flex gap-2 items-center">{dt(e.ts)} <Badge variant="outline" className="text-[10px]">{e.bu}</Badge></div>
                    <div className="text-sm font-medium">{e.titulo}</div>
                    {e.ator && <div className="text-xs text-primary">{e.ator}</div>}
                  </div>))}
                {!interacoes.length && <p className="text-sm text-muted-foreground">sem dado</p>}
              </CardContent></Card>
            <EcossistemaCard d={d} x={x} />
          </div>

          <div className="lg:col-span-2 space-y-4">
            <Card><CardHeader><CardTitle className="text-base">Carteira de Produtos</CardTitle></CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-3">
                {d.titulos.map((t) => (
                  <div key={t.id} className="rounded-lg border p-3 space-y-1">
                    <div className="flex justify-between gap-2"><span className="text-sm font-medium">{t.product_code ? `${t.product_code} · ` : ''}{t.product_name ?? ''}</span>
                      <Selo s={t.reembolsado ? 'REEMBOLSADO' : t.n_atras ? 'ATRASADO' : t.n_parc > t.n_pagas ? 'PARCELADO' : 'ATIVO'} /></div>
                    <div className="text-lg font-semibold text-primary">{brl(t.contratado)}</div>
                    <div className="text-xs text-muted-foreground">{t.n_pagas}/{t.n_parc} pagas · {dt(t.sale_date)}</div>
                  </div>))}
                <WarRoomCards contactId={d.contato.id} />
                {club.map((n) => (<div key={n.id} className="rounded-lg border p-3 space-y-1"><div className="flex justify-between"><span className="text-sm font-medium">The Club</span><Selo s="VIP" /></div>
                  <div className="text-xs text-muted-foreground">{n.etapa ?? 'sem dado'} · {dt(n.criado)}</div></div>))}
                {d.cotas.map((c) => (
                  <div key={c.id} className="rounded-lg border p-3 space-y-1">
                    <div className="flex justify-between gap-2"><span className="text-sm font-medium">Consórcio{bem(c.id) ? ` ${bem(c.id)}` : ''} · {c.grupo}/{c.cota}</span><Selo s={cartaInfo.get(c.id)?.cancelada ? 'CANCELADA' : c.n_atras ? 'ATRASADO' : 'ADIMPLENTE'} /></div>
                    <div className="text-lg font-semibold text-primary">{brl(Number(c.valor_credito || 0))}</div>
                    <div className="text-xs text-muted-foreground">{c.n_pagas} parcelas pagas · próx. venc. {dt(c.prox)}</div>
                  </div>))}
                {aportesValidos.length > 0 && (
                  <div className="rounded-lg border p-3 space-y-1"><div className="flex justify-between"><span className="text-sm font-medium">Sócio Investidor Holding</span><Selo s="ATIVO" /></div>
                    <div className="text-lg font-semibold text-primary">{brl(aportesValidos.reduce((s, a) => s + Number(a.valor || 0), 0))}</div>
                    <div className="text-xs text-muted-foreground">{aportesValidos.length} aporte(s) · último {dt(aportesValidos[aportesValidos.length - 1].data_aporte)}</div></div>)}
                {solar.map((n) => (<div key={n.id} className="rounded-lg border p-3 space-y-1"><div className="flex justify-between"><span className="text-sm font-medium">Solar</span><Selo s="ATIVO" /></div>
                  <div className="text-xs text-muted-foreground">{n.etapa ?? 'sem dado'} · {dt(n.criado)}</div></div>))}
                {x.os.map((o) => (
                  <button key={o.id} onClick={() => setAba('credito')} className="text-left rounded-lg border border-primary/30 p-3 space-y-1">
                    <div className="flex justify-between gap-2"><span className="text-sm font-medium">Crédito Imobiliário · {o.numero_os}</span>
                      <Badge variant="outline" className={`text-[10px] ${corStatusOS(o.status)}`}>{statusOS(o.status).toUpperCase()}</Badge></div>
                    <div className="text-lg font-semibold text-primary">{o.valor_solicitado != null ? brl(o.valor_solicitado) : 'sem dado'}</div>
                    <div className="text-xs text-muted-foreground">{o.tipo_credito ?? 'sem dado'} · analista {o.responsavel ?? 'sem dado'}</div>
                  </button>))}
                {x.preanalises.slice(0, 1).map((p) => (
                  <div key={p.id} className="rounded-lg border p-3 space-y-1"><div className="flex justify-between"><span className="text-sm font-medium">Pré-análise · faixa {p.faixa ?? '—'}</span>
                    <Selo s={p.expira_em && new Date(p.expira_em) < new Date() ? 'ALERTA' : 'ATIVO'} /></div>
                    <div className="text-lg font-semibold text-primary">{p.valor_aprovado != null ? brl(p.valor_aprovado) : 'sem dado'}</div>
                    <div className="text-xs text-muted-foreground">validade {dt(p.expira_em)}</div></div>))}
                {!adquiridos && !club.length && !solar.length && !x.preanalises.length && <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>}
              </CardContent></Card>

            <Card><CardHeader><CardTitle className="text-base">Linha do Tempo do Cliente</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {marcos.map((m) => (
                    <div key={m.t} className="min-w-[120px] flex-1 text-center space-y-1">
                      <div className={`mx-auto h-7 w-7 rounded-full flex items-center justify-center ${m.d ? 'bg-primary text-primary-foreground' : 'border border-muted-foreground/40'}`}>{m.d && <Check className="h-4 w-4" />}</div>
                      <div className="text-xs font-medium">{m.t}</div>
                      <div className={`text-xs ${m.d ? 'text-primary' : 'text-muted-foreground'}`}>{m.d ? dt(m.d) : 'sem dado'}</div>
                      {m.d && m.p && <div className="text-[11px] text-muted-foreground truncate">{m.p}</div>}
                    </div>))}
                </div>
                <div><div className="text-sm font-medium mb-2">Evolução do Patrimônio Investido (R$)</div>
                  {patrimonio.length ? (
                    <div className="h-52"><ResponsiveContainer><AreaChart data={patrimonio}>
                      <XAxis dataKey="mes" fontSize={11} stroke="hsl(var(--muted-foreground))" /><YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(v: number) => brl(v)} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                      <Area dataKey="v" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.2)" />
                    </AreaChart></ResponsiveContainer></div>) : <p className="text-sm text-muted-foreground">sem dado</p>}
                </div>
              </CardContent></Card>
          </div>

          <div className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">Resumo Financeiro</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="rounded-lg border p-3"><div className="text-xs text-muted-foreground">App MCF / assinatura</div>sem dado</div>
                <div className="rounded-lg border p-3"><div className="text-xs text-muted-foreground">Parcelamentos</div>
                  {ativos.filter((t) => t.n_parc > t.n_pagas).length} em aberto · próx. venc. {dt(proxParc)}</div>
                <div className="rounded-lg border p-3"><div className="text-xs text-muted-foreground">Consórcios</div>
                  {d.cotas.length ? `${d.cotas.length} carta(s) · ${cotasEmDia ?? '—'}% em dia` : 'sem dado'}</div>
              </CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Adimplência Geral</CardTitle></CardHeader>
              <CardContent><Medidor valor={adimplencia} rotulo={adimplencia == null ? 'sem dado' : `${adimplencia}% em dia`} sub={`${totalParc} parcela(s) vencidas ou pagas`} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Produtos Sugeridos (Upsell)</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {upsell.map((u) => (<div key={u.k} className="rounded-lg border p-3"><div className="text-sm font-medium">{u.k}</div><div className="text-xs text-muted-foreground">{u.motivo}</div></div>))}
                {!upsell.length && <p className="text-sm text-muted-foreground">Cliente já tem todos os produtos.</p>}
                <Button className="w-full" size="sm" disabled={!x.pos_venda_deal_id} onClick={() => setEncaminhar(true)}>Criar oportunidade</Button>
                {!x.pos_venda_deal_id && <p className="text-[11px] text-muted-foreground">Disponível para clientes com cartão no Pós-Venda.</p>}
              </CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="produtos" className="mt-4 grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {d.titulos.map((t) => (
            <Card key={t.id}><CardContent className="p-4 space-y-1">
              <div className="flex justify-between gap-2"><span className="font-medium">{t.product_name ?? t.product_code}</span>
                <Selo s={t.reembolsado ? 'REEMBOLSADO' : t.n_atras ? 'ATRASADO' : t.n_parc > t.n_pagas ? 'PARCELADO' : 'QUITADO'} /></div>
              <div className="text-xl font-semibold text-primary">{brl(t.contratado)}</div>
              <div className="text-xs text-muted-foreground">{t.n_pagas}/{t.n_parc} parcelas pagas · compra {dt(t.sale_date)}</div>
              {t.prox && <div className="text-xs">Próx. parcela: {dt(t.prox)}</div>}
            </CardContent></Card>))}
          {d.cotas.map((c) => (
            <Card key={c.id}><CardContent className="p-4 space-y-1">
              <div className="flex justify-between gap-2"><span className="font-medium">Consórcio{bem(c.id) ? ` ${bem(c.id)}` : ''} · grupo {c.grupo} cota {c.cota}</span><Selo s={cartaInfo.get(c.id)?.cancelada ? 'CANCELADA' : c.n_atras ? 'ATRASADO' : 'ADIMPLENTE'} /></div>
              <div className="text-xl font-semibold text-primary">{brl(Number(c.valor_credito || 0))}</div>
              <div className="text-xs text-muted-foreground">{c.n_pagas} parcelas pagas · contratada {dt(c.data_contratacao)}</div>
              {c.prox && <div className="text-xs">Próx. venc.: {dt(c.prox)}</div>}
            </CardContent></Card>))}
          {d.creditos.map((c) => (
            <Card key={c.id}><CardContent className="p-4 space-y-1">
              <div className="flex justify-between"><span className="font-medium">Crédito · {c.banco ?? 'sem dado'}</span><Badge variant="secondary">{c.status}</Badge></div>
              <div className="text-xl font-semibold text-primary">{brl(Number(c.valor_credito || 0))}</div>
              <div className="text-xs text-muted-foreground">{c.modalidade} · assinatura {dt(c.data_assinatura)}</div>
            </CardContent></Card>))}
          {x.aportes.map((a) => (
            <Card key={a.id}><CardContent className="p-4 space-y-1">
              <div className="flex justify-between"><span className="font-medium">Aporte holding · {a.tipo ?? 'sem dado'}</span><Badge variant="secondary">{statusAporte(a.status)}</Badge></div>
              <div className="text-xl font-semibold text-primary">{brl(a.valor)}</div>
              <div className="text-xs text-muted-foreground">aporte {dt(a.data_aporte)} · pago {dt(a.pago_em)}</div>
            </CardContent></Card>))}
          {!d.titulos.length && !d.cotas.length && !d.creditos.length && !x.aportes.length && <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>}
        </TabsContent>

        <TabsContent value="financeiro" className="mt-4">
          <Card><CardContent className="p-4 overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-muted-foreground text-left"><tr><th className="py-2">Produto</th><th>Contratado</th><th>Recebido</th><th>Pagas</th><th>Atrasadas</th><th>Próx. vencimento</th></tr></thead>
            <tbody>{d.titulos.map((t) => (<tr key={t.id} className="border-t"><td className="py-2">{t.product_name ?? t.product_code}</td><td>{brl(t.contratado)}</td><td>{brl(Math.min(t.pago, t.contratado || t.pago))}</td><td>{t.n_pagas}/{t.n_parc}</td><td className={t.n_atras ? 'text-destructive' : ''}>{t.n_atras}</td><td>{dt(t.prox)}</td></tr>))}
              {d.cotas.map((c) => (<tr key={c.id} className="border-t"><td className="py-2">Consórcio {c.grupo}/{c.cota}</td><td>{brl(Number(c.valor_credito || 0))}</td><td>—</td><td>{c.n_pagas}</td><td className={c.n_atras ? 'text-destructive' : ''}>{c.n_atras}</td><td>{dt(c.prox)}</td></tr>))}
              {x.aportes.map((a) => (<tr key={a.id} className="border-t"><td className="py-2">Aporte holding</td><td>{brl(a.valor)}</td><td>{a.pago_em ? brl(a.valor) : '—'}</td><td>—</td><td>—</td><td>—</td></tr>))}</tbody>
          </table></CardContent></Card>
        </TabsContent>

        <TabsContent value="interacoes" className="mt-4">
          <Card><CardContent className="p-4 space-y-3">
            {interacoes.map((e, i) => (
              <div key={i} className="flex gap-3 border-b last:border-0 pb-3">
                <div className="w-36 shrink-0 text-xs text-muted-foreground">{dt(e.ts, true)}</div>
                <div className="flex-1 min-w-0"><div className="flex gap-2 items-center"><Badge variant="outline">{e.bu}</Badge><span className="text-sm font-medium">{e.titulo}</span></div>
                  {e.detalhe && <div className="text-xs text-muted-foreground mt-1">{e.detalhe}</div>}
                  {e.ator && <div className="text-xs text-primary mt-1">{e.ator}</div>}</div>
              </div>))}
            {!interacoes.length && <p className="text-sm text-muted-foreground">sem dado</p>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="documentos" className="mt-4">
          <Card><CardContent className="p-4 space-y-2">
            {x.documentos.map((doc) => (<div key={doc.id} className="flex justify-between border-b last:border-0 pb-2 text-sm"><span>{doc.nome ?? 'Documento'} <span className="text-xs text-muted-foreground">· {doc.tipo ?? 'consórcio'}</span></span><span className="text-xs text-muted-foreground">{dt(doc.criado)}</span></div>))}
            {!x.documentos.length && <p className="text-sm text-muted-foreground">sem dado — nenhum documento encontrado nas cartas de consórcio do cliente.</p>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="historico" className="mt-4 space-y-3">
          <div className="flex gap-2 flex-wrap">
            <Select value={fBu} onValueChange={setFBu}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="todas">Todas as áreas</SelectItem>{bus.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select>
            <Select value={fTipo} onValueChange={setFTipo}><SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="todos">Todos os eventos</SelectItem>{Object.entries(TIPOS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
            <span className="text-sm text-muted-foreground self-center">{filtrados.length} evento(s)</span>
          </div>
          {carregandoTl ? <Skeleton className="h-64" /> : (
            <Card><CardContent className="p-4 space-y-3">
              {filtrados.map((e, i) => (
                <div key={i} className="flex gap-3 border-b last:border-0 pb-3">
                  <div className="w-36 shrink-0 text-xs text-muted-foreground">{dt(e.ts, true)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-2 items-center flex-wrap"><Badge variant="outline">{e.bu}</Badge><span className="text-sm font-medium">{e.titulo}</span></div>
                    {e.detalhe && <div className="text-xs text-muted-foreground mt-1 break-words">{e.detalhe}</div>}
                    {e.ator && <div className="text-xs text-primary mt-1">{e.ator}</div>}
                  </div>
                  {e.deal_id && <Button asChild size="sm" variant="ghost"><Link to={`/crm/negocios?deal=${e.deal_id}`}>Abrir card</Link></Button>}
                </div>))}
              {!filtrados.length && <p className="text-sm text-muted-foreground">Nenhum evento.</p>}
            </CardContent></Card>)}
        </TabsContent>

        <TabsContent value="oportunidades" className="mt-4 space-y-3">
          <div className="flex justify-end"><Button size="sm" disabled={!x.pos_venda_deal_id} onClick={() => setEncaminhar(true)}>Criar oportunidade</Button></div>
          {x.renovacao?.elegivel && (
            <Card><CardHeader><CardTitle className="text-base">Renovação do acesso (A006)</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <div className="font-medium">{x.renovacao.situacao === 'inativo' ? 'Cadastro inativo' : x.renovacao.situacao === 'expirado' ? 'Cadastro expirado' : `Acesso vence em ${x.renovacao.dias_restantes ?? '—'} dias`}</div>
                  <div className="text-xs text-muted-foreground">Expiração: {dt(x.renovacao.expirada_em)}{x.renovacao.a006_em ? ` · última A006: ${dt(x.renovacao.a006_em)}` : ' · nunca comprou A006'}</div>
                </div>
                {perm?.pode_renovar ? <CriarRenovacaoButton dealId={x.pos_venda_deal_id} /> : <span className="text-xs text-muted-foreground">Somente leitura</span>}
              </CardContent></Card>)}
          {canceladas.length > 0 && (
            <Card><CardHeader><CardTitle className="text-base">Possível reativação de carta</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto"><table className="w-full text-sm">
                <thead className="text-muted-foreground text-left"><tr><th className="py-2">Grupo/cota</th><th>Bem</th><th>Valor</th><th>Cancelada em</th><th>Motivo</th><th /></tr></thead>
                <tbody>{canceladas.map((c) => (<tr key={c.id} className="border-t"><td className="py-2">{c.grupo ?? '—'}/{c.cota ?? '—'}</td><td>{TIPO_BEM[c.tipo_bem]}</td>
                  <td>{c.valor_credito != null ? brl(c.valor_credito) : 'sem dado'}</td><td>{c.cancelada_em ? dt(c.cancelada_em) : 'sem dado'}</td><td>{c.motivo_cancelamento ?? 'sem dado'}</td>
                  <td><Button size="sm" variant="outline" disabled={!x.pos_venda_deal_id} title={x.pos_venda_deal_id ? 'Encaminhar para Consórcio' : 'Cliente sem cartão no Pós-Venda'} onClick={() => setEncaminhar(true)}>Criar oportunidade</Button></td></tr>))}</tbody>
              </table></CardContent></Card>)}
          <Card><CardContent className="p-4 overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-muted-foreground text-left"><tr><th className="py-2">Pipeline</th><th>Etapa</th><th>Responsável</th><th>Criado</th><th /></tr></thead>
            <tbody>{x.negocios.filter((n) => !n.arquivado).map((n) => (<tr key={n.id} className="border-t"><td className="py-2">{n.pipeline ?? 'sem dado'}</td><td>{n.etapa ?? 'sem dado'}</td><td>{n.dono ?? 'sem dado'}</td><td>{dt(n.criado)}</td>
              <td><Button asChild size="sm" variant="ghost"><Link to={`/crm/negocios?deal=${n.id}`}>Abrir</Link></Button></td></tr>))}</tbody>
          </table>{!x.negocios.length && <p className="text-sm text-muted-foreground">Nenhum negócio.</p>}</CardContent></Card>
        </TabsContent>

        <TabsContent value="credito" className="mt-4"><CreditoTab d={d} x={x} /></TabsContent>
      </Tabs>
      {encaminhar && x.pos_venda_deal_id && <EncaminharBuDialog dealId={x.pos_venda_deal_id} clienteNome={d.contato.name} onClose={() => setEncaminhar(false)} />}
    </div>
  );
}
