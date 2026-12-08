import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Sugestao = {
  pendencia_id: string; tipo: 'email' | 'telefone_nome'; n_candidatos: number; n_pendencias: number;
  nome: string | null; cpf: string | null; email: string | null; telefone: string | null;
  contato: { id: string; name: string | null; email: string | null; phone: string | null; created_at: string | null };
};

const GRUPOS: { tipo: Sugestao['tipo']; titulo: string; explicacao: string }[] = [
  { tipo: 'email', titulo: 'Empates resolvidos pelo e-mail do HARVEY',
    explicacao: 'Havia mais de um contato candidato, mas só um cliente tem exatamente o e-mail informado pelo HARVEY.' },
  { tipo: 'telefone_nome', titulo: 'Sem contato encontrado, mas com sugestão',
    explicacao: 'CPF e e-mail não bateram, mas existe um único contato com o mesmo telefone e o mesmo primeiro nome.' },
];

/** Sugestões de vínculo para pendências do HARVEY. Nada é aplicado sem o administrador selecionar e confirmar. */
export function HarveyDesempateCard() {
  const qc = useQueryClient();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [confirmar, setConfirmar] = useState(false);

  const previa = useQuery({
    queryKey: ['harvey-desempate-previa'],
    queryFn: async () => {
      const { data, error } = await db.rpc('harvey_pendencias_desempate_previa');
      if (error) throw error;
      return (data ?? []) as Sugestao[];
    },
  });

  const aplicar = useMutation({
    mutationFn: async (ids: string[]) => {
      const { data, error } = await db.rpc('harvey_pendencias_desempate_aplicar', { _ids: ids });
      if (error) throw error;
      return data as { aplicadas: number; registros: number; nao_elegiveis: number };
    },
    onSuccess: (r) => {
      toast.success(`${r.aplicadas} cliente(s) vinculado(s), ${r.registros} registro(s) do HARVEY atualizados`
        + (r.nao_elegiveis ? ` · ${r.nao_elegiveis} não puderam ser aplicados` : ''));
      setSel(new Set());
      ['harvey-desempate-previa', 'harvey-sync-pendencias', 'harvey-sync-contagens', 'credito-360-lista']
        .forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const lista = previa.data ?? [];
  const alternar = (id: string, marcado: boolean) => setSel((a) => { const n = new Set(a); if (marcado) n.add(id); else n.delete(id); return n; });
  const alternarGrupo = (ids: string[], marcado: boolean) => setSel((a) => { const n = new Set(a); ids.forEach((i) => (marcado ? n.add(i) : n.delete(i))); return n; });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Sugestões de vínculo ({lista.length})</CardTitle>
          <p className="text-sm text-muted-foreground">Confira e selecione os clientes; nada é vinculado sem a sua confirmação.</p>
        </div>
        <Button size="sm" disabled={!sel.size || aplicar.isPending} onClick={() => setConfirmar(true)}>
          Vincular selecionados ({sel.size})
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {previa.isLoading && <p className="text-sm text-muted-foreground">Carregando sugestões…</p>}
        {previa.error && <p className="text-sm text-destructive">Não foi possível carregar as sugestões: {(previa.error as Error).message}</p>}
        {previa.isSuccess && !lista.length && <p className="text-sm text-muted-foreground">Nenhuma sugestão no momento.</p>}
        {GRUPOS.map((g) => {
          const itens = lista.filter((s) => s.tipo === g.tipo);
          if (!itens.length) return null;
          const ids = itens.map((s) => s.pendencia_id);
          const todos = ids.every((i) => sel.has(i));
          return (
            <div key={g.tipo} className="space-y-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium">{g.titulo} ({itens.length})</div>
                  <p className="text-xs text-muted-foreground">{g.explicacao}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => alternarGrupo(ids, !todos)}>{todos ? 'Desmarcar todos' : 'Selecionar todos'}</Button>
              </div>
              <div className="space-y-2">
                {itens.map((s) => (
                  <label key={s.pendencia_id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                    <Checkbox className="mt-1" checked={sel.has(s.pendencia_id)} onCheckedChange={(v) => alternar(s.pendencia_id, v === true)} />
                    <div className="grid min-w-0 flex-1 gap-2 text-xs md:grid-cols-2">
                      <div className="min-w-0">
                        <div className="text-[11px] uppercase text-muted-foreground">No HARVEY</div>
                        <div className="break-words text-sm font-medium">{s.nome ?? 'Cliente HARVEY'}</div>
                        <div className="break-words text-muted-foreground">CPF {s.cpf ?? '—'} · {s.email ?? 'sem e-mail'} · {s.telefone ?? 'sem telefone'}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] uppercase text-muted-foreground">Contato sugerido no CRM</div>
                        <div className="break-words text-sm font-medium">{s.contato.name ?? '—'}</div>
                        <div className="break-words text-muted-foreground">{s.contato.email ?? 'sem e-mail'} · {s.contato.phone ?? 'sem telefone'}
                          {s.tipo === 'email' && s.n_candidatos > 1 ? ` · escolhido entre ${s.n_candidatos} candidatos` : ''}</div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </CardContent>
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Vincular {sel.size} cliente(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              Os registros do HARVEY desses clientes passam a aparecer no Cliente 360 do contato sugerido. Nada é apagado e fica registrado quem aplicou e quando.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => aplicar.mutate([...sel])}>Vincular</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
