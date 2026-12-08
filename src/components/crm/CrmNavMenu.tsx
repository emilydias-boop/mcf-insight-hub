import type { ComponentType } from 'react';
import { useLocation } from 'react-router-dom';
import { NavLink } from '@/components/NavLink';
import { cn } from '@/lib/utils';

export interface CrmNavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
  /** Caminho antigo que também marca o item como ativo. */
  aliasTo?: string;
}

/**
 * Menu de seções do CRM em blocos, igual em todas as BUs. Só apresentação:
 * a lista (itens, ordem, permissões) é decidida por quem chama.
 * No celular rola dentro da própria faixa; a partir de 768px quebra em linhas.
 */
export function CrmNavMenu({ items }: { items: CrmNavItem[] }) {
  const { pathname } = useLocation();
  return (
    <div className="px-6 py-4 bg-background">
      <nav className="crm-nav-blocos flex gap-3 overflow-x-auto overscroll-x-contain pb-1 md:flex-wrap md:overflow-x-visible">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.end
            ? pathname === item.to
            : pathname === item.to || pathname.startsWith(item.to + '/')
              || (!!item.aliasTo && (pathname === item.aliasTo || pathname.startsWith(item.aliasTo + '/')));

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={cn(
                'group flex shrink-0 flex-col items-center justify-center gap-2 min-w-[110px] min-h-[44px] px-4 py-3 rounded-xl border-2 transition-all duration-200',
                'hover:shadow-md hover:-translate-y-0.5',
                isActive
                  ? 'border-primary bg-primary/5 text-primary shadow-[0_0_16px_-4px_hsl(var(--primary)/0.3)]'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
              )}
            >
              <div className={cn(
                'mcf-bolha flex items-center justify-center h-10 w-10 rounded-lg transition-colors',
                isActive ? 'bg-primary/10' : 'bg-muted group-hover:bg-primary/5',
              )}>
                <Icon className={cn(
                  'h-5 w-5 transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-primary',
                )} />
              </div>
              <span className={cn(
                'text-xs font-semibold text-center leading-tight whitespace-nowrap',
                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
              )}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
