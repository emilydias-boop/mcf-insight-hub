// Barra de filtros do Painel do CEO: período (dia, semana, mês, ano, intervalo) e turno, sempre na URL.
// A semana tem sempre 7 dias corridos; o dia de início vem de ceo_config (admin) ou de ?semana_inicio=.
import { useCallback, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DIAS_SEMANA, TURNOS, explicaSemana, paramsDoPeriodo, somaDias, type DiaSemanaId, type Periodo, type TipoPeriodo } from "@/lib/ceoPainel";
import { useSalvarSemanaInicio, useSemanaInicio } from "@/hooks/useCeoBu";

export type Patch = Record<string, string | null>;

export function useCeoUrl() {
  const [params, setParams] = useSearchParams();
  const set = useCallback((patch: Patch) => setParams((prev) => {
    const p = new URLSearchParams(prev);
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === "") p.delete(k); else p.set(k, v); }
    return p;
  }), [setParams]);
  return { params, set };
}

const TIPOS: { id: TipoPeriodo; rotulo: string }[] = [
  { id: "dia", rotulo: "Dia" }, { id: "semana", rotulo: "Semana" }, { id: "mes", rotulo: "Mês" }, { id: "ano", rotulo: "Ano" }, { id: "intervalo", rotulo: "Intervalo" },
];

export function Pilula({ ativo, onClick, children, title }: { ativo: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button type="button" title={title} onClick={onClick} aria-pressed={ativo}
      className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        ativo ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground")}>
      {children}
    </button>
  );
}

