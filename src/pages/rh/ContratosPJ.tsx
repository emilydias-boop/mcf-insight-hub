import { Fragment, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertTriangle, ChevronDown, ChevronRight, Download, FileText, Link2, Loader2, Paperclip, Upload, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { VINCULO, distratoComCadastroAtivo, semCadastro, statusContratualRotulo, vinculoPendente, brl, caminhoContrato, csvContratos, dataBR, filtrarPessoas, funcaoRotulo, planejarImportacao, temPendencia, type FiltroContratos, type PessoaContrato } from '@/lib/govRh';

const BUCKET = 'user-files';
const TIPO = { contrato_v1: 'Contrato (modelo antigo)', contrato_v2: 'Contrato (modelo novo)', distrato: 'Distrato' } as Record<string, string>;
const FILTROS: [FiltroContratos, string][] = [['todos', 'Todos'], ['ativos', 'Ativos'], ['ex', 'Ex-parceiros'], ['desligados', 'Desligados (distrato)'], ['pendencias', 'Pendências']];
type Arquivo = { nome: string; blob: Blob };
type Resumo = { anexados: string[]; jaExistentes: string[]; semRegistro: string[]; falhas: string[] };

async function lerArquivos(files: File[]): Promise<Arquivo[]> {
  const saida: Arquivo[] = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(f);
      for (const e of Object.values(zip.files)) if (!e.dir && /\.pdf$/i.test(e.name) && !/(^|\/)(__MACOSX\/|\._)/.test(e.name)) saida.push({ nome: e.name, blob: await e.async('blob') });
    } else if (/\.pdf$/i.test(f.name)) saida.push({ nome: f.name, blob: f });
  }
  return saida;
}

