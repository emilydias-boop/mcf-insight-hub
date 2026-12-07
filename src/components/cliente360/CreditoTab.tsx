import { useId, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, ClipboardCheck, FileSearch, Waypoints } from 'lucide-react';
import { Bloco } from './ui360';
import { Badge } from '@/components/ui/badge';
import { brl, dt, statusOS, FASES, type Extra360, type Dados360, type OS, type PreAnalise, type Titulo, diasEntre } from './tipos';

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
    <div className="sm:min-w-[11.875rem] c360-item space-y-1">
      <div className="c360-sub">{titulo}</div>
      <div className="text-base font-semibold break-words">{nome}</div>
      <div className="text-xs c360-cor">{data}</div>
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
          className="inline-flex items-center gap-1.5 min-h-[2.75rem] lg:min-h-[2.5rem] text-left text-sm font-medium c360-cor hover:underline"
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
          <div className="flex items-center gap-2 flex-wrap break-words"><Badge variant="outline" className="border-[hsl(var(--warning)/0.5)] text-[hsl(var(--warning))]">Troca de responsável</Badge>
            {e.de ?? '—'} <ArrowRight className="h-3 w-3" /> {e.para ?? '—'}{e.motivo ? <span className="text-xs text-muted-foreground">· {e.motivo}</span> : null}</div>
        ) : (
          <div><span className="font-medium">{e.acao ? statusOS(e.acao).replace(/_/g, ' ') : 'Evento'}</span>{e.descricao ? <span className="text-muted-foreground"> — {e.descricao}</span> : null}</div>
        )}
      </div>))}
  </div>
);

const linhaResumo = (rotulo: string, valor: ReactNode) => (
  <div className="min-w-0"><div className="c360-rotulo mb-0.5">{rotulo}</div><span className="font-medium tabular-nums break-words">{valor}</span></div>
);

