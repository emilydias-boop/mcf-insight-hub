import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { UserSummary, UserDetails, UserTarget, UserFlag, UserObservation, UserPermission, UserIntegration, AccessStatus } from "@/types/user-management";

export const useUsers = () => {
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_performance_summary")
        .select("*")
        .order("full_name");

      if (error) throw error;

      // A view não expõe o último login: buscamos em profiles para sinalizar
      // quem nunca acessou o sistema.
      const { data: logins } = await supabase
        .from("profiles")
        .select("id, last_login_at, avatar_url");

      const loginMap = new Map(
        (logins || []).map((p: any) => [p.id, p.last_login_at as string | null])
      );
      const avatarMap = new Map(
        (logins || []).map((p: any) => [p.id, (p.avatar_url as string | null) ?? null])
      );

      return (data || []).map((u: any) => ({
        ...u,
        last_login_at: loginMap.get(u.user_id) ?? null,
        avatar_url: avatarMap.get(u.user_id) ?? null,
      })) as UserSummary[];
    },
  });
};

/**
 * Último acesso REAL: `auth.users.last_sign_in_at`, lido por edge function
 * admin-only (o client não acessa o schema auth). `profiles.last_login_at`
 * fica só como fallback — sozinho ele marcava como "nunca logou" gente que já
 * havia entrado. Enquanto esta query não tiver sucesso, o badge não aparece.
 */
export const useLastSignIns = () => {
  return useQuery({
    queryKey: ["last-sign-ins"],
    retry: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-user-signins");
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const rows = ((data as any)?.users || []) as { id: string; last_sign_in_at: string | null }[];
      return new Map(rows.map((u) => [u.id, u.last_sign_in_at]));
    },
  });
};


export const useUserDetails = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-details", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;

      // Get profile data (including new access fields)
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (profileError) throw profileError;

      // Get roles (pode ter múltiplas)
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (roleError && roleError.code !== "PGRST116") throw roleError;

      // Determinar role principal por prioridade
      const ROLE_PRIORITY: Record<string, number> = {
        admin: 1, manager: 2, coordenador: 3, closer: 4,
        closer_sombra: 5, financeiro: 6, rh: 7, sdr: 8, viewer: 9,
      };

      const primaryRole = roleData?.length 
        ? roleData.sort((a, b) => 
            (ROLE_PRIORITY[a.role] || 99) - (ROLE_PRIORITY[b.role] || 99)
          )[0].role 
        : null;

      const allUserRoles = (roleData?.map((r) => r.role) || []) as any[];

      // Get employment data
      const { data: employment, error: employmentError } = await supabase
        .from("user_employment_data")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (employmentError && employmentError.code !== "PGRST116") throw employmentError;

      return {
        ...profile,
        role: primaryRole || null,
        roles: allUserRoles,
        access_status: (profile as any).access_status as AccessStatus || 'ativo',
        blocked_until: (profile as any).blocked_until || null,
        last_login_at: (profile as any).last_login_at || null,
        squad: (profile as any).squad || null,
        can_book_r2: (profile as any).can_book_r2 || false,
        can_manage_agenda: (profile as any).can_manage_agenda ?? false,
        can_handle_no_show: (profile as any).can_handle_no_show ?? true,
        can_link_contract: (profile as any).can_link_contract ?? false,
        can_cancel_meeting: (profile as any).can_cancel_meeting ?? false,
        can_transfer_leads: (profile as any).can_transfer_leads ?? false,
        can_transfer_leads_bu: (profile as any).can_transfer_leads_bu ?? false,
        employment: employment || null,
      } as UserDetails;
    },
  });
};

export const useUserTargets = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-targets", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("user_targets")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as UserTarget[];
    },
  });
};

export const useUserFlags = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-flags", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("user_flags")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as UserFlag[];
    },
  });
};

export const useUserObservations = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-observations", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("user_observations")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as UserObservation[];
    },
  });
};

export const useUserPermissions = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-permissions", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("user_permissions")
        .select("*")
        .eq("user_id", userId);

      if (error) throw error;
      return data as UserPermission[];
    },
  });
};

// ===== NOVA QUERY: Integrações do usuário =====
export const useUserIntegrations = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-integrations", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;

      const { data, error } = await supabase
        .from("user_integrations")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      return data as UserIntegration | null;
    },
  });
};
