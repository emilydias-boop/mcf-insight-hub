import { BuOwnerText, ownerTriggerClass, ownerContentClass, ownerItemClass } from '@/components/crm/BuOwnerText';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCRMOrigins } from '@/hooks/useCRMData';
import { useBuOwnerOptions, tipoLabel } from '@/hooks/useBuOwnerOptions';
import { BuOwnerNotice } from '@/components/crm/BuOwnerNotice';

interface DuplicateToInsideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  onConfirm: (ownerEmail: string, ownerProfileId: string, stageId: string, originId: string) => void;
  isLoading: boolean;
}

export const DuplicateToInsideDialog = ({
  open,
  onOpenChange,
  selectedCount,
  onConfirm,
  isLoading,
}: DuplicateToInsideDialogProps) => {
  const [selectedSdr, setSelectedSdr] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedOrigin, setSelectedOrigin] = useState('');

  // Responsáveis da BU da pipeline de destino
  const { data: buOpts } = useBuOwnerOptions(selectedOrigin || null, open);
  const { data: legacySdrs = [] } = useQuery({
    queryKey: ['sdr-profiles-for-duplicate'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role, profiles!user_roles_user_id_profiles_fkey(id, full_name, email)')
        .in('role', ['sdr', 'closer', 'admin', 'manager']);
      if (error) throw error;
      return (data || [])
        .filter((r: any) => r.profiles?.full_name)
        .map((r: any) => ({
          id: r.profiles.id as string,
          name: r.profiles.full_name as string,
          email: r.profiles.email as string,
          role: r.role as string,
        }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name));
    },
    enabled: open && !selectedOrigin,
  });
  const sdrs = selectedOrigin ? (buOpts || []).map((o) => ({
    id: o.id, name: o.full_name || o.email, email: o.email,
    role: o.fora_da_bu ? 'Fora da BU' : (tipoLabel(o.tipo) || o.role.split(',')[0] || '-'),
  })) : legacySdrs;

  // Fetch all pipelines (origins) — flattened
  const { data: originsTree } = useCRMOrigins();
  const flatOrigins = (originsTree || []).flatMap((group: any) => {
    if (group.children && group.children.length > 0) {
      return group.children.map((child: any) => ({
        id: child.id,
        name: `${group.name} › ${child.name}`,
      }));
    }
    return [{ id: group.id, name: group.name }];
  });

  // Fetch stages for the selected pipeline
  const { data: stages = [] } = useQuery({
    queryKey: ['stages-for-duplicate', selectedOrigin],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('crm_stages')
        .select('id, stage_name, stage_order')
        .eq('origin_id', selectedOrigin)
        .order('stage_order');
      if (error) throw error;
      return data || [];
    },
    enabled: open && !!selectedOrigin,
  });

  // Auto-select first stage when stages load / origin changes
  useEffect(() => {
    if (stages.length > 0 && !selectedStage) {
      setSelectedStage(stages[0].id);
    }
  }, [stages, selectedStage]);

  // Reset stage when origin changes
  useEffect(() => {
    setSelectedStage('');
  }, [selectedOrigin]);

  const handleConfirm = () => {
    const sdr = sdrs.find((s: any) => s.id === selectedSdr);
    if (!sdr || !selectedStage || !selectedOrigin) return;
    onConfirm(sdr.email, sdr.id, selectedStage, selectedOrigin);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[calc(100vw-2rem)] sm:max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Duplicar para outra Pipeline</DialogTitle>
          <DialogDescription>
            {selectedCount} contato{selectedCount > 1 ? 's' : ''} será(ão) duplicado(s) como novos deals na pipeline escolhida.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-foreground">Pipeline destino</label>
            <Select value={selectedOrigin} onValueChange={setSelectedOrigin}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a pipeline..." />
              </SelectTrigger>
              <SelectContent>
                {flatOrigins.map((o: any) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-foreground">Responsável</label>
            <BuOwnerNotice options={selectedOrigin ? buOpts : undefined} />
            <Select value={selectedSdr} onValueChange={setSelectedSdr}>
              <SelectTrigger className={ownerTriggerClass}>
                <SelectValue placeholder="Selecione o responsável..." />
              </SelectTrigger>
              <SelectContent className={ownerContentClass}>
                {sdrs.map((sdr: any) => (
                  <SelectItem key={sdr.id} value={sdr.id} className={ownerItemClass}>
                    <BuOwnerText name={sdr.name} email={sdr.email} label={sdr.role} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-foreground">Estágio</label>
            <Select value={selectedStage} onValueChange={setSelectedStage} disabled={!selectedOrigin}>
              <SelectTrigger>
                <SelectValue placeholder={selectedOrigin ? 'Selecione o estágio...' : 'Selecione a pipeline primeiro'} />
              </SelectTrigger>
              <SelectContent>
                {stages.map(stage => (
                  <SelectItem key={stage.id} value={stage.id}>
                    {stage.stage_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!selectedSdr || !selectedStage || !selectedOrigin || isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Duplicando...
              </>
            ) : (
              `Duplicar ${selectedCount} contato${selectedCount > 1 ? 's' : ''}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
