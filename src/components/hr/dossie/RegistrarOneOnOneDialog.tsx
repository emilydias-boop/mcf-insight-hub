import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { competenciaRotulo } from '@/lib/govRh';
import { toast } from 'sonner';

const agoraSP = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date()).replace(' ', 'T');
const vazio = () => ({ ocorrido: agoraSP(), notas: '', fortes: '', desenvolver: '', pdi: '', combinados: '' });
const CAMPOS = [
  ['fortes', 'Pontos fortes'], ['desenvolver', 'Pontos a desenvolver'], ['pdi', 'Andamento do PDI'], ['combinados', 'Combinados para o próximo mês'],
] as const;

interface Props { employeeId: string; nome?: string | null; competencia: string; open: boolean; onOpenChange: (v: boolean) => void; onSaved?: () => void }
/** Registra o 1:1 do mês já com o fechamento mensal. Só o gestor direto ou o RH conseguem gravar (conferido no servidor). */
export function RegistrarOneOnOneDialog({ employeeId, nome, competencia, open, onOpenChange, onSaved }: Props) {
  const qc = useQueryClient();
  const [form, setForm] = useState(vazio);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  useEffect(() => { if (open) { setForm(vazio()); setErro(''); } }, [open, employeeId]);
  const salvar = async () => {
    if (CAMPOS.some(([k]) => !form[k].trim())) { setErro('Preencha os quatro campos do fechamento mensal.'); return; }
    setBusy(true); setErro('');
    const { error } = await supabase.rpc('gov_one_on_one_registrar', {
      p_employee: employeeId, p_competencia: competencia, p_ocorrido: new Date(`${form.ocorrido}:00-03:00`).toISOString(), p_notas: form.notas,
      p_pontos_fortes: form.fortes, p_pontos_desenvolver: form.desenvolver, p_andamento_pdi: form.pdi, p_combinados: form.combinados,
    });
    setBusy(false);
    if (error) { setErro(error.message); return; }
    toast.success('1:1 registrado. Falta a ciência do colaborador para concluir o mês.');
    await Promise.all([qc.invalidateQueries({ queryKey: ['one-on-one'] }), qc.invalidateQueries({ queryKey: ['dossie', employeeId] })]);
    onOpenChange(false); onSaved?.();
  };
  return (
    <Dialog open={open} onOpenChange={v => { if (!busy) onOpenChange(v); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar 1:1 + fechamento — {competenciaRotulo(competencia)}</DialogTitle>
          <DialogDescription>{nome ? `${nome}. ` : ''}O registro entra no Dossiê como One on One e o colaborador precisa dar ciência.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label htmlFor="oo-data">Data e hora do 1:1</Label><Input id="oo-data" type="datetime-local" value={form.ocorrido} max={agoraSP()} onChange={e => setForm({ ...form, ocorrido: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="oo-notas">Pauta / anotações (opcional)</Label><Textarea id="oo-notas" rows={3} maxLength={4000} value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} /></div>
          <p className="pt-2 text-sm font-semibold">Fechamento mensal — evolução individual</p>
          {CAMPOS.map(([k, rotulo]) => (
            <div key={k} className="space-y-1"><Label htmlFor={`oo-${k}`}>{rotulo}</Label><Textarea id={`oo-${k}`} rows={3} maxLength={3500} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} /></div>
          ))}
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancelar</Button><Button disabled={busy} onClick={salvar}>{busy ? 'Salvando…' : 'Registrar 1:1'}</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
