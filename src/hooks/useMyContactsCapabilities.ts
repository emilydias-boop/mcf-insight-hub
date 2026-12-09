import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Capacidades do usuário logado na aba CRM > Contatos.
 * - admin / manager / coordenador → tudo liberado
 * - demais cargos → respeitam flags individuais em `profiles`
 */
export function useMyContactsCapabilities() {
  const { user, role } = useAuth();
  const isPrivilegedRole = ['admin', 'manager', 'coordenador'].includes(role || '');

  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-contacts-capabilities', user?.id],
    enabled: !!user?.id && !isPrivilegedRole,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('can_transfer_leads, can_transfer_leads_bu')
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data as { can_transfer_leads: boolean; can_transfer_leads_bu: boolean } | null;
    },
  });

  if (isPrivilegedRole) {
    return { canTransferLeads: true, canTransferLeadsBU: true, isPrivilegedRole: true, isLoading: false };
  }

  return {
    canTransferLeads: !!(profile as any)?.can_transfer_leads,
    canTransferLeadsBU: !!profile?.can_transfer_leads_bu,
    isPrivilegedRole: false,
    isLoading,
  };
}
