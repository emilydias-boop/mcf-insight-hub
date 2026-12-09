// Selos do WhatsApp espelhado no card do kanban. Somente leitura: nenhum envio de mensagem parte daqui.
import { MessageCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useAgoraMinuto } from '@/hooks/useWaResumoDeals';
import { dataHoraSP, faixaAguardando, horaSP, rotuloNovas, tempoCurto, type FaixaAguardando, type WaResumoDeal } from '@/lib/waResumoDeals';

const AVISO_INCERTO = 'O WhatsApp da SDR ficou desconectado nesse período; pode estar desatualizado.';
const COR_FAIXA: Record<FaixaAguardando, string> = {
  verde: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  amarelo: 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400',
  vermelho: 'border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400',
};
const SELO = 'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-medium whitespace-nowrap';

/** Ponto verde pulsando no canto superior esquerdo do card quando há mensagem nova. */
export function WaPontoNovas({ resumo }: { resumo?: WaResumoDeal | null }) {
  if (!resumo || !(resumo.nao_lidas > 0)) return null;
  return (
    <span className="pointer-events-none absolute -left-1 -top-1 z-10 flex h-2.5 w-2.5" aria-hidden>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
    </span>
  );
}

export function WaResumoSelos({ resumo }: { resumo?: WaResumoDeal | null }) {
  const agora = useAgoraMinuto();
  if (!resumo) return null;

  const novas = resumo.nao_lidas > 0;
  const faixa = faixaAguardando(resumo.aguardando_desde, agora);
  const aguardando = tempoCurto(resumo.aguardando_desde, agora);
  const enviada = tempoCurto(resumo.ultima_msg_out_em, agora);
  const recebida = tempoCurto(resumo.ultima_msg_in_em, agora);
  const ligacao = dataHoraSP(resumo.ultima_ligacao_em);
  if (!novas && !aguardando && !enviada && !recebida) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-none">
      {novas && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={cn(SELO, COR_FAIXA.verde)}>
              <MessageCircle className="h-3 w-3" />
              {rotuloNovas(resumo.nao_lidas, resumo.incerto)}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs space-y-0.5">
            <div>
              Mensagem do lead ainda não aberta pela SDR
              {horaSP(resumo.nao_lida_desde) ? ` · desde ${horaSP(resumo.nao_lida_desde)}` : ''}
            </div>
            {resumo.incerto && <div>{AVISO_INCERTO}</div>}
          </TooltipContent>
        </Tooltip>
      )}

      {aguardando && faixa && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={cn(SELO, COR_FAIXA[faixa])}>Aguardando {aguardando}{resumo.incerto ? '?' : ''}</span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs space-y-0.5">
            <div>Lead esperando resposta desde {dataHoraSP(resumo.aguardando_desde)}</div>
            {resumo.incerto && <div>{AVISO_INCERTO}</div>}
          </TooltipContent>
        </Tooltip>
      )}

      {(enviada || recebida) && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="flex flex-wrap gap-x-2 gap-y-1 text-muted-foreground">
              {enviada && (
                <span className={cn('whitespace-nowrap', resumo.ultima_direcao === 'out' && 'font-semibold')}>↑ enviada há {enviada}</span>
              )}
              {recebida && (
                <span className={cn('whitespace-nowrap', resumo.ultima_direcao === 'in' && 'font-semibold')}>↓ recebida há {recebida}</span>
              )}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs space-y-0.5">
            {enviada && <div>Enviada: {dataHoraSP(resumo.ultima_msg_out_em)}</div>}
            {recebida && <div>Recebida: {dataHoraSP(resumo.ultima_msg_in_em)}</div>}
            {ligacao && <div>Última ligação: {ligacao}</div>}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
