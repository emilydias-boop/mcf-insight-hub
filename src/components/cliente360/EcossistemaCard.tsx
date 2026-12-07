import { Layers } from 'lucide-react';
import { Bloco } from './ui360';
import { Badge } from '@/components/ui/badge';
import { compraEntrada } from './CreditoTab';
import { WarRoomLista } from './WarRoomSalaCrise';
import { brl, dt, statusAporte, TIPO_BEM, type Dados360, type Extra360 } from './tipos';

export function EcossistemaCard({ d, x, className }: { d: Dados360; x: Extra360; className?: string }) {
  const ent = compraEntrada(d.titulos);
  const depois = d.titulos.filter((t) => !t.reembolsado && t.id !== ent?.id && t.sale_date && (!ent?.sale_date || t.sale_date >= ent.sale_date))
    .sort((a, b) => (a.sale_date ?? '').localeCompare(b.sale_date ?? ''));
  const cartas = x.cartas ?? [];
  return (
    <Bloco className={className} tema="lima" eyebrow="Ecossistema" titulo="Ecossistema" icone={Layers} corpo="space-y-5 text-sm">
        <div><div className="c360-sub">Aportes na holding</div>
          {x.aportes.length === 0 ? <p className="text-muted-foreground">Nenhum aporte.</p> : x.aportes.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2.5 min-h-[2.75rem] last:border-0">
              <span className="break-words min-w-0">{brl(a.valor)} · {dt(a.data_aporte)} · {a.tipo ?? 'tipo sem dado'}</span>
              <Badge variant="outline" className={'rounded-full max-w-full whitespace-normal break-words ' + ((a.status ?? '') === 'valido' ? 'border-primary/40 text-primary' : '')}>{statusAporte(a.status)}</Badge></div>))}
          {x.aportes.some((a) => (a.status ?? '') !== 'valido') && <p className="text-xs text-muted-foreground mt-1">Só aportes válidos contam como investimento; os demais estão em andamento.</p>}
        </div>
        <div><div className="c360-sub">Cartas de consórcio</div>
          {cartas.length === 0 ? <p className="text-muted-foreground">Nenhuma carta.</p> : cartas.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2.5 min-h-[2.75rem] last:border-0">
              <span className="break-words min-w-0">{TIPO_BEM[c.tipo_bem]} · {c.grupo ?? '—'}/{c.cota ?? '—'} · {c.valor_credito != null ? brl(c.valor_credito) : 'sem dado'}</span>
              <Badge variant="outline" className={'rounded-full ' + (c.cancelada ? 'border-destructive/40 text-destructive' : 'border-primary/40 text-primary')}>{c.cancelada ? 'CANCELADA' : 'ATIVA'}</Badge></div>))}
        </div>
        <WarRoomLista contactId={d.contato.id} />
        <div><div className="c360-sub">Produtos após a entrada</div>
          {depois.length === 0 ? <p className="text-muted-foreground">Nenhuma compra depois da entrada.</p> : depois.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2.5 min-h-[2.75rem] last:border-0">
              <span className="break-words min-w-0">{t.product_code ?? t.product_name ?? 'sem dado'}{t.product_name && t.product_code ? ` · ${t.product_name}` : ''}</span>
              <span className="text-muted-foreground tabular-nums">{dt(t.sale_date)}</span></div>))}
        </div>
    </Bloco>
  );
}
