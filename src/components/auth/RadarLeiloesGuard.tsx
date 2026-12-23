import { ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import { useMyBU } from '@/hooks/useMyBU';

/** BU - Radar de Leilões: admin ou quem tem a BU no cadastro. O banco aplica a mesma regra (RLS). */
export function RadarLeiloesGuard({ children }: { children: React.ReactNode }) {
  const { allRoles, loading } = useAuth();
  const { data: bus = [], isLoading } = useMyBU();
  if (loading || isLoading) return null;
  if ((allRoles as string[]).includes('admin') || bus.includes('radar_leiloes')) return <>{children}</>;
  return (
    <Alert variant="destructive" className="max-w-2xl mx-auto my-8">
      <ShieldAlert className="h-4 w-4" />
      <AlertTitle>Acesso Negado</AlertTitle>
      <AlertDescription>
        Esta área é da BU - Radar de Leilões. Peça a um administrador para incluir essa BU no seu cadastro.
      </AlertDescription>
    </Alert>
  );
}
