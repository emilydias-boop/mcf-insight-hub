import { BuOwnerText } from '@/components/crm/BuOwnerText';
import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Loader2, Search, Shuffle, Users } from 'lucide-react';
import { useBuOwnerOptionsMulti, tipoLabel } from '@/hooks/useBuOwnerOptions';
import { BuOwnerNotice } from '@/components/crm/BuOwnerNotice';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDealIds: string[];
  originId?: string | null;
  /** Pipelines dos cartões selecionados (preferido a originId) */
  originIds?: string[];
  onSuccess: () => void;
}

interface SdrUser {
  id: string;
  email: string;
  full_name: string | null;
  tipo?: 'gerente' | 'onboarding' | 'bu' | 'fora';
}

export const BulkDistributeSdrsDialog = ({
  open,
  onOpenChange,
  selectedDealIds,
  originId,
  originIds,
  onSuccess,
}: Props) => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [shuffle, setShuffle] = useState(true);
  const [running, setRunning] = useState(false);

  // Lista filtrada pela BU de cada cartão selecionado (união se forem BUs diferentes)
  const pipelineIds = originIds?.filter(Boolean).length ? originIds.filter(Boolean) : [originId].filter(Boolean);
  const hasPipeline = pipelineIds.length > 0;
  const { data: buOpts, isLoading: buLoading } = useBuOwnerOptionsMulti(pipelineIds, open);
  const { data: legacySdrs = [], isLoading: legacyLoading } = useQuery({
    queryKey: ['bulk-distribute-sdrs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, user_roles!inner(role)')
        .eq('access_status', 'ativo')
        .in('user_roles.role', ['sdr', 'closer', 'coordenador', 'manager', 'admin'])
        .order('full_name');
      if (error) throw error;
      return (data || []) as unknown as (SdrUser & { user_roles: any })[];
    },
    enabled: open && !hasPipeline,
  });
  const isLoading = hasPipeline ? buLoading : legacyLoading;
  const sdrs = useMemo<SdrUser[]>(
    () => hasPipeline
      ? (buOpts || []).map((o) => ({ ...o, full_name: o.full_name || o.email }))
      : legacySdrs,
    [hasPipeline, buOpts, legacySdrs],
  );

  useEffect(() => {
    if (!open) {
      setSearch('');
      setPicked(new Set());
      setShuffle(true);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sdrs;
    return sdrs.filter(
      (s) =>
        (s.full_name || '').toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q),
    );
  }, [sdrs, search]);

  const pickedList = useMemo(
    () => sdrs.filter((s) => picked.has(s.id)),
    [sdrs, picked],
  );

  const total = selectedDealIds.length;
  const per = pickedList.length > 0 ? Math.floor(total / pickedList.length) : 0;
  const remainder = pickedList.length > 0 ? total % pickedList.length : 0;

  const togglePick = (id: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setPicked((prev) => {
      const next = new Set(prev);
      filtered.forEach((s) => next.add(s.id));
      return next;
    });
  };

  const clearAll = () => setPicked(new Set());

  const handleDistribute = async () => {
    if (pickedList.length === 0 || total === 0) return;
    setRunning(true);

    const order = shuffle
      ? [...selectedDealIds].sort(() => Math.random() - 0.5)
      : selectedDealIds;

    let success = 0;
    let failed = 0;
    const userName =
      user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Sistema';

    try {
      for (let i = 0; i < order.length; i++) {
        const dealId = order[i];
        const sdr = pickedList[i % pickedList.length];

        const { error } = await supabase
          .from('crm_deals')
          .update({
            owner_id: sdr.email,
            owner_profile_id: sdr.id,
          })
          .eq('id', dealId);

        if (error) {
          failed++;
          continue;
        }

        await supabase.from('deal_activities').insert({
          deal_id: dealId,
          activity_type: 'owner_change',
          description: `Distribuído para ${sdr.full_name || sdr.email} (distribuição em massa)`,
          user_id: user?.id,
          metadata: {
            new_owner: sdr.email,
            new_owner_name: sdr.full_name || sdr.email,
            transferred_by: userName,
            bulk_distribute: true,
          },
        });
        success++;
      }

      if (success > 0)
        toast.success(
          `${success} lead(s) distribuídos entre ${pickedList.length} responsável(eis)`,
        );
      if (failed > 0) toast.warning(`${failed} lead(s) falharam`);
      qc.invalidateQueries({ queryKey: ['crm-deals'] });
      onOpenChange(false);
      onSuccess();
    } catch (e: any) {
      toast.error('Erro na distribuição: ' + (e?.message || ''));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[calc(100vw-2rem)] sm:max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shuffle className="h-5 w-5" /> Distribuir entre SDRs
          </DialogTitle>
          <DialogDescription>
            Distribuir {total} lead(s) em round-robin entre os responsáveis selecionados.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar SDR / Closer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {pickedList.length} selecionado(s) · {filtered.length} disponíveis
            </span>
            <div className="flex gap-2">
              <button
                onClick={selectAllVisible}
                className="text-primary hover:underline"
                type="button"
              >
                Selecionar visíveis
              </button>
              <button
                onClick={clearAll}
                className="text-muted-foreground hover:underline"
                type="button"
              >
                Limpar
              </button>
            </div>
          </div>

          <BuOwnerNotice options={hasPipeline ? buOpts : undefined} />
          <div className="h-56 min-w-0 overflow-y-auto border rounded-md">
            <div className="p-1">
              {isLoading ? (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  Carregando...
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  Nenhum responsável encontrado
                </div>
              ) : (
                filtered.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer"
                  >
                    <Checkbox
                      checked={picked.has(s.id)}
                      onCheckedChange={() => togglePick(s.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <BuOwnerText name={s.full_name || s.email} email={s.email} label={s.tipo ? tipoLabel(s.tipo) : undefined} />
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          {pickedList.length > 0 && (
            <div className="bg-muted/50 rounded-md p-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                {total} leads → {pickedList.length} responsáveis (~{per}
                {remainder > 0 ? `-${per + 1}` : ''} cada)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {pickedList.map((s, i) => {
                  const count = per + (i < remainder ? 1 : 0);
                  return (
                    <span
                      key={s.id}
                      className="inline-flex max-w-full flex-wrap break-words [overflow-wrap:anywhere] items-center gap-1 text-xs bg-background border rounded-full px-2 py-0.5"
                    >
                      {s.full_name || s.email.split('@')[0]}
                      <span className="text-muted-foreground">({count})</span>
                    </span>
                  );
                })}
              </div>
              <label className="flex items-center gap-2 text-xs">
                <Checkbox
                  checked={shuffle}
                  onCheckedChange={(v) => setShuffle(v === true)}
                />
                Embaralhar ordem dos leads (mais justo)
              </label>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={running}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleDistribute}
            disabled={pickedList.length === 0 || running}
          >
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Distribuindo...
              </>
            ) : (
              `Distribuir ${total} lead(s)`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
