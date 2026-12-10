import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Plus, Search, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBuscarUsuariosAgenda, useSalvarEvento, type ParticipanteEnvio } from '@/hooks/useAgendaEventos';
import { BUS_AGENDA, TIPO_EVENTO, campoParaIso, extrairLinkGoogleAgenda, isoParaCampo, linkHttpsValido, type EventoAgenda, type TipoEvento } from '@/lib/agendaEventos';

interface Interno { profile_id: string; nome: string; papel: 'participante' | 'diretor' }
interface Externo { nome: string; email: string }
const VAZIO = { titulo: '', descricao: '', tipo: 'cliente' as TipoEvento, bu: '', inicio: '', fim: '', link_reuniao: '', local: '' };
const maisUmaHora = (campo: string) => { const d = new Date(`${campo}:00Z`); return Number.isNaN(d.getTime()) ? '' : new Date(d.getTime() + 3600_000).toISOString().slice(0, 16); };
const emailOk = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);

/**
 * Publicar ou editar um evento. O botão do Google Agenda é colado como texto: daqui só sai o endereço conferido
 * (extrairLinkGoogleAgenda); o HTML colado nunca é desenhado na tela.
 */
export function PublicarEventoDialog({ aberto, evento, onFechar, onSalvo }: { aberto: boolean; evento: EventoAgenda | null; onFechar: () => void; onSalvo: (id: string) => void }) {
  const salvar = useSalvarEvento();
  const [f, setF] = useState(VAZIO);
  const [colado, setColado] = useState('');
  const [internos, setInternos] = useState<Interno[]>([]);
  const [externos, setExternos] = useState<Externo[]>([]);
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [novo, setNovo] = useState<Externo>({ nome: '', email: '' });
  const set = <K extends keyof typeof VAZIO>(k: K) => (v: (typeof VAZIO)[K]) => setF((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    if (!aberto) return;
    setBusca(''); setTermo(''); setNovo({ nome: '', email: '' });
    if (evento) {
      setF({ titulo: evento.titulo, descricao: evento.descricao ?? '', tipo: evento.tipo, bu: evento.bu ?? '', inicio: isoParaCampo(evento.inicio), fim: isoParaCampo(evento.fim), link_reuniao: evento.link_reuniao ?? '', local: evento.local ?? '' });
      setColado(evento.google_agenda_url ?? '');
      setInternos(evento.participantes.filter((p) => p.profile_id && p.papel !== 'organizador').map((p) => ({ profile_id: p.profile_id!, nome: p.nome ?? 'Sem nome', papel: p.papel === 'diretor' ? 'diretor' : 'participante' })));
      setExternos(evento.participantes.filter((p) => p.externo).map((p) => ({ nome: p.nome ?? '', email: p.email ?? '' })));
    } else { setF(VAZIO); setColado(''); setInternos([]); setExternos([]); }
  }, [aberto, evento]);
  useEffect(() => { const t = setTimeout(() => setTermo(busca), 300); return () => clearTimeout(t); }, [busca]);

  const google = useMemo(() => (colado.trim() ? extrairLinkGoogleAgenda(colado) : null), [colado]);
  const achados = useBuscarUsuariosAgenda(termo);
  const jaEsta = (id: string) => internos.some((i) => i.profile_id === id) || id === evento?.organizador_id;

  const erros: string[] = [];
  if (f.titulo.trim().length < 3) erros.push('Informe o título.');
  if (!f.inicio || !f.fim) erros.push('Informe o início e o fim.');
  else if (f.fim <= f.inicio) erros.push('O fim precisa ser depois do início.');
  if (f.link_reuniao.trim() && !linkHttpsValido(f.link_reuniao.trim())) erros.push('O link da reunião precisa começar com https://');
  if (google && google.ok === false) erros.push('Corrija ou apague o link do Google Agenda.');

  const adicionarExterno = () => {
    const nome = novo.nome.trim(), email = novo.email.trim();
    if (!nome) { toast.error('Informe o nome do participante externo.'); return; }
    if (email && !emailOk(email)) { toast.error('E-mail inválido.'); return; }
    setExternos((l) => [...l, { nome, email }]); setNovo({ nome: '', email: '' });
  };
  const enviar = () => {
    const participantes: ParticipanteEnvio[] = [
      ...internos.map((i) => ({ profile_id: i.profile_id, papel: i.papel })),
      ...externos.map((x) => ({ nome: x.nome, email: x.email, papel: 'cliente' as const })),
    ];
    salvar.mutate({
      id: evento?.id ?? null, participantes,
      dados: { titulo: f.titulo.trim(), descricao: f.descricao, tipo: f.tipo, bu: f.bu, inicio: campoParaIso(f.inicio), fim: campoParaIso(f.fim), link_reuniao: f.link_reuniao.trim(), local: f.local, google_agenda_url: google?.ok ? google.url : '' },
    }, {
      onSuccess: (id) => { toast.success(evento ? 'Evento atualizado.' : 'Evento publicado. Os participantes internos foram avisados.'); onSalvo(id); },
      onError: (e) => toast.error(String((e as { message?: string })?.message ?? 'Não foi possível salvar o evento.')),
    });
  };

  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) onFechar(); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{evento ? 'Editar evento' : 'Publicar evento'}</DialogTitle>
          <DialogDescription>{evento ? 'Mudar a data ou o horário marca o evento como remarcado e avisa os participantes internos.' : 'Cole o botão do Google Agenda, preencha os dados e escolha quem participa.'}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <section className="space-y-2">
            <Label htmlFor="ag-google">Botão ou link "Adicionar ao Google Agenda"</Label>
            <Textarea id="ag-google" rows={3} value={colado} onChange={(e) => setColado(e.target.value)} spellCheck={false} className="font-mono text-xs"
              placeholder={'Cole aqui o código do botão (<a href="https://calendar.google.com/calendar/event?action=TEMPLATE…">) ou só o link'} />
            {google?.ok && (
              <div className="flex items-start gap-2 rounded-md border border-primary/40 bg-primary/5 p-2 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">Link do Google Agenda reconhecido.</p>
                  <p className="break-all text-muted-foreground">{google.email ? `Agenda: ${google.email}` : 'Não foi possível identificar a agenda de origem.'}{google.eventId ? ` · Evento: ${google.eventId}` : ''}</p>
                </div>
              </div>
            )}
            {google && google.ok === false && <p className="flex items-start gap-2 text-xs text-destructive"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{google.erro}</p>}
            {!google && <p className="text-xs text-muted-foreground">Opcional. Só o endereço do link é guardado; o restante do código colado é descartado.</p>}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="ag-titulo">Título</Label><Input id="ag-titulo" value={f.titulo} maxLength={200} onChange={(e) => set('titulo')(e.target.value)} placeholder="Ex.: Reunião de alinhamento com o cliente" /></div>
            <div className="space-y-1.5"><Label htmlFor="ag-inicio">Início (horário de Brasília)</Label><Input id="ag-inicio" type="datetime-local" value={f.inicio}
              onChange={(e) => setF((o) => ({ ...o, inicio: e.target.value, fim: !o.fim || o.fim <= e.target.value ? maisUmaHora(e.target.value) : o.fim }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="ag-fim">Fim (horário de Brasília)</Label><Input id="ag-fim" type="datetime-local" value={f.fim} min={f.inicio || undefined} onChange={(e) => set('fim')(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Tipo</Label>
              <Select value={f.tipo} onValueChange={(v) => set('tipo')(v as TipoEvento)}><SelectTrigger aria-label="Tipo"><SelectValue /></SelectTrigger>
                <SelectContent>{(Object.keys(TIPO_EVENTO) as TipoEvento[]).map((k) => <SelectItem key={k} value={k}>{TIPO_EVENTO[k].rotulo}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>BU (opcional)</Label>
              <Select value={f.bu || 'nenhuma'} onValueChange={(v) => set('bu')(v === 'nenhuma' ? '' : v)}><SelectTrigger aria-label="BU"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="nenhuma">Sem BU</SelectItem>{BUS_AGENDA.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label htmlFor="ag-link">Link da reunião (Meet, Zoom…)</Label><Input id="ag-link" type="url" inputMode="url" value={f.link_reuniao} onChange={(e) => set('link_reuniao')(e.target.value)} placeholder="https://meet.google.com/…" /></div>
            <div className="space-y-1.5"><Label htmlFor="ag-local">Local (opcional)</Label><Input id="ag-local" value={f.local} maxLength={200} onChange={(e) => set('local')(e.target.value)} placeholder="Ex.: Sala de reuniões 2" /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="ag-desc">Descrição (só a equipe vê)</Label><Textarea id="ag-desc" rows={3} value={f.descricao} onChange={(e) => set('descricao')(e.target.value)} /></div>
          </section>

          <section className="space-y-3">
            <h4 className="text-sm font-semibold">Participantes</h4>
            <p className="text-xs text-muted-foreground">Você entra como organizador. Usuários do sistema recebem aviso e lembretes; externos aparecem só para a equipe.</p>
            <div className="space-y-2">
              <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input aria-label="Buscar usuário do sistema" className="pl-9" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar usuário do sistema por nome ou e-mail" /></div>
              {termo.trim().length >= 2 && (
                <div className="max-h-44 overflow-y-auto rounded-md border">
                  {achados.isLoading && <p className="p-2 text-xs text-muted-foreground">Buscando…</p>}
                  {achados.isError && <p className="p-2 text-xs text-destructive">Não foi possível buscar usuários.</p>}
                  {achados.data?.length === 0 && <p className="p-2 text-xs text-muted-foreground">Nenhum usuário ativo encontrado.</p>}
                  {achados.data?.map((u) => (
                    <button key={u.id} type="button" disabled={jaEsta(u.id)} onClick={() => { setInternos((l) => [...l, { profile_id: u.id, nome: u.nome, papel: 'participante' }]); setBusca(''); setTermo(''); }}
                      className="flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-muted disabled:opacity-50">
                      <span className="min-w-0"><span className="block truncate font-medium">{u.nome}</span><span className="block truncate text-xs text-muted-foreground">{u.email}</span></span>
                      <span className="shrink-0 text-xs text-muted-foreground">{jaEsta(u.id) ? 'Já incluído' : 'Adicionar'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {internos.length > 0 && (
              <ul className="space-y-1.5">
                {internos.map((i) => (
                  <li key={i.profile_id} className="flex items-center gap-2 rounded-md border px-3 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-sm">{i.nome}</span>
                    <Select value={i.papel} onValueChange={(v) => setInternos((l) => l.map((x) => (x.profile_id === i.profile_id ? { ...x, papel: v as Interno['papel'] } : x)))}>
                      <SelectTrigger className="h-8 w-36" aria-label={`Papel de ${i.nome}`}><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="participante">Participante</SelectItem><SelectItem value="diretor">Diretor</SelectItem></SelectContent></Select>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Remover ${i.nome}`} onClick={() => setInternos((l) => l.filter((x) => x.profile_id !== i.profile_id))}><X className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input aria-label="Nome do participante externo" value={novo.nome} onChange={(e) => setNovo((o) => ({ ...o, nome: e.target.value }))} placeholder="Nome do cliente ou convidado externo" />
              <Input aria-label="E-mail do participante externo" type="email" value={novo.email} onChange={(e) => setNovo((o) => ({ ...o, email: e.target.value }))} placeholder="E-mail (opcional)"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarExterno(); } }} />
              <Button type="button" variant="outline" onClick={adicionarExterno}><Plus className="mr-1 h-4 w-4" />Adicionar externo</Button>
            </div>
            {externos.length > 0 && (
              <ul className="space-y-1.5">
                {externos.map((x, i) => (
                  <li key={`${x.nome}-${i}`} className="flex items-center gap-2 rounded-md border px-3 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-sm">{x.nome}<span className="text-muted-foreground">{x.email ? ` · ${x.email}` : ''} · externo</span></span>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Remover ${x.nome}`} onClick={() => setExternos((l) => l.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <DialogFooter className="gap-2 sm:items-center">
          {erros.length > 0 && <p className="text-xs text-muted-foreground sm:mr-auto">{erros[0]}</p>}
          <Button variant="outline" onClick={onFechar}>Cancelar</Button>
          <Button disabled={erros.length > 0 || salvar.isPending} onClick={enviar}>{salvar.isPending ? 'Salvando…' : evento ? 'Salvar alterações' : 'Publicar evento'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
