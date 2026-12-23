import { formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { RADAR_LEILOES_ETIQUETA, brl, cidadeUf, lerRadarResumo, rotuloContagemRadar } from '@/lib/radarLeiloes';

/** Bloco do card do kanban da BU Radar de Leilões. Só lê custom_fields.radar; não busca nada. */
export function RadarKanbanResumo({ customFields }: { customFields: unknown }) {
  const r = lerRadarResumo(customFields);
  const u = r?.ultimoPedido ?? null;
  const local = cidadeUf(u?.cidade, u?.uf);
  const desde = u?.pedido_em ? formatDistanceToNowStrict(new Date(u.pedido_em), { locale: ptBR }) : null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1 flex-wrap">
        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary/50 text-primary">
          {RADAR_LEILOES_ETIQUETA}
        </Badge>
        {r?.novoPedidoEm && (
          <Badge className="text-[10px] px-1.5 py-0 bg-amber-500 text-black hover:bg-amber-500" title="Chegou um pedido novo neste card em atendimento">
            Novo pedido
          </Badge>
        )}
        {r?.pedidoRetirado && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-destructive/50 text-destructive">
            Pedido retirado pelo cliente
          </Badge>
        )}
      </div>
      {r && (
        <p className="text-xs text-foreground/80">{rotuloContagemRadar(r.pedidosAtivos, r.carteiraTotal)}</p>
      )}
      {u && (
        <div className="rounded-md border border-border/60 bg-muted/30 px-2 py-1.5 text-xs">
          <p className="font-medium truncate" title={u.titulo ?? undefined}>{u.titulo ?? `Imóvel ${u.imovel_id ?? ''}`}</p>
          <p className="text-muted-foreground truncate">
            {[local || null, u.preco !== null ? brl(u.preco) : null].filter(Boolean).join(' · ') || '—'}
          </p>
          {desde && <p className="text-muted-foreground">Pedido há {desde}</p>}
        </div>
      )}
    </div>
  );
}
