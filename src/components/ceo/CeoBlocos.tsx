// Blocos próprios de cada unidade no Painel do CEO: adimplência (Consórcio), fila de 120 h úteis (Pós-Venda)
// e OS com prazo de 72 h (Crédito). Só leitura.
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Paginacao, Pilula, useCeoUrl } from "./CeoFiltros";
import { useCeoCreditoSlaResumo, useCeoCreditoSlaRegistros, useCeoPosVendaFila, useCeoPosVendaFilaRenovacao, useCeoPvConsorcio, type ResumoBU } from "@/hooks/useCeoBu";
import { SITUACAO, brlCurto, dataCurta, dataHora, num, pct, type Situacao } from "@/lib/ceoPainel";
import { CeoRecolhivel } from "./CeoRecolhivel";

export function TagPrazo({ situacao, estimada }: { situacao: string; estimada?: boolean }) {
  const s = SITUACAO[(situacao as Situacao)] ?? SITUACAO.sem_data;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.classe)}>{s.rotulo}</span>
      {estimada && <span className="inline-flex rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground" title="O HARVEY não informou a hora da mudança de status; a entrada foi estimada.">estimada</span>}
    </span>
  );
}

export function BlocoAdimplencia({ r }: { r: ResumoBU }) {
  const a = r.extras?.adimplencia;
  const foto = r.extras?.adimplencia_fim_periodo;
  if (!a) return null;
  const adimplentes = Number(a.clientes) - Number(a.clientes_inadimplentes);
  return (
    <Card>
      <CardHeader className="pb-1 pt-4 px-4">
        <CardDescription className="text-xs uppercase tracking-wide">Clientes adimplentes x inadimplentes (hoje)</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{num(adimplentes)} <span className="text-base font-normal text-muted-foreground">x</span> <span className="text-red-600 dark:text-red-400">{num(a.clientes_inadimplentes)}</span></CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-1 text-xs text-muted-foreground leading-relaxed">
        <p>{pct(a.clientes_inadimplentes, a.clientes)} dos {num(a.clientes)} clientes com cota ativa têm parcela do cliente vencida e não paga.</p>
        <p>Cotas: {num(Number(a.cotas) - Number(a.cotas_inadimplentes))} em dia x {num(a.cotas_inadimplentes)} em atraso · {brlCurto(a.valor_em_atraso)} em atraso</p>
        <p>
          Situação de hoje; não muda com o período.
          {foto && foto.dia !== a.dia ? ` Na foto de ${dataCurta(foto.dia)}: ${num(foto.clientes_inadimplentes)} clientes em atraso.` : ""}
          {r.extras?.adimplencia_desde ? ` Histórico diário desde ${dataCurta(r.extras.adimplencia_desde)}.` : ""}
        </p>
      </CardContent>
    </Card>
  );
}

