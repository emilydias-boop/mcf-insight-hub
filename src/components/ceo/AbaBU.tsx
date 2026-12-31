// Aba de uma unidade no Painel do CEO: Visão Geral, Visão Operacional por turno e detalhe
// (card → ranking por pessoa → registros). Só exibe o que o banco devolve em ceo_bu_*.
import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Filter, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CeoFiltros, Paginacao, Pilula, useCeoUrl } from "./CeoFiltros";
import { BlocoAdimplencia, BlocoFilaPosVenda, BlocoFilaRenovacao, BlocoOsCredito, BlocoPvConsorcio } from "./CeoBlocos";
import { CeoComparativo } from "./CeoComparativo";
import { CeoRecolhivel } from "./CeoRecolhivel";
import {
  POR_PAGINA, useCeoBuRanking, useCeoBuRegistros, useCeoBuResumo, useCeoMetas, useSemanaInicio,
  type BuId, type ResumoBU,
} from "@/hooks/useCeoBu";
import { METRICA_REUNIOES, TURNOS, brl, brlCurto, dataCurta, dataHora, ehTurno, hojeSaoPaulo, num, pct, periodoDaUrl, rotuloTurno } from "@/lib/ceoPainel";

type Campo = "n" | "valor" | "distintos";
type Metas = Record<string, { valor: number }>;
type CardDef = {
  metrica: string; titulo: string; campo: Campo; moeda?: boolean; quem: string; ajuda?: string;
  sub?: (r: ResumoBU, metas: Metas) => ReactNode; grupos?: string; tambem?: { metrica: string; rotulo: string; quem?: string }[];
};
type BuDef = { id: BuId; geral: CardDef[]; operacional: { metrica: string; rotulo: string; quem: string; grupos?: string }[]; nota?: string };
// Duas contas diferentes, com nomes que não se confundem: pela data da reunião (inclui futuras) e pela data em que foi marcada.
const reunioes = (quem: string) => ({ metrica: METRICA_REUNIOES, rotulo: "Reuniões no período (pela data da reunião)", quem, grupos: "Situação" });
const ROTULO_AGENDAMENTOS = "Agendamentos feitos no período (data em que foi marcada)";

const c = (r: ResumoBU, m: string) => r.cards?.[m] ?? { n: 0, valor: 0, distintos: 0 };