export default function ContratosPJ() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const filtro = (params.get('f') as FiltroContratos) || 'todos';
  const [aberto, setAberto] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [vincular, setVincular] = useState<PessoaContrato | null>(null);
  const [escolhido, setEscolhido] = useState('');
  const pacote = useRef<HTMLInputElement>(null);
  const individual = useRef<HTMLInputElement>(null);
  const alvo = useRef<{ id: string; employee_id: string | null } | null>(null);

  const q = useQuery({ queryKey: ['gov-contratos'], queryFn: async () => {
    const { data, error } = await supabase.rpc('gov_contratos_conferencia');
    if (error) throw error;
    return (data ?? []) as unknown as PessoaContrato[];
  } });
  const colaboradores = useQuery({ queryKey: ['gov-contratos', 'colaboradores'], enabled: !!vincular, queryFn: async () => {
    const { data, error } = await supabase.from('employees').select('id, nome_completo, status').order('nome_completo');
    if (error) throw error;
    return data;
  } });
  const pessoas = q.data ?? [];
  const lista = filtrarPessoas(pessoas, filtro);
  const recarregar = () => qc.invalidateQueries({ queryKey: ['gov-contratos'] });

  const enviar = async (contratoId: string, employeeId: string | null, blob: Blob) => {
    const path = caminhoContrato(employeeId, contratoId);
    const up = await supabase.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: 'application/pdf' });
    if (up.error) throw up.error;
    const r = await supabase.rpc('gov_contrato_anexar', { p_contrato: contratoId, p_path: path });
    if (r.error) throw r.error;
  };
  // PDFs guardados em "sem-vinculo/" passam para a pasta do colaborador depois que o vínculo é feito.
  const moverPendentes = async () => {
    const { data, error } = await supabase.rpc('gov_contratos_conferencia');
    if (error) throw error;
    for (const p of (data ?? []) as unknown as PessoaContrato[]) for (const c of p.contratos) {
      if (!p.employee_id || !c.storage_path?.startsWith('sem-vinculo/')) continue;
      const destino = caminhoContrato(p.employee_id, c.id);
      const mv = await supabase.storage.from(BUCKET).move(c.storage_path, destino);
      if (mv.error) throw mv.error;
      const r = await supabase.rpc('gov_contrato_anexar', { p_contrato: c.id, p_path: destino });
      if (r.error) throw r.error;
    }
  };
  const importar = async (files: File[]) => {
    if (!files.length) return;
    setBusy('importar');
    const res: Resumo = { anexados: [], jaExistentes: [], semRegistro: [], falhas: [] };
    try {
      const arquivos = await lerArquivos(files);
      const contratos = pessoas.flatMap(p => p.contratos.map(c => ({ ...c, employee_id: p.employee_id })));
      const plano = planejarImportacao(arquivos, contratos);
      res.jaExistentes = plano.jaExistentes; res.semRegistro = plano.semRegistro;
      for (const { item, contrato } of plano.anexar) {
        const c = contratos.find(x => x.id === contrato.id)!;
        try { await enviar(c.id, c.employee_id, item.blob); res.anexados.push(c.arquivo); }
        catch (e) { res.falhas.push(`${c.arquivo}: ${(e as { message?: string }).message ?? 'falha no envio'}`); }
      }
      if (!arquivos.length) toast.error('Nenhum PDF encontrado nos arquivos escolhidos.');
    } catch (e) { toast.error((e as { message?: string }).message ?? 'Não foi possível ler o pacote'); }
    setResumo(res); setBusy(''); await recarregar();
  };
  const anexarUm = async (file?: File) => {
    const a = alvo.current; if (!file || !a) return;
    setBusy(a.id);
    try { await enviar(a.id, a.employee_id, file); toast.success('PDF anexado'); } catch (e) { toast.error((e as { message?: string }).message ?? 'Falha no envio'); }
    setBusy(''); await recarregar();
  };
  const abrirPdf = async (path: string) => {
    const r = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
    if (r.error) toast.error(r.error.message); else window.open(r.data.signedUrl, '_blank', 'noopener');
  };
  const acao = async (chave: string, fn: () => PromiseLike<{ error: { message: string } | null; data?: unknown }>, ok: (d: unknown) => string) => {
    setBusy(chave);
    try {
      const r = await fn();
      if (r.error) throw r.error;
      await moverPendentes();
      toast.success(ok(r.data));
    } catch (e) { toast.error((e as { message?: string }).message ?? 'Não foi possível concluir'); }
    setBusy(''); await recarregar();
  };
  const exportar = () => {
    const url = URL.createObjectURL(new Blob([csvContratos(lista)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'contratos-pj-conferencia.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const totais = { pessoas: pessoas.length, pendentes: pessoas.filter(vinculoPendente).length, divergentes: pessoas.filter(p => p.admissao_divergente).length,
    pdfs: pessoas.reduce((s, p) => s + p.anexados, 0), total: pessoas.reduce((s, p) => s + p.total, 0) };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Contratos PJ</h1>
          <p className="text-sm text-muted-foreground">Conferência dos contratos e distratos de cada colaborador. Valores visíveis só para RH e administradores.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!!busy} onClick={() => acao('auto', () => supabase.rpc('gov_contratos_vincular'), d => { const r = d as Record<string, number>; return `Vínculo: ${r.vinculados} novos, ${r.divergentes} a confirmar, ${r.pendentes} pendentes.`; })}>
            {busy === 'auto' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}Vincular pelo nome
          </Button>
          <Button variant="outline" onClick={exportar} disabled={!lista.length}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
          <Button disabled={!!busy || !pessoas.length} onClick={() => pacote.current?.click()}>
            {busy === 'importar' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}Importar pacote
          </Button>
          <input ref={pacote} type="file" multiple accept=".zip,.pdf,application/pdf,application/zip" className="hidden" aria-label="Importar pacote de contratos (.zip ou PDFs)"
            onChange={e => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; void importar(fs); }} />
          <input ref={individual} type="file" accept=".pdf,application/pdf" className="hidden" aria-label="Anexar PDF do contrato"
            onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void anexarUm(f); }} />
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">
        {[['Pessoas', totais.pessoas], ['Vínculo pendente ou a confirmar', totais.pendentes], ['Admissão divergente', totais.divergentes], ['PDFs anexados', `${totais.pdfs}/${totais.total}`]].map(([k, v]) => (
          <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-xl font-semibold">{v}</dd></div>
        ))}
      </dl>

      {resumo && (
        <Alert>
          <FileText className="h-4 w-4" />
          <AlertTitle>Importação: {resumo.anexados.length} anexados · {resumo.jaExistentes.length} já existentes · {resumo.semRegistro.length} sem registro correspondente{resumo.falhas.length ? ` · ${resumo.falhas.length} com falha` : ''}</AlertTitle>
          <AlertDescription className="space-y-1 text-xs">
            {resumo.semRegistro.length > 0 && <p><strong>Sem registro:</strong> {resumo.semRegistro.join('; ')}</p>}
            {resumo.falhas.length > 0 && <p className="text-destructive"><strong>Falhas:</strong> {resumo.falhas.join('; ')}</p>}
            <button className="underline" onClick={() => setResumo(null)}>Fechar</button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtro">
        {FILTROS.map(([k, rotulo]) => (
          <Button key={k} size="sm" variant={filtro === k ? 'default' : 'outline'} aria-pressed={filtro === k}
            onClick={() => setParams(p => { if (k === 'todos') p.delete('f'); else p.set('f', k); return p; }, { replace: true })}>
            {rotulo} ({filtrarPessoas(pessoas, k).length})
          </Button>
        ))}
      </div>

      {q.isLoading && <p className="text-muted-foreground">Carregando contratos…</p>}
      {q.error && <p className="text-destructive">Não foi possível carregar: {(q.error as Error).message} <button className="underline" onClick={() => q.refetch()}>Tentar novamente</button></p>}
      {!q.isLoading && !q.error && lista.length === 0 && <p className="text-muted-foreground">Nenhuma pessoa neste filtro.</p>}

      {lista.length > 0 && (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader><TableRow>
              <TableHead className="w-8" /><TableHead>Colaborador</TableHead><TableHead>Vínculo</TableHead><TableHead>Status contratual</TableHead>
              <TableHead>Função atual e nível</TableHead><TableHead>Admissão (contrato × cadastro)</TableHead><TableHead>PDFs</TableHead><TableHead>Alertas</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {lista.map(p => {
                const exp = aberto === p.pessoa_chave;
                const semCad = semCadastro(p);
                const distrato = p.contratos.find(c => c.tipo === 'distrato');
                return (
                  <Fragment key={p.pessoa_chave}>
                    <TableRow className={temPendencia(p) ? 'bg-amber-500/5' : undefined}>
                      <TableCell><Button size="icon" variant="ghost" aria-expanded={exp} aria-label={`${exp ? 'Recolher' : 'Expandir'} contratos de ${p.nome.trim()}`} onClick={() => setAberto(exp ? null : p.pessoa_chave)}>{exp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</Button></TableCell>
                      <TableCell className="min-w-[180px]">
                        {p.employee_id ? <Link className="font-medium underline-offset-2 hover:underline" to={`/rh/colaboradores/${p.employee_id}`}>{p.nome.trim()}</Link> : <span className="font-medium">{p.nome.trim()}</span>}
                        {p.employee_id && p.nome.trim().toLowerCase() !== p.parceiro_nome.toLowerCase() && <p className="text-xs text-muted-foreground">No contrato: {p.parceiro_nome}</p>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant={p.vinculo_status === 'vinculado' || semCad ? 'secondary' : 'destructive'}>{semCad ? 'Sem cadastro' : VINCULO[p.vinculo_status]}</Badge>
                          <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => { setVincular(p); setEscolhido(p.employee_id ?? ''); }}><Link2 className="mr-1 h-3 w-3" />{semCad ? 'Vincular depois' : p.vinculo_status === 'pendente' ? 'Vincular' : p.vinculo_status === 'divergente' ? 'Confirmar ou trocar' : 'Revincular'}</Button>
                        </div>
                      </TableCell>
                      <TableCell className="min-w-[190px]">
                        <Badge variant="outline">{statusContratualRotulo(p)}</Badge>
                        {p.rescisao_em && <p className="mt-1 text-xs text-muted-foreground">Rescisão: {dataBR(p.rescisao_em)}</p>}
                        {distrato && (distrato.storage_path
                          ? <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => abrirPdf(distrato.storage_path!)}><FileText className="mr-1 h-3 w-3" />Abrir distrato (PDF)</Button>
                          : <p className="text-xs text-amber-600 dark:text-amber-400">PDF do distrato não anexado</p>)}
                      </TableCell>
                      <TableCell className="min-w-[170px]">
                        {p.so_distrato
                          ? <><p>Distrato (documento principal)</p><p className="text-xs text-muted-foreground">Contrato original não consta no pacote.</p></>
                          : <><p>{funcaoRotulo(p)}</p><p className="text-xs text-muted-foreground">{p.nivel_atual ?? '—'}</p></>}
                      </TableCell>
                      <TableCell className="min-w-[170px]">
                        <p>{dataBR(p.admissao_sugerida)} × <span className={p.admissao_divergente ? 'font-semibold text-destructive' : undefined}>{dataBR(p.admissao_cadastrada)}</span></p>
                        {p.admissao_divergente && p.employee_id && p.vinculo_status === 'vinculado' && (
                          <Button size="sm" variant="outline" className="mt-1 h-7 text-xs" disabled={!!busy}
                            onClick={() => acao(`adm-${p.pessoa_chave}`, () => supabase.rpc('gov_contrato_aplicar_admissao', { p_employee: p.employee_id! }), () => 'Data do contrato aplicada ao cadastro.')}>Aplicar data do contrato</Button>
                        )}
                        {p.admissao_divergente && <p className="text-xs text-destructive">Divergente</p>}
                      </TableCell>
                      <TableCell className={p.anexados < p.total ? 'font-semibold text-amber-600 dark:text-amber-400' : undefined}>{p.anexados}/{p.total}</TableCell>
                      <TableCell className="min-w-[220px]">
                        {p.alertas.length === 0 ? <span className="text-muted-foreground">—</span> : <ul className="space-y-1 text-xs">{p.alertas.map(a => <li key={a} className="flex gap-1"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />{a}</li>)}</ul>}
                        {distratoComCadastroAtivo(p) && <Button asChild size="sm" variant="outline" className="mt-1 h-7 text-xs"><Link to="/rh/desligamentos">Abrir desligamento</Link></Button>}
                      </TableCell>
                    </TableRow>
                    {exp && (
                      <TableRow><TableCell colSpan={8} className="bg-muted/40">
                        <ol className="space-y-3 border-l-2 border-border py-2 pl-4">
                          {p.contratos.map(c => (
                            <li key={c.id} className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline">{TIPO[c.tipo] ?? c.tipo}</Badge>
                                <span className="font-medium">{c.documento}</span>
                                {c.substituicao && <Badge variant="secondary">Substitui o anterior</Badge>}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Assinado em {dataBR(c.assinado_em)} · {c.tipo === 'distrato' ? `Contrato firmado em ${dataBR(c.inicio_vigencia)} · Rescisão em ${dataBR(c.rescisao_em)}` : `Início de vigência: ${dataBR(c.inicio_vigencia)}`}
                                {c.tipo !== 'distrato' && <> · {c.funcao ?? '—'}{c.bu ? ` · BU ${c.bu}` : ''} · {c.nivel_politica ?? '—'} · Fixo {brl(c.remuneracao_fixa)} · Variável {c.remuneracao_variavel ?? '—'}</>}
                              </p>
                              {c.observacao && <p className="text-xs text-amber-700 dark:text-amber-400">{c.observacao}</p>}
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                {c.storage_path
                                  ? <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => abrirPdf(c.storage_path!)}><FileText className="mr-1 h-3 w-3" />Abrir PDF</Button>
                                  : <span className="text-muted-foreground">PDF não anexado</span>}
                                <Button size="sm" variant="link" className="h-auto p-0 text-xs" disabled={!!busy} onClick={() => { alvo.current = { id: c.id, employee_id: p.employee_id }; individual.current?.click(); }}>
                                  {busy === c.id ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Paperclip className="mr-1 h-3 w-3" />}{c.storage_path ? 'Substituir PDF' : 'Anexar PDF'}
                                </Button>
                                <span className="break-all text-muted-foreground">{c.arquivo}</span>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </TableCell></TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!vincular} onOpenChange={v => { if (!v && !busy) setVincular(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vincular contratos a um colaborador</DialogTitle>
            <DialogDescription>Nome no contrato: {vincular?.parceiro_nome}. Nenhum colaborador é criado aqui — escolha um cadastro existente.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Colaborador cadastrado</Label>
            <Select value={escolhido} onValueChange={setEscolhido}>
              <SelectTrigger aria-label="Colaborador cadastrado"><SelectValue placeholder={colaboradores.isLoading ? 'Carregando…' : 'Selecione'} /></SelectTrigger>
              <SelectContent className="max-h-72">{colaboradores.data?.map(e => <SelectItem key={e.id} value={e.id}>{e.nome_completo.trim()}{e.status !== 'ativo' ? ` (${e.status})` : ''}</SelectItem>)}</SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={!!busy} onClick={() => setVincular(null)}>Cancelar</Button>
              <Button disabled={!escolhido || !!busy} onClick={async () => { const p = vincular!; await acao('manual', () => supabase.rpc('gov_contrato_vincular_manual', { p_pessoa: p.pessoa_chave, p_employee: escolhido }), () => 'Vínculo salvo.'); setVincular(null); }}>
                {busy === 'manual' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar vínculo
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
