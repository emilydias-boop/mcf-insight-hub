import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { RADAR_LEILOES_ORIGIN_ID } from '@/lib/radarLeiloes';
import { EVENTO_ABRIR_CARD_RADAR, exemploAlertaRadar } from '@/lib/radarLeiloesAlerta';

/**
 * Só na tela de Negócios da BU Radar de Leilões: abre o detalhe do card pedido pelo alerta
 * e, para admin, mostra a prévia do alerta com o card mais recente (não grava nada e não avisa ninguém).
 */
export function RadarNegociosExtras({ onAbrirCard }: { onAbrirCard: (dealId: string) => void }) {
  const { allRoles } = useAuth();
  const [carregando, setCarregando] = useState(false);
  const admin = ((allRoles as string[] | undefined) ?? []).includes('admin');

  useEffect(() => {
    const ouvir = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (id) onAbrirCard(id); };
    window.addEventListener(EVENTO_ABRIR_CARD_RADAR, ouvir);
    return () => window.removeEventListener(EVENTO_ABRIR_CARD_RADAR, ouvir);
  }, [onAbrirCard]);

  if (!admin) return null;
  const verExemplo = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('crm_deals').select('id, name, custom_fields, created_at')
      .eq('origin_id', RADAR_LEILOES_ORIGIN_ID).order('created_at', { ascending: false }).limit(1);
    setCarregando(false);
    if (error) { toast.error('Não foi possível carregar o exemplo do alerta.'); return; }
    const d = data?.[0];
    if (!d) { toast.info('Ainda não há card nesta pipeline para usar de exemplo.'); return; }
    exemploAlertaRadar.mostrar({ id: `exemplo-${d.id}`, deal_id: d.id, criado_em: d.created_at, nome: d.name, radar: (d.custom_fields as { radar?: unknown } | null)?.radar ?? null });
  };
  return (
    <Button type="button" variant="ghost" size="sm" disabled={carregando} onClick={verExemplo}
      className="h-7 px-2 text-xs font-normal text-muted-foreground" title="Mostra o alerta só para você, com o card mais recente. Nada é gravado.">
      <Eye className="mr-1 h-3.5 w-3.5" aria-hidden />Ver exemplo do alerta
    </Button>
  );
}