const DEFS: Record<BuId, BuDef> = {
  incorporador: {
    id: "incorporador",
    geral: [
      { metrica: "lead", titulo: "Leads novos na pipeline", campo: "n", quem: "Responsável pelo negócio", grupos: "Pipeline",
        ajuda: "Negócios criados nas pipelines da unidade. Quem já tinha negócio na unidade e os replicados ficam à parte.",
        sub: (r) => `Já estavam na base: ${num(c(r, "lead_recompra").n)} · replicados: ${num(c(r, "lead_replicado").n)}`,
        tambem: [{ metrica: "lead_recompra", rotulo: "Já estavam na base" }, { metrica: "lead_replicado", rotulo: "Replicados" }] },
      { metrica: "contrato", titulo: "Contratos vendidos (sem os reembolsados)", campo: "n", quem: "Closer", grupos: "Perfil",
        ajuda: "Régua oficial de contratos pagos. O reembolso é abatido na data da venda original.",
        sub: (r, metas) => {
          const reemb = c(r, "contrato_reembolsado").n, meta = metas?.contratos_dia_util?.valor;
          const semR1 = `${num(c(r, "contrato_sem_r1").n)} sem R1`;
          return <>Bruto {num(c(r, "contrato").n + reemb)} · reembolsados {num(reemb)} · {semR1}
            {meta ? <span className="block">Referência: {num(meta * r.periodo.dias_uteis)} ({num(meta)} por dia útil × {num(r.periodo.dias_uteis)} dias úteis até hoje)</span> : null}</>;
        },
        tambem: [{ metrica: "contrato_reembolsado", rotulo: "Reembolsados" }, { metrica: "contrato_sem_r1", rotulo: "Sem R1", quem: "Origem" }] },
      { metrica: "produto", titulo: "Produtos finais vendidos", campo: "valor", moeda: true, quem: "Closer da reunião vinculada", grupos: "Produto",
        ajuda: "A001 a A009 (sem o A006), R001, R003, R005 e R009 (R013 fora). Renovação não é produto final: A006, produtos com \"Renovação\" no nome e Radar de Leilões + Renovação 2026 ficam fora daqui e aparecem só nos indicadores de renovação do Pós-Venda. Valor líquido da primeira parcela; reembolso abatido na data da venda.",
        sub: (r) => `${num(c(r, "produto").n)} vendas · reembolsadas ${num(c(r, "produto_reembolsado").n)} (${brlCurto(c(r, "produto_reembolsado").valor)}) · parcelas seguintes ${brlCurto(c(r, "produto_parcela").valor)}`,
        tambem: [{ metrica: "produto_reembolsado", rotulo: "Reembolsadas" }, { metrica: "produto_parcela", rotulo: "Parcelas seguintes" }] },
    ],
    operacional: [
      reunioes("Closer"),
      { metrica: "agendada", rotulo: ROTULO_AGENDAMENTOS, quem: "Quem agendou" },
      { metrica: "realizada", rotulo: "Reunião realizada", quem: "Closer" },
      { metrica: "no_show", rotulo: "No-show", quem: "Quem agendou" },
      { metrica: "reagendamento", rotulo: "Reagendamento", quem: "Quem reagendou" },
      { metrica: "contrato", rotulo: "Contrato vendido", quem: "Closer" },
    ],
  },
  consorcio: {
    id: "consorcio",
    geral: [
      { metrica: "carta", titulo: "Total vendido em cartas", campo: "valor", moeda: true, quem: "Vendedor", grupos: "Tipo",
        ajuda: "Cartas contratadas no período, sem canceladas e sem revertidas. A hora só existe quando a carta veio de uma proposta com aceite registrado.",
        sub: (r) => `${num(c(r, "carta").n)} cartas` },
      { metrica: "carta", titulo: "Clientes que compraram carta", campo: "distintos", quem: "Vendedor", sub: () => "Distintos por CPF ou CNPJ" },
      { metrica: "venda", titulo: "Consórcio vendido (propostas aceitas)", campo: "valor", moeda: true, quem: "Quem fechou", grupos: "Caminho",
        sub: (r) => `${num(c(r, "venda").n)} propostas aceitas` },
      { metrica: "encaminhamento", titulo: "Encaminhamentos Pós-Venda → Consórcio", campo: "n", quem: "GR que encaminhou",
        sub: (r) => `${num(c(r, "encaminhamento").distintos)} clientes` },
      { metrica: "venda_encaminhada", titulo: "Vendido pelos encaminhados", campo: "valor", moeda: true, quem: "GR que encaminhou",
        sub: (r) => `${num(c(r, "venda_encaminhada").n)} propostas aceitas de clientes encaminhados` },
    ],
    operacional: [
      reunioes("Closer"),
      { metrica: "agendada", rotulo: ROTULO_AGENDAMENTOS, quem: "Quem agendou" },
      { metrica: "agendada_pos_venda", rotulo: "Agendada vinda do Pós-Venda", quem: "GR que encaminhou" },
      { metrica: "realizada", rotulo: "Reunião realizada", quem: "Closer" },
      { metrica: "no_show", rotulo: "No-show", quem: "Quem agendou" },
      { metrica: "reagendamento", rotulo: "Reagendamento", quem: "Quem reagendou" },
      { metrica: "venda", rotulo: "Consórcio vendido", quem: "Quem fechou" },
    ],
  },
  pos_venda: {
    id: "pos_venda",
    geral: [
      { metrica: "venda_inc", titulo: "Vendas do Incorporador 50K (compras pagas)", campo: "n", quem: "—", grupos: "Entrada no Pós-Venda",
        ajuda: "Unidade: compras pagas (primeira parcela) só de produtos finais, pela data do pagamento. Renovação não entra neste total (veja Compras de renovação). Cada compra é classificada: criou cartão em Novos licenciados, já era cliente ou não entrou.",
        sub: (r) => (r.grupos?.venda_inc ?? []).map((g) => `${g.grupo}: ${num(g.n)}`).join(" · ") || "Sem vendas no período" },
      { metrica: "fila_entrada", titulo: "Cartões criados em Novos licenciados", campo: "n", quem: "Gerente do cartão", grupos: "Prazo de 120 h úteis",
        ajuda: "Unidade: cartões, pela data em que o cartão foi criado. É o mesmo número de \"Criou cartão em Novos licenciados\" do card de vendas, salvo venda paga em um período e registrada em outro. Prazo de 120 horas úteis (segunda a sexta) até o primeiro contato ou agendamento.",
        sub: (r) => {
          const x = c(r, "fila_entrada");
          return <>{(r.grupos?.fila_entrada ?? []).map((g) => `${g.grupo}: ${num(g.n)}`).join(" · ") || "Sem entradas no período"}
            {x.n ? <span className="block">Média: {num(x.valor / x.n, 1)} h úteis até o contato</span> : null}</>;
        } },
      { metrica: "compra_renovacao", titulo: "Compras de renovação", campo: "n", quem: "—", grupos: "Produto de renovação",
        ajuda: "Unidade: compras pagas (primeira parcela) de produtos de renovação, pela data do pagamento: A006, produtos com \"Renovação\" no nome e Radar de Leilões + Renovação 2026. Não é produto final e não soma em Vendas do Incorporador 50K. Um cliente com duas compras conta duas vezes aqui e uma vez em Clientes que renovaram.",
        sub: (r) => <>{(r.grupos?.compra_renovacao ?? []).map((g) => `${g.grupo}: ${num(g.n)}`).join(" · ") || "Sem compras de renovação no período"}
          {c(r, "compra_renovacao").n ? <span className="block">Valor líquido: {brlCurto(c(r, "compra_renovacao").valor)}</span> : null}</> },
      { metrica: "fila_renovacao", titulo: "Clientes que renovaram", campo: "distintos", quem: "Gerente do cliente", grupos: "Situação do cliente",
        ajuda: "Unidade: clientes distintos com compra de renovação (A006) registrada no período. Cada cliente conta uma vez, mesmo quando a mesma compra chega em dois registros. As compras estão no card Compras de renovação; quem está na etapa agora está na Fila de Renovações. Fora do prazo de 120 horas úteis.",
        sub: (r) => {
          const x = c(r, "fila_renovacao");
          return <>{(r.grupos?.fila_renovacao ?? []).map((g) => `${g.grupo}: ${num(g.n)}`).join(" · ") || "Sem renovações no período"}
            {x.n ? <span className="block">{num(x.n)} renovação(ões), contando cada cliente uma vez por dia · média de {num(x.valor / x.n, 1)} h úteis até o contato (ou até agora)</span> : null}</>;
        } },
      { metrica: "viabilidade_concluida", titulo: "Viabilidade Concluída", campo: "n", quem: "Quem moveu", grupos: "Encaminhamento",
        sub: (r) => `${num(c(r, "encaminhado_credito").n)} encaminhamento(s) a Crédito pelo botão Encaminhar`,
        tambem: [{ metrica: "encaminhado_credito", rotulo: "Encaminhados a Crédito", quem: "Quem encaminhou" }] },
      { metrica: "enc_consorcio", titulo: "Encaminhamentos para o Consórcio", campo: "n", quem: "GR que encaminhou", grupos: "Situação do cliente",
        ajuda: "Encaminhamentos registrados pelo botão Encaminhar para o Consórcio. A situação é a do negócio criado no Consórcio, hoje.",
        sub: (r) => `${num(c(r, "enc_consorcio").distintos)} clientes encaminhados` },
      { metrica: "carta_encaminhada", titulo: "Cartas fechadas a partir de encaminhamento", campo: "valor", moeda: true, quem: "GR que encaminhou", grupos: "Tipo",
        ajuda: "Cartas das propostas aceitas no período, no negócio que o encaminhamento criou no Consórcio, com aceite depois do encaminhamento.",
        sub: (r) => `${num(c(r, "carta_encaminhada").n)} cartas em ${num(c(r, "carta_encaminhada").distintos)} propostas aceitas`,
        tambem: [{ metrica: "carta_sem_vinculo", rotulo: "Sem vínculo (aceite antes do encaminhamento)", quem: "—" }] },
    ],
    operacional: [
      reunioes("Gerente"),
      { metrica: "agendada", rotulo: ROTULO_AGENDAMENTOS, quem: "Quem agendou" },
      { metrica: "realizada", rotulo: "Reunião realizada", quem: "Gerente" },
      { metrica: "no_show", rotulo: "No-show", quem: "Gerente" },
      { metrica: "reagendamento", rotulo: "Reagendamento", quem: "Quem reagendou" },
      { metrica: "viabilidade_concluida", rotulo: "Viabilidade concluída", quem: "Quem moveu" },
    ],
  },
  credito: {
    id: "credito",
    geral: [
      { metrica: "os_aberta", titulo: "Clientes que entraram na pipeline", campo: "distintos", quem: "Analista",
        ajuda: "Entrada = ordem de serviço aberta no HARVEY no período.", sub: (r) => `${num(c(r, "os_aberta").n)} OS abertas` },
      { metrica: "os_aberta", titulo: "Crédito solicitado", campo: "valor", moeda: true, quem: "Analista", grupos: "Status da OS",
        sub: (r) => `Em ${num(c(r, "os_aberta").n)} OS abertas no período` },
    ],
    operacional: [
      reunioes("Closer"),
      { metrica: "agendada", rotulo: ROTULO_AGENDAMENTOS, quem: "Quem agendou" },
      { metrica: "realizada", rotulo: "Reunião realizada", quem: "Closer" },
      { metrica: "no_show", rotulo: "No-show", quem: "Quem agendou" },
      { metrica: "reagendamento", rotulo: "Reagendamento", quem: "Quem reagendou" },
    ],
    nota: "A agenda desta unidade quase não é usada: os números da operação refletem só as reuniões registradas nela.",
  },
};

