// Aba Lucro Operacional do Painel do CEO: comparação anual a partir da planilha A010 – Métricas
// (aba Resultado Mensal). Leitura só pela edge function ceo-lucro-operacional; contas em src/lib/ceoLucroOperacional.ts.
import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, RefreshCw, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CeoRecolhivel } from "./CeoRecolhivel";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAtualizarCeoLucro, useCeoLucro } from "@/hooks/useCeoLucro";
import { analisar, NOME_MES, rotuloMes, type AnaliseLucro, type Comparacao, type Janela } from "@/lib/ceoLucroOperacional";
import { brlCurto, dataHora, hojeSaoPaulo, num } from "@/lib/ceoPainel";

const COR_LUCRO = "hsl(var(--primary))";
const COR_ADS = corGrafico("ambar", "hsl(var(--mcf-ambar, 36 96% 58%))");
const COR_QUEDA = "hsl(var(--destructive))";
const VERDE = "text-emerald-600 dark:text-emerald-400";
const VERMELHO = "text-red-600 dark:text-red-400";

const brl2 = (v: number | null | undefined) =>
  v == null || !isFinite(v) ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctVar = (v: number | null | undefined, dec = 1) =>
  v == null || !isFinite(v) ? "sem base" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${num(Math.abs(v) * 100, dec)}%`;
const eixoCurto = (v: number) => (Math.abs(v) >= 1_000_000 ? `${num(v / 1_000_000, 1)} mi` : Math.abs(v) >= 1_000 ? `${num(v / 1_000)} mil` : num(v));

/** Variação colorida. `inverso` = aumento é ruim (custo). */
function Var({ v, inverso = false, rotulo }: { v: number | null; inverso?: boolean; rotulo?: string }) {
  if (v == null) return <span className="text-xs text-muted-foreground">sem base de comparação</span>;
  const bom = inverso ? v < 0 : v > 0;
  return (
    <span className={cn("text-xs font-medium tabular-nums", Math.abs(v) < 0.0005 ? "text-muted-foreground" : bom ? VERDE : VERMELHO)}>
      {v > 0 ? "▲" : v < 0 ? "▼" : "="} {pctVar(v)}{rotulo && <span className="font-normal text-muted-foreground"> {rotulo}</span>}
    </span>
  );
}

function Kpi({ titulo, valor, children }: { titulo: string; valor: ReactNode; children?: ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-1 pt-4 px-4">
        <CardDescription className="text-xs uppercase tracking-wide">{titulo}</CardDescription>
        <CardTitle className="text-2xl tabular-nums break-words">{valor}</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-1 text-xs text-muted-foreground leading-relaxed">{children}</CardContent>
    </Card>
  );
}

function Secao({ numero, titulo, pergunta, children }: { numero: string; titulo: string; pergunta: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold"><span className="text-primary tabular-nums">{numero}</span> · {titulo}</h2>
        <p className="text-sm text-muted-foreground">{pergunta}</p>
      </div>
      {children}
    </section>
  );
}

export function AbaLucro() {
  const { data, isLoading, error } = useCeoLucro();
  const atualizar = useAtualizarCeoLucro();
  const hoje = hojeSaoPaulo();
  const a = useMemo(() => (data?.linhas?.length ? analisar(data.linhas, hoje) : null), [data, hoje]);

  const botao = (
    <Button variant="outline" size="sm" disabled={atualizar.isPending}
      onClick={() => atualizar.mutate(undefined, {
        onSuccess: (d) => (d.aviso ? toast.warning("A planilha não respondeu; mantida a última leitura.") : toast.success("Lido da planilha agora.")),
        onError: (e) => toast.error((e as Error).message),
      })}>
      <RefreshCw className={cn("h-4 w-4 mr-2", atualizar.isPending && "animate-spin")} /> Atualizar da planilha
    </Button>
  );

  if (isLoading) {
    return (
      <div className="space-y-4 p-1">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (error) {
    return (
      <Card><CardContent className="p-6 text-sm space-y-3">
        <p>Não foi possível carregar o Lucro Operacional: {(error as Error)?.message ?? "erro desconhecido"}. O painel é só para admin.</p>
        {botao}
      </CardContent></Card>
    );
  }
  if (!data || !a) {
    return (
      <Card><CardContent className="p-6 text-sm space-y-3">
        <p>A planilha ainda não trouxe nenhum mês com "Data de Início" preenchida.</p>
        {botao}
      </CardContent></Card>
    );
  }

  const ate = a.ultimoDoAno ? NOME_MES[a.ultimoDoAno.m - 1] : null;
  return (
    <div className="space-y-8 pb-10">
      <header className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><TrendingUp className="h-6 w-6 shrink-0" /> Lucro Operacional — comparação anual</h1>
            <p className="text-sm text-muted-foreground">
              Fonte: planilha A010 – Métricas · Resultado Mensal · coluna Lucro Operacional · lido da planilha em {dataHora(data.lido_em)}
            </p>
          </div>
          {botao}
        </div>
        {data.aviso && (
          <p className="flex items-start gap-2 rounded-md border border-amber-500/50 p-3 text-sm">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-500" />
            <span>Mostrando a última leitura guardada, de {dataHora(data.lido_em)}. {data.aviso}</span>
          </p>
        )}
        <p className="text-sm">
          {ate
            ? <>No acumulado de jan até {ate}, {a.anoAtual} variou <strong>{pctVar(a.acumulado.variacao)}</strong> frente a {a.anoAnterior}; nos dois últimos meses fechados, <strong>{pctVar(a.doisUltimos.variacao)}</strong>.</>
            : <>{a.anoAtual} ainda não tem mês fechado na planilha; as comparações do ano aparecem quando o primeiro mês fechar.</>}
          {a.parcial && <span className="text-muted-foreground"> {rotuloMes(a.parcial)} é o mês corrente (parcial) e fica fora das comparações.</span>}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo={`Lucro acumulado ${a.rotuloAcumulado || "do ano"} de ${a.anoAtual}`} valor={brlCurto(a.acumulado.atual)}>
          <Var v={a.acumulado.variacao} rotulo={`vs mesmos meses de ${a.anoAnterior}`} />
          <div>{a.anoAnterior}: {brlCurto(a.acumulado.anterior)}</div>
        </Kpi>
        <Kpi titulo={`Dois últimos meses fechados${a.rotuloDois ? ` (${a.rotuloDois})` : ""}`} valor={brlCurto(a.doisUltimos.atual)}>
          <Var v={a.doisUltimos.variacao} rotulo="vs mesmos meses do ano anterior" />
          <div>Ano anterior: {brlCurto(a.doisUltimos.anterior)}</div>
        </Kpi>
        <Kpi titulo={`Melhor mês de ${a.anoAtual}`} valor={a.melhor ? <>{brlCurto(a.melhor.lucro_operacional)} <span className="text-sm font-normal text-muted-foreground">{rotuloMes(a.melhor)}</span></> : "—"}>
          <div>Pior mês: {a.pior ? <><span className="font-medium text-foreground tabular-nums">{brlCurto(a.pior.lucro_operacional)}</span> em {rotuloMes(a.pior)}</> : "—"}</div>
          <div>Só meses fechados.</div>
        </Kpi>
        <Kpi titulo={`Custo Ads médio por mês (${a.rotuloAcumulado || "ano"} de ${a.anoAtual})`} valor={brlCurto(a.medias.custo_ads.atual)}>
          <Var v={a.medias.custo_ads.variacao} inverso rotulo={`vs mesmo período de ${a.anoAnterior}`} />
          <div>{a.anoAnterior}: {brlCurto(a.medias.custo_ads.anterior)} por mês</div>
        </Kpi>
      </div>

      <Secao numero="01" titulo="Lucro Operacional mês a mês" pergunta="Como o lucro caminhou em toda a base da planilha?">
        <Card><CardContent className="px-2 py-4 sm:px-4"><GraficoLinha a={a} /></CardContent></Card>
      </Secao>

      <Secao numero="02" titulo="Ano contra ano" pergunta="Comparando os mesmos meses, cada ano ficou acima ou abaixo do anterior?">
        <div className="grid gap-3 lg:grid-cols-3">
          {a.janelas.map((j) => <BarrasJanela key={j.id} j={j} />)}
          {!a.janelas.length && <Card><CardContent className="p-4 text-sm text-muted-foreground">Ainda não há meses fechados suficientes para comparar.</CardContent></Card>}
        </div>
        <Card>
          <CardContent className="px-4 py-3">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 text-left font-medium">Ano</th><th className="py-2 pr-3 text-right font-medium">Meses na base</th>
                  <th className="py-2 pr-3 text-right font-medium">Lucro Operacional</th><th className="py-2 text-right font-medium">Média mensal</th>
                </tr></thead>
                <tbody>
                  {a.totaisPorAno.map((t) => (
                    <tr key={t.ano} className="border-b last:border-0">
                      <td className="py-2 pr-3 font-medium tabular-nums">{t.ano}{!t.completo && <span className="ml-1 text-xs font-normal text-muted-foreground">incompleto</span>}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{t.meses}{t.parciais > 0 && <span className="text-xs text-muted-foreground"> ({t.parciais} parcial)</span>}</td>
                      <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap">{brl2(t.total)}</td>
                      <td className="py-2 text-right tabular-nums whitespace-nowrap">{brl2(t.media)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="pt-2 text-xs text-muted-foreground">
              Anos incompletos não se comparam pelo total:{" "}
              {a.totaisPorAno.filter((t) => !t.completo).map((t) =>
                `${t.ano} ${t.primeiro && t.primeiro > 1 ? `começa em ${NOME_MES[t.primeiro - 1]}` : ""}${t.primeiro && t.primeiro > 1 && t.parciais ? " e " : ""}${t.parciais ? "inclui o mês corrente, ainda parcial" : ""}${!(t.primeiro && t.primeiro > 1) && !t.parciais ? `tem ${t.meses} meses` : ""}`.trim()).join("; ") || "todos os anos da base estão completos"}.
              {" "}Para comparar, use as janelas de mesmos meses acima.
            </p>
          </CardContent>
        </Card>
      </Secao>

      <Secao numero="03" titulo={`${a.anoAtual} vs ${a.anoAnterior} mês a mês`} pergunta="Em quais meses fechados o ano atual ganhou ou perdeu do anterior?">
        {a.mesAMes.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            <Card><CardContent className="px-2 py-4 sm:px-4"><GraficoVariacao a={a} /></CardContent></Card>
            <CeoRecolhivel titulo="Meses fechados" resumo={`${a.mesAMes.length} meses`} className="min-w-0">
            <Card><CardContent className="px-4 py-3">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3 text-left font-medium">Mês</th><th className="py-2 pr-3 text-right font-medium">{a.anoAnterior}</th>
                    <th className="py-2 pr-3 text-right font-medium">{a.anoAtual}</th><th className="py-2 text-right font-medium">Variação</th>
                  </tr></thead>
                  <tbody>
                    {a.mesAMes.map((l) => (
                      <tr key={l.m} className="border-b last:border-0">
                        <td className="py-1.5 pr-3 font-medium">{NOME_MES[l.m - 1]}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums whitespace-nowrap">{brl2(l.anterior)}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums whitespace-nowrap">{brl2(l.atual)}</td>
                        <td className={cn("py-1.5 text-right tabular-nums font-medium whitespace-nowrap", l.variacao == null ? "text-muted-foreground font-normal" : l.variacao >= 0 ? VERDE : VERMELHO)}>{pctVar(l.variacao)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent></Card>
            </CeoRecolhivel>
          </div>
        ) : <Card><CardContent className="p-4 text-sm text-muted-foreground">{a.anoAtual} ainda não tem mês fechado.</CardContent></Card>}
      </Secao>

      <Secao numero="04" titulo="O que pesou no lucro" pergunta="O lucro mexeu junto com o custo de anúncios e com o faturamento?">
        <Card><CardContent className="px-2 py-4 sm:px-4"><GraficoLucroAds a={a} /></CardContent></Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Mini titulo="Custo Ads" c={a.medias.custo_ads} a={a} inverso />
          <Mini titulo="Faturado Curso A010" c={a.medias.faturado_a010} a={a} />
          <Mini titulo="Faturamento Clint" c={a.medias.faturamento_clint} a={a} />
        </div>
      </Secao>

      <Definicoes />
    </div>
  );
}

function Mini({ titulo, c, a, inverso }: { titulo: string; c: Comparacao; a: AnaliseLucro; inverso?: boolean }) {
  return (
    <Card><CardContent className="px-4 py-3 space-y-1">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{titulo} · média por mês</p>
      <p className="text-xl font-semibold tabular-nums">{brlCurto(c.atual)}</p>
      <Var v={c.variacao} inverso={inverso} rotulo={`vs ${a.anoAnterior}`} />
      <p className="text-xs text-muted-foreground">{a.rotuloAcumulado || "ano"} de {a.anoAtual} · {a.anoAnterior}: {brlCurto(c.anterior)}</p>
    </CardContent></Card>
  );
}

function BarrasJanela({ j }: { j: Janela }) {
  const max = Math.max(...j.linhas.map((l) => Math.abs(l.total)), 1);
  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm">{j.titulo}</CardTitle>
        <CardDescription className="text-xs">Mesmos meses em cada ano: {j.rotulo}</CardDescription>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        {j.linhas.map((l, i) => (
          <div key={l.ano} className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
              <span className="font-medium tabular-nums">{l.ano}</span>
              <span className="tabular-nums">{brlCurto(l.total)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-muted overflow-hidden" title={brl2(l.total)}>
              <div className={cn("h-full rounded-full", l.total < 0 ? "bg-destructive" : i === 0 ? "bg-primary" : "bg-primary/45")} style={{ width: `${Math.max(2, (Math.abs(l.total) / max) * 100)}%` }} />
            </div>
            {l.variacao == null
              ? <span className="text-xs text-muted-foreground">sem ano anterior comparável</span>
              : <Var v={l.variacao} rotulo={`vs ${l.ano - 1}`} />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

type Ponto = { rot: string; mes: string; ano: number; m: number; lucro: number | null; fechado: number | null; tracejado: number | null; ads: number | null; parcial: boolean };
const pontos = (a: AnaliseLucro): Ponto[] => {
  const ultimo = a.ultimoFechado?.mes;
  return a.meses.map((x) => ({
    rot: rotuloMes(x), mes: x.mes, ano: x.ano, m: x.m, lucro: x.lucro_operacional, ads: x.custo_ads, parcial: x.parcial,
    fechado: x.parcial ? null : x.lucro_operacional,
    tracejado: x.parcial || x.mes === ultimo ? x.lucro_operacional : null,
  }));
};

function Dica({ active, payload, campos }: { active?: boolean; payload?: any[]; campos: { chave: keyof Ponto; nome: string; cor: string }[] }) {
  const p: Ponto | undefined = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{p.rot}{p.parcial && <span className="font-normal text-muted-foreground"> · mês parcial</span>}</p>
      {campos.map((c) => (
        <p key={String(c.chave)} className="tabular-nums"><span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: c.cor }} />{c.nome}: {brl2(p[c.chave] as number | null)}</p>
      ))}
    </div>
  );
}

/** Divisórias de ano: uma linha vertical em cada janeiro, com o ano escrito; o primeiro ano é rotulado no primeiro ponto. */
function divisorias(d: Ponto[]) {
  return d.filter((p, i) => i === 0 || p.m === 1 || p.ano !== d[i - 1].ano).map((p, i) => (
    <ReferenceLine key={p.mes} x={p.rot} stroke={i === 0 ? "transparent" : "hsl(var(--border))"} strokeDasharray="2 4"
      label={{ value: String(p.ano), position: "insideTopLeft", fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
  ));
}
const pontoVazado = (cor: string) => (props: any) => {
  const { cx, cy, payload, index } = props;
  if (cx == null || cy == null) return <g key={index} />;
  return payload?.parcial
    ? <circle key={index} cx={cx} cy={cy} r={4} fill="hsl(var(--card))" stroke={cor} strokeWidth={2} />
    : <circle key={index} cx={cx} cy={cy} r={2} fill={cor} />;
};

function GraficoLinha({ a }: { a: AnaliseLucro }) {
  const d = useMemo(() => pontos(a), [a]);
  const maior = a.maiorFechado?.mes, menor = a.menorFechado?.mes;
  const rotulo = (props: any) => {
    const p = d[props.index];
    if (!p || (p.mes !== maior && p.mes !== menor) || props.x == null) return <g key={props.index} />;
    const acima = p.mes === maior;
    return (
      <text key={props.index} x={props.x} y={props.y + (acima ? -8 : 16)} textAnchor="middle" fontSize={11} fontWeight={600} fill="hsl(var(--foreground))">
        {brlCurto(p.lucro)}
      </text>
    );
  };
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={d} margin={{ top: 24, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="rot" tick={{ fontSize: 11 }} tickFormatter={(v: string) => v.slice(0, 3)} minTickGap={12} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={eixoCurto} width={52} stroke="hsl(var(--muted-foreground))" />
          <Tooltip content={<Dica campos={[{ chave: "lucro", nome: "Lucro Operacional", cor: COR_LUCRO }]} />} />
          {divisorias(d)}
          <Line type="monotone" dataKey="fechado" stroke={COR_LUCRO} strokeWidth={2} dot={{ r: 2, fill: COR_LUCRO }} label={rotulo} isAnimationActive={false} />
          <Line type="monotone" dataKey="tracejado" stroke={COR_LUCRO} strokeWidth={2} strokeDasharray="5 4" isAnimationActive={false}
            dot={(p: any) => (p?.payload?.parcial ? pontoVazado(COR_LUCRO)(p) : <g key={p.index} />)} activeDot={false} />
        </LineChart>
      </ResponsiveContainer>
      {a.parcial && <p className="px-2 text-xs text-muted-foreground">Trecho tracejado e ponto vazado: {rotuloMes(a.parcial)}, mês corrente ainda parcial.</p>}
    </div>
  );
}

function GraficoVariacao({ a }: { a: AnaliseLucro }) {
  const d = a.mesAMes.filter((l) => l.variacao != null).map((l) => ({ rot: NOME_MES[l.m - 1], v: l.variacao! * 100, atual: l.atual, anterior: l.anterior }));
  if (!d.length) return <p className="p-4 text-sm text-muted-foreground">{a.anoAnterior} não tem os mesmos meses na planilha para comparar.</p>;
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={d} margin={{ top: 20, right: 8, bottom: 16, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="rot" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" interval={0} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${num(v)}%`} width={44} stroke="hsl(var(--muted-foreground))" />
          <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" />
          <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} content={({ active, payload }: any) => {
            const p = payload?.[0]?.payload;
            return active && p ? (
              <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md tabular-nums">
                <p className="font-medium">{p.rot}: {pctVar(p.v / 100)}</p>
                <p>{a.anoAtual}: {brl2(p.atual)}</p><p>{a.anoAnterior}: {brl2(p.anterior)}</p>
              </div>
            ) : null;
          }} />
          <Bar dataKey="v" isAnimationActive={false} radius={[3, 3, 0, 0]}>
            {d.map((p) => <Cell key={p.rot} fill={p.v >= 0 ? COR_LUCRO : COR_QUEDA} />)}
            <LabelList dataKey="v" position="top" fontSize={10} fill="hsl(var(--foreground))" formatter={(v: number) => pctVar(v / 100, 0)} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function GraficoLucroAds({ a }: { a: AnaliseLucro }) {
  const d = useMemo(() => pontos(a), [a]);
  return (
    <div className="w-full">
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-2 text-xs text-muted-foreground">
        <span><span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: COR_LUCRO }} />Lucro Operacional</span>
        <span><span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: COR_ADS }} />Custo Ads</span>
        {a.parcial && <span>Ponto vazado: mês parcial</span>}
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={d} margin={{ top: 20, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="rot" tick={{ fontSize: 11 }} tickFormatter={(v: string) => v.slice(0, 3)} minTickGap={12} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={eixoCurto} width={52} stroke="hsl(var(--muted-foreground))" />
            <Tooltip content={<Dica campos={[{ chave: "lucro", nome: "Lucro Operacional", cor: COR_LUCRO }, { chave: "ads", nome: "Custo Ads", cor: COR_ADS }]} />} />
            {divisorias(d)}
            <Line type="monotone" dataKey="lucro" stroke={COR_LUCRO} strokeWidth={2} dot={pontoVazado(COR_LUCRO)} connectNulls isAnimationActive={false} />
            <Line type="monotone" dataKey="ads" stroke={COR_ADS} strokeWidth={2} dot={pontoVazado(COR_ADS)} connectNulls isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Definicoes() {
  const [aberto, setAberto] = useState(false);
  return (
    <Collapsible open={aberto} onOpenChange={setAberto}>
      <Card className="border-dashed">
        <CollapsibleTrigger asChild>
          <button type="button" className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium">
            Definições <ChevronDown className={cn("h-4 w-4 transition-transform", aberto && "rotate-180")} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="px-4 pb-4 pt-0">
            <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
              <li><strong className="text-foreground">Lucro Operacional</strong> = Faturamento Total 50k − Custo Total 50k. O valor vem pronto da coluna "Lucro Operacional" da planilha; a tela não refaz a conta.</li>
              <li><strong className="text-foreground">Mês parcial</strong>: o mês corrente (a "Data Fim" da linha ainda não passou). Aparece nos gráficos com traço e ponto vazado e fica fora de todas as comparações e do melhor/pior mês.</li>
              <li><strong className="text-foreground">Último mês fechado</strong>: o último mês que não é parcial. As janelas "até o último mês fechado" andam sozinhas a cada virada de mês.</li>
              <li><strong className="text-foreground">Ano atual</strong>: o maior ano que a planilha traz; o ano anterior é o ano atual menos um.</li>
              <li><strong className="text-foreground">Mesmos meses</strong>: um ano só entra numa janela se tiver todos os meses dela fechados. Sem o ano anterior completo, a variação aparece como "sem base", nunca como zero.</li>
              <li><strong className="text-foreground">Custo Ads</strong>: coluna "Custo Ads (MAKE)". <strong className="text-foreground">Faturado Curso A010</strong> e <strong className="text-foreground">Faturamento Clint</strong>: colunas de mesmo nome. As médias por mês usam o acumulado de janeiro até o último mês fechado.</li>
              <li><strong className="text-foreground">De onde vem</strong>: planilha A010 – Métricas, aba Resultado Mensal, lida pelo nome das colunas da linha 1. Só entram as linhas com "Data de Início" preenchida; os blocos auxiliares abaixo da tabela são ignorados.</li>
              <li><strong className="text-foreground">Atualização</strong>: a leitura fica guardada e é refeita quando tem mais de 30 minutos ou pelo botão "Atualizar da planilha". Se a planilha não responder, a tela mostra a última leitura guardada com aviso.</li>
            </ul>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
import { corGrafico } from '@/lib/graficosMcf';
