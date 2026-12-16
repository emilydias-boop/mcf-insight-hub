import { useState } from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { MetricasCaso } from '@/components/sala-crise/MetricasCaso';
import { useMetricasCasoSC } from '@/hooks/useSalaCriseMetricas';
import { CAUSAS, type ReembolsoCasoSC } from '@/lib/salaCrise';
import { DESFECHOS_SC, SATISFACAO_SC, faltaParaFinalizar, rotuloDesfecho, rotuloSatisfacao, type FinalizacaoSC } from '@/lib/salaCriseJornada';
import { cn } from '@/lib/utils';

const Obrig = () => <span className="text-destructive" aria-hidden> *</span>;

/** Formulário de finalização: mostra o que falta e, antes de gravar, o resumo dos indicadores calculado pelo banco. A gravação é a mesma de sempre (resolvido). */
export function FinalizarAtendimento({ casoId, protocolo, reembolso, pendente, onConfirmar }: {
  casoId: string; protocolo: string; reembolso?: ReembolsoCasoSC | null; pendente: boolean; onConfirmar: (r: FinalizacaoSC) => void;
}) {
  const [res, setRes] = useState<FinalizacaoSC>({ causa_raiz: '', causa_raiz_detalhe: '', solucao: '', satisfeito: '', desfecho: '' });
  const [tentou, setTentou] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const falta = faltaParaFinalizar(res);
  const previa = useMetricasCasoSC(casoId, confirmar);
  const set = (p: Partial<FinalizacaoSC>) => setRes((r) => ({ ...r, ...p }));
  const clicar = () => { setTentou(true); if (falta.length === 0) setConfirmar(true); };
  return (
    <section aria-labelledby="sc-finalizar-titulo" className="space-y-3 rounded-lg border p-3">
      <div>
        <h3 id="sc-finalizar-titulo" className="font-semibold">Finalizar atendimento</h3>
        <p className="text-xs text-muted-foreground">Preencha quando a reclamação estiver resolvida. O caso fica como Resolvido e a moderação faz o encerramento. Campos com * são obrigatórios.</p>
      </div>
      <div className="space-y-1">
        <Label htmlFor="sc-causa">Causa raiz<Obrig /></Label>
        <Select value={res.causa_raiz} onValueChange={(v) => set({ causa_raiz: v })}>
          <SelectTrigger id="sc-causa"><SelectValue placeholder="Escolha o que originou a reclamação" /></SelectTrigger>
          <SelectContent>{CAUSAS.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="sc-causa-det">Detalhe da causa</Label>
        <Input id="sc-causa-det" placeholder="Opcional: explique em uma frase" value={res.causa_raiz_detalhe} onChange={(e) => set({ causa_raiz_detalhe: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="sc-solucao">Solução aplicada<Obrig /></Label>
        <Textarea id="sc-solucao" rows={3} placeholder="O que foi feito para resolver" value={res.solucao} onChange={(e) => set({ solucao: e.target.value })} aria-describedby="sc-solucao-ajuda" />
        <p id="sc-solucao-ajuda" className="text-xs text-muted-foreground">Mínimo de 5 caracteres. Aparece no encerramento do caso.</p>
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">O cliente ficou satisfeito?<Obrig /></legend>
        <RadioGroup value={res.satisfeito} onValueChange={(v) => set({ satisfeito: v })} className="flex flex-wrap gap-x-4 gap-y-2">
          {SATISFACAO_SC.map((s) => <div key={s.v} className="flex items-center gap-2"><RadioGroupItem value={s.v} id={`sc-sat-${s.v}`} /><Label htmlFor={`sc-sat-${s.v}`} className="font-normal">{s.l}</Label></div>)}
        </RadioGroup>
      </fieldset>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Desfecho do cliente<Obrig /></legend>
        <RadioGroup value={res.desfecho} onValueChange={(v) => set({ desfecho: v })} className="gap-2">
          {DESFECHOS_SC.map((s) => <div key={s.v} className="flex items-start gap-2"><RadioGroupItem value={s.v} id={`sc-des-${s.v}`} className="mt-0.5" />
            <Label htmlFor={`sc-des-${s.v}`} className="font-normal leading-snug"><b>{s.l}</b> <span className="text-muted-foreground">— {s.d}</span></Label></div>)}
        </RadioGroup>
      </fieldset>
      {falta.length > 0 ? (
        <div role={tentou ? 'alert' : 'status'} data-testid="sc-falta" className={cn('rounded-md border p-2.5 text-sm', tentou ? 'border-destructive/50 bg-destructive/10 text-destructive' : 'border-border bg-muted/50 text-muted-foreground')}>
          <div className="flex items-center gap-1.5 font-medium"><CircleAlert className="h-4 w-4" aria-hidden />Para finalizar, falta:</div>
          <ul className="list-disc pl-6">{falta.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      ) : <p className="flex items-center gap-1.5 text-sm text-[hsl(var(--success))]"><CheckCircle2 className="h-4 w-4" aria-hidden />Tudo preenchido. Confira o resumo antes de gravar.</p>}
      <Button className="w-full sm:w-auto" disabled={pendente} onClick={clicar}>Finalizar atendimento</Button>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Finalizar o atendimento do {protocolo}?</AlertDialogTitle>
            <AlertDialogDescription>Confira o resumo. Ao confirmar, o caso é gravado como Resolvido com estes indicadores e segue para a moderação encerrar.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 text-sm">
            <MetricasCaso m={previa.data} carregando={previa.isFetching} erro={!!previa.error} reembolso={reembolso} />
            <div className="rounded-md border p-2.5 space-y-1 break-words">
              <div><b>Causa raiz:</b> {res.causa_raiz}{res.causa_raiz_detalhe.trim() ? ` — ${res.causa_raiz_detalhe.trim()}` : ''}</div>
              <div><b>Solução:</b> {res.solucao.trim()}</div>
              <div><b>Cliente satisfeito:</b> {rotuloSatisfacao(res.satisfeito)} · <b>Desfecho:</b> {rotuloDesfecho(res.desfecho)}</div>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar e revisar</AlertDialogCancel>
            <AlertDialogAction disabled={pendente} onClick={() => onConfirmar(res)}>Confirmar e gravar como Resolvido</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
