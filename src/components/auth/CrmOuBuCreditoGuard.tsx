import { ResourceGuard } from '@/components/auth/ResourceGuard';
import { useMyBU } from '@/hooks/useMyBU';

// Visão 360 / Crédito 360: mantém o acesso por permissão de CRM e inclui membros da BU Crédito.
export function CrmOuBuCreditoGuard({ children }: { children: React.ReactNode }) {
  const { data: bus = [], isLoading } = useMyBU();
  if (isLoading) return null;
  if (bus.includes('credito')) return <>{children}</>;
  return <ResourceGuard resource="crm">{children}</ResourceGuard>;
}