export function BlocoFilaPosVenda({ backlog, semCartao, repetidos }: { backlog?: number; semCartao?: number; repetidos?: number }) {
  const { data, isLoading, error } = useCeoPosVendaFila(true);
  const fila = data ?? [];
  const conta = (s: string) => fila.filter((f) => f.situacao === s).length;
  const resumo = isLoading ? "Carregando resumo…" : error ? "Não foi possível carregar o resumo." : (
    <div className="flex flex-wrap gap-x-5 gap-y-1">
      <span><strong className="text-foreground tabular-nums">{num(fila.length)}</strong> cliente(s) na etapa agora</span>
      <span className="text-red-600 dark:text-red-400"><strong className="tabular-nums">{num(conta("vencido"))}</strong> vencido(s)</span>
      <span className="text-amber-600 dark:text-amber-400"><strong className="tabular-nums">{num(conta("atencao"))}</strong> vencem em até 24 h</span>
      <span><strong className="text-foreground tabular-nums">{num(conta("no_prazo"))}</strong> no prazo</span>
      <span><strong className="text-foreground tabular-nums">{num(conta("contatado"))}</strong> já contatado(s)</span>
      {backlog != null && <span>Backlog (à parte): {num(backlog)}</span>}
      {!!semCartao && <span className="text-amber-600 dark:text-amber-400">{num(semCartao)} venda(s) do período sem cartão por falha na entrada</span>}
    </div>
  );

  return (
    <CeoRecolhivel titulo="Fila de Novos licenciados (agora)" resumo={resumo}>
      <p className="text-sm text-muted-foreground">
        Prazo de 120 horas úteis (segunda a sexta) da entrada na etapa até o primeiro contato ou agendamento. Não muda com o período.
        {repetidos ? ` No período, ${num(repetidos)} registro(s) repetido(s) da mesma compra foram ignorados: o cliente já tinha entrado pelo outro registro.` : ""}
      </p>
      <Card>
        <CardContent className="p-4">
          {isLoading ? <Skeleton className="h-24" /> : error ? <p className="text-sm text-destructive">{(error as any)?.message}</p> : !fila.length ? (
            <p className="text-sm text-muted-foreground">Nenhum cliente parado em Novos licenciados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 text-left font-medium">Cliente</th><th className="py-2 pr-3 text-left font-medium">Gerente</th>
                  <th className="py-2 pr-3 text-left font-medium">Entrou em</th><th className="py-2 pr-3 text-right font-medium">Horas úteis</th>
                  <th className="py-2 pr-3 text-left font-medium">Vence em</th><th className="py-2 text-left font-medium">Prazo</th>
                </tr></thead>
                <tbody>
                  {fila.map((f) => (
                    <tr key={f.deal_id} className="border-b last:border-0">
                      <td className="py-2 pr-3 font-medium break-words">{f.cliente}</td>
                      <td className="py-2 pr-3">{f.gerente}</td>
                      <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{dataHora(f.entrada_em)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{num(f.horas_uteis, 1)} / 120</td>
                      <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{dataHora(f.vence_em)}</td>
                      <td className="py-2"><TagPrazo situacao={f.situacao} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </CeoRecolhivel>
  );
}

/** Fila da etapa Renovação: fora do rodízio e do prazo de 120 h úteis; agrupada pelo gerente do cliente. */
export function BlocoFilaRenovacao() {
  const { data, isLoading, error } = useCeoPosVendaFilaRenovacao(true);
  const fila = data ?? [];
  const aguardando = fila.filter((f) => f.situacao !== "contatado");
  const porGerente = Object.entries(fila.reduce<Record<string, { n: number; aguardando: number }>>((m, f) => {
    const g = (m[f.gerente] ??= { n: 0, aguardando: 0 });
    g.n += 1; if (f.situacao !== "contatado") g.aguardando += 1;
    return m;
  }, {})).sort((a, b) => b[1].n - a[1].n);
  const resumo = isLoading ? "Carregando resumo…" : error ? "Não foi possível carregar o resumo." : (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        <span><strong className="text-foreground tabular-nums">{num(fila.length)}</strong> cliente(s) na etapa agora</span>
        <span className="text-amber-600 dark:text-amber-400"><strong className="tabular-nums">{num(aguardando.length)}</strong> aguardando contato</span>
        <span><strong className="text-foreground tabular-nums">{num(fila.length - aguardando.length)}</strong> já contatado(s)</span>
      </div>
      {!!porGerente.length && (
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {porGerente.map(([g, x]) => (
            <span key={g}><strong className="text-foreground">{g}</strong>: {num(x.n)} ({num(x.aguardando)} aguardando)</span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <CeoRecolhivel titulo="Fila de Renovações (agora)" resumo={resumo}>
      <p className="text-sm text-muted-foreground">
        Clientes que estão na etapa Renovação agora, com o gerente atual de cada um. Não entram no rodízio nem no prazo de 120 horas úteis; as horas contam da renovação até o primeiro contato. Não muda com o período.
        É diferente de "Clientes que renovaram", que conta quem renovou no período: quem renovou e já está em atendimento em outra etapa não aparece aqui.
        "Sem gerente" é o cliente que não tinha cartão no Pós-Venda nem gerente identificado: fica sem dono, fora do rodízio.
      </p>
      <Card>
        <CardContent className="p-4">
          {isLoading ? <Skeleton className="h-24" /> : error ? <p className="text-sm text-destructive">{(error as any)?.message}</p> : !fila.length ? (
            <p className="text-sm text-muted-foreground">Nenhum cliente na etapa Renovação.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 text-left font-medium">Cliente</th><th className="py-2 pr-3 text-left font-medium">Gerente</th>
                  <th className="py-2 pr-3 text-left font-medium">Renovou em</th><th className="py-2 pr-3 text-right font-medium">Horas úteis</th>
                  <th className="py-2 text-left font-medium">Contato</th>
                </tr></thead>
                <tbody>
                  {fila.map((f) => (
                    <tr key={f.deal_id} className="border-b last:border-0">
                      <td className="py-2 pr-3 font-medium break-words">{f.cliente}</td>
                      <td className="py-2 pr-3">{f.gerente}</td>
                      <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{dataHora(f.entrada_em)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{num(f.horas_uteis, 1)}</td>
                      <td className="py-2 whitespace-nowrap">{f.contato_em ? `Contatado em ${dataHora(f.contato_em)}` : "Aguardando contato"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </CeoRecolhivel>
  );
}

const PRIORITARIOS = [
  { status: "revisao_solicitada", rotulo: "Ajuste necessário nos documentos" },
  { status: "em_analise", rotulo: "Em análise pela MCF" },
  { status: "docs_aprovados", rotulo: "Enviado ao banco para análise" },
];
const OS_POR_PAGINA = 25;

export function BlocoOsCredito({ extras }: { extras: any }) {
  const { params, set } = useCeoUrl();
  const { data, isLoading, error } = useCeoCreditoSlaResumo();
  const filtro = PRIORITARIOS.some((p) => p.status === params.get("os")) ? params.get("os") : null;
  const sit = ["vencido", "atencao", "no_prazo"].includes(params.get("ossit") ?? "") ? params.get("ossit") : null;
  const pagina = Math.max(1, Number(params.get("ospg")) || 1);
  const porStatus: { status: string; rotulo: string; n: number; valor: number }[] = extras?.os_por_status ?? [];
  const total = (data ?? []).reduce((s, x) => s + Number(x.n), 0);
  const vencidas = (data ?? []).reduce((s, x) => s + Number(x.vencido), 0);
  const atencao = (data ?? []).reduce((s, x) => s + Number(x.atencao), 0);
  const resumo = isLoading ? "Carregando resumo…" : error ? "Não foi possível carregar o resumo." : `${num(total)} OS nos três status · ${num(vencidas)} vencida(s) · ${num(atencao)} vencem em 24 h`;

  return (
    <CeoRecolhivel titulo="OS por prioridade (agora)" resumo={resumo}>
      <p className="text-sm text-muted-foreground">
        Prazo de 72 horas corridas desde a entrada no status. "Estimada" = o HARVEY não informou a hora da mudança; usa-se o envio para análise ou a última atualização da OS.
      </p>
      {isLoading ? <Skeleton className="h-32" /> : error ? <Card><CardContent className="p-4 text-sm text-destructive">{(error as any)?.message}</CardContent></Card> : (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            {PRIORITARIOS.map((p) => {
              const g = data?.find((o) => o.status === p.status) ?? { n: 0, vencido: 0, atencao: 0, no_prazo: 0, estimadas: 0, valor: 0 };
              return (
                <Card key={p.status} className={cn(filtro === p.status && "ring-2 ring-primary")}>
                  <CardHeader className="pb-1 pt-4 px-4">
                    <CardDescription className="text-xs uppercase tracking-wide">{p.rotulo}</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      <button type="button" className="hover:text-primary" onClick={() => set({ os: filtro === p.status ? null : p.status, ossit: null, ospg: null })}>{num(g.n)}</button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 text-xs text-muted-foreground space-y-1">
                    <p><span className="text-red-600 dark:text-red-400 font-medium">{num(g.vencido)} vencidas</span> · <span className="text-amber-600 dark:text-amber-400 font-medium">{num(g.atencao)} vencem em 24 h</span> · {num(g.no_prazo)} no prazo</p>
                    <p>{num(g.estimadas)} com entrada estimada · {brlCurto(g.valor)} solicitados</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <RegistrosOsCredito filtro={filtro} sit={sit} pagina={pagina} set={set} />
          {porStatus.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Todas as {num(extras?.os_total)} OS recebidas do HARVEY: {porStatus.map((s) => `${s.rotulo} ${num(s.n)}`).join(" · ")}.
              {extras?.ultimo_recebimento ? ` Último recebimento em ${dataHora(extras.ultimo_recebimento)}.` : ""}
            </p>
          )}
        </>
      )}
    </CeoRecolhivel>
  );
}

function RegistrosOsCredito({ filtro, sit, pagina, set }: {
  filtro: string | null;
  sit: string | null;
  pagina: number;
  set: (p: Record<string, string | null>) => void;
}) {
  const reg = useCeoCreditoSlaRegistros(filtro, sit, pagina);
  const visiveis = reg.data?.registros ?? [];
  const total = Number(reg.data?.total ?? 0);

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Pilula ativo={!filtro} onClick={() => set({ os: null, ospg: null })}>Os três status</Pilula>
          {PRIORITARIOS.map((p) => <Pilula key={p.status} ativo={filtro === p.status} onClick={() => set({ os: p.status, ospg: null })}>{p.rotulo}</Pilula>)}
          <span className="mx-1 text-muted-foreground">|</span>
          <Pilula ativo={!sit} onClick={() => set({ ossit: null, ospg: null })}>Todos os prazos</Pilula>
          <Pilula ativo={sit === "vencido"} onClick={() => set({ ossit: "vencido", ospg: null })}>Vencidas</Pilula>
          <Pilula ativo={sit === "atencao"} onClick={() => set({ ossit: "atencao", ospg: null })}>Vencem em 24 h</Pilula>
          <Pilula ativo={sit === "no_prazo"} onClick={() => set({ ossit: "no_prazo", ospg: null })}>No prazo</Pilula>
        </div>
        {reg.isLoading ? <Skeleton className="h-32" /> : reg.error ? <p className="text-sm text-destructive">{(reg.error as any)?.message}</p> : !visiveis.length ? <p className="text-sm text-muted-foreground">Nenhuma OS neste filtro.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3 text-left font-medium">OS</th><th className="py-2 pr-3 text-left font-medium">Cliente</th>
                <th className="py-2 pr-3 text-left font-medium">Status</th><th className="py-2 pr-3 text-left font-medium">Analista</th>
                <th className="py-2 pr-3 text-right font-medium">Solicitado</th><th className="py-2 pr-3 text-left font-medium">Entrou no status</th>
                <th className="py-2 pr-3 text-right font-medium">Horas</th><th className="py-2 text-left font-medium">Prazo</th>
              </tr></thead>
              <tbody>
                {visiveis.map((o) => (
                  <tr key={o.os_id} className="border-b last:border-0">
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{o.numero_os ?? "—"}</td>
                    <td className="py-2 pr-3 font-medium break-words">{o.cliente}</td>
                    <td className="py-2 pr-3">{o.status_rotulo}</td>
                    <td className="py-2 pr-3">{o.responsavel}</td>
                    <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap">{brlCurto(o.valor)}</td>
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{dataHora(o.entrada_em)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{num(o.horas, 0)} / 72</td>
                    <td className="py-2"><TagPrazo situacao={o.situacao} estimada={o.estimada} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginacao pagina={pagina} total={total} porPagina={OS_POR_PAGINA} onPagina={(n) => set({ ospg: n > 1 ? String(n) : null })} />
      </CardContent>
    </Card>
  );
}

/** Pós-Venda → Consórcio: conversão dos encaminhados e ranking de GRs por cartas fechadas. Só leitura (ceo_bu_pv_consorcio). */
export function BlocoPvConsorcio({ ini, fim, turno, pessoa, set }: {
  ini: string; fim: string; turno: string | null; pessoa: string | null; set: (p: Record<string, string | null>) => void;
}) {
  const { data, isLoading, error, isFetching } = useCeoPvConsorcio(ini, fim, turno, pessoa);
  const t = data?.total;
  const sv = data?.sem_vinculo;
  const abrir = (patch: Record<string, string | null>) => {
    set({ grupo: null, pg: null, ...patch });
    setTimeout(() => document.getElementById("ceo-detalhe")?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
  };
  const dias = (v: number | null | undefined) => (v == null ? "—" : `${num(v, 1)} ${Number(v) === 1 ? "dia" : "dias"}`);
  const resumo = isLoading ? "Carregando resumo…" : error ? "Não foi possível carregar o resumo." : t
    ? `${num(t.encaminhamentos)} encaminhamentos · ${num(t.cartas)} cartas fechadas · ${t.conversao == null ? "sem conversão" : `${num(t.conversao, 1)}% de conversão`}`
    : "Sem dados no período";

  return (
    <CeoRecolhivel titulo="Encaminhamentos para o Consórcio" resumo={resumo}>
      <p className="text-sm text-muted-foreground">
        Vínculo: a carta conta quando a proposta aceita está no negócio que o encaminhamento criou no Consórcio (mesmo cliente) e o aceite veio depois do encaminhamento, sem limite de dias.
        O crédito vai para o GR do encaminhamento mais recente antes do aceite.
      </p>
      <Card>
        <CardContent className="p-4 space-y-4">
          {isLoading || !data || !t ? (error ? <p className="text-sm text-destructive">{(error as any)?.message}</p> : <Skeleton className="h-40" />) : (
            <div className={cn("space-y-4 transition-opacity", isFetching && "opacity-70")}>
              <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
                <Mini rotulo="Encaminhamentos" valor={num(t.encaminhamentos)} sub={`${num(t.clientes)} clientes`} onClick={() => abrir({ card: "enc_consorcio" })} />
                <Mini rotulo="Cartas fechadas" valor={num(t.cartas)} sub={`${num(t.propostas)} propostas aceitas no período`} onClick={() => abrir({ card: "carta_encaminhada" })} />
                <Mini rotulo="Valor em cartas" valor={brlCurto(t.valor)} sub="crédito das cartas fechadas" onClick={() => abrir({ card: "carta_encaminhada" })} />
                <Mini rotulo="Conversão encaminhamento → carta" valor={t.conversao == null ? "—" : `${num(t.conversao, 1)}%`}
                  sub={`${num(t.clientes_com_carta)} de ${num(t.clientes)} clientes encaminhados no período já fecharam carta`} />
                <Mini rotulo="Tempo médio até a carta" valor={dias(t.dias_medio)} sub="do encaminhamento ao aceite" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-2 text-left font-medium">#</th>
                      <th className="py-2 pr-2 text-left font-medium">GR que encaminhou</th>
                      <th className="py-2 pr-2 text-right font-medium">Encaminhamentos</th>
                      <th className="py-2 pr-2 text-right font-medium">Cartas fechadas</th>
                      <th className="py-2 pr-2 text-right font-medium">Valor</th>
                      <th className="py-2 pr-2 text-right font-medium">Conversão</th>
                      <th className="py-2 text-right font-medium">Tempo médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!data.grs.length && <tr><td colSpan={7} className="py-3 text-muted-foreground">Nenhum encaminhamento ou carta neste filtro.</td></tr>}
                    {data.grs.map((g, i) => {
                      const ativo = pessoa === g.pessoa_id;
                      return (
                        <tr key={g.pessoa_id} className={cn("border-b last:border-0", ativo && "bg-primary/5")}>
                          <td className="py-2 pr-2 tabular-nums text-muted-foreground">{i + 1}</td>
                          <td className="py-2 pr-2 font-medium break-words">
                            <button type="button" className="text-left hover:text-primary" aria-label={`Ver clientes encaminhados por ${g.pessoa}`}
                              onClick={() => abrir(ativo ? { pessoa: null, pn: null } : { pessoa: g.pessoa_id ?? null, pn: g.pessoa ?? null, card: "enc_consorcio" })}>{g.pessoa}</button>
                          </td>
                          <td className="py-2 pr-2 text-right tabular-nums">{num(g.encaminhamentos)}<span className="block text-xs text-muted-foreground">{num(g.clientes)} clientes</span></td>
                          <td className="py-2 pr-2 text-right tabular-nums font-semibold">{num(g.cartas)}<span className="block text-xs font-normal text-muted-foreground">{num(g.propostas)} propostas</span></td>
                          <td className="py-2 pr-2 text-right tabular-nums">{brlCurto(g.valor)}</td>
                          <td className="py-2 pr-2 text-right tabular-nums">{g.conversao == null ? "—" : `${num(g.conversao, 1)}%`}<span className="block text-xs text-muted-foreground">{num(g.clientes_com_carta)} de {num(g.clientes)}</span></td>
                          <td className="py-2 text-right tabular-nums">{dias(g.dias_medio)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ordem por cartas fechadas no período. Encaminhamentos contam pela data do encaminhamento; cartas e valor, pela data do aceite. A conversão olha os clientes encaminhados no período que já têm carta fechada (até hoje),
                por isso um GR pode ter cartas no período vindas de encaminhamentos de períodos anteriores. Clique em um GR para ver os clientes e a situação de cada um.
                {sv && Number(sv.cartas) > 0 ? (
                  <> {" "}<button type="button" className="text-primary underline-offset-2 hover:underline" onClick={() => abrir({ card: "carta_sem_vinculo" })}>
                    Sem vínculo: {num(sv.cartas)} carta(s) em {num(sv.propostas)} proposta(s), {brlCurto(sv.valor)}
                  </button> — aceitas antes do encaminhamento; entram na aba Consórcio, mas não aqui{pessoa ? " (não muda com o filtro de pessoa)" : ""}.</>
                ) : " Nenhuma carta sem vínculo no período."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </CeoRecolhivel>
  );
}

function Mini({ rotulo, valor, sub, onClick }: { rotulo: string; valor: string; sub?: string; onClick?: () => void }) {
  const corpo = (
    <>
      <span className="block text-xs uppercase tracking-wide text-muted-foreground">{rotulo}</span>
      <span className="mt-1 block text-xl font-semibold tabular-nums text-foreground">{valor}</span>
      {sub && <span className="block text-xs text-muted-foreground leading-snug">{sub}</span>}
    </>
  );
  return onClick
    ? <button type="button" aria-label={`Ver detalhe: ${rotulo}`} onClick={onClick} className="rounded-md border bg-background p-3 text-left transition-colors hover:border-primary">{corpo}</button>
    : <div className="rounded-md border bg-background p-3">{corpo}</div>;
}
