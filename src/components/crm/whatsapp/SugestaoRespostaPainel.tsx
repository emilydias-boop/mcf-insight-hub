// Sugestão de resposta da IA para a conversa espelhada. Nada é enviado pelo sistema: a SDR copia e envia pelo celular.
// Só chama a IA no clique (useMutation); nunca sozinho.
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { AlertTriangle, Check, Copy, Loader2, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type EtapaSpin = 'situacao' | 'problema' | 'implicacao' | 'necessidade' | 'agendamento';
interface OpcaoSugestao { texto: string; etapa_spin: EtapaSpin; porque: string; base: string }
interface Sugestao { ok: true; sugestao_id: string; leitura: string; alerta: string; opcoes: OpcaoSugestao[] }

const ETAPAS: Record<EtapaSpin, string> = { situacao: 'Situação', problema: 'Problema', implicacao: 'Implicação', necessidade: 'Necessidade', agendamento: 'Agendamento' };

function mensagemErro(erro?: string, motivo?: string) {
  switch (erro) {
    case 'sugestao_desligada': return 'A sugestão de resposta está desligada no momento.';
    case 'ia_nao_configurada': return 'A IA ainda não está configurada.';
    case 'limite': return motivo === 'pendente' ? 'Já tem uma sugestão sendo gerada nesta conversa. Aguarde.' : 'Você atingiu o limite de sugestões. Tente mais tarde.';
    case 'ia_ocupada': return 'A IA está ocupada. Tente de novo em alguns segundos.';
    case 'sugestao_recusada': return 'A IA não quis sugerir nada para esta conversa.';
    case 'sugestao_reprovada':
    case 'ia_falhou': return 'Não foi possível gerar uma boa sugestão agora. Tente de novo.';
    case 'sem_permissao': return 'Só a dona da conversa pode pedir sugestão.';
    case 'nao_autenticado': return 'Sua sessão expirou. Entre de novo.';
    default: return 'Não foi possível gerar a sugestão.';
  }
}

const feedbackRpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ error: unknown }>;
async function feedback(args: { p_id: string; p_opcao: number | null; p_avaliacao: 'util' | 'ruim' | null }) {
  try {
    const { error } = await feedbackRpc('wa_espelho_sugestao_feedback', args);
    if (error) console.warn('[wa-espelho] feedback da sugestão não registrado');
  } catch { console.warn('[wa-espelho] feedback da sugestão não registrado'); }
}

export function SugestaoRespostaPainel({ conversaId }: { conversaId: string }) {
  const [copiada, setCopiada] = useState<number | null>(null);
  const [votou, setVotou] = useState(false);
  const sugerir = useMutation({
    mutationFn: async (): Promise<Sugestao> => {
      const { data, error } = await supabase.functions.invoke('wa-espelho-sugerir', { body: { conversa_id: conversaId } });
      if (error) {
        const corpo = await (error as { context?: Response }).context?.json().catch(() => null);
        throw new Error(mensagemErro(corpo?.erro, corpo?.motivo));
      }
      if (!data?.ok || !Array.isArray(data.opcoes)) throw new Error(mensagemErro(data?.erro, data?.motivo));
      return data as Sugestao;
    },
    onMutate: () => { setCopiada(null); setVotou(false); },
  });
  const r = sugerir.data;

  const copiar = async (texto: string, i: number) => {
    if (!r) return;
    try { await navigator.clipboard.writeText(texto); } catch { toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.'); return; }
    toast.success('Copiado. Envie pelo seu WhatsApp.');
    setCopiada(i);
    setTimeout(() => setCopiada(atual => (atual === i ? null : atual)), 2000);
    void feedback({ p_id: r.sugestao_id, p_opcao: i + 1, p_avaliacao: null });
  };
  const votar = (avaliacao: 'util' | 'ruim') => {
    if (!r || votou) return;
    setVotou(true);
    void feedback({ p_id: r.sugestao_id, p_opcao: null, p_avaliacao: avaliacao });
  };

  return <div className="space-y-2" aria-label="Sugestão de resposta">
    {!r && <Button variant="outline" size="sm" disabled={sugerir.isPending} onClick={() => sugerir.mutate()}>
      {sugerir.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
      {sugerir.isPending ? 'Gerando…' : 'Sugerir resposta'}
    </Button>}
    {sugerir.isError && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertDescription>{sugerir.error.message}</AlertDescription></Alert>}
    {r && <div className="space-y-3 rounded-md border bg-card p-3">
      {r.leitura && <p className="break-words text-xs text-muted-foreground">{r.leitura}</p>}
      {r.alerta && <div role="alert" className="flex gap-2 rounded-md border border-amber-500/50 bg-amber-500/10 p-2 text-sm text-amber-800 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span className="break-words">{r.alerta}</span>
      </div>}
      {r.opcoes.map((o, i) => <div key={i} className="space-y-2 rounded-md border p-3">
        <p className="whitespace-pre-wrap break-words text-sm">{o.texto}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="secondary">{ETAPAS[o.etapa_spin] ?? o.etapa_spin}</Badge>
          <Button variant="outline" size="sm" onClick={() => copiar(o.texto, i)}>
            {copiada === i ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{copiada === i ? 'Copiado' : 'Copiar'}
          </Button>
        </div>
        {o.porque && <p className="break-words text-xs text-muted-foreground">{o.porque}</p>}
        {o.base && <p className="break-words text-[11px] text-muted-foreground">Base: {o.base}</p>}
      </div>)}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>{votou ? 'Obrigado!' : 'Esta sugestão ajudou?'}</span>
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Útil" disabled={votou} onClick={() => votar('util')}><ThumbsUp className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Ruim" disabled={votou} onClick={() => votar('ruim')}><ThumbsDown className="h-4 w-4" /></Button>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" disabled={sugerir.isPending} onClick={() => sugerir.mutate()}>{sugerir.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{sugerir.isPending ? 'Gerando…' : 'Gerar de novo'}</Button>
          <Button variant="ghost" size="sm" disabled={sugerir.isPending} onClick={() => sugerir.reset()}>Fechar</Button>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">Sugestão da IA. Revise antes de enviar. Nada é enviado por aqui.</p>
    </div>}
  </div>;
}
