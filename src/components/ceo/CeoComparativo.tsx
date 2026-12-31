// Faixa "período atual x período anterior" das abas por unidade do Painel do CEO.
// Cada indicador tem a sua própria escala (duas barras lado a lado), para R$ e quantidades não se esmagarem.
// Lê ceo_bu_resumo duas vezes (atual e anterior) e ceo_bu_bases; não calcula nada além da variação.
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Pilula, type Patch } from "./CeoFiltros";
import { useCeoBuBases, useCeoBuResumo, type BuId, type ResumoBU } from "@/hooks/useCeoBu";
import { DIAS_SEMANA, METRICA_REUNIOES, brl, brlCurto, dataCurta, num, paramsDoPeriodo, rotuloTurno, type Periodo } from "@/lib/ceoPainel";
import { COMPARACOES, comparacao, ehTipoComp, mostraPercentual, variacao, type Faixa, type TipoComp } from "@/lib/ceoComparativo";

type Ind = {
  id: string; rotulo: string; base: string; valor: (r: ResumoBU) => number | null;
  metrica?: string; moeda?: boolean; inverso?: boolean; fixo?: boolean;
  /** Contado pela data da reunião: compara o período inteiro, inclusive dias futuros. */
  futuro?: boolean;
};
const REUNIOES: Ind = { id: METRICA_REUNIOES, rotulo: "Reuniões no período (data da reunião)", metrica: METRICA_REUNIOES, base: "agenda", futuro: true, valor: (r) => Number(r.cards?.[METRICA_REUNIOES]?.n ?? 0) };
const cv = (m: string, campo: "n" | "valor" | "distintos") => (r: ResumoBU) => Number(r.cards?.[m]?.[campo] ?? 0);
const foto = (r: ResumoBU) => r.extras?.adimplencia_fim_periodo as { clientes: number; clientes_inadimplentes: number } | null | undefined;

// Mesmos indicadores dos cards da Visão Geral de cada unidade.
const INDICADORES: Record<BuId, Ind[]> = {
  incorporador: [
    { id: "lead", rotulo: "Leads novos", metrica: "lead", base: "lead", valor: cv("lead", "n") },
    { id: "ads", rotulo: "Investimento em anúncios", base: "ads", moeda: true, fixo: true, valor: (r) => (r.extras?.ads ? Number(r.extras.ads.bruto ?? 0) : null) },
    { id: "contrato", rotulo: "Contratos líquidos", metrica: "contrato", base: "venda", valor: cv("contrato", "n") },
    { id: "produto", rotulo: "Produtos finais", metrica: "produto", base: "venda", moeda: true, valor: cv("produto", "valor") },
    REUNIOES,
  ],
  consorcio: [
    { id: "carta", rotulo: "Vendido em cartas", metrica: "carta", base: "carta", moeda: true, valor: cv("carta", "valor") },
    { id: "clientes", rotulo: "Clientes com carta", metrica: "carta", base: "carta", valor: cv("carta", "distintos") },
    { id: "venda", rotulo: "Propostas aceitas", metrica: "venda", base: "venda", moeda: true, valor: cv("venda", "valor") },
    { id: "encaminhamento", rotulo: "Encaminhamentos do Pós-Venda", metrica: "encaminhamento", base: "encaminhamento", valor: cv("encaminhamento", "n") },
    { id: "venda_encaminhada", rotulo: "Vendido pelos encaminhados", metrica: "venda_encaminhada", base: "encaminhamento", moeda: true, valor: cv("venda_encaminhada", "valor") },
    { id: "adimplentes", rotulo: "Clientes adimplentes", base: "adimplencia", fixo: true, valor: (r) => { const x = foto(r); return x ? Number(x.clientes) - Number(x.clientes_inadimplentes) : null; } },
    { id: "inadimplentes", rotulo: "Clientes inadimplentes", base: "adimplencia", fixo: true, inverso: true, valor: (r) => { const x = foto(r); return x ? Number(x.clientes_inadimplentes) : null; } },
    REUNIOES,
  ],
  pos_venda: [
    { id: "venda_inc", rotulo: "Vendas do Incorporador (compras pagas)", metrica: "venda_inc", base: "venda", valor: cv("venda_inc", "n") },
    { id: "fila_entrada", rotulo: "Cartões criados em Novos licenciados", metrica: "fila_entrada", base: "fila_entrada", valor: cv("fila_entrada", "n") },
    { id: "compra_renovacao", rotulo: "Compras de renovação", metrica: "compra_renovacao", base: "venda", valor: cv("compra_renovacao", "n") },
    // base = início da entrada automática no Pós-Venda: antes disso a renovação não era registrada
    { id: "fila_renovacao", rotulo: "Clientes que renovaram", metrica: "fila_renovacao", base: "fila_entrada", valor: cv("fila_renovacao", "distintos") },
    { id: "viabilidade_concluida", rotulo: "Viabilidade Concluída", metrica: "viabilidade_concluida", base: "viabilidade", valor: cv("viabilidade_concluida", "n") },
    { id: "encaminhado_credito", rotulo: "Encaminhados a Crédito", metrica: "encaminhado_credito", base: "encaminhamento", valor: cv("encaminhado_credito", "n") },
    { id: "enc_consorcio", rotulo: "Encaminhamentos ao Consórcio", metrica: "enc_consorcio", base: "enc_consorcio", valor: cv("enc_consorcio", "n") },
    { id: "enc_consorcio_clientes", rotulo: "Clientes encaminhados ao Consórcio", metrica: "enc_consorcio", base: "enc_consorcio", valor: cv("enc_consorcio", "distintos") },
    { id: "carta_encaminhada", rotulo: "Cartas fechadas de encaminhados", metrica: "carta_encaminhada", base: "enc_consorcio", valor: cv("carta_encaminhada", "n") },
    { id: "carta_encaminhada_valor", rotulo: "Valor em cartas de encaminhados", metrica: "carta_encaminhada", base: "enc_consorcio", moeda: true, valor: cv("carta_encaminhada", "valor") },
    REUNIOES,
  ],
  credito: [
    { id: "clientes", rotulo: "Clientes que entraram", metrica: "os_aberta", base: "os", valor: cv("os_aberta", "distintos") },
    { id: "os", rotulo: "OS abertas", metrica: "os_aberta", base: "os", valor: cv("os_aberta", "n") },
    { id: "credito", rotulo: "Crédito solicitado", metrica: "os_aberta", base: "os", moeda: true, valor: cv("os_aberta", "valor") },
    REUNIOES,
  ],
};

