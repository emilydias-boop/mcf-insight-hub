// Aba Ranking do Painel do CEO: SDRs e closers por unidade, pela média de pontos por mês trabalhado.
// Pontos e atribuição vêm do banco (ceo_ranking / ceo_ranking_vendas); pesos em ceo_ranking_pesos (só admin).
import { useEffect, useState } from "react";
import { Medal, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CeoFiltros, Paginacao, Pilula, useCeoUrl } from "./CeoFiltros";
import { CeoRecolhivel } from "./CeoRecolhivel";
import { POR_PAGINA, useCeoPesos, useCeoRanking, useCeoRankingVendas, useSalvarPeso, useSemanaInicio, type LinhaRk, type Peso } from "@/hooks/useCeoBu";
import { brl, dataCurta, dataHora, hojeSaoPaulo, num, periodoDaUrl, rotuloBU } from "@/lib/ceoPainel";

const ORDEM_BU = ["incorporador", "consorcio", "credito"];
const REGRA: Record<string, string> = {
  contrato: "Contrato pago", manual: "Atribuição manual", vinculo: "Venda vinculada à reunião", vinculo_r2: "Venda vinculada na R2",
  r1_contrato_pago: "R1 com contrato pago antes da venda", r1_anterior: "R1 antes da venda", r2_anterior: "R2 antes da venda (sem R1)",
  r1_posterior: "Reunião só depois da venda", r2_posterior: "R2 só depois da venda", sem_reuniao: "Sem reunião encontrada",
};
const PODIO = ["text-amber-500", "text-slate-400", "text-orange-700"];

export function AbaRanking() {
  const semana = useSemanaInicio();
  if (semana.carregando) return <Skeleton className="h-64" />;
  return <AbaRankingCorpo inicioSemana={semana.inicio} />;
}

function AbaRankingCorpo({ inicioSemana }: { inicioSemana: number }) {
  const { params, set } = useCeoUrl();
  const hoje = hojeSaoPaulo();
  const periodo = periodoDaUrl(params, hoje, "ano", inicioSemana);
  const { data, isLoading: carregando, error, isFetching, isPlaceholderData } = useCeoRanking(periodo.ini, periodo.fim);
  const isLoading = carregando || isPlaceholderData; // não mostra o ranking do período anterior sob o novo rótulo
  const linhas = data ?? [];
  const bus = Array.from(new Set(linhas.map((l) => l.bu).filter((b) => b !== "sem_atribuicao")))
    .sort((a, b) => (ORDEM_BU.indexOf(a) + 1 || 99) - (ORDEM_BU.indexOf(b) + 1 || 99) || a.localeCompare(b));
  const bu = bus.includes(params.get("rbu") ?? "") ? params.get("rbu")! : bus[0] ?? "incorporador";
  const papelSel = params.get("rp") === "sdr" || params.get("rp") === "closer" ? params.get("rp") : null;
  const pessoaSel = params.get("rpid");
  const buSel = params.get("rpbu");
  const pagina = Math.max(1, Number(params.get("rpg")) || 1);
  const abrir = (l: LinhaRk) => set({ rp: l.papel, rpid: l.pessoa_id, rpbu: l.bu, rpn: l.pessoa, rpg: null });
  const mesesPeriodo = linhas[0]?.meses_periodo;

  return (
    <div className="space-y-5">
      <CeoFiltros periodo={periodo} hoje={hoje} set={set} comTurno={false}>
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground mr-1">Unidade</span>
        {bus.map((b) => <Pilula key={b} ativo={bu === b} onClick={() => set({ rbu: b })}>{rotuloBU(b)}</Pilula>)}
      </CeoFiltros>

      <Pesos />

      {error ? (
        <Card><CardContent className="p-6 text-sm">Não foi possível carregar o ranking: {(error as any)?.message ?? "erro desconhecido"}. O painel é só para admin.</CardContent></Card>
      ) : isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
      ) : (
        <div className={cn("space-y-5 transition-opacity", isFetching && "opacity-70")}>
          <p className="text-sm text-muted-foreground">
            Ordem pela média de pontos por mês trabalhado{mesesPeriodo ? ` (o período tem ${mesesPeriodo} ${mesesPeriodo === 1 ? "mês" : "meses"} até hoje)` : ""}.
            "Tempo menor" marca quem trabalhou menos meses que o período. Meses parciais contam como um; sem cadastro de RH, o intervalo é estimado pelas reuniões. Reembolso sai pela data da venda original.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {(["sdr", "closer"] as const).map((papel) => (
              <Coluna key={papel} papel={papel} linhas={linhas.filter((l) => l.papel === papel && l.bu === bu)}
                sem={linhas.find((l) => l.papel === papel && l.bu === "sem_atribuicao")} sel={papelSel === papel ? pessoaSel : null} abrir={abrir} />
            ))}
          </div>
          {papelSel && pessoaSel && (
            <Vendas ini={periodo.ini} fim={periodo.fim} papel={papelSel} pessoa={pessoaSel} bu={buSel} nome={params.get("rpn")} pagina={pagina} set={set} />
          )}
        </div>
      )}
    </div>
  );
}