function metaDaMetrica(def: BuDef, metrica: string) {
  for (const k of def.geral) {
    if (k.metrica === metrica) return { titulo: k.titulo, quem: k.quem, grupos: k.grupos };
    const t = k.tambem?.find((x) => x.metrica === metrica);
    if (t) return { titulo: `${k.titulo}: ${t.rotulo.toLowerCase()}`, quem: t.quem ?? k.quem, grupos: k.grupos };
  }
  const o = def.operacional.find((x) => x.metrica === metrica);
  return o ? { titulo: o.rotulo, quem: o.quem, grupos: o.grupos } : null;
}

// O dia de início da semana vem do banco: até ele chegar, nada é consultado, para a tela não abrir uma semana errada.
export function AbaBU({ bu }: { bu: BuId }) {
  const semana = useSemanaInicio();
  if (semana.carregando) return <Skeleton className="h-64" />;
  return <AbaBUCorpo bu={bu} semana={semana} />;
}

function AbaBUCorpo({ bu, semana }: { bu: BuId; semana: ReturnType<typeof useSemanaInicio> }) {
  const def = DEFS[bu];
  const { params, set } = useCeoUrl();
  const hoje = hojeSaoPaulo();
  const periodo = periodoDaUrl(params, hoje, "mes", semana.inicio);
  const turno = ehTurno(params.get("turno")) ? params.get("turno") : null;
  const pessoa = params.get("pessoa");
  const pessoaNome = params.get("pn");
  const cardSel = params.get("card");
  const sel = cardSel ? metaDaMetrica(def, cardSel) : null;
  const metrica = sel ? cardSel : null;
  const grupo = params.get("grupo");
  const pagina = Math.max(1, Number(params.get("pg")) || 1);

  // isPlaceholderData = ainda são os números do filtro anterior: não são exibidos sob o rótulo do novo período.
  const { data: r, isLoading, error, isFetching, isPlaceholderData: trocando } = useCeoBuResumo(bu, periodo.ini, periodo.fim, turno, pessoa);
  const { data: metas } = useCeoMetas();
  // Reuniões pela data da reunião olham o período inteiro, inclusive os dias que ainda vão chegar.
  const futuro = periodo.fimCheio > hoje;
  const reun = useCeoBuResumo(bu, periodo.ini, periodo.fimCheio, turno, pessoa);
  const limparPessoa = () => set({ pessoa: null, pn: null, pg: null });
  const abrir = (m: string, patch: Record<string, string | null> = {}) => set({ card: m, grupo: null, pg: null, ...patch });

  return (
    <div className="space-y-5">
      <CeoFiltros periodo={periodo} hoje={hoje} set={set} turno={turno}>
        {pessoa && (
          <button type="button" onClick={limparPessoa}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary">
            Pessoa: {pessoaNome ?? "selecionada"} <X className="h-3 w-3" />
          </button>
        )}
      </CeoFiltros>

      {pessoa && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <Filter className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
          <span className="min-w-0 flex-1 break-words">
            Mostrando só os dados de <strong>{pessoaNome ?? "uma pessoa selecionada"}</strong>. Os números desta aba não são o total da unidade.
          </span>
          <Button type="button" size="sm" variant="outline" onClick={limparPessoa}>Limpar filtro</Button>
        </div>
      )}
      {futuro && (
        <p className="rounded-lg border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          O período escolhido vai até {dataCurta(periodo.fimCheio)}, depois de hoje. Os indicadores do que já aconteceu contam até hoje ({dataCurta(hoje)});
          só "Reuniões no período (pela data da reunião)" considera o período inteiro, com as reuniões já marcadas para os próximos dias.
        </p>
      )}

      {error ? (
        <Card><CardContent className="p-6 text-sm">Não foi possível carregar esta unidade: {(error as any)?.message ?? "erro desconhecido"}. O painel é só para admin.</CardContent></Card>
      ) : isLoading || !r || trocando ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : (
        <div className={cn("space-y-6 transition-opacity", isFetching && "opacity-70")}>
          <section className="space-y-3">
            <Titulo titulo="Visão Geral" sub="Clique em um card para ver quem fez e os registros." />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {def.geral.map((k) => {
                const v = c(r, k.metrica)[k.campo];
                return (
                  <CardMetrica key={k.metrica + k.campo} titulo={k.titulo} ajuda={k.ajuda} ativo={metrica === k.metrica}
                    valor={k.moeda ? brlCurto(v) : num(v)} onClick={() => abrir(k.metrica)} sub={k.sub?.(r, metas ?? {})}>
                    {k.tambem && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {k.tambem.map((t) => (
                          <Pilula key={t.metrica} ativo={metrica === t.metrica} onClick={() => abrir(t.metrica)}>{t.rotulo}: {num(c(r, t.metrica).n)}</Pilula>
                        ))}
                      </div>
                    )}
                  </CardMetrica>
                );
              })}
              {bu === "incorporador" && <CardAds r={r} metas={metas ?? {}} />}
              {bu === "consorcio" && <BlocoAdimplencia r={r} />}
            </div>
          </section>

          <CeoComparativo bu={bu} periodo={periodo} hoje={hoje} turno={turno} pessoa={pessoa} pessoaNome={pessoaNome} params={params} set={set} inicioSemana={semana.inicio} />

          {bu === "pos_venda" && <BlocoPvConsorcio ini={periodo.ini} fim={periodo.fim} turno={turno} pessoa={pessoa} set={set} />}
          {bu === "pos_venda" && <BlocoFilaPosVenda backlog={r.extras?.backlog} semCartao={r.extras?.falhas_sem_cartao ?? r.extras?.falhas_entrada} repetidos={r.extras?.falhas_registro_repetido} />}
          {bu === "pos_venda" && <BlocoFilaRenovacao />}
          {bu === "credito" && <BlocoOsCredito extras={r.extras} />}

          <section className="space-y-3">
            <Titulo titulo="Visão Operacional por turno" sub="Clique em um número para filtrar o turno e abrir o detalhe. Reuniões no período contam pelo dia e horário da reunião; agendamentos feitos, pelo dia em que foram marcados." />
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-2 text-left font-medium">Indicador</th>
                      {TURNOS.map((t) => <th key={t.id} className={cn("px-3 py-2 text-right font-medium", turno === t.id && "text-primary")} title={t.horas}>{t.rotulo}</th>)}
                      <th className="px-3 py-2 text-right font-medium">Sem horário</th>
                      <th className="px-4 py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {def.operacional.map((o) => {
                      const ehReun = o.metrica === METRICA_REUNIOES;
                      const fonte = ehReun ? (reun.isPlaceholderData ? undefined : reun.data) : r;
                      const t = fonte?.turnos?.[o.metrica] ?? {};
                      const total = Object.values(t).reduce((s, x) => s + Number(x), 0);
                      const situacoes = ehReun ? fonte?.grupos?.[o.metrica] ?? [] : [];
                      if (ehReun && !fonte) return <tr key={o.metrica} className="border-b"><td colSpan={TURNOS.length + 3} className="px-4 py-2.5"><Skeleton className="h-8" /></td></tr>;
                      return (
                        <tr key={o.metrica} className={cn("border-b last:border-0", metrica === o.metrica && "bg-primary/5")}>
                          <td className="px-4 py-2.5 font-medium">{o.rotulo}
                            <span className="block text-xs font-normal text-muted-foreground">
                              {o.quem}{ehReun ? ` · ${dataCurta(periodo.ini)} a ${dataCurta(periodo.fimCheio)}${futuro ? ", inclui reuniões futuras" : ""}` : futuro ? " · até hoje" : ""}
                            </span>
                            {situacoes.length > 0 && (
                              <span className="mt-1.5 flex flex-wrap gap-1.5">
                                {situacoes.map((g) => (
                                  <Pilula key={g.grupo} ativo={metrica === o.metrica && grupo === g.grupo} onClick={() => abrir(o.metrica, { turno: null, grupo: g.grupo })}>{g.grupo}: {num(g.n)}</Pilula>
                                ))}
                              </span>
                            )}
                          </td>
                          {TURNOS.map((tu) => (
                            <td key={tu.id} className="px-3 py-2.5 text-right tabular-nums">
                              <button type="button" className="rounded px-1.5 hover:bg-muted hover:text-primary" onClick={() => abrir(o.metrica, { turno: tu.id })}>{num(t[tu.id] ?? 0)}</button>
                            </td>
                          ))}
                          <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{t.sem_horario ? num(t.sem_horario) : "—"}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                            <button type="button" className="rounded px-1.5 hover:bg-muted hover:text-primary" onClick={() => abrir(o.metrica, { turno: null })}>{num(total)}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
            <RodapeOperacional bu={bu} r={r} metas={metas ?? {}} nota={def.nota} />
          </section>

          {metrica && sel && (
            <Detalhe bu={bu} ini={periodo.ini} fim={metrica === METRICA_REUNIOES ? periodo.fimCheio : periodo.fim} metrica={metrica} titulo={sel.titulo} quem={sel.quem} rotuloGrupos={sel.grupos}
              turno={turno} pessoa={pessoa} pessoaNome={pessoaNome} grupo={grupo} grupos={(metrica === METRICA_REUNIOES ? reun.data : r)?.grupos?.[metrica] ?? []} pagina={pagina} set={set} />
          )}
        </div>
      )}
    </div>
  );
}

