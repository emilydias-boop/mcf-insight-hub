import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { CalendarDays, Ticket, Gavel, Send, Crosshair } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { mesAtualSP, mesesHistoricos, mesSemRegistro, rotuloMes, rotuloTipoLance } from '@/lib/relatorioCota';
import { HarveySyncPainel } from './HarveySyncPainel';
import { rotuloLanceSugerido } from '@/lib/consultaLoteriaResultado';
import { SITUACAO_HARVEY, STATUS_COTA_HARVEY, type RelatorioCotaV2 } from '@/lib/harveyCotasSync';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (d?: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '—');

export function RelatorioCotaTab() {
  const [busca, setBusca] = useState('');
  const [cardId, setCardId] = useState<string | null>(null);
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin');
  const qc = useQueryClient();
  const mesAtual = mesAtualSP();

  const { data: cotas = [] } = useQuery({
    queryKey: ['relatorio-cota-busca', busca],
    enabled: busca.trim().length >= 2,
    queryFn: async () => {
      const t = busca.trim().replace(/[%,()]/g, '');
      const { data, error } = await supabase.from('consortium_cards')
        .select('id, nome_completo, razao_social, grupo, cota')
        .or(`nome_completo.ilike.%${t}%,razao_social.ilike.%${t}%,grupo.eq.${t},cota.eq.${t}`)
        .limit(30);
      if (error) throw error;
      return data;
    },
  });

  const { data: rel, isLoading, error: erroRelatorio } = useQuery({
    queryKey: ['relatorio-cota', cardId],
    enabled: !!cardId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('consorcio_relatorio_cota_v2', { p_card_id: cardId });
      if (error) throw error;
      return data as unknown as RelatorioCotaV2;
    },
  });

  const meses = useMemo(() => (rel ? mesesHistoricos(rel.meses, mesAtual) : []), [rel, mesAtual]);

  const enviar = useMutation({
    mutationFn: async (ids: string[]) => {
      const { data, error } = await supabase.functions.invoke('harvey-relatorio-cota', { body: { card_ids: ids, mes_referencia: mesAtual } });
      if (error) {
        const ctx = await (error as any).context?.json?.().catch(() => null);
        throw new Error(ctx?.erro === 'harvey_nao_configurado' ? 'Endereço e chave do HARVEY ainda não foram configurados.' : error.message);
      }
      return data;
    },
    onSuccess: (d: any) => {
      const ok = d.resultados.filter((r: any) => r.status === 'enviado').length;
      toast.success(`${ok} de ${d.resultados.length} cota(s) enviada(s) ao HARVEY`);
      qc.invalidateQueries({ queryKey: ['harvey-cotas-painel'] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {isAdmin && <HarveySyncPainel onSelecionarCota={setCardId} />}
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card>
        <CardHeader><CardTitle className="text-base">Buscar cota</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Input placeholder="Cliente, grupo ou cota" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <div className="max-h-[520px] overflow-auto space-y-1">
            {cotas.map((c) => (
              <button key={c.id} onClick={() => setCardId(c.id)}
                className={`w-full text-left rounded-md px-2 py-1.5 text-sm hover:bg-muted ${cardId === c.id ? 'bg-muted' : ''}`}>
                <div className="font-medium truncate">{c.nome_completo || c.razao_social || 'Sem nome'}</div>
                <div className="text-xs text-muted-foreground">Grupo {c.grupo ?? '—'} • Cota {c.cota ?? '—'}</div>
              </button>
            ))}
            {busca.trim().length >= 2 && cotas.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma cota encontrada.</p>}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {!cardId && <p className="text-sm text-muted-foreground">Escolha uma cota para ver a prévia do que o cliente vai receber no HARVEY.</p>}
        {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
        {erroRelatorio && <p role="alert" className="text-sm text-destructive">Não foi possível carregar a cota. {erroRelatorio.message}</p>}
        {rel && (
          <>
            <Card>
              <CardContent className="pt-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Acompanhamento da sua cota</p>
                  <h2 className="text-xl font-semibold">{rel.cota.cliente}</h2>
                  <p className="text-sm text-muted-foreground">Grupo {rel.cota.grupo} • Cota {rel.cota.cota} • Crédito {brl(Number(rel.cota.valor_credito))}</p>
                  <div className="flex flex-wrap gap-2 mt-2"><Badge variant="outline">{STATUS_COTA_HARVEY[rel.cota.status]}</Badge><Badge variant="secondary">{rel.cota.tipo_produto_label ?? 'Produto não informado'}</Badge></div>
                  {isAdmin && !rel.cota.documento && <p className="text-sm text-destructive mt-2">Sem documento no cadastro — o HARVEY pode não identificar o cliente.</p>}
                  {rel.cota.data_contemplacao && <Badge className="mt-2">Contemplada em {dataBR(rel.cota.data_contemplacao)}</Badge>}
                </div>
                {isAdmin && (
                  <Button onClick={() => enviar.mutate([rel.cota.id])} disabled={enviar.isPending}>
                    <Send className="h-4 w-4 mr-2" />Enviar ao HARVEY
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card><CardHeader><CardTitle className="text-base">Adimplência da cota</CardTitle></CardHeader><CardContent className="space-y-3 text-sm">
              <Badge variant={rel.adimplencia.situacao === 'em_atraso' ? 'destructive' : 'outline'}>{SITUACAO_HARVEY[rel.adimplencia.situacao]}</Badge>
              <div className="grid sm:grid-cols-3 gap-3">
                <div><p className="text-muted-foreground">Parcelas pagas / total</p><p className="font-medium">{rel.adimplencia.parcelas_pagas} / {rel.adimplencia.parcelas_total}</p></div>
                <div><p className="text-muted-foreground">Valor pago</p><p className="font-medium">{brl(Number(rel.adimplencia.valor_pago))}</p></div>
                <div><p className="text-muted-foreground">Parcelas do cliente em atraso</p><p className="font-medium">{rel.adimplencia.parcelas_em_atraso} · {brl(Number(rel.adimplencia.valor_em_atraso))}</p></div>
              </div>
              <p className="text-muted-foreground">{rel.adimplencia.proxima_parcela ? `Próxima parcela: nº ${rel.adimplencia.proxima_parcela.numero} · ${dataBR(rel.adimplencia.proxima_parcela.vencimento)} · ${brl(Number(rel.adimplencia.proxima_parcela.valor))}` : 'Nenhuma próxima parcela registrada.'}</p>
              <p className="text-xs text-muted-foreground">Cronograma integral, incluindo parcelas da MCF. Atraso e próxima parcela consideram só as parcelas do cliente.</p>
            </CardContent></Card>

            {meses.length === 0 && <p className="text-sm text-muted-foreground">Nenhum mês com registro desde a contratação.</p>}
            {meses.map((m) => (
              <Card key={m.mes}>
                <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base capitalize">{rotuloMes(m.mes)}</CardTitle>
                  {mesSemRegistro(m) && <Badge variant="outline">Sem registro</Badge>}
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-3 text-sm">
                  <div className="flex gap-2"><CalendarDays className="h-4 w-4 mt-0.5 text-primary" />
                    <div><p className="text-muted-foreground">Assembleia</p>
                      <p className="font-medium">{m.assembleia ? `Nº ${m.assembleia.numero} • ${dataBR(m.assembleia.data)}` : '—'}</p></div></div>
                  <div className="flex gap-2"><Ticket className="h-4 w-4 mt-0.5 text-primary" />
                    <div><p className="text-muted-foreground">Loteria Federal</p>
                      <p className="font-medium">{m.loteria ? m.loteria.numero : '—'}</p>
                      {m.loteria?.aplicado && m.loteria.aplicado !== m.loteria.numero && <p className="text-xs text-muted-foreground">Aplicado ao grupo: {m.loteria.aplicado}</p>}</div></div>
                  <div className="flex gap-2"><Gavel className="h-4 w-4 mt-0.5 text-primary" />
                    <div className="space-y-1"><p className="text-muted-foreground">Lances</p>
                      {m.lances.length === 0 ? <p className="font-medium">—</p> : m.lances.map((l, i) => (
                        <p key={i} className="font-medium">{rotuloTipoLance(l.tipo)} • {Number(l.percentual).toLocaleString('pt-BR')}% ({brl(Number(l.valor))}) • chance {l.chance}</p>
                      ))}
                      {m.resultados.map((r, i) => <p key={i} className="text-xs text-muted-foreground">Resultado: {r.modalidade ?? '—'}{r.percentual ? ` ${r.percentual}%` : ''}</p>)}</div></div>
                  {m.posicionamento && (
                    <div className="flex gap-2 sm:col-span-3 border-t pt-3" data-testid={`posicionamento-${m.mes}`}><Crosshair className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                      <div className="space-y-1 min-w-0"><p className="text-muted-foreground">Posicionamento da cota no sorteio</p>
                        <p className="font-medium">
                          {m.posicionamento.posicao != null ? `${m.posicionamento.posicao}º` : '—'}{m.posicionamento.vagas != null ? ` para ${m.posicionamento.vagas} vaga(s) estimada(s)` : ''} • distância {m.posicionamento.distancia}{m.posicionamento.faixa_aplicada ? ` (faixa ${m.posicionamento.faixa_aplicada})` : ''}
                        </p>
                        <p className="font-medium">
                          Chance: {m.posicionamento.chance_label ?? '—'}{m.posicionamento.chance_percent != null ? ` ${Number(m.posicionamento.chance_percent).toLocaleString('pt-BR')}%` : ''} • Lance sugerido: {rotuloLanceSugerido(m.posicionamento)}{Number(m.posicionamento.valor_lance) > 0 ? ` (${brl(Number(m.posicionamento.valor_lance))})` : ''}
                        </p>
                        <p className="text-xs text-muted-foreground">Número aplicado ao grupo: {m.posicionamento.numero_aplicado ?? m.posicionamento.numero_loteria} • consulta de {dataBR(m.posicionamento.consultado_em)}</p></div></div>
                  )}
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
      </div>
    </div>
  );
}
