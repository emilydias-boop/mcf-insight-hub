import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useRemoverAgendaGoogle, useSalvarAgendaGoogle } from '@/hooks/useAgendaGoogle';
import { corValida, emailAgendaValido, normalizarEmailAgenda, type AgendaGoogle } from '@/lib/agendaGoogle';

const erroTexto = (e: unknown) => {
  const m = String((e as { message?: string })?.message ?? '');
  if (/agenda_google_calendarios_email_uq|duplicate key/i.test(m)) return 'Esta agenda já está na lista.';
  if (/row-level security|permission denied/i.test(m)) return 'Só administradores alteram as agendas exibidas.';
  return 'Não foi possível salvar. Tente de novo.';
};

/** Lista de agendas do Google mostradas em /agenda. Só administradores abrem este diálogo; o banco recusa os demais. */
export function AgendasExibidasDialog({ aberto, onFechar, agendas }: { aberto: boolean; onFechar: () => void; agendas: AgendaGoogle[] }) {
  const salvar = useSalvarAgendaGoogle();
  const remover = useRemoverAgendaGoogle();
  const [novo, setNovo] = useState({ email: '', rotulo: '', cor: '#039BE5' });
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const email = normalizarEmailAgenda(novo.email);
  const podeIncluir = emailAgendaValido(email) && novo.rotulo.trim().length > 0 && corValida(novo.cor);
  const aoErro = (e: unknown) => toast.error(erroTexto(e));

  const incluir = () => {
    if (!emailAgendaValido(email)) { toast.error('Informe um e-mail válido.'); return; }
    if (agendas.some((a) => a.email_agenda === email)) { toast.error('Esta agenda já está na lista.'); return; }
    const ordem = agendas.reduce((m, a) => Math.max(m, a.ordem), -1) + 1;
    salvar.mutate({ email_agenda: email, rotulo: novo.rotulo.trim(), cor: novo.cor, ativo: true, ordem }, {
      onSuccess: () => { toast.success('Agenda adicionada.'); setNovo({ email: '', rotulo: '', cor: '#039BE5' }); }, onError: aoErro,
    });
  };

  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) { setConfirmar(null); onFechar(); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Agendas exibidas</DialogTitle>
          <DialogDescription>Inclua o e-mail de quem compartilhou a agenda no Google. Só as agendas ativas aparecem no calendário.</DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {agendas.length === 0 && <li className="text-sm text-muted-foreground">Nenhuma agenda cadastrada.</li>}
          {agendas.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
              <input type="color" aria-label={`Cor de ${a.rotulo}`} value={a.cor} className="h-8 w-8 shrink-0 cursor-pointer rounded border bg-transparent p-0"
                onChange={(e) => { const cor = e.target.value; if (corValida(cor) && cor !== a.cor) salvar.mutate({ id: a.id, cor }, { onError: aoErro }); }} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.rotulo}</p>
                <p className="break-all text-xs text-muted-foreground">{a.email_agenda}</p>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                {a.ativo ? 'Ativa' : 'Oculta'}
                <Switch aria-label={`Exibir agenda de ${a.rotulo}`} checked={a.ativo} disabled={salvar.isPending} onCheckedChange={(v) => salvar.mutate({ id: a.id, ativo: v }, { onError: aoErro })} />
              </label>
              {confirmar === a.id ? (
                <span className="flex items-center gap-1">
                  <Button size="sm" variant="destructive" disabled={remover.isPending} onClick={() => remover.mutate(a.id, { onSuccess: () => { toast.success('Agenda removida da lista.'); setConfirmar(null); }, onError: aoErro })}>Remover</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmar(null)}>Manter</Button>
                </span>
              ) : (
                <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Remover agenda de ${a.rotulo}`} onClick={() => setConfirmar(a.id)}><Trash2 className="h-4 w-4" /></Button>
              )}
            </li>
          ))}
        </ul>

        <section className="space-y-3 border-t pt-4">
          <h4 className="text-sm font-semibold">Adicionar agenda</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="ag-email">E-mail da agenda no Google</Label>
              <Input id="ag-email" type="email" inputMode="email" autoComplete="off" value={novo.email} onChange={(e) => setNovo((o) => ({ ...o, email: e.target.value }))} placeholder="nome@empresa.com" />
              {novo.email.trim() !== '' && !emailAgendaValido(email) && <p className="text-xs text-destructive">E-mail inválido.</p>}
            </div>
            <div className="space-y-1.5"><Label htmlFor="ag-rotulo">Nome que aparece</Label>
              <Input id="ag-rotulo" value={novo.rotulo} maxLength={80} onChange={(e) => setNovo((o) => ({ ...o, rotulo: e.target.value }))} placeholder="Ex.: Vinicius Motta" /></div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">Cor
              <input type="color" aria-label="Cor da nova agenda" value={novo.cor} onChange={(e) => setNovo((o) => ({ ...o, cor: e.target.value }))} className="h-8 w-8 cursor-pointer rounded border bg-transparent p-0" />
            </label>
            <Button disabled={!podeIncluir || salvar.isPending} onClick={incluir}><Plus className="mr-1 h-4 w-4" />Adicionar agenda</Button>
          </div>
          <p className="text-xs text-muted-foreground">A pessoa precisa compartilhar a agenda dela no Google com quem vai ver; o sistema não lê nem guarda os eventos.</p>
        </section>
      </DialogContent>
    </Dialog>
  );
}
