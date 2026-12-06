import { BuOwnerText, ownerTriggerClass, ownerContentClass, ownerItemClass } from '@/components/crm/BuOwnerText';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, UserPlus } from 'lucide-react';
import { useBulkTransfer } from '@/hooks/useBulkTransfer';
import { useBuOwnerOptions, tipoLabel } from '@/hooks/useBuOwnerOptions';

interface BulkTransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDealIds: string[];
  onSuccess: () => void;
  originId?: string | null;
}

export const BulkTransferDialog = ({
  open,
  onOpenChange,
  selectedDealIds,
  onSuccess,
  originId,
}: BulkTransferDialogProps) => {
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const bulkTransfer = useBulkTransfer();

  // Buscar usuários elegíveis para transferência (mesma BU/squad para SDR/Closer)
  const buQuery = useBuOwnerOptions(originId, open);
  const legacy = useQuery({
    queryKey: ['transfer-users-eligible'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_transferable_users');
      if (error) throw error;
      return (data || []) as Array<{
        id: string;
        email: string;
        full_name: string | null;
        role: string;
        squad: string[] | null;
      }>;
    },
    enabled: open && !originId,
  });
  const availableUsers: any[] | undefined = originId
    ? buQuery.data?.map((u) => ({ ...u, role: tipoLabel(u.tipo) || u.role.split(',')[0] }))
    : legacy.data;
  const loadingUsers = originId ? buQuery.isLoading : legacy.isLoading;
  const hasFora = !!buQuery.data?.some((u) => u.fora_da_bu) && !!originId;

  const handleTransfer = async () => {
    if (!selectedUser) return;

    const user = availableUsers?.find((u: any) => u.email === selectedUser);
    if (!user) return;

    await bulkTransfer.mutateAsync({
      dealIds: selectedDealIds,
      newOwnerEmail: user.email,
      newOwnerName: user.full_name || user.email,
      newOwnerProfileId: user.id,
    });

    setSelectedUser(null);
    onOpenChange(false);
    onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[calc(100vw-2rem)] sm:max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Transferir Leads em Massa
          </DialogTitle>
          <DialogDescription>
            Transferir {selectedDealIds.length} lead{selectedDealIds.length > 1 ? 's' : ''} para um novo responsável.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <label className="text-sm font-medium mb-2 block">
            Novo responsável
          </label>
          {hasFora && (
            <p className="text-xs text-amber-600 bg-amber-500/10 rounded-md p-2 mb-2">
              Você está vendo pessoas de outras BUs (acesso de admin).
            </p>
          )}
          <Select value={selectedUser || ''} onValueChange={setSelectedUser}>
            <SelectTrigger className={ownerTriggerClass}>
              <SelectValue placeholder="Selecione o responsável" />
            </SelectTrigger>
            <SelectContent className={ownerContentClass}>
              {loadingUsers ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : (
                availableUsers?.map((user: any) => (
                  <SelectItem key={user.id} value={user.email} className={ownerItemClass}>
                    <BuOwnerText name={user.full_name || user.email} email={user.email} label={user.role || ''} />
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={bulkTransfer.isPending}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleTransfer}
            disabled={!selectedUser || bulkTransfer.isPending}
          >
            {bulkTransfer.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Transferindo...
              </>
            ) : (
              `Transferir ${selectedDealIds.length} leads`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
