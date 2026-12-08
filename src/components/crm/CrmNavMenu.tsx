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
 * Menu de seções do CRM, igual em todas as BUs. Só apresentação:
 * a lista (itens, ordem, permissões) é decidida por quem chama.
 */
export function CrmNavMenu({ items }: { items: CrmNavItem[] }) {
  const { pathname } = useLocation();
  return (
    <div className="mcf-nav-barra border-b border-border bg-card px-6">
      <nav className="mcf-nav flex gap-1 overflow-x-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const viaAlias = !!item.aliasTo && (pathname === item.aliasTo || pathname.startsWith(item.aliasTo + '/'));
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={cn(
                'mcf-nav-item flex items-center gap-2 px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors border-b-2 border-transparent whitespace-nowrap',
                viaAlias && 'mcf-ativo text-primary border-primary',
              )}
              activeClassName="mcf-ativo text-primary border-primary"
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