function Titulo({ titulo, sub }: { titulo: string; sub?: string }) {
  return <div><h2 className="text-lg font-semibold">{titulo}</h2>{sub && <p className="text-sm text-muted-foreground">{sub}</p>}</div>;
}

export function CardMetrica({ titulo, valor, sub, ajuda, ativo, onClick, children }: {
  titulo: string; valor: string; sub?: ReactNode; ajuda?: string; ativo?: boolean; onClick?: () => void; children?: ReactNode;
}) {
  return (
    <Card className={cn("transition-shadow", ativo && "ring-2 ring-primary")}>
      <CardHeader className="pb-1 pt-4 px-4">
        <CardDescription className="text-xs uppercase tracking-wide" title={ajuda}>{titulo}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">
          {onClick ? <button type="button" aria-label={`Ver detalhe: ${titulo}`} className="text-left hover:text-primary" onClick={onClick}>{valor}</button> : valor}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-1">
        {sub && <div className="text-xs text-muted-foreground leading-relaxed">{sub}</div>}
        {ajuda && <p className="text-xs text-muted-foreground/80 leading-relaxed">{ajuda}</p>}
        {children}
      </CardContent>
    </Card>
  );
}

function CardAds({ r, metas }: { r: ResumoBU; metas: Metas }) {
  const ads = r.extras?.ads;
  const leads = c(r, "lead").n;
  const teto = metas?.midia_teto_semana?.valor;
  return (
    <CardMetrica titulo="Investimento em anúncios (Meta)" valor={brlCurto(ads?.bruto)}
      ajuda="Gasto bruto da Meta no período, sem turno. Google Ads não é sincronizado."
      sub={<>
        Por lead novo: {leads ? brl((ads?.bruto ?? 0) / leads) : "—"} · com o fator {num(ads?.fator, 3)}: {brlCurto((ads?.bruto ?? 0) * (ads?.fator ?? 1))}
        {teto ? <span className="block">Referência: teto de {brlCurto(teto)} por semana = {brlCurto((teto * r.periodo.dias) / 7)} no período</span> : null}
        {ads?.ultimo_dia ? <span className="block">Dados da Meta até {String(ads.ultimo_dia).split("-").reverse().join("/")}</span> : null}
      </>} />
  );
}

