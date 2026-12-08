import { Fragment, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRecuperadoDetalheConsorcio, type CotaRecuperada } from '@/hooks/useConsorcioCobranca';
import { RegistrarNegociacaoDialog } from './RegistrarNegociacaoDialog';
import { Badge } from '@/components/ui/badge';
import { motivosNegociacao, canaisNegociacao } from '@/lib/consorcioNegociacao';
import { formatCurrency } from '@/lib/consorcioCalculos';

const data = (v: string | null) => v ? v.split('-').reverse().join('/') : '—';
const motivo = (v: string | null) => v ? motivosNegociacao[v as keyof typeof motivosNegociacao] ?? v : '—';
const canal = (v: string | null) => v ? canaisNegociacao[v as keyof typeof canaisNegociacao] ?? v : '—';
export function CotasRecuperadasDialog({ pessoa, mes, mesNome, fechar }: { pessoa: { id: string | null; nome: string }; mes: string; mesNome: string; fechar: () => void }) {
  const consulta = useRecuperadoDetalheConsorcio(mes, pessoa.id, true);
  const [expandida, setExpandida] = useState<string | null>(null);
  const [registrar, setRegistrar] = useState<CotaRecuperada | null>(null);
  const etiqueta = (n: CotaRecuperada['negociacoes'][number]) => n.registrada_depois_baixa && <Badge variant="secondary" className="mt-1 h-auto whitespace-normal">Registrada depois da baixa · {new Date(n.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</Badge>;
  return <><Dialog open onOpenChange={o => { if (!o) fechar(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-6xl">
    <DialogHeader><DialogTitle>Cotas recuperadas · {pessoa.nome} · {mesNome}</DialogTitle><DialogDescription>Carteira sob responsabilidade atual de {pessoa.nome}.</DialogDescription></DialogHeader>
    {consulta.isLoading ? <Skeleton className="h-32" /> : consulta.isError ? <div role="alert" className="text-sm text-destructive">Não foi possível consultar as cotas.<Button variant="outline" onClick={() => consulta.refetch()}>Tentar novamente</Button></div> : !consulta.data?.length ? <p className="text-sm text-muted-foreground">Nenhuma cota recuperada neste mês.</p> : <div className="overflow-x-auto"><Table cartoes><TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Grupo / cota</TableHead><TableHead>Pagas de vencidas</TableHead><TableHead>Valor pago</TableHead><TableHead>Maior atraso (dias)</TableHead><TableHead>Última baixa</TableHead><TableHead>Negociação</TableHead></TableRow></TableHeader><TableBody>
      {consulta.data.map(c => <Fragment key={c.card_id}><TableRow><TableCell className="min-w-40 whitespace-normal">{c.cliente}</TableCell><TableCell className="whitespace-nowrap">{c.grupo} / {c.cota}</TableCell><TableCell>{c.parcelas_pagas} de {Number(c.parcelas_pagas) + Number(c.ainda_vencidas)}{c.parcelas_baixa_em_dia > 0 && <p className="text-xs text-muted-foreground">{c.parcelas_baixa_em_dia} pagas em dia</p>}</TableCell><TableCell className="whitespace-nowrap">{formatCurrency(Number(c.valor_pago))}</TableCell><TableCell>{c.maior_atraso_dias}</TableCell><TableCell className="whitespace-nowrap">{data(c.ultima_baixa)}</TableCell><TableCell className="min-w-52 whitespace-normal">
        {!c.negociacoes.length ? 'Sem registro' : <Button variant="ghost" className="h-auto w-full justify-start whitespace-normal text-left" aria-label={`Negociação de ${c.cliente}`} aria-expanded={expandida === c.card_id} onClick={() => setExpandida(v => v === c.card_id ? null : c.card_id)}><ChevronDown className={`mr-2 h-4 w-4 shrink-0 ${expandida === c.card_id ? '' : '-rotate-90'}`} /><span>{c.negociacoes.map((n,i) => <span className="block" key={i}>{n.houve_negociacao ? `${motivo(n.motivo_atraso)} · ${canal(n.canal)}` : 'Pago em dia (registrado depois)'}{etiqueta(n)}</span>)}</span></Button>}
        {c.pode_registrar && c.parcelas_sem_negociacao?.length > 0 && <Button variant="outline" className="mt-2" onClick={() => setRegistrar(c)}>Registrar negociação</Button>}
      </TableCell></TableRow>
      {expandida === c.card_id && <TableRow><TableCell colSpan={7} className="bg-muted/30"><div className="space-y-4">{c.negociacoes.map((n,i) => <div key={`${n.criado_em}-${i}`} className="space-y-2 border-b pb-3 last:border-0">
        {n.houve_negociacao ? <><p className="text-sm font-medium">{motivo(n.motivo_atraso)} · {canal(n.canal)}</p><dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm"><div><dt className="text-muted-foreground">Pagas agora</dt><dd>{n.parcelas_pagas}</dd></div><div><dt className="text-muted-foreground">Em aberto</dt><dd>{n.parcelas_abertas}</dd></div><div><dt className="text-muted-foreground">Data do restante</dt><dd>{data(n.data_restante)}</dd></div></dl><p className="text-sm font-medium">Como foi a conversa</p><p className="max-w-4xl whitespace-pre-wrap break-words text-sm">{n.conversa}</p></> : <p className="text-sm">Pago em dia (registrado depois)</p>}
        <p className="text-xs text-muted-foreground">{n.criado_nome} · {new Date(n.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p>
        {etiqueta(n)}
      </div>)}</div></TableCell></TableRow>}</Fragment>)}
    </TableBody></Table></div>}
  </DialogContent></Dialog>{registrar && <RegistrarNegociacaoDialog cota={registrar} fechar={() => setRegistrar(null)} />}</>;
}