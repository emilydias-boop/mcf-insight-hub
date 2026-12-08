// Barra de filtros do Painel do CEO: período (dia, mês, ano, intervalo) e turno, sempre na URL.
import { useCallback, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { TURNOS, paramsDoPeriodo, type Periodo, type TipoPeriodo } from "@/lib/ceoPainel";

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
  { id: "dia", rotulo: "Dia" }, { id: "mes", rotulo: "Mês" }, { id: "ano", rotulo: "Ano" }, { id: "intervalo", rotulo: "Intervalo" },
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
  const trocarTipo = (tipo: TipoPeriodo) => mudar(tipo, {
    d: hoje, m: hoje.slice(0, 7), a: String(anoHoje),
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