const rotuloFaixa = (f: Faixa) => (f.ini === f.fim ? dataCurta(f.ini) : `${dataCurta(f.ini)} a ${dataCurta(f.fim)}`) + ` (${f.dias} ${f.dias === 1 ? "dia" : "dias"})`;
const sinal = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");
// Período atual = o único destaque (lima); o anterior fica neutro.
const COR_ATUAL = corGrafico("lima", "hsl(var(--chart-1))");

export function CeoComparativo({ bu, periodo, hoje, turno, pessoa, pessoaNome, params, set, inicioSemana = 4 }: {
  inicioSemana?: number; bu: BuId; periodo: Periodo; hoje: string; turno: string | null; pessoa: string | null; pessoaNome: string | null;
  params: URLSearchParams; set: (p: Patch) => void;
}) {
  const ref = periodo.fim > hoje ? hoje : periodo.fim;
  const opcoes = COMPARACOES.filter((o) => o.id !== "intervalo" || periodo.tipo === "intervalo");
  const pedido = params.get("cmp");
  const padrao: TipoComp = periodo.tipo;
  const tipo: TipoComp = ehTipoComp(pedido) && opcoes.some((o) => o.id === pedido) ? pedido : padrao;
  const comp = comparacao(tipo, ref, { ini: periodo.ini, fim: periodo.fim }, inicioSemana);
  // Os indicadores do que já aconteceu param em hoje; as reuniões pela data da reunião comparam o período inteiro.
  const cortado = periodo.fimCheio > hoje;
  const compF = cortado ? comparacao(tipo, periodo.fimCheio, { ini: periodo.ini, fim: periodo.fimCheio }, inicioSemana) : comp;

  const at = useCeoBuResumo(bu, comp.atual.ini, comp.atual.fim, turno, pessoa);
  const an = useCeoBuResumo(bu, comp.anterior.ini, comp.anterior.fim, turno, pessoa);
  const atF = useCeoBuResumo(bu, compF.atual.ini, compF.atual.fim, turno, pessoa);
  const anF = useCeoBuResumo(bu, compF.anterior.ini, compF.anterior.fim, turno, pessoa);
  const bases = useCeoBuBases(bu);
  // Números do filtro anterior (isPlaceholderData) nunca aparecem sob as datas do novo período.
  const carregando = [at, an, atF, anF].some((q) => q.isLoading || !q.data || q.isPlaceholderData);
  const erro = at.error ?? an.error ?? atF.error ?? anF.error;
  const filtros = [turno && rotuloTurno(turno), pessoa && (pessoaNome ?? "pessoa selecionada")].filter(Boolean).join(" · ");
  const inds = INDICADORES[bu];

  const abrir = (i: Ind) => {
    if (!i.metrica) return;
    const c = i.futuro ? compF : comp;
    const p = tipo === "dia" ? paramsDoPeriodo("dia", { d: c.atual.ini }) : tipo === "semana" ? paramsDoPeriodo("semana", { s: c.atual.ini }) : paramsDoPeriodo("intervalo", { de: c.atual.ini, ate: c.atual.fim });
    set({ ...p, cmp: tipo, card: i.metrica, grupo: null, pg: null });
    setTimeout(() => document.getElementById("ceo-detalhe")?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
  };

  return (
    <section className="space-y-3" aria-label="Período atual x período anterior">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Período atual x anterior</h2>
          <p className="text-sm text-muted-foreground">
            Cada indicador tem a sua própria escala. Clique em um indicador para abrir o detalhe do período atual.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground mr-1">Comparar</span>
          {opcoes.map((o) => <Pilula key={o.id} ativo={tipo === o.id} title={o.ajuda} onClick={() => set({ cmp: o.id })}>{o.rotulo}</Pilula>)}
        </div>
      </div>
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_ATUAL }} />Atual: {rotuloFaixa(comp.atual)}{cortado ? " — até hoje" : ""}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground/40" />Anterior: {rotuloFaixa(comp.anterior)}</span>
            {tipo === "dia" && <span>Mesmo dia da semana anterior.</span>}
            {tipo === "semana" && <span>Semana de 7 dias corridos começando na {DIAS_SEMANA[inicioSemana].nome}; mesmos dias da semana anterior.</span>}
            {comp.desigual && <span className="text-amber-600 dark:text-amber-400">Os períodos têm números de dias diferentes por causa do calendário.</span>}
            {filtros && <span>Filtros: {filtros}</span>}
            {cortado && (
              <span className="basis-full">
                O filtro vai até {dataCurta(periodo.fimCheio)}: o que já aconteceu é comparado até hoje. Só "Reuniões no período (data da reunião)" usa o período inteiro:
                {" "}{rotuloFaixa(compF.atual)} x {rotuloFaixa(compF.anterior)}.
              </span>
            )}
          </div>
          {erro ? <p className="text-sm text-destructive">Não foi possível carregar a comparação: {(erro as any)?.message ?? "erro desconhecido"}</p>
            : carregando ? <Skeleton className="h-44" /> : (
              <TooltipProvider delayDuration={150}>
                <div className={cn("flex gap-3 overflow-x-auto pb-1 transition-opacity", (at.isFetching || an.isFetching || atF.isFetching || anF.isFetching) && "opacity-70")}>
                  {inds.map((i) => <Indicador key={i.id} i={i} atual={i.valor((i.futuro ? atF : at).data!)} anterior={i.valor((i.futuro ? anF : an).data!)}
                    base={bases.data ? bases.data[i.base] ?? null : undefined} comp={i.futuro ? compF : comp} comFiltro={!!filtros} onClick={i.metrica ? () => abrir(i) : undefined} />)}
                </div>
              </TooltipProvider>
            )}
        </CardContent>
      </Card>
    </section>
  );
}

