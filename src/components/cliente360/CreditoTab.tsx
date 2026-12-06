import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { brl, dt, statusOS, FASES, type Extra360, type Dados360, type Titulo } from './tipos';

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
      {x.os.map((o) => (
        <Card key={o.id}><CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-base">{o.numero_os} · {o.tipo_credito ?? 'sem dado'}</CardTitle>
          <Badge variant="outline" className={corStatusOS(o.status)}>{statusOS(o.status)}</Badge>
        </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
              <div><div className="text-xs text-muted-foreground">Analista</div>{o.responsavel ?? 'sem dado'}</div>
              <div><div className="text-xs text-muted-foreground">Valor solicitado</div>{o.valor_solicitado != null ? brl(o.valor_solicitado) : 'sem dado'}</div>
              <div><div className="text-xs text-muted-foreground">Valor do imóvel</div>{o.valor_imovel != null ? brl(o.valor_imovel) : 'sem dado'}</div>
              <div><div className="text-xs text-muted-foreground">Prazo</div>{o.prazo_meses ? `${o.prazo_meses} meses` : 'sem dado'}</div>
              <div><div className="text-xs text-muted-foreground">Aberta em</div>{dt(o.criado_em)}</div>
            </div>
            <div className="space-y-2 border-l-2 border-primary/40 pl-4">
              {o.eventos.length === 0 && <p className="text-xs text-muted-foreground">Sem eventos recebidos.</p>}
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
          </CardContent></Card>))}

      <Card><CardHeader><CardTitle className="text-base">Pré-análises</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {x.preanalises.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma pré-análise.</p>}
          {x.preanalises.map((p) => {
            const vencida = p.expira_em && new Date(p.expira_em) < new Date();
            return (
              <div key={p.id} className="rounded-lg border p-3 grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                <div><div className="text-xs text-muted-foreground">Faixa</div><span className="text-lg font-semibold text-primary">{p.faixa ?? 'sem dado'}</span></div>
                <div><div className="text-xs text-muted-foreground">Valor aprovado</div>{p.valor_aprovado != null ? brl(p.valor_aprovado) : 'sem dado'}</div>
                <div><div className="text-xs text-muted-foreground">Score</div>{p.score ?? 'sem dado'}</div>
                <div><div className="text-xs text-muted-foreground">Taxa / prazo</div>{p.taxa_anual != null ? `${(p.taxa_anual * 100).toFixed(2)}% a.a.` : 'sem dado'} · {p.prazo_meses ?? '—'} m</div>
                <div><div className="text-xs text-muted-foreground">Feita em</div>{dt(p.criado_em)}{p.simulado ? ' (simulação)' : ''}</div>
                <div><div className="text-xs text-muted-foreground">Validade</div><span className={vencida ? 'text-destructive' : ''}>{dt(p.expira_em)}{vencida ? ' · vencida' : ''}</span></div>
                {p.restricao_ativa && <div className="col-span-full text-xs text-destructive">Restrição ativa no CPF</div>}
              </div>);
          })}
        </CardContent></Card>
    </div>
  );
}
