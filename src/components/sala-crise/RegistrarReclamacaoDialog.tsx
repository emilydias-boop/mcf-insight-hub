import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUS_SC, CANAL, GRAVIDADE, scdb } from '@/lib/salaCrise';

interface Props {
  open: boolean; onOpenChange: (v: boolean) => void;
  cliente?: { contact_id: string; nome: string; email?: string | null; telefone?: string | null };
  onCriado?: (r: { id: string; protocolo: string }) => void;
}

export function useTiposSC() {
  return useQuery({ queryKey: ['sc-tipos'], queryFn: async () => {
    const { data, error } = await scdb.from('sala_crise_tipos').select('*').order('ordem'); if (error) throw error;
    return data as { id: string; nome: string; ativo: boolean; sla_delegacao_horas: number; sla_solucao_horas: number }[];
  } });
}

export function RegistrarReclamacaoDialog({ open, onOpenChange, cliente, onCriado }: Props) {
  const qc = useQueryClient();
  const tipos = useTiposSC();
  const vazio = { nome: cliente?.nome ?? '', cpf: '', telefone: cliente?.telefone ?? '', email: cliente?.email ?? '', bu: '', produto: '', tipo_id: '', gravidade: 'media', canal: 'interno', descricao: '' };
  const [f, setF] = useState(vazio);
  const [arquivos, setArquivos] = useState<File[]>([]);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  const salvar = useMutation({
    mutationFn: async () => {
      const { data, error } = await scdb.rpc('sala_crise_abrir', { p: { ...f, contact_id: cliente?.contact_id ?? null } });
      if (error) throw error;
      const r = data as { id: string; protocolo: string };
      for (const a of arquivos.slice(0, 3)) {
        const path = `${r.id}/${crypto.randomUUID()}-${a.name.replace(/[^\w.-]+/g, '_')}`;
        const up = await supabase_upload(path, a);
        if (!up) { toast.warning(`Anexo ${a.name} não foi enviado`); continue; }
        await scdb.rpc('sala_crise_anexar', { _caso: r.id, _interacao: null, _path: path, _nome: a.name, _tamanho: a.size });
      }
      return r;
    },
    onSuccess: (r) => {
      toast.success(`Reclamação registrada · protocolo ${r.protocolo}`);
      qc.invalidateQueries({ queryKey: ['sc-lista'] }); qc.invalidateQueries({ queryKey: ['c360-sc'] });
      setF(vazio); setArquivos([]); onOpenChange(false); onCriado?.(r);
    },
    onError: (e: { message?: string }) => toast.error(e.message ?? 'Não foi possível registrar'),
  });

  const ok = f.nome.trim().length >= 3 && f.descricao.trim().length >= 10;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Registrar reclamação</DialogTitle>
          <DialogDescription>Em nome do cliente. A moderação recebe o caso e delega em até o prazo do tipo escolhido.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Cliente</Label><Input value={f.nome} onChange={(e) => set('nome')(e.target.value)} disabled={!!cliente} /></div>
          {!cliente && <div><Label>CPF (opcional, liga ao cliente)</Label><Input value={f.cpf} onChange={(e) => set('cpf')(e.target.value)} placeholder="000.000.000-00" /></div>}
          <div><Label>Telefone</Label><Input value={f.telefone ?? ''} onChange={(e) => set('telefone')(e.target.value)} /></div>
          <div><Label>E-mail</Label><Input value={f.email ?? ''} onChange={(e) => set('email')(e.target.value)} /></div>
          <div><Label>BU relacionada</Label>
            <Select value={f.bu} onValueChange={set('bu')}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
              <SelectContent>{BUS_SC.map((b) => <SelectItem key={b.v} value={b.v}>{b.l}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Produto (opcional)</Label><Input value={f.produto} onChange={(e) => set('produto')(e.target.value)} /></div>
          <div><Label>Tipo</Label>
            <Select value={f.tipo_id} onValueChange={set('tipo_id')}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
              <SelectContent>{(tipos.data ?? []).filter((t) => t.ativo).map((t) => <SelectItem key={t.id} value={t.id}>{t.nome}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Gravidade</Label>
            <Select value={f.gravidade} onValueChange={set('gravidade')}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(GRAVIDADE).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Canal de origem</Label>
            <Select value={f.canal} onValueChange={set('canal')}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(CANAL).filter(([k]) => k !== 'link_publico').map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div className="sm:col-span-2"><Label>Descrição</Label><Textarea rows={5} value={f.descricao} onChange={(e) => set('descricao')(e.target.value)} placeholder="O que aconteceu, desde quando, o que o cliente pede" /></div>
          <div className="sm:col-span-2"><Label>Anexos (até 3, 10 MB cada)</Label>
            <Input type="file" multiple onChange={(e) => setArquivos(Array.from(e.target.files ?? []).filter((a) => a.size <= 10 * 1024 * 1024).slice(0, 3))} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!ok || salvar.isPending} onClick={() => salvar.mutate()}>{salvar.isPending ? 'Registrando…' : 'Registrar'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

async function supabase_upload(path: string, f: File) {
  const { error } = await scdb.storage.from('sala-crise').upload(path, f, { contentType: f.type || 'application/octet-stream' });
  return !error;
}