function Indicador({ i, atual, anterior, base, comp, comFiltro, onClick }: {
  i: Ind; atual: number | null; anterior: number | null; base: string | null | undefined;
  comp: { atual: Faixa; anterior: Faixa }; comFiltro: boolean; onClick?: () => void;
}) {
  const v = variacao(atual, anterior, base, comp.anterior);
  const semBase = v.estado === "sem_base";
  const curto = (x: number | null) => (x == null ? "—" : i.moeda ? brlCurto(x) : num(x));
  const cheio = (x: number | null) => (x == null ? "sem dado" : i.moeda ? brl(x) : num(x));
  const max = Math.max(atual ?? 0, semBase ? 0 : anterior ?? 0, 0) || 1;
  const altura = (x: number | null) => (x == null || x <= 0 ? 0 : Math.max(4, Math.round((x / max) * 100)));
  const subiu = (v.abs ?? 0) > 0, caiu = (v.abs ?? 0) < 0;
  const bom = i.inverso ? caiu : subiu, ruim = i.inverso ? subiu : caiu;
  const cor = bom ? "text-emerald-700 dark:text-emerald-400" : ruim ? "text-red-600 dark:text-red-400" : "text-muted-foreground";
  const Seta = subiu ? ArrowUpRight : caiu ? ArrowDownRight : Minus;
  const dif = v.abs == null ? "" : `${sinal(v.abs)}${curto(Math.abs(v.abs))}`;
  // Percentual só quando a comparação é justa: base completa e período anterior que não seja minúsculo perto do atual.
  const comPct = mostraPercentual(v);
  const pctTxt = comPct && v.pct != null ? `${sinal(v.pct)}${num(Math.abs(v.pct), 1)}%` : "";

  const corpo = (
    <>
      <span className="block min-h-[2rem] text-xs font-medium leading-tight text-foreground">{i.rotulo}</span>
      <span className="mt-2 flex items-end justify-center gap-1">
        <Barra rotulo="Anterior" texto={semBase ? "—" : curto(anterior)} altura={semBase ? 0 : altura(anterior)} vazio={semBase} />
        <Barra rotulo="Atual" texto={curto(atual)} altura={altura(atual)} cor={COR_ATUAL} />
      </span>
      <span className="mt-2 block min-h-[2.25rem] text-xs leading-tight">
        {v.estado === "sem_dado" ? <span className="text-muted-foreground">Sem dado no período</span>
          : semBase ? <span className="inline-block rounded border border-dashed px-1.5 py-0.5 text-muted-foreground">Sem base de comparação</span>
          : (
            <span className={cn("font-semibold tabular-nums", cor)}>
              <Seta className="mr-0.5 inline h-3.5 w-3.5 align-text-bottom" />
              {!comPct ? dif || "Sem variação" : <>{pctTxt}<span className="font-normal"> · {dif || "0"}</span></>}
              {v.estado === "anterior_zero" && <span className="block font-normal text-muted-foreground">anterior zerado</span>}
              {v.parcial && <span className="block font-normal text-amber-600 dark:text-amber-400">base parcial: sem percentual</span>}
              {v.estado === "ok" && !v.parcial && !comPct && <span className="block font-normal text-muted-foreground">anterior muito baixo para percentual</span>}
            </span>
          )}
      </span>
    </>
  );
  const classe = "block w-60 shrink-0 grow basis-60 rounded-md border bg-background p-3 text-left";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {onClick
          ? <button type="button" aria-label={`Ver detalhe: ${i.rotulo}`} onClick={onClick} className={cn(classe, "transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary")}>{corpo}</button>
          : <div tabIndex={0} className={classe}>{corpo}</div>}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs space-y-1 text-xs">
        <p className="font-semibold">{i.rotulo}</p>
        <p>Atual ({dataCurta(comp.atual.ini)} a {dataCurta(comp.atual.fim)}): <strong>{cheio(atual)}</strong></p>
        <p>Anterior ({dataCurta(comp.anterior.ini)} a {dataCurta(comp.anterior.fim)}): <strong>{semBase ? "sem base de comparação" : cheio(anterior)}</strong></p>
        {v.abs != null && <p>Variação: {dif || "0"}{pctTxt ? ` (${pctTxt})` : ""}</p>}
        {(semBase || v.parcial) && <p>{base ? `Este dado só existe a partir de ${dataCurta(base)}${v.parcial ? ": o período anterior está incompleto e não é comparável em percentual" : ""}.` : "Este dado ainda não tem histórico."}</p>}
        {i.futuro && <p>Conta pelo dia da reunião, inclusive as já marcadas para os próximos dias.</p>}
        {i.fixo && comFiltro && <p>Não muda com turno ou pessoa.</p>}
        {!onClick && <p>Sem detalhe por pessoa.</p>}
      </TooltipContent>
    </Tooltip>
  );
}

function Barra({ rotulo, texto, altura, cor, vazio }: { rotulo: string; texto: string; altura: number; cor?: string; vazio?: boolean }) {
  return (
    <span className="flex w-[6.5rem] flex-col items-center gap-1">
      <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-foreground">{texto}</span>
      <span className={cn("relative block h-20 w-10 rounded-sm", vazio ? "border border-dashed border-muted-foreground/40" : "border-b border-border")}>
        {!vazio && <span className={cn("absolute inset-x-0 bottom-0 rounded-t-sm", !cor && "bg-muted-foreground/40")} style={{ height: `${altura}%`, background: cor }} />}
      </span>
      <span className="text-xs text-muted-foreground">{rotulo}</span>
    </span>
  );
}
import { corGrafico } from '@/lib/graficosMcf';
