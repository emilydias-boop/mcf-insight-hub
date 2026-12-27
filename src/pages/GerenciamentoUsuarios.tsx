import { EstadoMcf } from "@/components/shared/EstadoMcf";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useUsers, useLastSignIns } from "@/hooks/useUsers";
import { UserStatsCards } from "@/components/user-management/UserStatsCards";
import { UserDetailsDrawer } from "@/components/user-management/UserDetailsDrawer";
import { CreateUserDialog } from "@/components/user-management/CreateUserDialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, Eye, Loader2, AlertTriangle } from "lucide-react";
import { ROLE_LABELS } from "@/types/user-management";
import { cn } from "@/lib/utils";

export default function GerenciamentoUsuarios() {
  const { data: users = [], isLoading } = useUsers();
  // Fonte de verdade do último acesso (auth.users). Sem ela, o alarme "nunca
  // logou" não é confiável e por isso não é exibido nem filtrável.
  const { data: signInMap, isSuccess: signInDataReady } = useLastSignIns();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const neverLoggedIn = (user: { user_id: string; last_login_at?: string | null }) => {
    if (!signInDataReady) return false;
    return !(signInMap?.get(user.user_id) || user.last_login_at);
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active) ||
      (statusFilter === "never_login" && neverLoggedIn(user));
    return matchesSearch && matchesRole && matchesStatus;
  });


  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Gerenciamento de Usuários</h1>
            <p className="text-muted-foreground">
              Gerencie contas de acesso, roles e permissões do sistema
            </p>
          </div>
          <CreateUserDialog />
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <UserStatsCards users={users} />

            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome ou email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <SelectValue placeholder="Filtrar por role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="sdr">SDR</SelectItem>
                    <SelectItem value="closer">Closer</SelectItem>
                    <SelectItem value="coordenador">Coordenador</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <SelectValue placeholder="Filtrar por status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="active">Ativos</SelectItem>
                    <SelectItem value="inactive">Inativos</SelectItem>
                    {signInDataReady && (
                      <SelectItem value="never_login">Nunca logaram</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md border border-border">
                <Table cartoes>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => {
                      const roleInfo = ROLE_LABELS[user.role || 'viewer'] || ROLE_LABELS.viewer;
                      return (
                        <TableRow key={user.user_id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar>
                                {(user as any).avatar_url && (
                                  <AvatarImage src={(user as any).avatar_url} alt={user.full_name || ""} className="object-cover" />
                                )}
                                <AvatarFallback className="bg-primary/10 text-primary">
                                  {user.full_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{user.full_name || "Sem nome"}</p>
                                <p className="text-sm text-muted-foreground">{user.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("text-xs", roleInfo.color)}>
                              {roleInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={user.is_active ? "default" : "secondary"}>
                                {user.is_active ? "Ativo" : "Inativo"}
                              </Badge>
                              {neverLoggedIn(user) && (
                                <Badge
                                  variant="outline"
                                  className="text-xs bg-amber-500/15 text-amber-500 border-amber-500/30"
                                >
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  Nunca logou
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedUserId(user.user_id)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Gerenciar
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {filteredUsers.length === 0 && (
                <EstadoMcf titulo="Nenhum usuário encontrado" className="mt-4">
                  Mude a busca ou os filtros para ver outros usuários.
                </EstadoMcf>
              )}
            </div>
          </>
        )}
      </div>

      <UserDetailsDrawer
        userId={selectedUserId}
        open={!!selectedUserId}
        onOpenChange={(open) => !open && setSelectedUserId(null)}
      />
    </RoleGuard>
  );
}
