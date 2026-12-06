import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Siren } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RegistrarReclamacaoDialog } from '@/components/sala-crise/RegistrarReclamacaoDialog';
import { GRAVIDADE, STATUS_SC, scdb } from '@/lib/salaCrise';
import { brl, dt, type Evento } from './tipos';

export interface CompraWarRoom { id: string; produto: string; oferta: string | null; data: string | null; valor: number | null; liquido: number | null; status: string | null; fonte: string | null }
export interface CasoC360 { id: string; protocolo: string; status: string; gravidade: string; bu: string | null; tipo: string | null; created_at: string; resolvido_em: string | null; encerrado_em: string | null; responsavel: string | null; pode_ver: boolean }

const STATUS_VENDA: Record<string, string> = { completed: 'Paga', paid: 'Paga', refunded: 'Reembolsada', canceled: 'Cancelada', cancelled: 'Cancelada' };
export const statusVenda = (s: string | null) => STATUS_VENDA[(s ?? '').toLowerCase()] ?? s ?? 'sem dado';

/** Compras do War Room MCF — só exibição; não entram no selo, no índice nem no valor investido. */
export function useWarRoom(contactId: string) {
  return useQuery({ queryKey: ['c360-warroom', contactId], enabled: !!contactId, queryFn: async () => {
    const { data, error } = await scdb.rpc('c360_war_room', { _contact_id: contactId }); if (error) throw error; return data as CompraWarRoom[];
  } });
}
export function useSalaCriseCliente(contactId: string) {
  return useQuery({ queryKey: ['c360-sc', contactId], enabled: !!contactId, queryFn: async () => {
    const { data, error } = await scdb.rpc('c360_sala_crise', { _contact_id: contactId }); if (error) throw error; return data as CasoC360[];
  } });
}

export function eventosSalaCrise(casos: CasoC360[] | undefined): Evento[] {
  return (casos ?? []).flatMap((c) => [
    { ts: c.created_at, tipo: 'sala_crise', bu: 'Sala de crise', titulo: `Reclamação ${c.protocolo} aberta`, detalhe: `${c.tipo ?? 'sem tipo'} · gravidade ${GRAVIDADE[c.gravidade]}`, ator: c.responsavel, deal_id: null },
    ...(c.resolvido_em ? [{ ts: c.resolvido_em, tipo: 'sala_crise', bu: 'Sala de crise', titulo: `Reclamação ${c.protocolo} resolvida`, detalhe: null, ator: c.responsavel, deal_id: null }] : []),
  ]);
}

export function WarRoomCards({ contactId }: { contactId: string }) {
  const q = useWarRoom(contactId);
  return <>{(q.data ?? []).map((w) => (
    <div key={w.id} className="rounded-lg border p-3 space-y-1">
      <div className="flex justify-between gap-2"><span className="text-sm font-medium">War Room MCF</span><Badge variant="outline" className="text-[10px]">{statusVenda(w.status).toUpperCase()}</Badge></div>
      <div className="text-lg font-semibold text-primary">{w.valor != null ? brl(w.valor) : 'sem dado'}</div>
      <div className="text-xs text-muted-foreground">{dt(w.data)} · não conta no selo nem no índice</div>
    </div>))}</>;
}

export function WarRoomLista({ contactId }: { contactId: string }) {
  const q = useWarRoom(contactId);
  if (q.error) return <p className="text-destructive text-xs">Não foi possível carregar o War Room.</p>;
  if (!q.data?.length) return null;
  return (
    <div><div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">War Room MCF</div>
      {q.data.map((w) => (
        <div key={w.id} className="flex flex-wrap justify-between gap-2 border-b py-1 last:border-0">
          <span className="break-words">War Room MCF · {dt(w.data)} · {w.valor != null ? brl(w.valor) : 'valor sem dado'}</span>
          <Badge variant="outline">{statusVenda(w.status)}</Badge></div>))}
      <p className="text-xs text-muted-foreground mt-1">Exibido apenas; não muda selo nem índice.</p>
    </div>
  );
}

export function SalaCriseBloco({ cliente }: { cliente: { contact_id: string; nome: string; email?: string | null; telefone?: string | null } }) {
  const q = useSalaCriseCliente(cliente.contact_id);
  const [abrir, setAbrir] = useState(false);
  const abertos = (q.data ?? []).filter((c) => !['resolvido', 'encerrado', 'mesclado'].includes(c.status));
  return (
    <Card className={abertos.length ? 'border-destructive/40' : ''}><CardHeader className="flex-row items-center justify-between space-y-0 gap-2">
      <CardTitle className="text-base flex items-center gap-2"><Siren className="h-4 w-4 text-primary" />Sala de crise</CardTitle>
      <Button size="sm" variant="outline" onClick={() => setAbrir(true)}>Registrar reclamação</Button></CardHeader>
      <CardContent className="space-y-2 text-sm">
        {q.isLoading ? <p className="text-muted-foreground">Carregando…</p> : q.error ? <p className="text-destructive">Não foi possível carregar as reclamações.</p>
          : !q.data?.length ? <p className="text-muted-foreground">Nenhuma reclamação registrada.</p> : q.data.map((c) => (
            <div key={c.id} className="border-b pb-2 last:border-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2"><span className="font-mono">{c.protocolo}</span><Badge variant="outline">{STATUS_SC[c.status]}</Badge><Badge variant="outline">{GRAVIDADE[c.gravidade]}</Badge></div>
              <div className="text-xs text-muted-foreground break-words">{c.tipo ?? 'sem tipo'} · {dt(c.created_at)}{c.responsavel ? ` · ${c.responsavel}` : ''}</div>
              {c.pode_ver ? <Link className="text-xs text-primary underline" to={`/sala-crise/caso/${c.id}`}>Ver detalhe</Link>
                : <div className="text-xs text-muted-foreground">Detalhe restrito à moderação, ao responsável e à gestão.</div>}
            </div>))}
      </CardContent>
      <RegistrarReclamacaoDialog open={abrir} onOpenChange={setAbrir} cliente={cliente} />
    </Card>
  );
}
