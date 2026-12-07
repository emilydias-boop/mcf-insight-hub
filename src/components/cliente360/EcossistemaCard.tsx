import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { compraEntrada } from './CreditoTab';
import { WarRoomLista } from './WarRoomSalaCrise';
import { brl, dt, statusAporte, TIPO_BEM, type Dados360, type Extra360 } from './tipos';

export function EcossistemaCard({ d, x }: { d: Dados360; x: Extra360 }) {
  const ent = compraEntrada(d.titulos);
  const depois = d.titulos.filter((t) => !t.reembolsado && t.id !== ent?.id && t.sale_date && (!ent?.sale_date || t.sale_date >= ent.sale_date))
    .sort((a, b) => (a.sale_date ?? '').localeCompare(b.sale_date ?? ''));
  const cartas = x.cartas ?? [];
  return (
    <Card><CardHeader><CardTitle className="text-base">Ecossistema</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div><div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Aportes na holding</div>
          {x.aportes.length === 0 ? <p className="text-muted-foreground">Nenhum aporte.</p> : x.aportes.map((a) => (
            <div key={a.id} className="flex flex-wrap justify-between gap-2 border-b py-1 last:border-0">
              <span className="break-words">{brl(a.valor)} · {dt(a.data_aporte)} · {a.tipo ?? 'tipo sem dado'}</span>
              <Badge variant="outline" className={(a.status ?? '') === 'valido' ? 'border-primary/40 text-primary' : ''}>{statusAporte(a.status)}</Badge></div>))}
          {x.aportes.some((a) => (a.status ?? '') !== 'valido') && <p className="text-xs text-muted-foreground mt-1">Só aportes válidos contam como investimento; os demais estão em andamento.</p>}
        </div>
        <div><div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Cartas de consórcio</div>
          {cartas.length === 0 ? <p className="text-muted-foreground">Nenhuma carta.</p> : cartas.map((c) => (
            <div key={c.id} className="flex flex-wrap justify-between gap-2 border-b py-1 last:border-0">
              <span className="break-words">{TIPO_BEM[c.tipo_bem]} · {c.grupo ?? '—'}/{c.cota ?? '—'} · {c.valor_credito != null ? brl(c.valor_credito) : 'sem dado'}</span>
              <Badge variant="outline" className={c.cancelada ? 'border-destructive/40 text-destructive' : 'border-primary/40 text-primary'}>{c.cancelada ? 'CANCELADA' : 'ATIVA'}</Badge></div>))}
        </div>
        <WarRoomLista contactId={d.contato.id} />
        <div><div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Produtos após a entrada</div>
          {depois.length === 0 ? <p className="text-muted-foreground">Nenhuma compra depois da entrada.</p> : depois.map((t) => (
            <div key={t.id} className="flex flex-wrap justify-between gap-2 border-b py-1 last:border-0">
              <span className="break-words">{t.product_code ?? t.product_name ?? 'sem dado'}{t.product_name && t.product_code ? ` · ${t.product_name}` : ''}</span>
              <span className="text-muted-foreground">{dt(t.sale_date)}</span></div>))}
        </div>
      </CardContent></Card>
  );
}