function Coluna({ papel, linhas, sem, sel, abrir }: { papel: "sdr" | "closer"; linhas: LinhaRk[]; sem?: LinhaRk; sel: string | null; abrir: (l: LinhaRk) => void }) {
  const top = linhas.slice(0, 3);
  const titulo = papel === "sdr" ? "SDRs (quem agendou)" : "Closers (quem atendeu)";
  return (
    <CeoRecolhivel
      titulo={titulo}
      resumo={`${linhas.length} pessoa(s) com pontos nesta unidade`}
      descricao="Clique em uma pessoa para ver as vendas. O pódio e a tabela completa aparecem ao expandir."
    >
      <Card>
        <CardContent className="space-y-4">
          {!linhas.length ? <p className="text-sm text-muted-foreground">Ninguém pontuou nesta unidade no período.</p> : (
            <>
              <div className="grid gap-2 sm:grid-cols-3">
                {top.map((l, i) => (
                  <button key={l.pessoa_id} type="button" onClick={() => abrir(l)}
                    className={cn("rounded-lg border p-3 text-left transition-colors hover:border-primary", sel === l.pessoa_id && "border-primary bg-primary/5")}>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Medal className={cn("h-4 w-4", PODIO[i])} />{i + 1}º lugar</div>
                    <div className="mt-1 font-semibold leading-tight break-words">{l.pessoa}</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums">{num(l.media, 1)} <span className="text-xs font-normal text-muted-foreground">pts/mês</span></div>
                    <div className="text-xs text-muted-foreground">{num(l.pontos)} pts em {num(l.meses)} {l.meses === 1 ? "mês" : "meses"}</div>
                    {l.tempo_menor && <SeloTempo />}
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-2 text-left font-medium">#</th><th className="py-2 pr-2 text-left font-medium">Pessoa</th>
                    <th className="py-2 pr-2 text-right font-medium">Média/mês</th><th className="py-2 pr-2 text-right font-medium">Pontos</th>
                    <th className="py-2 pr-2 text-right font-medium">Contratos</th><th className="py-2 pr-2 text-right font-medium">Produtos</th>
                    <th className="py-2 text-right font-medium">Meses</th>
                  </tr></thead>
                  <tbody>
                    {linhas.map((l, i) => (
                      <tr key={l.pessoa_id} onClick={() => abrir(l)} className={cn("border-b last:border-0 cursor-pointer hover:bg-muted/50", sel === l.pessoa_id && "bg-primary/5")}>
                        <td className="py-2 pr-2 tabular-nums text-muted-foreground">{i + 1}</td>
                        <td className="py-2 pr-2 font-medium break-words"><button type="button" className="text-left hover:text-primary" onClick={() => abrir(l)} aria-label={`Ver vendas de ${l.pessoa}`}>{l.pessoa}</button>{l.tempo_menor && <SeloTempo emLinha />}</td>
                        <td className="py-2 pr-2 text-right tabular-nums font-semibold">{num(l.media, 1)}</td>
                        <td className="py-2 pr-2 text-right tabular-nums">{num(l.pontos)}</td>
                        <td className="py-2 pr-2 text-right tabular-nums">{num(l.contratos)}</td>
                        <td className="py-2 pr-2 text-right tabular-nums">{num(l.produtos)}</td>
                        <td className="py-2 text-right tabular-nums" title={l.inicio && l.fim ? `${dataCurta(l.inicio)} a ${dataCurta(l.fim)}` : undefined}>{num(l.meses)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {sem && (
            <button type="button" onClick={() => abrir(sem)}
              className={cn("w-full rounded-md border border-dashed px-3 py-2 text-left text-sm hover:border-primary", sel === "-" && "border-primary bg-primary/5")}>
              <span className="font-medium">Sem atribuição</span>
              <span className="text-muted-foreground"> · {num(sem.produtos)} produto(s) final(is) e {num(sem.contratos)} contrato(s) sem {papel === "sdr" ? "SDR" : "closer"} antes da venda ({num(sem.pontos)} pts fora do ranking, todas as unidades)</span>
            </button>
          )}
        </CardContent>
      </Card>
    </CeoRecolhivel>
  );
}

function SeloTempo({ emLinha }: { emLinha?: boolean }) {
  return (
    <span title="Trabalhou menos meses que o período; a média usa só os meses trabalhados."
      className={cn("inline-flex rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap", emLinha ? "ml-2" : "mt-2")}>
      tempo menor
    </span>
  );
}

function Pesos() {
  const { data, error } = useCeoPesos();
  if (error || !data?.length) return null;
  return (
    <Card>
      <CardContent className="p-3 flex flex-wrap items-end gap-4">
        <div className="text-xs text-muted-foreground max-w-xs">
          <span className="block font-medium uppercase tracking-wide">Pontos do ranking</span>
          Só administradores alteram. A mudança vale para todo o período exibido.
        </div>
        {data.map((p) => <CampoPeso key={p.chave} peso={p} />)}
      </CardContent>
    </Card>
  );
}

function CampoPeso({ peso }: { peso: Peso }) {
  const [v, setV] = useState(String(peso.pontos));
  const salvar = useSalvarPeso();
  useEffect(() => setV(String(peso.pontos)), [peso.pontos]);
  const n = Number(v.replace(",", "."));
  const valido = v.trim() !== "" && isFinite(n) && n >= 0;
  const mudou = valido && n !== Number(peso.pontos);
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => {
      e.preventDefault();
      if (!mudou) return;
      salvar.mutate({ chave: peso.chave, pontos: n }, {
        onSuccess: () => toast.success("Pontos atualizados."),
        onError: (err: any) => toast.error(err?.message ?? "Não foi possível salvar."),
      });
    }}>
      <label className="text-xs text-muted-foreground">
        <span className="block mb-1">{peso.descricao}</span>
        <Input inputMode="decimal" className="h-8 w-24" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!valido} />
      </label>
      <Button type="submit" size="sm" className="h-8" disabled={!mudou || salvar.isPending}>Salvar</Button>
    </form>
  );
}

function Vendas({ ini, fim, papel, pessoa, bu, nome, pagina, set }: {
  ini: string; fim: string; papel: string; pessoa: string; bu: string | null; nome: string | null; pagina: number; set: (p: Record<string, string | null>) => void;
}) {
  const { data, isLoading, error, isFetching } = useCeoRankingVendas(ini, fim, papel, pessoa, bu, pagina);
  const total = Number(data?.[0]?.total ?? 0);
  return (
    <Card>
      <CardHeader className="pb-2 flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">Vendas de {nome ?? "pessoa selecionada"} ({papel === "sdr" ? "SDR" : "closer"}{bu ? ` · ${rotuloBU(bu)}` : ""})</CardTitle>
          <CardDescription>Cada linha é uma venda que gerou pontos, do mais recente para o mais antigo.</CardDescription>
        </div>
        <Button variant="ghost" size="sm" onClick={() => set({ rp: null, rpid: null, rpbu: null, rpn: null, rpg: null })}>Fechar <X className="h-3.5 w-3.5 ml-1" /></Button>
      </CardHeader>
      <CardContent>
        <CeoRecolhivel titulo="Lista de vendas" resumo={isLoading ? "Carregando resumo…" : `${num(total)} venda(s)`}>
          {isLoading ? <Skeleton className="h-40" /> : error ? <p className="text-sm text-destructive">{(error as any)?.message}</p>
            : !data?.length ? <p className="text-sm text-muted-foreground">Nenhuma venda neste filtro.</p> : (
              <div className={cn("overflow-x-auto", isFetching && "opacity-70")}>
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3 text-left font-medium">Data</th><th className="py-2 pr-3 text-left font-medium">Cliente</th>
                    <th className="py-2 pr-3 text-left font-medium">Venda</th><th className="py-2 pr-3 text-right font-medium">Valor</th>
                    <th className="py-2 pr-3 text-left font-medium">Como foi atribuída</th><th className="py-2 text-right font-medium">Pontos</th>
                  </tr></thead>
                  <tbody>
                    {data.map((v, i) => (
                      <tr key={`${v.registro_id}-${i}`} className="border-b last:border-0">
                        <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{dataHora(v.ts)}</td>
                        <td className="py-2 pr-3 font-medium break-words">{v.cliente}</td>
                        <td className="py-2 pr-3 break-words">{v.produto}</td>
                        <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap">{v.valor != null ? brl(v.valor) : "—"}</td>
                        <td className="py-2 pr-3 text-muted-foreground">{REGRA[v.regra] ?? v.regra}</td>
                        <td className="py-2 text-right tabular-nums font-semibold">{num(v.pontos, 2).replace(/,00$/, "")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          {total > 0 && <Paginacao pagina={pagina} total={total} porPagina={POR_PAGINA} onPagina={(n) => set({ rpg: n > 1 ? String(n) : null })} />}
        </CeoRecolhivel>
      </CardContent>
    </Card>
  );
}
