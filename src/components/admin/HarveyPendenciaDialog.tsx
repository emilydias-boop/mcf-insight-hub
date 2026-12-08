import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const fmt = (s?: string | null) => (s ? new Date(s).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Pendencia = any;

export const rotuloRegistro = (t?: string | null) =>
  t === 'os' ? 'OS' : t === 'preanalise' ? 'Pré-análise' : t === 'cadastro' ? 'Cadastro' : 'Aporte';

export function motivoSimples(p: Pendencia) {
  if (p.motivo === 'multiplos_candidatos') return `${(p.candidatos ?? []).length} contatos do CRM têm esse mesmo CPF/e-mail — escolha qual é o cliente.`;
  return 'Esse CPF e e-mail não existem em nenhum contato do CRM.';
}

export function HarveyPendenciaDialog({ p, onClose }: { p: Pendencia; onClose: () => void }) {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const multi = p.motivo === 'multiplos_candidatos';
  const cand = useQuery({
    queryKey: ['harvey-pend-cand', p.id], enabled: multi,
    queryFn: async () => { const { data, error } = await db.rpc('harvey_pendencia_candidatos', { _id: p.id }); if (error) throw error; return data as any[]; },
  });
  const busca = useQuery({
    queryKey: ['harvey-busca-contato', q], enabled: q.trim().length >= 3,
    queryFn: async () => { const { data, error } = await db.rpc('harvey_buscar_contatos', { _q: q.trim() }); if (error) throw error; return data as any[]; },
  });
  const fim = (msg: string) => { toast.success(msg); ['harvey-sync-pendencias', 'harvey-sync-contagens', 'credito-360-lista', 'harvey-desempate-previa'].forEach((k) => qc.invalidateQueries({ queryKey: [k] })); onClose(); };
  const vincular = useMutation({
    mutationFn: async (cid: string) => { const { data, error } = await db.rpc('harvey_pendencia_vincular', { _id: p.id, _contact_id: cid }); if (error) throw error; return data; },
    onSuccess: (r: any) => fim(`Vinculado — ${r.registros} registro(s) do HARVEY atualizados`), onError: (e: Error) => toast.error(e.message),
  });
  const criar = useMutation({
    mutationFn: async () => { const { data, error } = await db.rpc('harvey_pendencia_criar_contato', { _id: p.id }); if (error) throw error; return data; },
    onSuccess: () => fim('Contato criado e vinculado'), onError: (e: Error) => toast.error(e.message),
  });
  const [motivoIgn, setMotivoIgn] = useState<string>(p.motivo_sugerido ?? '');
  const ignorar = useMutation({
    mutationFn: async () => { const { error } = await db.rpc('harvey_pendencia_ignorar', { _id: p.id, _motivo: motivoIgn }); if (error) throw error; },
    onSuccess: () => fim('Pendência marcada como ignorada'), onError: (e: Error) => toast.error(e.message),
  });
  const Contato = ({ c }: { c: any }) => (
    <div className="rounded-lg border p-3 space-y-2">
      <div className="flex justify-between gap-2"><div><div className="font-medium">{c.name}</div>
        <div className="text-xs text-muted-foreground">{c.email ?? 'sem e-mail'} · {c.phone ?? 'sem telefone'}{c.cpf ? ` · CPF ${c.cpf}` : ''} · criado {fmt(c.created_at)}</div></div>
        <Button size="sm" disabled={vincular.isPending} onClick={() => vincular.mutate(c.id)}>Vincular a este contato</Button></div>
      {c.negocios && <div className="flex flex-wrap gap-1">{c.negocios.length ? c.negocios.map((n: any, i: number) => (
        <Badge key={i} variant="outline" className="text-[10px]">{n.pipeline ?? '—'} · {n.etapa ?? '—'}{n.cpf ? ` · CPF ${n.cpf}` : ''}</Badge>)) : <span className="text-xs text-muted-foreground">Sem negócios</span>}</div>}
    </div>);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{p.nome ?? 'Cliente HARVEY'}</DialogTitle>
          <DialogDescription>{motivoSimples(p)}</DialogDescription></DialogHeader>
        <div className="text-xs text-muted-foreground">HARVEY: CPF {p.cpf ?? '—'} · {p.email ?? 'sem e-mail'} · {p.telefone ?? 'sem telefone'} · {rotuloRegistro(p.tipo_registro)}</div>
        {multi && <div className="space-y-2">{cand.isLoading ? <p className="text-sm">Carregando candidatos…</p> : (cand.data ?? []).map((c) => <Contato key={c.id} c={c} />)}</div>}
        <div className="space-y-2 pt-2">
          <div className="text-sm font-medium">{multi ? 'Ou vincular a outro contato' : 'Vincular a um contato'}</div>
          <Input placeholder="Buscar por nome, e-mail, telefone ou CPF" value={q} onChange={(e) => setQ(e.target.value)} />
          {(busca.data ?? []).map((c) => <Contato key={c.id} c={c} />)}
          {busca.isSuccess && !busca.data?.length && <p className="text-xs text-muted-foreground">Nenhum contato encontrado.</p>}
        </div>
        {!multi && <Button variant="outline" disabled={criar.isPending} onClick={() => criar.mutate()}>Criar contato a partir do HARVEY</Button>}
        <div className="space-y-2 border-t pt-3">
          <div className="text-sm font-medium">Ignorar pendência</div>
          {p.motivo_sugerido && <p className="text-xs text-muted-foreground">Sugestão: {p.motivo_sugerido}</p>}
          <Input placeholder="Motivo (obrigatório)" value={motivoIgn} onChange={(e) => setMotivoIgn(e.target.value)} />
          <Button variant="outline" disabled={ignorar.isPending || !motivoIgn.trim()} onClick={() => ignorar.mutate()}>Marcar como ignorada</Button>
          <p className="text-[11px] text-muted-foreground">Nada é apagado. Fica registrado quem ignorou e quando.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
