import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { linhaCliente, tituloAviso, type ClienteExistente } from '@/lib/clienteExistente';

/** Aviso que aparece enquanto o usuário digita e-mail ou telefone num cadastro manual. Não bloqueia nada. */
export function ClienteExistenteAviso({
  clientes, onUsar, ocupado, className = '',
}: { clientes: ClienteExistente[]; onUsar: (c: ClienteExistente) => void; ocupado?: boolean; className?: string }) {
  if (!clientes.length) return null;
  const c = clientes[0];
  return (
    <div
      role="status"
      data-testid="cliente-existente-aviso"
      className={`rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm ${className}`}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="break-words text-foreground">
            <span className="font-medium">{tituloAviso(c.coincide)}:</span> {linhaCliente(c)}
            {c.cadastros > 1 && <span className="text-muted-foreground"> (e mais {c.cadastros - 1} cadastro{c.cadastros > 2 ? 's' : ''})</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => onUsar(c)} disabled={ocupado}>
              {ocupado && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Usar este cliente
            </Button>
            <span className="text-xs text-muted-foreground">Ao salvar, você também poderá criar mesmo assim.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Pergunta feita antes de salvar: usar o cliente existente ou criar mesmo assim (com confirmação). */
export function ClienteExistenteDialog({
  clientes, onUsar, onCriarMesmoAssim, onFechar, ocupado, efeitoUsar,
}: {
  clientes: ClienteExistente[] | null;
  onUsar: (c: ClienteExistente) => void;
  onCriarMesmoAssim: (c: ClienteExistente) => void;
  onFechar: () => void;
  ocupado?: boolean;
  /** O que acontece ao usar o cliente existente, nas palavras da tela. */
  efeitoUsar: string;
}) {
  const [confirmo, setConfirmo] = useState(false);
  const aberto = !!clientes?.length;
  useEffect(() => { if (!aberto) setConfirmo(false); }, [aberto]);
  const lista = clientes || [];
  return (
    <AlertDialog open={aberto} onOpenChange={(o) => { if (!o && !ocupado) onFechar(); }}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>{lista[0] ? tituloAviso(lista[0].coincide) : 'Cliente já existente'}</AlertDialogTitle>
          <AlertDialogDescription>{efeitoUsar}</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          {lista.map((c) => (
            <div key={c.id} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-sm">
                <p className="break-words font-medium">{c.name || 'Sem nome'}</p>
                <p className="break-words text-xs text-muted-foreground">
                  {[c.email, c.phone].filter(Boolean).join(' · ') || 'sem e-mail e telefone'}
                </p>
              </div>
              <Button type="button" size="sm" className="shrink-0" onClick={() => onUsar(c)} disabled={ocupado}>
                Usar este cliente
              </Button>
            </div>
          ))}
        </div>

        <label className="flex items-start gap-2 rounded-md border border-dashed p-3 text-sm">
          <Checkbox
            checked={confirmo}
            onCheckedChange={(v) => setConfirmo(v === true)}
            disabled={ocupado}
            className="mt-0.5"
            aria-label="Confirmo que é outra pessoa"
          />
          <span>Confirmo que é outra pessoa e quero um cadastro novo, mesmo com o e-mail ou telefone repetido.</span>
        </label>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={onFechar} disabled={ocupado}>Voltar</Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => lista[0] && onCriarMesmoAssim(lista[0])}
            disabled={!confirmo || ocupado}
          >
            {ocupado && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar mesmo assim
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
