import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2 } from 'lucide-react';

const URL_FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sala-crise-publico`;
const HEADERS = { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY };
const BUS = [['incorporador', 'Incorporador'], ['consorcio', 'Consórcio'], ['credito', 'Crédito imobiliário'], ['pos_venda', 'Pós-venda / acompanhamento'], ['outro', 'Outro / não sei']];

export function cpfValido(c: string) {
  const d = c.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

const toB64 = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = rej; r.readAsDataURL(f); });

export default function ReclamacaoPublica() {
  const inicio = useRef(Date.now());
  useEffect(() => { document.title = 'Registrar reclamação · MCF'; }, []);
  const tipos = useQuery({ queryKey: ['sc-tipos-publico'], queryFn: async () => {
    const r = await fetch(URL_FN, { headers: HEADERS }); if (!r.ok) throw new Error('Falha ao carregar'); return (await r.json()).tipos as { id: string; nome: string }[];
  } });
  const [f, setF] = useState({ nome: '', cpf: '', telefone: '', email: '', bu: '', produto: '', tipo_id: '', descricao: '', website: '' });
  const [arquivos, setArquivos] = useState<File[]>([]);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  const enviar = useMutation({
    mutationFn: async () => {
      const anexos = await Promise.all(arquivos.map(async (a) => ({ nome: a.name, tipo: a.type, base64: await toB64(a) })));
      const r = await fetch(URL_FN, { method: 'POST', headers: HEADERS, body: JSON.stringify({ ...f, tipo_id: f.tipo_id || null, iniciado_em: inicio.current, anexos }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? 'Não foi possível enviar. Tente novamente.');
      return j as { protocolo: string | null };
    },
  });
  const erroCpf = f.cpf.replace(/\D/g, '').length === 11 && !cpfValido(f.cpf);
  const ok = f.nome.trim().length >= 3 && cpfValido(f.cpf) && (f.telefone.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) && f.descricao.trim().length >= 10;

  return (
    <div className="dark min-h-screen bg-background text-foreground flex items-start justify-center p-4 sm:p-8">
      <Card className="w-full max-w-none md:max-w-[768px] lg:max-w-[896px]">
        <CardHeader><CardTitle className="text-2xl">Fale com a MCF</CardTitle>
          <CardDescription>Conte o que aconteceu. Um responsável vai analisar seu caso. Você recebe um número de protocolo para acompanhar.</CardDescription></CardHeader>
        <CardContent>
          {enviar.isSuccess ? (
            <div className="text-center space-y-3 py-6">
              <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
              <p className="text-lg font-medium">Reclamação recebida</p>
              {enviar.data.protocolo && <p>Seu protocolo: <span className="font-mono text-xl text-primary">{enviar.data.protocolo}</span></p>}
              <p className="text-sm text-muted-foreground">Guarde este número. Nossa equipe entrará em contato pelo telefone ou e-mail informado.</p>
            </div>
          ) : (
            <form className="grid gap-3 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (ok) enviar.mutate(); }}>
              <div><Label htmlFor="nome">Nome completo</Label><Input id="nome" value={f.nome} onChange={(e) => set('nome')(e.target.value)} required /></div>
              <div><Label htmlFor="cpf">CPF</Label><Input id="cpf" inputMode="numeric" value={f.cpf} onChange={(e) => set('cpf')(e.target.value)} placeholder="000.000.000-00" required />
                {erroCpf && <p className="text-xs text-destructive mt-1">CPF inválido</p>}</div>
              <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
                <div><Label htmlFor="tel">Telefone / WhatsApp</Label><Input id="tel" value={f.telefone} onChange={(e) => set('telefone')(e.target.value)} /></div>
                <div><Label htmlFor="email">E-mail</Label><Input id="email" type="email" value={f.email} onChange={(e) => set('email')(e.target.value)} /></div>
              </div>
              <p className="text-xs text-muted-foreground -mt-2 md:col-span-2">Informe pelo menos um contato.</p>
              <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
                <div><Label>Assunto relacionado</Label><Select value={f.bu} onValueChange={set('bu')}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>{BUS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
                <div><Label>Tipo</Label><Select value={f.tipo_id} onValueChange={set('tipo_id')}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>{(tipos.data ?? []).map((t) => <SelectItem key={t.id} value={t.id}>{t.nome}</SelectItem>)}</SelectContent></Select></div>
              </div>
              <div className="md:col-span-2"><Label htmlFor="produto">Produto (se souber)</Label><Input id="produto" value={f.produto} onChange={(e) => set('produto')(e.target.value)} /></div>
              <div className="md:col-span-2"><Label htmlFor="desc">O que aconteceu?</Label><Textarea id="desc" className="md:min-h-[180px]" rows={6} value={f.descricao} onChange={(e) => set('descricao')(e.target.value)} required /></div>
              <div className="min-w-0 md:col-span-2"><Label htmlFor="arq">Anexos (opcional, até 3 arquivos de 5 MB)</Label>
                <Input id="arq" type="file" multiple onChange={(e) => setArquivos(Array.from(e.target.files ?? []).filter((a) => a.size <= 5 * 1024 * 1024).slice(0, 3))} /></div>
              {/* Campo invisível para robôs */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden"><label>Site<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set('website')(e.target.value)} /></label></div>
              {enviar.error && <p className="text-sm text-destructive md:col-span-2">{(enviar.error as Error).message}</p>}
              <Button className="md:col-span-2" type="submit" disabled={!ok || enviar.isPending}>{enviar.isPending ? 'Enviando…' : 'Enviar reclamação'}</Button>
              <p className="text-xs text-muted-foreground md:col-span-2">Seus dados são usados apenas para tratar esta reclamação.</p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
