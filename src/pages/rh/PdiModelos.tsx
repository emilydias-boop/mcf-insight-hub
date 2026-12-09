import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Pencil, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { linhasParaLista } from '@/lib/govRh';

interface Modelo { id: string; chave: string; funcao: string; bu: string; etapa: string; versao: number; objetivo: string; competencias: string[]; trilha_niveis: string[]; acoes_70_20_10: Record<string, string>; indicadores: string[]; criterios_progressao: string; ativo: boolean }
type Form = { objetivo: string; competencias: string; indicadores: string; trilha: string; a70: string; a20: string; a10: string; criterios: string; ativo: boolean };

export default function PdiModelos() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Modelo | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState('');
  const q = useQuery({ queryKey: ['gov-pdi-modelos'], queryFn: async () => {
    const { data, error } = await supabase.from('gov_pdi_modelos').select('*').order('bu').order('funcao');
    if (error) throw error;
    return data as unknown as Modelo[];
  } });
  const abrir = (m: Modelo) => { setEdit(m); setForm({ objetivo: m.objetivo, competencias: m.competencias.join('\n'), indicadores: m.indicadores.join('\n'), trilha: m.trilha_niveis.join('\n'), a70: m.acoes_70_20_10['70'] ?? '', a20: m.acoes_70_20_10['20'] ?? '', a10: m.acoes_70_20_10['10'] ?? '', criterios: m.criterios_progressao, ativo: m.ativo }); };
  const salvar = async () => {
    if (!edit || !form) return;
    setBusy('salvar');
    const { error } = await supabase.rpc('gov_pdi_modelo_salvar', { p_id: edit.id, p_dados: { objetivo: form.objetivo, competencias: linhasParaLista(form.competencias), indicadores: linhasParaLista(form.indicadores), trilha_niveis: linhasParaLista(form.trilha), acoes_70_20_10: { '70': form.a70.trim(), '20': form.a20.trim(), '10': form.a10.trim() }, criterios_progressao: form.criterios.trim(), ativo: form.ativo } });
    setBusy('');
    if (error) { toast.error(error.message); return; }
    toast.success('Modelo salvo. Vale para os próximos PDIs gerados.'); setEdit(null); await qc.invalidateQueries({ queryKey: ['gov-pdi-modelos'] });
  };
  const gerar = async () => {
    setBusy('gerar');
    const { data, error } = await supabase.rpc('gov_pdi_gerar');
    setBusy('');
    if (error) toast.error(error.message); else toast.success(data ? `${data} PDI(s) gerado(s).` : 'Nenhum PDI novo: todos os elegíveis já têm PDI aberto.');
  };
  const campo = (k: keyof Form, rotulo: string, linhas = 4, dica?: string) => form && (
    <div className="space-y-1"><Label htmlFor={`m-${k}`}>{rotulo}</Label>{dica && <p className="text-xs text-muted-foreground">{dica}</p>}
      <Textarea id={`m-${k}`} rows={linhas} value={form[k] as string} onChange={e => setForm({ ...form, [k]: e.target.value })} /></div>
  );
  return (
    <div className="space-y-5 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Modelos de PDI por função</h1><p className="text-sm text-muted-foreground">Cada colaborador ativo recebe um PDI trimestral a partir do modelo da função do contrato atual.</p></div>
        <Button disabled={!!busy} onClick={gerar}>{busy === 'gerar' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Gerar PDIs que faltam</Button>
      </header>
      {q.isLoading && <p className="text-muted-foreground">Carregando modelos…</p>}
      {q.error && <p className="text-destructive">Não foi possível carregar os modelos.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {q.data?.map(m => (
          <article key={m.id} className="rounded-lg border p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div><h2 className="font-semibold">{m.funcao} · {m.bu}</h2><div className="mt-1 flex flex-wrap gap-1"><Badge variant="outline">v{m.versao}</Badge>{m.etapa !== '—' && <Badge variant="outline">{m.etapa}</Badge>}{!m.ativo && <Badge variant="destructive">Inativo</Badge>}</div></div>
              <Button size="sm" variant="outline" onClick={() => abrir(m)}><Pencil className="mr-2 h-4 w-4" />Editar</Button>
            </div>
            <p className="text-sm">{m.objetivo}</p>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div><p className="font-medium">Competências</p><ul className="list-disc pl-4 text-muted-foreground">{m.competencias.map(c => <li key={c}>{c}</li>)}</ul></div>
              <div><p className="font-medium">Indicadores</p><ul className="list-disc pl-4 text-muted-foreground">{m.indicadores.map(c => <li key={c}>{c}</li>)}</ul></div>
            </div>
            <div className="text-sm"><p className="font-medium">Ações 70/20/10</p><ul className="text-muted-foreground">{(['70', '20', '10'] as const).filter(k => m.acoes_70_20_10[k]).map(k => <li key={k}><strong>{k}%</strong> {m.acoes_70_20_10[k]}</li>)}</ul></div>
            <p className="text-sm"><span className="font-medium">Trilha:</span> <span className="text-muted-foreground">{m.trilha_niveis.join(' → ')}</span></p>
            <p className="text-sm"><span className="font-medium">Progressão:</span> <span className="text-muted-foreground">{m.criterios_progressao}</span></p>
          </article>
        ))}
      </div>
      <Dialog open={!!edit} onOpenChange={v => { if (!v && !busy) setEdit(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar modelo — {edit?.funcao} · {edit?.bu}</DialogTitle></DialogHeader>
          {form && <div className="space-y-3">
            {campo('objetivo', 'Objetivo', 2)}
            {campo('competencias', 'Competências', 6, 'Uma por linha.')}
            {campo('indicadores', 'Indicadores', 6, 'Um por linha.')}
            {campo('trilha', 'Trilha de níveis', 4, 'Um nível por linha, na ordem.')}
            {campo('a70', 'Ações — 70% (prática)', 2)}
            {campo('a20', 'Ações — 20% (troca com outras pessoas)', 2)}
            {campo('a10', 'Ações — 10% (estudo)', 2)}
            {campo('criterios', 'Critérios de progressão', 3)}
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.ativo} onCheckedChange={v => setForm({ ...form, ativo: v === true })} />Modelo ativo (gera PDIs)</label>
            <div className="flex justify-end gap-2"><Button variant="outline" disabled={!!busy} onClick={() => setEdit(null)}>Cancelar</Button><Button disabled={!!busy} onClick={salvar}>Salvar</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
