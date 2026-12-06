import { useId, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { brl, dt, statusOS, FASES, type Extra360, type Dados360, type OS, type PreAnalise, type Titulo } from './tipos';

const ENTRADA = ['A001', 'A003', 'A009'];
export const compraEntrada = (titulos: Titulo[]) =>
  [...titulos].filter((t) => t.sale_date).sort((a, b) => a.sale_date!.localeCompare(b.sale_date!))
    .find((t) => ENTRADA.includes((t.product_code ?? '').toUpperCase())) ?? [...titulos].filter((t) => t.sale_date).sort((a, b) => a.sale_date!.localeCompare(b.sale_date!))[0];

export const corStatusOS = (s?: string | null) =>
  s === 'rejeitado' || s === 'desistencia' ? 'bg-destructive/15 text-destructive border-destructive/40'
  : s === 'revisao_solicitada' || s === 'documentos_pendentes' || s === 'ficha_pendente' ? 'bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)]'
  : 'bg-primary/15 text-primary border-primary/40';

function Etapa({ titulo, nome, data, extra }: { titulo: string; nome: string; data: string; extra?: string }) {
  return (
    <div className="min-w-[170px] rounded-lg border bg-card p-3 space-y-1">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{titulo}</div>
      <div className="font-medium">{nome}</div>
      <div className="text-xs text-primary">{data}</div>
      {extra && <div className="text-xs text-muted-foreground">{extra}</div>}
    </div>
  );
}

/** Bloco de detalhes sempre recolhido: só a linha de resumo aparece, os detalhes abrem no clique. */
function Recolhivel({ contagem, rotulo, resumo, detalhes }: {
  contagem: number;
  rotulo: (n: number) => string;
  resumo: ReactNode;
  detalhes: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <div className="space-y-3">
      {resumo}
      {contagem > 0 ? (
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls={id}
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
        >
          {aberto ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
          <span>{aberto ? 'Ocultar detalhes' : 'Clique para ver os detalhes'} <span className="text-muted-foreground">· {rotulo(contagem)}</span></span>
        </button>
      ) : (
        <p className="text-xs text-muted-foreground">Sem eventos recebidos.</p>
      )}
      {aberto && <div id={id}>{detalhes}</div>}
    </div>
  );
}

const eventosDe = (o: OS) => (
  <div className="space-y-2 border-l-2 border-primary/40 pl-4">
    {o.eventos.map((e, i) => (
      <div key={i} className="text-sm">
        <div className="text-xs text-muted-foreground">{dt(e.ts, true)}{e.autor ? ` · ${e.autor}` : ''}</div>
        {e.tipo === 'transferencia' ? (
          <div className="flex items-center gap-2 flex-wrap"><Badge variant="outline" className="border-[hsl(var(--warning)/0.5)] text-[hsl(var(--warning))]">Troca de responsável</Badge>
            {e.de ?? '—'} <ArrowRight className="h-3 w-3" /> {e.para ?? '—'}{e.motivo ? <span className="text-xs text-muted-foreground">· {e.motivo}</span> : null}</div>
        ) : (
          <div><span className="font-medium">{e.acao ? statusOS(e.acao).replace(/_/g, ' ') : 'Evento'}</span>{e.descricao ? <span className="text-muted-foreground"> — {e.descricao}</span> : null}</div>
        )}
      </div>))}
  </div>
);

const linhaResumo = (rotulo: string, valor: ReactNode) => (
  <div><div className="text-xs text-muted-foreground">{rotulo}</div>{valor}</div>
);

function OsCard({ o }: { o: OS }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
        <CardTitle className="text-base">{o.numero_os} · {o.tipo_credito ?? 'sem dado'}</CardTitle>
        <Badge variant="outline" className={corStatusOS(o.status)}>{statusOS(o.status)}</Badge>
      </CardHeader>
      <CardContent>
        <Recolhivel
          contagem={o.eventos.length}
          rotulo={(n) => `${n} ${n === 1 ? 'evento' : 'eventos'}`}
          resumo={
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
              {linhaResumo('Analista', o.responsavel ?? 'sem dado')}
              {linhaResumo('Valor solicitado', o.valor_solicitado != null ? brl(o.valor_solicitado) : 'sem dado')}
              {linhaResumo('Valor do imóvel', o.valor_imovel != null ? brl(o.valor_imovel) : 'sem dado')}
              {linhaResumo('Prazo', o.prazo_meses ? `${o.prazo_meses} meses` : 'sem dado')}
              {linhaResumo('Aberta em', dt(o.criado_em))}
            </div>
          }
          detalhes={eventosDe(o)}
        />
      </CardContent>
    </Card>
  );
}

function PreAnaliseItem({ p }: { p: PreAnalise }) {
  const vencida = p.expira_em && new Date(p.expira_em) < new Date();
  const motivos = p.motivos ?? [];
  const detalhes: [string, ReactNode][] = [
    ['Score', p.score ?? 'sem dado'],
    ['Taxa / prazo', p.taxa_anual != null ? `${(p.taxa_anual * 100).toFixed(2)}% a.a.` : 'sem dado'],
    ['Renda considerada', p.renda_considerada != null ? brl(p.renda_considerada) : 'sem dado'],
    ['Parcela máxima', p.parcela_max != null ? brl(p.parcela_max) : 'sem dado'],
    ['Feita em', `${dt(p.criado_em)}${p.simulado ? ' (simulação)' : ''}`],
  ];
  const comDado = detalhes.filter(([, v]) => v !== 'sem dado').length + (motivos.length ? 1 : 0);
  return (
    <div className="rounded-lg border p-3">
      <Recolhivel
        contagem={comDado}
        rotulo={(n) => `${n} ${n === 1 ? 'dado' : 'dados'}`}
        resumo={
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            <div><div className="text-xs text-muted-foreground">Faixa</div><span className="text-lg font-semibold text-primary">{p.faixa ?? 'sem dado'}</span></div>
            {linhaResumo('Valor aprovado', p.valor_aprovado != null ? brl(p.valor_aprovado) : 'sem dado')}
            {linhaResumo('Validade', <span className={vencida ? 'text-destructive' : ''}>{dt(p.expira_em)}{vencida ? ' · vencida' : ''}</span>)}
          </div>
        }
        detalhes={
          <div className="space-y-2 border-l-2 border-primary/40 pl-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {detalhes.map(([r, v]) => <div key={r}><div className="text-xs text-muted-foreground">{r}</div>{v}</div>)}
            </div>
            {motivos.length > 0 && (
              <div className="text-sm"><div className="text-xs text-muted-foreground">Motivos</div>
                <ul className="list-disc pl-4 text-muted-foreground">{motivos.map((m, i) => <li key={i}>{m}</li>)}</ul></div>
            )}
            {p.restricao_ativa && <div className="text-xs text-destructive">Restrição ativa no CPF</div>}
          </div>
        }
      />
    </div>
  );
}

export function CreditoTab({ d, x }: { d: Dados360; x: Extra360 }) {
  const os = x.os[0];
  const ent = compraEntrada(d.titulos);
  const fases = FASES.filter((f) => x.jornada?.historico?.[f.k]);
  return (
    <div className="space-y-4">
      <Card><CardHeader><CardTitle className="text-base">Rastreabilidade do cliente (de trás para frente)</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
            <Etapa titulo="Analista de crédito" nome={os?.responsavel ?? 'sem dado'} data={os ? `desde ${dt(os.atribuido_em ?? os.criado_em)}` : 'sem OS'} extra={os ? `${os.numero_os} · ${statusOS(os.status)}` : undefined} />
            <ArrowLeft className="h-5 w-5 self-center text-primary shrink-0" />
            <Etapa titulo="Gerente de contas" nome={d.pos_venda?.gerente ?? 'sem dado'} data={x.gerente_atribuido_em ? `desde ${dt(x.gerente_atribuido_em)}` : 'sem dado'} />
            <ArrowLeft className="h-5 w-5 self-center text-primary shrink-0" />
            <div className="min-w-[220px] rounded-lg border bg-card p-3 space-y-1">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Onboarding</div>
              {x.jornada ? (fases.length ? fases.map((f) => (
                <div key={f.k} className="text-xs flex justify-between gap-2"><span>{f.k.toUpperCase()} · {f.n}</span><span className="text-primary">{dt(x.jornada!.historico[f.k])}</span></div>
              )) : <div className="text-xs text-muted-foreground">sem dado</div>) : <div className="text-xs text-muted-foreground">{x.pos_venda_deal_id ? 'sem dado (sem acesso à jornada)' : 'sem dado (fora do Pós-Venda)'}</div>}
            </div>
            <ArrowLeft className="h-5 w-5 self-center text-primary shrink-0" />
            <Etapa titulo="Compra de entrada" nome={ent ? (ent.product_code ?? ent.product_name ?? 'sem dado') : 'sem dado'} data={ent ? dt(ent.sale_date) : 'sem dado'} extra={ent?.product_name ?? undefined} />
          </div>
        </CardContent></Card>

      {x.os.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma OS de crédito no HARVEY para este cliente.</p>}
      {x.os.map((o) => <OsCard key={o.id} o={o} />)}

      <Card><CardHeader><CardTitle className="text-base">Pré-análises</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {x.preanalises.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma pré-análise.</p>}
          {x.preanalises.map((p) => <PreAnaliseItem key={p.id} p={p} />)}
        </CardContent></Card>
    </div>
  );
}
