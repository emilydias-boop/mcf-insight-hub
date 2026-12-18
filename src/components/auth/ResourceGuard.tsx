import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';
import { ResourceType } from '@/types/user-management';
import { useMyPermissions } from '@/hooks/useMyPermissions';

interface ResourceGuardProps {
  resource: ResourceType;
  allowedRoles?: ('admin' | 'manager' | 'cobranca_consorcio')[];
  requiredLevel?: 'view' | 'edit' | 'full';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const Denied = ({ fallback }: { fallback?: React.ReactNode }) => {
  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <Alert variant="destructive" className="max-w-2xl mx-auto my-8">
      <ShieldAlert className="h-4 w-4" />
      <AlertTitle>Acesso Negado</AlertTitle>
      <AlertDescription>
        Você não tem permissão para acessar este recurso. 
        Entre em contato com um administrador para solicitar acesso.
      </AlertDescription>
    </Alert>
  );
};

export const ResourceGuard = ({ 
  resource, 
  allowedRoles = [],
  requiredLevel = 'view',
  children, 
  fallback 
}: ResourceGuardProps) => {
  const { hasRole, loading } = useAuth();
  const { getPermissionLevel, isAdmin, isBlocked, isLoading: permLoading } = useMyPermissions();
  
  if (loading || permLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  // Bloqueio individual do colaborador: vale antes de qualquer outra regra,
  // inclusive antes da liberação por papel ou por ser admin.
  if (isBlocked(resource)) {
    return <Denied fallback={fallback} />;
  }
  
  if (isAdmin || allowedRoles.some(hasRole)) {
    return <>{children}</>;
  }
  
  const level = getPermissionLevel(resource);
  
  const hasAccess = 
    requiredLevel === 'view' ? level !== 'none' :
    requiredLevel === 'edit' ? (level === 'edit' || level === 'full') :
    requiredLevel === 'full' ? level === 'full' : false;
  
  if (!hasAccess) {
    return <Denied fallback={fallback} />;
  }
  
  return <>{children}</>;
};
