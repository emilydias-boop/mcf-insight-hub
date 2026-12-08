import * as React from "react";

import { cn } from "@/lib/utils";
import { observarTabela, type CartoesConfig } from "@/lib/tabelaMcf";

export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  /** Phone card mode under the MCF theme: each row becomes a "label: value" card. */
  cartoes?: boolean | CartoesConfig;
  /** Keeps the first column in place while the table scrolls sideways. */
  primeiraColunaFixa?: boolean;
  /** Max height of the table's own scroll area (enables the sticky header). */
  alturaMax?: string;
}

// The ui-* classes are inert outside `.tema-mcf` (see src/styles/tema-mcf.css, stage 3).
const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, cartoes, primeiraColunaFixa, alturaMax, ...props }, ref) => {
    const interno = React.useRef<HTMLTableElement | null>(null);
    const temCartoes = !!cartoes;
    const chave = typeof cartoes === "object" ? `${cartoes.titulo}|${cartoes.status}|${cartoes.valor}` : String(temCartoes);
    React.useEffect(() => {
      if (!interno.current) return;
      return observarTabela(interno.current, cartoes);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chave]);
    return (
      <div
        className={cn("ui-tabela-wrap relative w-full overflow-auto", temCartoes && "ui-tabela-wrap-cartoes")}
        style={alturaMax ? { maxHeight: alturaMax } : undefined}
      >
        <table
          ref={(el) => {
            interno.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) ref.current = el;
          }}
          className={cn(
            "ui-tabela w-full caption-bottom text-sm",
            temCartoes && "ui-cartoes",
            primeiraColunaFixa && "ui-col-fixa",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
Table.displayName = "Table";

const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />,
);
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tbody ref={ref} className={cn("ui-tbody [&_tr:last-child]:border-0", className)} {...props} />
  ),
);
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tfoot ref={ref} className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)} {...props} />
  ),
);
TableFooter.displayName = "TableFooter";

const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      className={cn("ui-tr border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50", className)}
      {...props}
    />
  ),
);
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <th
      ref={ref}
      className={cn(
        "ui-th h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  ),
);
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <td ref={ref} className={cn("ui-td p-4 align-middle [&:has([role=checkbox])]:pr-0", className)} {...props} />
  ),
);
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<HTMLTableCaptionElement, React.HTMLAttributes<HTMLTableCaptionElement>>(
  ({ className, ...props }, ref) => (
    <caption ref={ref} className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />
  ),
);
TableCaption.displayName = "TableCaption";

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