function RodapeOperacional({ bu, r, metas, nota }: { bu: BuId; r: ResumoBU; metas: Metas; nota?: string }) {
  const real = c(r, "realizada").n, ns = c(r, "no_show").n;
  const partes: string[] = [];
  if (real + ns > 0) partes.push(`No-show: ${pct(ns, real + ns)} das reuniões com desfecho`);
  if (bu === "incorporador" && real > 0) {
    const bruto = c(r, "contrato").n + c(r, "contrato_reembolsado").n;
    const meta = metas?.conv_r1_contrato_min?.valor;
    partes.push(`Realizada → contrato: ${pct(bruto, real)}${meta ? ` (referência ${num(meta)}%)` : ""}`);
  }
  if (bu === "consorcio" && real > 0) partes.push(`Realizada → proposta aceita: ${pct(c(r, "venda").n, real)}`);
  if (!partes.length && !nota) return null;
  return <p className="text-xs text-muted-foreground">{[...partes, nota].filter(Boolean).join(" · ")}</p>;
}

function Detalhe(p: {
  bu: BuId; ini: string; fim: string; metrica: string; titulo: string; quem: string; rotuloGrupos?: string; turno: string | null;
  pessoa: string | null; pessoaNome: string | null; grupo: string | null; grupos: { grupo: string; n: number; valor: number }[];
  pagina: number; set: (x: Record<string, string | null>) => void;
}) {
  const rk = useCeoBuRanking(p.bu, p.ini, p.fim, p.metrica, p.turno);
  const reg = useCeoBuRegistros(p.bu, p.ini, p.fim, p.metrica, p.turno, p.pessoa, p.grupo, p.pagina);
  const linhas = rk.data ?? [];
  const max = Math.max(1, ...linhas.map((l) => Number(l.n)));
  const temValor = linhas.some((l) => Number(l.valor) > 0);
  const total = Number(reg.data?.[0]?.total ?? 0);
  const filtros = [p.turno && rotuloTurno(p.turno), p.pessoa && (p.pessoaNome ?? "pessoa"), p.grupo].filter(Boolean).join(" · ");

  return (
    <section className="space-y-3" id="ceo-detalhe">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Titulo titulo={`Detalhe: ${p.titulo}`} sub={filtros ? `Filtros: ${filtros}` : "Sem filtro de turno ou pessoa."} />
        <Button variant="ghost" size="sm" onClick={() => p.set({ card: null, grupo: null, pg: null })}>Fechar detalhe <X className="h-3.5 w-3.5 ml-1" /></Button>
      </div>
      {p.grupos.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground mr-1">{p.rotuloGrupos ?? "Grupo"}</span>
          <Pilula ativo={!p.grupo} onClick={() => p.set({ grupo: null, pg: null })}>Todos</Pilula>
          {p.grupos.map((g) => (
            <Pilula key={g.grupo} ativo={p.grupo === g.grupo} onClick={() => p.set({ grupo: p.grupo === g.grupo ? null : g.grupo, pg: null })}>
              {g.grupo}: {num(g.n)}{Number(g.valor) > 0 ? ` · ${brlCurto(g.valor)}` : ""}
            </Pilula>
          ))}
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <CeoRecolhivel
          className="min-w-0"
          titulo={`Ranking · ${p.quem}`}
          resumo={rk.isLoading ? "Carregando resumo…" : `${linhas.length} pessoa(s)${linhas.length > 30 ? " · 30 primeiras ao abrir" : ""}`}
          descricao="Clique em uma pessoa para filtrar todos os cards por ela."
        >
          <Card>
            <CardContent className="space-y-1.5">
              {rk.isLoading ? <Skeleton className="h-40" /> : rk.error ? <p className="text-sm text-destructive">{(rk.error as any)?.message}</p>
                : !linhas.length ? <p className="text-sm text-muted-foreground">Nenhum registro neste filtro.</p>
                : linhas.slice(0, 30).map((l, i) => {
                  const ativo = p.pessoa === l.pessoa_id;
                  return (
                    <button key={l.pessoa_id} type="button" aria-label={`Filtrar pessoa: ${l.pessoa}`} onClick={() => p.set(ativo ? { pessoa: null, pn: null, pg: null } : { pessoa: l.pessoa_id, pn: l.pessoa, pg: null })}
                      className={cn("w-full rounded-md border px-3 py-2 text-left transition-colors hover:border-primary", ativo ? "border-primary bg-primary/5" : "border-transparent bg-muted/40")}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 break-words"><span className="text-muted-foreground tabular-nums mr-2">{i + 1}.</span>{l.pessoa}</span>
                        <span className="shrink-0 font-semibold tabular-nums">{num(l.n)}{temValor ? <span className="ml-2 font-normal text-muted-foreground">{brlCurto(l.valor)}</span> : null}</span>
                      </div>
                      <div className="mt-1 h-1 rounded bg-muted"><div className="h-1 rounded bg-primary" style={{ width: `${(Number(l.n) / max) * 100}%` }} /></div>
                    </button>
                  );
                })}
              {linhas.length > 30 && <p className="text-xs text-muted-foreground">Mostrando as 30 primeiras de {linhas.length} pessoas.</p>}
            </CardContent>
          </Card>
        </CeoRecolhivel>
        <CeoRecolhivel
          className="min-w-0"
          titulo="Registros"
          resumo={reg.isLoading ? "Carregando resumo…" : `${num(total)} registro(s)`}
          descricao={`${POR_PAGINA} por página, do mais recente para o mais antigo.`}
        >
          <Card>
            <CardContent className="space-y-3">
              {reg.isLoading ? <Skeleton className="h-40" /> : reg.error ? <p className="text-sm text-destructive">{(reg.error as any)?.message}</p>
                : !reg.data?.length ? <p className="text-sm text-muted-foreground">Nenhum registro neste filtro.</p>
                : (
                  <ul className={cn("divide-y", reg.isFetching && "opacity-70")}>
                    {reg.data.map((x, i) => {
                      const pvCons = p.bu === "pos_venda" && ["enc_consorcio", "carta_encaminhada", "carta_sem_vinculo"].includes(p.metrica);
                      const negocio = (p.bu === "consorcio" || pvCons) && x.registro_tipo === "negocio" && x.registro_id ? `/consorcio/crm/relatorio-lead/${x.registro_id}` : null;
                      const link = pvCons ? (x.extra?.contact_id ? `/clientes/${x.extra.contact_id}/360` : null) : negocio;
                      return (
                        <li key={`${x.registro_id}-${i}`} className="py-2 text-sm">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <span className="font-medium break-words min-w-0">
                              {link ? <Link to={link} className="hover:text-primary underline-offset-2 hover:underline">{x.titulo}</Link> : x.titulo}
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                              {x.turno === "sem_horario" ? (x.ts ? `${dataHora(x.ts).slice(0, 8)} · sem horário` : "—") : `${dataHora(x.ts)} · ${rotuloTurno(x.turno)}`}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground break-words">
                            {x.pessoa}{x.grupo ? ` · ${x.grupo}` : ""}{x.valor != null && Number(x.valor) > 0 && !["fila_entrada", "fila_renovacao"].includes(p.metrica) ? ` · ${brl(x.valor)}` : ""}
                            {["fila_entrada", "fila_renovacao"].includes(p.metrica) && x.valor != null ? ` · ${num(x.valor, 1)} h úteis` : ""}
                          </div>
                          {x.detalhe && <div className="text-xs text-muted-foreground/80 break-words">{x.detalhe}</div>}
                          {pvCons && negocio && <Link to={negocio} className="text-xs text-primary underline-offset-2 hover:underline">Abrir negócio no Consórcio</Link>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              {total > 0 && <Paginacao pagina={p.pagina} total={total} porPagina={POR_PAGINA} onPagina={(n) => p.set({ pg: n > 1 ? String(n) : null })} />}
            </CardContent>
          </Card>
        </CeoRecolhivel>
      </div>
    </section>
  );
}
