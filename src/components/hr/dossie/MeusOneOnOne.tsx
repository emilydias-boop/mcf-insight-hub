import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { STATUS_ONE_ON_ONE, competenciaRotulo, type StatusOneOnOne } from '@/lib/govRh';
import { RegistrarOneOnOneDialog } from './RegistrarOneOnOneDialog';

interface Liderado { employee_id: string; nome: string; cargo: string | null; competencia: string; status: StatusOneOnOne; cobranca_gestor_em: string | null }
/** "Meus 1:1 do mês": aparece só para quem tem liderados diretos. */
export function MeusOneOnOne() {
  const [alvo, setAlvo] = useState<Liderado | null>(null);
  const q = useQuery({ queryKey: ['one-on-one', 'liderados'], queryFn: async () => {
    const { data, error } = await supabase.rpc('gov_one_on_one_liderados', { p_competencia: '' });
    if (error) throw error;
    return (data ?? []) as unknown as Liderado[];
  } });
  if (!q.data?.length) return null;
  return (
    <section aria-label="Meus 1:1 do mês" className="rounded-lg border p-4 space-y-3">
      <h3 className="font-semibold">Meus 1:1 do mês — {competenciaRotulo(q.data[0].competencia)}</h3>
      <ul className="divide-y">
        {q.data.map(l => (
          <li key={l.employee_id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div className="min-w-0">
              <p className="font-medium break-words">{l.nome}</p>
              <p className="text-xs text-muted-foreground">{l.cargo ?? '—'}{l.cobranca_gestor_em ? ' · pediu o 1:1 a você' : ''}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${STATUS_ONE_ON_ONE[l.status].cor} text-white`}>{STATUS_ONE_ON_ONE[l.status].rotulo}</Badge>
              {l.status !== 'concluido' && <Button size="sm" variant="outline" onClick={() => setAlvo(l)}>Registrar 1:1 + fechamento</Button>}
            </div>
          </li>
        ))}
      </ul>
      {alvo && <RegistrarOneOnOneDialog employeeId={alvo.employee_id} nome={alvo.nome} competencia={alvo.competencia} open onOpenChange={v => { if (!v) setAlvo(null); }} />}
    </section>
  );
}
