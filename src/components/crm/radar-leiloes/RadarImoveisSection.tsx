import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { brl, cidadeUf, lerRadarResumo, percentualAbaixoAvaliacao, rotuloContagemRadar, urlCaixa } from '@/lib/radarLeiloes';

interface RadarImovel {
  id: string;
  imovel_id: string;
  titulo: string | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  modalidade: string | null;
  preco: number | null;
  avaliacao: number | null;
  etapa_cliente: string | null;
  pedido_mcf: boolean;
  pedido_em: string | null;
  situacao_pedido: string | null;
  ja_pedido: boolean;
  removido: boolean;
}

const dataHora = (iso: string | null) => (iso ? format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—');

function ImovelCard({ im, destaque }: { im: RadarImovel; destaque: boolean }) {
  const pct = percentualAbaixoAvaliacao(im.preco, im.avaliacao);
  const url = urlCaixa(im.imovel_id);
  const local = cidadeUf(im.cidade, im.uf);
  return (
    <div className={`rounded-lg border p-3 space-y-2 ${destaque ? 'border-primary/50 bg-primary/5' : 'border-border'} ${im.removido ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium break-words">{im.titulo ?? `Imóvel ${im.imovel_id}`}</p>
          <p className="text-xs text-muted-foreground break-words">
            {[im.endereco, im.bairro, local || null].filter(Boolean).join(' · ') || 'Endereço não informado'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {im.removido && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Saiu da carteira</Badge>}
          {!im.removido && !im.pedido_mcf && im.ja_pedido && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-destructive/50 text-destructive">Pedido retirado</Badge>
          )}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <div><dt className="text-muted-foreground">Modalidade</dt><dd>{im.modalidade ?? '—'}</dd></div>
        <div><dt className="text-muted-foreground">Etapa do cliente</dt><dd>{im.etapa_cliente ?? '—'}</dd></div>
        <div><dt className="text-muted-foreground">Preço</dt><dd className="font-medium">{brl(im.preco)}</dd></div>
        <div><dt className="text-muted-foreground">Avaliação</dt><dd>{brl(im.avaliacao)}</dd></div>
        <div>
          <dt className="text-muted-foreground">Abaixo da avaliação</dt>
          <dd className={pct !== null && pct > 0 ? 'text-emerald-500 font-medium' : ''}>{pct === null ? '—' : `${pct.toLocaleString('pt-BR')}%`}</dd>
        </div>
        <div><dt className="text-muted-foreground">Data do pedido</dt><dd>{dataHora(im.pedido_em)}</dd></div>
      </dl>
      {url && (
        <Button asChild variant="outline" size="sm" className="h-7 text-xs">
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
            Abrir na Caixa
          </a>
        </Button>
      )}
    </div>
  );
}

/** Seção "Imóveis do Radar" do detalhe do card (somente leitura; os dados vêm do HARVEY). */
export function RadarImoveisSection({ dealId, customFields, onChanged }: { dealId: string; customFields: unknown; onChanged?: () => void }) {
  const qc = useQueryClient();
  const resumo = lerRadarResumo(customFields);

  const { data, isLoading, error } = useQuery({
    queryKey: ['radar-leiloes-imoveis', dealId],
    queryFn: async (): Promise<RadarImovel[]> => {
      const { data, error } = await (supabase as any)
        .from('radar_leiloes_imoveis')
        .select('id, imovel_id, titulo, endereco, bairro, cidade, uf, modalidade, preco, avaliacao, etapa_cliente, pedido_mcf, pedido_em, situacao_pedido, ja_pedido, removido')
        .eq('deal_id', dealId)
        .order('pedido_em', { ascending: false, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as RadarImovel[];
    },
  });

  const marcarVisto = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any).rpc('radar_leiloes_marcar_visto', { p_deal_id: dealId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['kanban'] });
      qc.invalidateQueries({ queryKey: ['crm-deals'] });
      qc.invalidateQueries({ queryKey: ['crm-deal', dealId] });
      onChanged?.();
    },
    onError: () => toast.error('Não foi possível marcar o pedido como visto.'),
  });

  const imoveis = data ?? [];
  const pedidos = imoveis.filter((i) => i.pedido_mcf && !i.removido);
  const outros = imoveis.filter((i) => !(i.pedido_mcf && !i.removido));

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-semibold">Imóveis do Radar</h3>
        {resumo && <span className="text-xs text-muted-foreground">{rotuloContagemRadar(resumo.pedidosAtivos, resumo.carteiraTotal)}</span>}
      </div>

      {resumo?.novoPedidoEm && (
        <Alert className="border-amber-500/60 bg-amber-500/10">
          <AlertDescription className="flex items-center justify-between gap-2 flex-wrap text-sm">
            <span>Chegou um pedido novo em {dataHora(resumo.novoPedidoEm)}.</span>
            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={marcarVisto.isPending} onClick={() => marcarVisto.mutate()}>
              {marcarVisto.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Marcar como visto
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {resumo?.pedidoRetirado && (
        <Alert variant="destructive">
          <AlertDescription className="text-sm">Pedido retirado pelo cliente — não há pedido ativo à MCF neste momento.</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <p className="text-xs text-muted-foreground">Carregando imóveis…</p>
      ) : error ? (
        <p className="text-xs text-destructive">Não foi possível carregar os imóveis deste card.</p>
      ) : (
        <>
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">Pedidos à MCF ({pedidos.length})</h4>
            {pedidos.length === 0
              ? <p className="text-xs text-muted-foreground">Nenhum pedido ativo.</p>
              : pedidos.map((im) => <ImovelCard key={im.id} im={im} destaque />)}
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Outros imóveis da carteira ({outros.length})</h4>
            {outros.length === 0
              ? <p className="text-xs text-muted-foreground">Nenhum outro imóvel na carteira.</p>
              : outros.map((im) => <ImovelCard key={im.id} im={im} destaque={false} />)}
          </div>
        </>
      )}
    </section>
  );
}
