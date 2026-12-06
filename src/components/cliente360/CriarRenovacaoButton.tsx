import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

// A pipeline 06 - Renovação usa o mesmo encaminhamento transacional das demais BUs.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function CriarRenovacaoButton({ dealId, onConcluido, size = 'sm', variant = 'outline' }: {
  dealId: string | null | undefined;
  onConcluido?: (dealDestinoId: string) => void;
  size?: 'default' | 'sm' | 'lg' | 'icon';
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
}) {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      if (!dealId) throw new Error('Cliente sem cartão no Pós-Venda para usar o encaminhamento existente.');
      const { data, error } = await db.rpc('pos_venda_encaminhar_bu', { p_deal_id: dealId, p_bu: 'renovacao' });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (destinoId) => {
      toast.success('Oportunidade criada ou localizada na pipeline 06 - Renovação.');
      qc.invalidateQueries({ queryKey: ['renovacao-oportunidades'] });
      qc.invalidateQueries({ queryKey: ['c360-extra'] });
      onConcluido?.(destinoId);
    },
    onError: (e: Error) => toast.error(e.message || 'Não foi possível criar a oportunidade de renovação.'),
  });

  return (
    <Button
      size={size}
      variant={variant}
      disabled={!dealId || mutation.isPending}
      title={dealId ? 'Encaminhar para a pipeline 06 - Renovação' : 'Disponível para clientes com cartão no Pós-Venda'}
      onClick={() => mutation.mutate()}
    >
      {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Criar oportunidade
    </Button>
  );
}
