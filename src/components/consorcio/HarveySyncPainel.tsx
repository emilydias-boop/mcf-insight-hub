import { useState } from 'react';
import { RefreshCw, Download, AlertTriangle, CheckCircle2, CloudUpload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { useHarveyCotasSync } from '@/hooks/useHarveyCotasSync';
import { csvPendenciasHarvey, resumoHarvey, type CotaPendenciaHarvey } from '@/lib/harveyCotasSync';

const dataHora = (d?: string | null) => d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—';
function baixarCSV(linhas: CotaPendenciaHarvey[], nome: string) {
  const url = URL.createObjectURL(new Blob([csvPendenciasHarvey(linhas)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function HarveySyncPainel({ onSelecionarCota }: { onSelecionarCota: (id: string) => void }) {
  const { painel, iniciar } = useHarveyCotasSync(true);
  const [confirmar, setConfirmar] = useState(false);
  const d = painel.data, ex = d?.execucao;
  const rodando = ex?.status === 'em_andamento';
  const bloqueado = rodando || iniciar.isPending;
  const lista = (linhas: CotaPendenciaHarvey[], tipo: 'erros' | 'documentos') => (
    <div className="space-y-3">
      {linhas.length > 0 && <Button variant="outline" size="sm" onClick={() => baixarCSV(linhas, `harvey-cotas-${tipo}.csv`)}><Download className="mr-2 h-4 w-4" />Exportar lista</Button>}
      {linhas.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma pendência nesta lista.</p> : <div className="max-h-80 overflow-y-auto space-y-2">
        {linhas.map((l) => <div key={l.card_id} className="rounded-lg border p-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1"><p className="font-medium text-sm break-words">{l.cliente}</p><p className="text-xs text-muted-foreground">Grupo {l.grupo ?? '—'} · Cota {l.cota ?? '—'}</p>
            {l.erro && <p className="text-sm text-destructive break-words mt-1">{l.erro}</p>}
            {l.em && <p className="text-xs text-muted-foreground mt-1">{dataHora(l.em)} · {l.tentativas} tentativa(s)</p>}
          </div>
          <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => onSelecionarCota(l.card_id)}>Ver cota</Button>
            {tipo === 'erros' && <Button size="sm" variant="outline" disabled={bloqueado} onClick={() => iniciar.mutate([l.card_id])}>Reenviar</Button>}
          </div>
        </div>)}
      </div>}
      {tipo === 'erros' && linhas.length === 500 && <p className="text-xs text-muted-foreground">Mostrando os 500 erros mais recentes.</p>}
    </div>
  );
  return <Card>
    <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
      <CardTitle className="text-base flex items-center gap-2"><CloudUpload className="h-5 w-5 text-primary" />Sincronização com o HARVEY</CardTitle>
      <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => painel.refetch()} disabled={painel.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${painel.isFetching ? 'animate-spin' : ''}`} />Atualizar</Button>
        <Button size="sm" disabled={bloqueado || painel.isLoading} onClick={() => setConfirmar(true)}>{rodando ? 'Sincronizando…' : 'Sincronizar tudo agora'}</Button></div>
    </CardHeader>
    <CardContent className="space-y-4">
      {painel.isLoading && <p className="text-sm text-muted-foreground">Carregando sincronização…</p>}
      {painel.error && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertDescription>Não foi possível carregar o painel. {painel.error.message}</AlertDescription></Alert>}
      {d && <>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[[d.totais.carteira, 'Na carteira'], [d.totais.no_harvey, 'Envio confirmado'], [d.totais.nunca_enviadas, 'Nunca enviadas'], [d.totais.com_erro, 'Com erro'], [d.totais.sem_documento, 'Sem documento'], [d.totais.encerradas, 'Canceladas enviadas']].map(([n, label]) =>
            <div className="rounded-lg bg-muted/50 p-3" key={label}><p className="text-xl font-semibold tabular-nums">{n}</p><p className="text-xs text-muted-foreground">{label}</p></div>)}
        </div>
        {ex ? <div className="rounded-lg border p-3 space-y-1 text-sm">
          <div className="flex flex-wrap gap-2 items-center"><span className="font-medium">Último sincronismo</span><Badge variant={rodando ? 'secondary' : ex.status === 'concluida' ? 'outline' : 'destructive'}>{rodando ? 'Em andamento' : ex.status === 'concluida' ? 'Concluído' : 'Interrompido'}</Badge>
            <span className="text-muted-foreground">{ex.origem === 'automatico' ? 'Automático' : ex.disparado_por_nome || 'Manual'}{ex.filtro_card_ids ? ` · ${ex.filtro_card_ids.length} cota(s) selecionada(s)` : ' · Carteira completa'}</span></div>
          <p className="text-muted-foreground">Início: {dataHora(ex.iniciado_em)}{ex.finalizado_em && ` · Fim: ${dataHora(ex.finalizado_em)} · ${Math.max(0, Math.round((Date.parse(ex.finalizado_em) - Date.parse(ex.iniciado_em)) / 1000))} segundos`}</p>
          <p>{resumoHarvey(ex)}</p>{ex.mensagem && <p className="text-destructive">{ex.mensagem}</p>}
          {d.ultima_completa && d.ultima_completa.id !== ex.id && <p className="text-xs text-muted-foreground">Última carteira completa: {dataHora(d.ultima_completa.finalizado_em)} · {resumoHarvey(d.ultima_completa)}</p>}
        </div> : <p className="text-sm text-muted-foreground">Nenhuma sincronização automática executada ainda. Os envios manuais anteriores foram preservados.</p>}
        {rodando && <p className="text-sm text-muted-foreground">O envio continua em blocos mesmo se você sair desta tela.</p>}
        <Tabs defaultValue="erros"><TabsList><TabsTrigger value="erros">Com erro ({d.erros.length})</TabsTrigger><TabsTrigger value="documentos">Sem documento ({d.sem_documento.length})</TabsTrigger></TabsList>
          <TabsContent value="erros">{lista(d.erros, 'erros')}</TabsContent><TabsContent value="documentos">
            <Alert className="mb-3"><AlertTriangle className="h-4 w-4" /><AlertDescription>Estas cotas são enviadas com documento vazio. Corrija o CPF/CNPJ no cadastro para o HARVEY identificar o cliente corretamente.</AlertDescription></Alert>{lista(d.sem_documento, 'documentos')}
          </TabsContent></Tabs>
        {d.totais.com_erro === 0 && d.totais.nunca_enviadas === 0 && <p className="text-sm text-muted-foreground flex gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />Toda a carteira tem envio confirmado. Alterações serão enviadas na próxima sincronização.</p>}
      </>}
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Sincronizar toda a carteira?</AlertDialogTitle>
        <AlertDialogDescription>As cotas ativas, contempladas e descontempladas serão conferidas. Só serão enviadas ao HARVEY as cotas novas ou com conteúdo alterado. Cotas já enviadas que foram canceladas ou excluídas recebem um último envio como cancelada. Nenhuma cobrança ou atribuição é alterada.</AlertDialogDescription>
      </AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Voltar</AlertDialogCancel><AlertDialogAction onClick={() => iniciar.mutate(undefined)}>Confirmar sincronização</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </CardContent>
  </Card>;
}
