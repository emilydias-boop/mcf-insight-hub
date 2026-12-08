// Blocos próprios de cada unidade no Painel do CEO: adimplência (Consórcio), fila de 120 h úteis (Pós-Venda)
// e OS com prazo de 72 h (Crédito). Só leitura.
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Paginacao, Pilula, useCeoUrl } from "./CeoFiltros";
import { useCeoCreditoSlaResumo, useCeoCreditoSlaRegistros, useCeoPosVendaFila, type ResumoBU } from "@/hooks/useCeoBu";
import { SITUACAO, brlCurto, dataCurta, dataHora, num, pct, type Situacao } from "@/lib/ceoPainel";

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

export function BlocoFilaPosVenda({ backlog, falhas }: { backlog?: number; falhas?: number }) {
  const { data, isLoading, error } = useCeoPosVendaFila(true);
  const fila = data ?? [];
  const conta = (s: string) => fila.filter((f) => f.situacao === s).length;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Fila de Novos licenciados (agora)</h2>
        <p className="text-sm text-muted-foreground">
          Prazo de 120 horas úteis (segunda a sexta) da entrada na etapa até o primeiro contato ou agendamento. Não muda com o período.
        </p>
      </div>
      <Card>
        <CardContent className="p-4 space-y-3">
          {isLoading ? <Skeleton className="h-24" /> : error ? <p className="text-sm text-destructive">{(error as any)?.message}</p> : (
            <>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <span><strong className="tabular-nums">{num(fila.length)}</strong> na etapa</span>
                <span className="text-red-600 dark:text-red-400"><strong className="tabular-nums">{num(conta("vencido"))}</strong> vencido(s)</span>
                <span className="text-amber-600 dark:text-amber-400"><strong className="tabular-nums">{num(conta("atencao"))}</strong> vencem em até 24 h</span>
                <span><strong className="tabular-nums">{num(conta("no_prazo"))}</strong> no prazo</span>
                <span className="text-muted-foreground"><strong className="tabular-nums">{num(conta("contatado"))}</strong> já contatado(s), ainda na etapa</span>
                {backlog != null && <span className="text-muted-foreground">Backlog (à parte): {num(backlog)}</span>}
                {!!falhas && <span className="text-amber-600 dark:text-amber-400">{num(falhas)} venda(s) com falha na entrada no período</span>}
              </div>
              {!fila.length ? <p className="text-sm text-muted-foreground">Nenhum cliente parado em Novos licenciados.</p> : (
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
            </>
          )}
        </CardContent>
      </Card>
    </section>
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
  const reg = useCeoCreditoSlaRegistros(filtro, sit, pagina);
  const visiveis = reg.data?.registros ?? [];
  const total = Number(reg.data?.total ?? 0);
  const porStatus: { status: string; rotulo: string; n: number; valor: number }[] = extras?.os_por_status ?? [];

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">OS por prioridade (agora)</h2>
        <p className="text-sm text-muted-foreground">
          Prazo de 72 horas corridas desde a entrada no status. "Estimada" = o HARVEY não informou a hora da mudança; usa-se o envio para análise ou a última atualização da OS.
        </p>
      </div>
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
          {porStatus.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Todas as {num(extras?.os_total)} OS recebidas do HARVEY: {porStatus.map((s) => `${s.rotulo} ${num(s.n)}`).join(" · ")}.
              {extras?.ultimo_recebimento ? ` Último recebimento em ${dataHora(extras.ultimo_recebimento)}.` : ""}
            </p>
          )}
        </>
      )}
    </section>
  );
}
