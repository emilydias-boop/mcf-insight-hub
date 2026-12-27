// Bloco de estado vazio / erro da área logada (Design System MCF). Só aparência: não busca nem altera dados.
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EstadoMcf({ icone: I, titulo, children, acao, erro, className }: {
  icone?: ComponentType<{ className?: string }>;
  titulo: ReactNode;
  children?: ReactNode;
  acao?: ReactNode;
  /** Falha real ao carregar: borda cheia e leitura imediata por leitor de tela. */
  erro?: boolean;
  className?: string;
}) {
  return (
    <div
      role={erro ? "alert" : undefined}
      className={cn(
        "mcf-estado flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center text-sm text-muted-foreground",
        erro && "mcf-estado-erro border-solid",
        className,
      )}
    >
      {I && <I className="h-8 w-8 opacity-60" />}
      <p className="font-medium text-foreground">{titulo}</p>
      {children && <div className="max-w-prose">{children}</div>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}