function OsCard({ o }: { o: OS }) {
  return (
    <Bloco tema="esmeralda" eyebrow="Mesa de crédito" titulo={<>{o.numero_os} · {o.tipo_credito ?? 'sem dado'}</>} icone={ClipboardCheck}
      pill={<Badge variant="outline" className={`rounded-full ${corStatusOS(o.status)}`}>{statusOS(o.status)}</Badge>}>
        <Recolhivel
          contagem={o.eventos.length}
          rotulo={(n) => `${n} ${n === 1 ? 'evento' : 'eventos'}`}
          resumo={
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
              {linhaResumo('Analista', o.responsavel ?? 'sem dado')}
              {linhaResumo('Trocas de responsável', String(o.eventos.filter((e) => e.tipo === 'transferencia').length))}
              {linhaResumo('Valor solicitado', o.valor_solicitado != null ? brl(o.valor_solicitado) : 'sem dado')}
              {linhaResumo('Valor do imóvel', o.valor_imovel != null ? brl(o.valor_imovel) : 'sem dado')}
              {linhaResumo('Prazo', o.prazo_meses ? `${o.prazo_meses} meses` : 'sem dado')}
              {linhaResumo('Aberta em', dt(o.criado_em))}
            </div>
          }
          detalhes={eventosDe(o)}
        />
    </Bloco>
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
    <div className="c360-item">
      {p.simulado && <Badge variant="outline" className="mb-2 rounded-full text-[0.6875rem]">simulação · não entra nas contagens</Badge>}
      <Recolhivel
        contagem={comDado}
        rotulo={(n) => `${n} ${n === 1 ? 'dado' : 'dados'}`}
        resumo={
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            <div><div className="c360-rotulo mb-0.5">Faixa</div><span className="c360-valor text-xl">{p.faixa ?? 'sem dado'}</span></div>
            {linhaResumo('Valor aprovado', p.valor_aprovado != null ? brl(p.valor_aprovado) : 'sem dado')}
            {linhaResumo('Validade', <span className={vencida ? 'text-destructive' : ''}>{dt(p.expira_em)}{vencida ? ' · vencida' : ''}</span>)}
          </div>
        }
        detalhes={
          <div className="space-y-2 border-l-2 border-primary/40 pl-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {detalhes.map(([r, v]) => <div key={r} className="min-w-0"><div className="c360-rotulo mb-0.5">{r}</div><span className="font-medium tabular-nums break-words">{v}</span></div>)}
            </div>
            {motivos.length > 0 && (
              <div className="text-sm"><div className="c360-rotulo mb-0.5">Motivos</div>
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
  const go = x.gerente_onboarding;
  const onb = go?.onboarding ?? (x.jornada ? { ...x.jornada, fonte: {} as Record<string, string>, perdido: false } : null);
  const ger = go?.gerente;
  const pc = go?.primeiro_contato;
  const diasPc = pc ? diasEntre(ent?.sale_date, pc.em) : null;
  const gerNome = ger ? (ger.nome ?? (ger.dono_nao_gerente ? `sem dado (cartão com ${ger.dono_nao_gerente.split(' ')[0]})` : 'sem dado')) : (d.pos_venda?.gerente ?? 'sem dado');
  const gerExtra = pc
    ? `1º contato em ${dt(pc.em)}${diasPc != null ? ` · ${diasPc} dia(s) após a compra` : ''}${pc.dias_desde_atribuicao != null ? ` · ${pc.dias_desde_atribuicao} após a atribuição` : ''}`
    : x.pos_venda_deal_id ? '1º contato: sem dado' : undefined;
  return (
    <div className="space-y-4">
      <Bloco tema="roxo" eyebrow="Relacionamento" titulo="Rastreabilidade do cliente (de trás para frente)" icone={Waypoints}>
          <div className="flex flex-col sm:flex-row items-stretch gap-2 sm:overflow-x-auto sm:pb-2">
            <Etapa titulo="Analista de crédito" nome={os?.responsavel ?? 'sem dado'} data={os ? `desde ${dt(os.atribuido_em ?? os.criado_em)}` : 'sem OS'} extra={os ? `${os.numero_os} · ${statusOS(os.status)}` : undefined} />
            <ArrowLeft className="h-5 w-5 self-center c360-cor shrink-0 rotate-90 sm:rotate-0" />
            <Etapa titulo="Gerente de contas" nome={gerNome} data={ger?.desde ? `desde ${dt(ger.desde)}` : 'desde: sem dado'} extra={gerExtra} />
            <ArrowLeft className="h-5 w-5 self-center c360-cor shrink-0 rotate-90 sm:rotate-0" />
            <div className="sm:min-w-[15rem] c360-item space-y-1.5">
              <div className="c360-sub">Onboarding</div>
              {onb ? (<>
                <div className="text-xs">Fase atual: <span className="text-primary font-medium">{onb.etapa_atual.toUpperCase()} · {FASES.find((f) => f.k === onb.etapa_atual)?.n}</span>{onb.perdido && <Badge variant="outline" className="ml-1 border-destructive/40 text-destructive">Perdido</Badge>}</div>
                {FASES.map((f) => (
                  <div key={f.k} className="text-xs flex justify-between gap-2"><span className={onb.historico[f.k] ? '' : 'text-muted-foreground'}>{f.k.toUpperCase()} · {f.n}</span>
                    <span className={onb.historico[f.k] ? 'text-primary' : 'text-muted-foreground'} title={onb.fonte[f.k] === 'harvey_os' ? 'Data da 1ª OS no HARVEY' : onb.fonte[f.k] === 'harvey_aporte' ? 'Data do 1º aporte na holding' : undefined}>
                      {onb.historico[f.k] ? dt(onb.historico[f.k]) + (onb.fonte[f.k]?.startsWith('harvey') ? ' (HARVEY)' : '') : 'sem data'}</span></div>
                ))}</>) : <div className="text-xs text-muted-foreground">{x.pos_venda_deal_id ? 'sem dado (sem acesso à jornada)' : 'sem dado (fora do Pós-Venda)'}</div>}
            </div>
            <ArrowLeft className="h-5 w-5 self-center c360-cor shrink-0 rotate-90 sm:rotate-0" />
            <Etapa titulo="Compra de entrada" nome={ent ? (ent.product_code ?? ent.product_name ?? 'sem dado') : 'sem dado'} data={ent ? dt(ent.sale_date) : 'sem dado'} extra={ent?.product_name ?? undefined} />
          </div>
          {ger && ger.historico.length > 0 && (
            <div className="mt-4 space-y-1.5">
              <div className="c360-sub">Trocas de gerente</div>
              {ger.historico.map((h, i) => (
                <div key={i} className="text-xs flex flex-wrap gap-x-2"><span className="text-primary">{dt(h.em, true)}</span>
                  <span>{h.de ?? 'sem gerente'} <ArrowRight className="inline h-3 w-3" /> {h.para ?? 'sem gerente'}</span>
                  <span className="text-muted-foreground">{h.por ? `por ${h.por}` : h.origem === 'backfill_entrada' ? 'na criação do cartão' : 'autor sem dado'}</span></div>
              ))}
            </div>
          )}
      </Bloco>

      {x.os.length > 0 && <p className="text-sm text-muted-foreground">{x.os.length} OS · {x.os.reduce((n, o) => n + o.eventos.filter((e) => e.tipo === 'transferencia').length, 0)} troca(s) de responsável no total (todas as OS)</p>}
      {x.os.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma OS de crédito no HARVEY para este cliente.</p>}
      {x.os.map((o) => <OsCard key={o.id} o={o} />)}

      <Bloco tema="esmeralda" eyebrow="Mesa de crédito" icone={FileSearch} corpo="space-y-3" titulo={<>Pré-análises ({x.preanalises.filter((p) => !p.simulado).length}{x.preanalises.some((p) => p.simulado) ? ` + ${x.preanalises.filter((p) => p.simulado).length} simulação(ões)` : ''})</>}>
          {x.preanalises.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma pré-análise.</p>}
          {x.preanalises.map((p) => <PreAnaliseItem key={p.id} p={p} />)}
      </Bloco>
    </div>
  );
}
