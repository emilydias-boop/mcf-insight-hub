import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { PDI_STATUS_LABELS, type EmployeePdi } from '@/hooks/useEmployeePdi';
import { dataBR } from '@/lib/govRh';

type Pdi = EmployeePdi & { ciclo: string | null; modelo: string | null };
/** PDI do colaborador no Dossiê (inclui o gerado pelo modelo da função). RH/admin ajusta as metas individuais. */
export function DossiePdiSection({ employeeId }: { employeeId: string }) {
  const { allRoles } = useAuth();
  const rh = allRoles.some(r => r === 'admin' || r === 'rh');
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Pdi | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ['gov-pdi', employeeId], queryFn: async () => {
    const { data, error } = await supabase.rpc('gov_pdi_colaborador', { p_employee: employeeId });
    if (error) throw error;
    return (data ?? []) as unknown as Pdi[];
  } });
  const salvar = async () => {
    if (!edit) return;
    setBusy(true);
    const { error } = await supabase.rpc('gov_pdi_meta_salvar', { p_pdi: edit.id, p_titulo: edit.titulo, p_descricao: edit.descricao ?? '', p_data_prevista: edit.data_prevista });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('PDI atualizado'); setEdit(null);
    await Promise.all([qc.invalidateQueries({ queryKey: ['gov-pdi', employeeId] }), qc.invalidateQueries({ queryKey: ['my-pdis', employeeId] })]);
  };
  if (q.isLoading || q.error || !q.data?.length) return null;
  return (
    <section aria-label="PDI" className="rounded-lg border p-4 space-y-3">
      <h3 className="font-semibold">PDI — Plano de Desenvolvimento Individual</h3>
      <ul className="divide-y">
        {q.data.map(p => (
          <li key={p.id} className="py-3 space-y-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium break-words">{p.titulo}</p>
                <p className="text-xs text-muted-foreground">{p.modelo ? `Modelo da função: ${p.modelo} · ` : ''}Prazo: {dataBR(p.data_prevista)} · Progresso: {p.progresso}%</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{PDI_STATUS_LABELS[p.status]?.label ?? p.status}</Badge>
                {rh && <Button size="icon" variant="ghost" aria-label="Editar metas do PDI" title="Editar metas do PDI" onClick={() => setEdit(p)}><Pencil className="h-4 w-4" /></Button>}
              </div>
            </div>
            {p.descricao && <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Ver plano</summary><p className="mt-2 whitespace-pre-wrap break-words">{p.descricao}</p></details>}
          </li>
        ))}
      </ul>
      <Dialog open={!!edit} onOpenChange={v => { if (!v && !busy) setEdit(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Metas individuais do PDI</DialogTitle></DialogHeader>
          {edit && <div className="space-y-3">
            <div className="space-y-1"><Label htmlFor="pdi-titulo">Título</Label><Input id="pdi-titulo" value={edit.titulo} maxLength={200} onChange={e => setEdit({ ...edit, titulo: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="pdi-prazo">Prazo</Label><Input id="pdi-prazo" type="date" value={edit.data_prevista ?? ''} onChange={e => setEdit({ ...edit, data_prevista: e.target.value || null })} /></div>
            <div className="space-y-1"><Label htmlFor="pdi-desc">Plano e metas</Label><Textarea id="pdi-desc" rows={14} value={edit.descricao ?? ''} onChange={e => setEdit({ ...edit, descricao: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setEdit(null)}>Cancelar</Button><Button disabled={busy} onClick={salvar}>Salvar</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
