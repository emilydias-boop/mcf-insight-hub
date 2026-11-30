import { useQuery } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Link2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { acessoVinculado } from '@/lib/acessoVinculado';

// Avoid expanding the generated database's hundreds of relationships for two
// scalar read projections. This retains the same authenticated/RLS client.
const readClient: SupabaseClient = supabase;

export function AcessoVinculadoBadge({ deal }: { deal: unknown }) {
  const vinculo = acessoVinculado(deal);
  const { data } = useQuery({
    queryKey: ['pos-venda-acesso-vinculado', vinculo?.vinculoId, vinculo?.transacaoId],
    enabled: !!vinculo,
    staleTime: 60_000,
    queryFn: async () => {
      // All reads preserve existing RLS; never request CPF or consent documents.
      if (vinculo?.vinculoId) {
        const { data: row, error } = await readClient.from('pos_venda_vinculos_terceiros')
          .select('status,payload->titular->>nome')
          .eq('vinculo_harvey_id', vinculo.vinculoId).maybeSingle();
        if (!error && row) return { nome: typeof row.nome === 'string' ? row.nome : null, revogado: row.status === 'revogado' };
      }
      // Managers can read HARVEY's display name; other staff use the purchase
      // name only when their unchanged transaction permissions allow it.
      if (vinculo?.transacaoId) {
        const { data: tx } = await readClient.from('hubla_transactions')
          .select('customer_name').eq('id', vinculo.transacaoId).maybeSingle();
        if (tx) return { nome: typeof tx.customer_name === 'string' ? tx.customer_name : null, revogado: false };
      }
      return { nome: null, revogado: false };
    },
  });
  if (!vinculo) return null;
  const nome = data?.nome?.trim();
  return (
    <div className="flex min-w-0 max-w-full flex-wrap gap-1" aria-label="Vínculo com titular da compra">
      <Badge variant={data?.revogado ? 'outline' : 'secondary'} className="gap-1 text-[10px] px-1.5 py-0">
        <Link2 className="h-3 w-3 shrink-0" />
        {data?.revogado ? 'Acesso vinculado revogado' : 'Acesso vinculado'}
      </Badge>
      <Badge variant="outline" className="min-w-0 max-w-full gap-1 whitespace-normal break-words text-[10px] px-1.5 py-0" title="Compra realizada em nome de outro titular; vínculo recebido pelo HARVEY.">
        <Link2 className="h-3 w-3 shrink-0" />
        <span>{nome ? `Acesso via titular: ${nome}` : 'Compra em nome de outro titular'}</span>
      </Badge>
    </div>
  );
}