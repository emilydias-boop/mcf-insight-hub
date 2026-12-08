import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Copy, Undo2, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ticketNumber } from '@/lib/arTicketNumber';
import { normalizarBusca } from '@/lib/arEsteira';
import {
  useArTitulosRepetidos, useMarcarArDuplicado, useDesfazerArDuplicado,
  type ArGrupoRepetido, type ArTituloRepetido,
} from '@/hooks/useArTitulosRepetidos';

const brl = (v?: number | null) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0);
const fmtDate = (d?: string | null) => {
  if (!d) return '—';
  try { return format(new Date(d), 'dd/MM/yyyy'); } catch { return '—'; }
};
const STATUS_LABEL: Record<string, string> = {
  aberto: 'Em aberto', quitado: 'Quitado', cancelado: 'Cancelado', reembolsado: 'Reembolsado',
};

function GrupoCard({ grupo }: { grupo: ArGrupoRepetido }) {
  const sugerido = grupo.titulos.find((t) => t.sugerido_principal) ?? grupo.titulos[0];
  const [principalId, setPrincipalId] = useState(sugerido.titulo_id);
  const [confirmar, setConfirmar] = useState<ArTituloRepetido | null>(null);
  const marcar = useMarcarArDuplicado();
  const desfazer = useDesfazerArDuplicado();
  const ocupado = marcar.isPending || desfazer.isPending;
  const t0 = grupo.titulos[0];

  const onMarcar = async () => {
    if (!confirmar) return;
    try {
      await marcar.mutateAsync({
        tituloId: confirmar.titulo_id,
        principalId,
        motivo: grupo.criterio === 'mesma_assinatura'
          ? 'Cobrança repetida da mesma assinatura'
          : 'Mesma venda registrada duas vezes',
      });
      toast.success(`Título ${ticketNumber(confirmar.titulo_id)} marcado como duplicado`);
    } catch (e: any) {
      toast.error(e?.message || 'Não foi possível marcar como duplicado');
    } finally {
      setConfirmar(null);
    }
  };
  const onDesfazer = async (t: ArTituloRepetido) => {
    try {
      await desfazer.mutateAsync({ tituloId: t.titulo_id });
      toast.success(`Marcação do título ${ticketNumber(t.titulo_id)} desfeita`);
    } catch (e: any) {
      toast.error(e?.message || 'Não foi possível desfazer');
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{t0.customer_name || '(sem nome)'}</CardTitle>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <Badge variant="secondary" className="text-[10px]">{grupo.titulos.length} títulos</Badge>
          <Badge variant="outline" className="text-[10px]">
            {grupo.criterio === 'mesma_assinatura' ? 'Mesma assinatura Hubla' : 'Mesmo e-mail, produto e valor'}
          </Badge>
          {grupo.temVazioPendente && (
            <Badge variant="outline" className="text-[10px] border-orange-500/40 text-orange-600">Há título sem parcelas</Badge>
          )}
          {!grupo.pendente && (
            <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600">Tratado</Badge>
          )}
          <span className="text-[11px] text-muted-foreground break-all">{t0.customer_email || ''}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table cartoes>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Principal</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Venda</TableHead>
                <TableHead>Cobrança</TableHead>
                <TableHead>Parcelas</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-right">Pago</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grupo.titulos.map((t) => {
                const marcado = !!t.duplicado_de_titulo_id;
                const ehPrincipal = t.titulo_id === principalId;
                const bloqueado = t.parcelas_pagas > 0 || t.tem_reembolso;
                return (
                  <TableRow key={t.titulo_id} className={ehPrincipal ? 'bg-primary/5' : undefined}>
                    <TableCell>
                      <label className="flex items-center gap-1 cursor-pointer text-xs">
                        <input
                          type="radio"
                          name={`principal-${grupo.grupo}`}
                          checked={ehPrincipal}
                          disabled={marcado}
                          onChange={() => setPrincipalId(t.titulo_id)}
                          aria-label={`Título principal ${ticketNumber(t.titulo_id)}`}
                        />
                        {ehPrincipal && <CheckCircle2 className="w-3 h-3 text-primary" />}
                      </label>
                    </TableCell>
                    <TableCell className="text-xs font-mono">{ticketNumber(t.titulo_id)}</TableCell>
                    <TableCell className="text-xs">{t.product_code || t.product_name || '—'}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{fmtDate(t.sale_date)}</TableCell>
                    <TableCell className="text-xs">{t.cobranca_hubla ? `${t.cobranca_hubla}ª` : '—'}</TableCell>
                    <TableCell className="text-xs">
                      {t.parcelas_total === 0
                        ? <span className="text-orange-600 font-medium">Sem parcelas</span>
                        : `${t.parcelas_pagas}/${t.parcelas_total}`}
                    </TableCell>
                    <TableCell className="text-xs text-right whitespace-nowrap">{brl(t.valor_total)}</TableCell>
                    <TableCell className="text-xs text-right whitespace-nowrap">{brl(t.valor_pago)}</TableCell>
                    <TableCell className="text-xs">
                      {marcado
                        ? <Badge variant="outline" className="text-[10px]">Duplicado de {ticketNumber(t.duplicado_de_titulo_id!)}</Badge>
                        : STATUS_LABEL[t.status] || t.status}
                    </TableCell>
                    <TableCell className="text-right">
                      {marcado ? (
                        <Button size="sm" variant="outline" disabled={ocupado} onClick={() => onDesfazer(t)}>
                          <Undo2 className="w-3.5 h-3.5 mr-1" /> Desfazer
                        </Button>
                      ) : ehPrincipal ? (
                        <span className="text-[11px] text-muted-foreground">Fica ativo</span>
                      ) : bloqueado ? (
                        <span className="text-[11px] text-muted-foreground">Tem pagamento — conferir à mão</span>
                      ) : (
                        <Button size="sm" variant="outline" disabled={ocupado} onClick={() => setConfirmar(t)}>
                          <Copy className="w-3.5 h-3.5 mr-1" /> Marcar como duplicado
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <AlertDialog open={!!confirmar} onOpenChange={(o) => { if (!o) setConfirmar(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Marcar título como duplicado?</AlertDialogTitle>
            <AlertDialogDescription>
              O título {confirmar ? ticketNumber(confirmar.titulo_id) : ''} passa para Cancelado e fica vinculado ao
              título {ticketNumber(principalId)}, que continua ativo. Nada é apagado e a marcação pode ser desfeita aqui.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={marcar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={marcar.isPending} onClick={(e) => { e.preventDefault(); onMarcar(); }}>
              {marcar.isPending ? 'Marcando…' : 'Marcar como duplicado'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export function TitulosRepetidosSection({ enabled, search }: { enabled: boolean; search: string }) {
  const { data: grupos, isLoading, error } = useArTitulosRepetidos(enabled);
  const [soVazios, setSoVazios] = useState(false);

  const filtrados = useMemo(() => {
    const s = normalizarBusca(search);
    return (grupos || []).filter((g) => {
      if (soVazios && !g.temVazioPendente) return false;
      if (!s) return true;
      return g.titulos.some(
        (t) =>
          normalizarBusca(t.customer_name).includes(s) ||
          (t.customer_email || '').toLowerCase().includes(s) ||
          ticketNumber(t.titulo_id).includes(s),
      );
    });
  }, [grupos, search, soVazios]);

  if (isLoading) return <div className="py-10 text-center text-sm text-muted-foreground">Procurando títulos repetidos…</div>;
  if (error) {
    return (
      <div className="py-10 text-center text-sm text-destructive">
        Não foi possível carregar os títulos repetidos. {(error as any)?.message || ''}
      </div>
    );
  }

  const totalVazios = (grupos || []).filter((g) => g.temVazioPendente).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {filtrados.length} grupo(s) · {totalVazios} com título sem parcelas ainda não tratado. Nada é feito em lote:
          cada título é marcado um a um e pode ser desfeito.
        </p>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={soVazios} onChange={(e) => setSoVazios(e.target.checked)} />
          Só grupos com título sem parcelas
        </label>
      </div>
      {filtrados.length === 0 ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Nenhum título repetido encontrado.</div>
      ) : (
        filtrados.map((g) => <GrupoCard key={g.grupo} grupo={g} />)
      )}
    </div>
  );
}