export function CeoFiltros({ periodo, hoje, set, turno, comTurno = true, children }: {
  periodo: Periodo; hoje: string; set: (p: Patch) => void; turno?: string | null; comTurno?: boolean; children?: ReactNode;
}) {
  const anoHoje = Number(hoje.slice(0, 4));
  const anos = Array.from({ length: anoHoje - 2024 }, (_, i) => String(anoHoje - i));
  const mudar = (tipo: TipoPeriodo, v: Parameters<typeof paramsDoPeriodo>[1]) => set({ ...paramsDoPeriodo(tipo, v), pg: null, rpg: null });
  const sem = useSemanaInicio();
  const salvarSemana = useSalvarSemanaInicio();
  const nomeDia = (id: DiaSemanaId) => DIAS_SEMANA.find((d) => d.id === id)!.nome;
  const trocarTipo = (tipo: TipoPeriodo) => mudar(tipo, {
    d: hoje, s: hoje, m: hoje.slice(0, 7), a: String(anoHoje),
    de: periodo.ini, ate: periodo.fim > hoje ? hoje : periodo.fim,
  });

  return (
    <div className="rounded-lg border bg-card p-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground mr-1">Período</span>
        {TIPOS.map((t) => <Pilula key={t.id} ativo={periodo.tipo === t.id} onClick={() => trocarTipo(t.id)}>{t.rotulo}</Pilula>)}
        {periodo.tipo === "dia" && (
          <Input type="date" aria-label="Dia" className="h-8 w-40" value={periodo.ini} max={hoje}
            onChange={(e) => e.target.value && mudar("dia", { d: e.target.value })} />
        )}
        {periodo.tipo === "semana" && (
          <>
            <Button type="button" variant="outline" size="sm" className="h-8 px-2" aria-label="Semana anterior"
              onClick={() => mudar("semana", { s: somaDias(periodo.ini, -7) })}><ChevronLeft className="h-4 w-4" /></Button>
            <Button type="button" variant="outline" size="sm" className="h-8 px-2" aria-label="Próxima semana"
              disabled={somaDias(periodo.ini, 7) > hoje} onClick={() => mudar("semana", { s: somaDias(periodo.ini, 7) })}><ChevronRight className="h-4 w-4" /></Button>
            <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              Começa em
              <select aria-label="Dia de início da semana" className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground" value={sem.id}
                onChange={(e) => set({ semana_inicio: e.target.value === sem.padraoId ? null : e.target.value, pg: null, rpg: null })}>
                {DIAS_SEMANA.map((d) => <option key={d.id} value={d.id}>{d.nome}{d.id === sem.padraoId ? " (padrão)" : ""}</option>)}
              </select>
            </label>
            {sem.temporario && (
              <>
                <Button type="button" variant="outline" size="sm" className="h-8" disabled={salvarSemana.isPending}
                  onClick={() => salvarSemana.mutate(sem.id, {
                    onSuccess: () => { toast.success(`Semana padrão do painel: começa na ${nomeDia(sem.id)}.`); set({ semana_inicio: null }); },
                    onError: (err: any) => toast.error(err?.message ?? "Não foi possível salvar."),
                  })}>Salvar como padrão</Button>
                <Button type="button" variant="ghost" size="sm" className="h-8" onClick={() => set({ semana_inicio: null, pg: null, rpg: null })}>Voltar ao padrão</Button>
              </>
            )}
          </>
        )}
        {periodo.tipo === "mes" && (
          <Input type="month" aria-label="Mês" className="h-8 w-40" value={periodo.ini.slice(0, 7)} max={hoje.slice(0, 7)}
            onChange={(e) => e.target.value && mudar("mes", { m: e.target.value })} />
        )}
        {periodo.tipo === "ano" && (
          <select aria-label="Ano" className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={periodo.ini.slice(0, 4)}
            onChange={(e) => mudar("ano", { a: e.target.value })}>
            {anos.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
        {periodo.tipo === "intervalo" && (
          <>
            <Input type="date" aria-label="De" className="h-8 w-40" value={periodo.ini} max={hoje}
              onChange={(e) => e.target.value && mudar("intervalo", { de: e.target.value, ate: periodo.fim })} />
            <span className="text-xs text-muted-foreground">a</span>
            <Input type="date" aria-label="Até" className="h-8 w-40" value={periodo.fim} max={hoje}
              onChange={(e) => e.target.value && mudar("intervalo", { de: periodo.ini, ate: e.target.value })} />
          </>
        )}
        <span className="text-sm text-muted-foreground ml-auto">{periodo.rotulo}</span>
      </div>
      {periodo.tipo === "semana" && (
        <p className="text-xs text-muted-foreground">
          Semana = {explicaSemana(sem.inicio)}. A semana corrente vai até hoje.
          {sem.temporario ? ` Você está vendo com início na ${nomeDia(sem.id)} só nesta visita; o padrão salvo é ${nomeDia(sem.padraoId)}.` : ""}
        </p>
      )}
      {(comTurno || children) && (
        <div className="flex flex-wrap items-center gap-2">
          {comTurno && (
            <>
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground mr-1">Turno</span>
              <Pilula ativo={!turno} onClick={() => set({ turno: null, pg: null })}>Todos</Pilula>
              {TURNOS.map((t) => (
                <Pilula key={t.id} ativo={turno === t.id} title={t.horas} onClick={() => set({ turno: turno === t.id ? null : t.id, pg: null })}>{t.rotulo}</Pilula>
              ))}
            </>
          )}
          {children}
        </div>
      )}
    </div>
  );
}

export function Paginacao({ pagina, total, porPagina, onPagina }: { pagina: number; total: number; porPagina: number; onPagina: (p: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  if (total <= porPagina) return <p className="text-xs text-muted-foreground">{total} registro(s)</p>;
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>{(pagina - 1) * porPagina + 1}–{Math.min(pagina * porPagina, total)} de {total}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="h-7" disabled={pagina <= 1} onClick={() => onPagina(pagina - 1)}>Anterior</Button>
        <span>Página {pagina} de {paginas}</span>
        <Button variant="outline" size="sm" className="h-7" disabled={pagina >= paginas} onClick={() => onPagina(pagina + 1)}>Próxima</Button>
      </div>
    </div>
  );
}
