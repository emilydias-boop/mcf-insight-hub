import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

/**
 * Cabeçalho compacto para listas extensas do Painel do CEO.
 * Começa recolhido em cada montagem; o conteúdo só é montado ao expandir.
 */
export function CeoRecolhivel({ titulo, resumo, descricao, children, className }: {
  titulo: string;
  resumo?: ReactNode;
  descricao?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <Collapsible open={aberto} onOpenChange={setAberto}>
      <section className={cn("space-y-3", className)}>
        <div className="rounded-xl border bg-card px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">{titulo}</h2>
              {resumo && <div className="mt-1 text-sm text-muted-foreground">{resumo}</div>}
            </div>
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                aria-label={`${aberto ? "Recolher" : "Expandir"} ${titulo}`}
                aria-expanded={aberto}
              >
                {aberto ? "Recolher" : "Expandir"}
                <ChevronDown className={cn("h-4 w-4 transition-transform", aberto && "rotate-180")} />
              </Button>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent className="space-y-3">
          {descricao && <p className="text-sm text-muted-foreground">{descricao}</p>}
          {children}
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}
