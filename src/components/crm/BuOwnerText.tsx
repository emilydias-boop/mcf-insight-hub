/** Presentation only: keep owner identity and BU labels readable at any width. */
export function BuOwnerText({ name, email, label }: { name: string; email?: string; label?: string }) {
  return (
    <span className="block min-w-0 max-w-full whitespace-normal break-words [overflow-wrap:anywhere] text-left">
      <span className="block text-sm font-medium">{name}</span>
      {email && email !== name && <span className="block text-xs text-muted-foreground">{email}</span>}
      {label && <span className="block mt-1 text-xs text-muted-foreground">{label}</span>}
    </span>
  );
}

export const ownerTriggerClass = 'h-auto min-h-10 min-w-0 text-left [&>span]:line-clamp-none [&>span]:min-w-0 [&>span]:flex-1 [&>span]:whitespace-normal [&>svg]:shrink-0';
export const ownerContentClass = 'w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)] [&_[data-radix-select-viewport]]:min-w-0';
export const ownerItemClass = 'min-w-0 whitespace-normal break-words [&>span:last-child]:min-w-0 [&>span:last-child]:flex-1';