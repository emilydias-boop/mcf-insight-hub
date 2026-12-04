import { useId } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motivosNegociacao, canaisNegociacao, type NegociacaoForm } from '@/lib/consorcioNegociacao';

export function NegociacaoCobrancaCampos({ value, onChange, disabled }: { value: NegociacaoForm; onChange: (v: NegociacaoForm) => void; disabled?: boolean }) {
  const id = useId();
  const set = (key: keyof NegociacaoForm, v: string) => onChange({ ...value, [key]: v });
  return <fieldset disabled={disabled} className="min-w-0 space-y-3 border-t pt-3"><legend className="text-sm font-semibold">Negociação</legend>
    <RadioGroup aria-label="Negociação" value={value.escolha} onValueChange={v => set('escolha', v)} disabled={disabled}>
      <div className="flex items-center gap-2"><RadioGroupItem id={`${id}-sim`} value="sim" /><Label htmlFor={`${id}-sim`}>Houve negociação com o cliente</Label></div>
      <div className="flex items-center gap-2"><RadioGroupItem id={`${id}-nao`} value="nao" /><Label htmlFor={`${id}-nao`}>Pagamento feito em dia, só registrado agora</Label></div>
    </RadioGroup>
    {value.escolha === 'sim' && <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label>Motivo do atraso</Label><Select value={value.motivo} onValueChange={v => set('motivo',v)} disabled={disabled}><SelectTrigger aria-label="Motivo do atraso"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{Object.entries(motivosNegociacao).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label>Canal que resolveu</Label><Select value={value.canal} onValueChange={v => set('canal',v)} disabled={disabled}><SelectTrigger aria-label="Canal que resolveu"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{Object.entries(canaisNegociacao).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor={`${id}-pagas`}>Parcelas pagas agora</Label><Input id={`${id}-pagas`} type="number" min={1} step={1} value={value.pagas} onChange={e => set('pagas',e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor={`${id}-abertas`}>Parcelas que ficaram em aberto</Label><Input id={`${id}-abertas`} type="number" min={0} step={1} value={value.abertas} onChange={e => set('abertas',e.target.value)} /></div>
      </div>
      {Number(value.abertas) > 0 && <div className="space-y-1"><Label htmlFor={`${id}-data`}>Data combinada para o restante</Label><Input id={`${id}-data`} type="date" value={value.restante} onChange={e => set('restante',e.target.value)} /></div>}
      <div className="space-y-1"><Label htmlFor={`${id}-conversa`}>Como foi a conversa</Label><Textarea id={`${id}-conversa`} value={value.conversa} onChange={e => set('conversa',e.target.value)} placeholder="O que você falou, o que o cliente respondeu e o que fez ele pagar" /><p className="text-xs text-muted-foreground">{value.conversa.trim().length} / 20 caracteres mínimos</p></div>
    </>}
  </fieldset>;
}