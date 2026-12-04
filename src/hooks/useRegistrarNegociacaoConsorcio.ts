import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { registrarNegociacaoAposBaixa, type NegociacaoPagamento, type ParcelaNegociacao } from '@/lib/consorcioNegociacao';

export function useRegistrarNegociacaoConsorcio() {
  const qc = useQueryClient();
  return (parcelas: ParcelaNegociacao[], negociacao: NegociacaoPagamento) => registrarNegociacaoAposBaixa(parcelas, negociacao, async linhas => {
    const { error } = await supabase.from('consorcio_cobranca_negociacoes').insert(linhas);
    if (error) throw error;
  }, () => toast.warning('Pagamento confirmado, mas a negociação não foi registrada. Avise o gestor.'), () => qc.invalidateQueries({ queryKey: ['consorcio-cobranca'] }));
}