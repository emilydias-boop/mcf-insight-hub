import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ResourceType, PermissionLevel } from '@/types/user-management';
import { useActiveBU } from '@/hooks/useActiveBU';

interface RolePermission {
  resource: string;
  permission_level: string;
  bu: string | null;
}

/**
 * Bloqueio individual de acesso.
 *
 * `user_access_restrictions` guarda, por colaborador, a lista de recursos
 * bloqueados. A tabela ainda não está em `src/integrations/supabase/types.ts`,
 * por isso a leitura é feita com cast. Se a consulta falhar, o acesso
 * permanece bloqueado até ser possível verificar as restrições.
 */
const fetchBlockedResources = async (userId: string): Promise<string[]> => {
  const { data, error } = await (supabase as any)
    .from('user_access_restrictions')
    .select('blocked_resources')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return ((data?.blocked_resources as string[] | null) ?? []) as string[];
};

export const useMyPermissions = () => {
  const { role, user } = useAuth();
  const activeBU = useActiveBU();
  
  // Fetch all permissions for user's role (global + all BUs)
  const { data: rolePermissions = [], isLoading } = useQuery({
    queryKey: ['role-permissions', role],
    queryFn: async () => {
      if (!role) return [];
      
      const { data, error } = await supabase
        .from('role_permissions')
        .select('resource, permission_level, bu')
        .eq('role', role);
      
      if (error) throw error;
      return (data || []) as RolePermission[];
    },
    enabled: !!role,
    staleTime: 5 * 60 * 1000,
  });
  
  // Bloqueios individuais do colaborador logado
  const { data: blockedResources = [], isLoading: blockedLoading, isError: blockedError } = useQuery({
    queryKey: ['user-access-restrictions', user?.id],
    queryFn: () => fetchBlockedResources(user!.id),
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });
  
  const blocked = new Set(blockedResources);
  const isBlocked = (resource: string) => blockedError || blocked.has(resource);
  
  const isAdmin = role === 'admin';
  
  const canAccessResource = (resource: ResourceType): boolean => {
    // Bloqueio individual vale antes de qualquer outra regra
    if (isBlocked(resource)) return false;
    if (isAdmin) return true;
    
    // Check BU-specific permission first, then fall back to global
    const buPerm = activeBU 
      ? rolePermissions.find(p => p.resource === resource && p.bu === activeBU)
      : null;
    
    if (buPerm) return buPerm.permission_level !== 'none';
    
    // Fall back to global permission (bu = null)
    const globalPerm = rolePermissions.find(p => p.resource === resource && p.bu === null);
    return !!globalPerm && globalPerm.permission_level !== 'none';
  };
  
  const getPermissionLevel = (resource: ResourceType): PermissionLevel => {
    if (isBlocked(resource)) return 'none';
    if (isAdmin) return 'full';
    
    // BU-specific overrides global
    const buPerm = activeBU
      ? rolePermissions.find(p => p.resource === resource && p.bu === activeBU)
      : null;
    
    if (buPerm) return buPerm.permission_level as PermissionLevel;
    
    const globalPerm = rolePermissions.find(p => p.resource === resource && p.bu === null);
    return (globalPerm?.permission_level as PermissionLevel) || 'none';
  };
  
  return { 
    permissions: rolePermissions, 
    isLoading: isLoading || blockedLoading, 
    canAccessResource, 
    getPermissionLevel,
    isAdmin,
    isBlocked,
    blockedResources
  };
};
