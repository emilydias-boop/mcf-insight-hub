import { useEffect, useState } from "react";
import { IgFluxoEditor } from "./IgFluxoEditor";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Plus, Settings } from "lucide-react";
import { toast } from "sonner";
import { rpc, isPermError, mensagemErro, fmtInt, dataSP } from "@/components/marketing/WhatsAppDisparos";
import { CHAVE_ESTADO, CHAVE_LISTA, useIgAcao, useIgEstado, useIgFluxosLista, type EstadoIg, type FluxoItem } from "@/hooks/useIgFluxos";

type Acao = (tarefa: () => Promise<void>) => Promise<void>;
const SEM_PERMISSAO = "Sem permissão para ver os fluxos do Instagram";
const NAO_FORCAR = "nao_forcar";
const hhmm = (v: string | null | undefined) => (v ?? "").slice(0, 5);
const linhas = (texto: string) => texto.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
const plural = (n: number, um: string, varios: string) => `${fmtInt(n)} ${n === 1 ? um : varios}`;

function SemPermissao() { return <Alert className="p-[16px]"><AlertDescription className="text-[13px]">{SEM_PERMISSAO}</AlertDescription></Alert>; }
function ErrorBox({ error }: { error: unknown }) { return <Alert variant="destructive"><AlertDescription>{mensagemErro(error)}</AlertDescription></Alert>; }
function Bloco({ titulo, extra, children }: { titulo: string; extra?: React.ReactNode; children: React.ReactNode }) {
  return <Card className="min-w-0">
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-[12px] space-y-0 p-[20px]"><CardTitle className="text-[18px] tracking-normal">{titulo}</CardTitle>{extra}</CardHeader>
    <CardContent className="space-y-[12px] p-[20px] pt-0">{children}</CardContent>
  </Card>;
}

function SeloEstado({ estado }: { estado: FluxoItem["estado"] }) {
  if (estado === "em_teste") return <Badge className="bg-warning text-warning-foreground">Em teste</Badge>;
  if (estado === "no_ar") return <Badge className="bg-success text-success-foreground">No ar</Badge>;
  if (estado === "pausado") return <Badge variant="secondary">Pausado</Badge>;
  if (estado === "arquivado") return <Badge variant="outline" className="text-muted-foreground">Arquivado</Badge>;
  return <Badge variant="outline">Rascunho</Badge>;
}

function CartaoFluxo({ fluxo, podeMexer, busy, onRenomear, onArquivar, onAbrir, onPausar }: { fluxo: FluxoItem; podeMexer: boolean; busy: boolean; onRenomear: () => void; onArquivar: () => void; onAbrir?: () => void; onPausar?: () => void }) {
  const bruto: unknown = fluxo.gatilho?.palavras;
  const palavras = Array.isArray(bruto) ? bruto.filter((p): p is string => typeof p === "string") : [];
  const erros = Number(fluxo.erros ?? 0), avisos = Number(fluxo.avisos ?? 0);
  return <Card className="min-w-0">
    <CardContent className="space-y-[10px] p-[16px] text-[13px]">
      <div className="flex items-start justify-between gap-[8px]">
        <div className="min-w-0 space-y-[6px]"><p className="break-words text-[15px] font-semibold">{fluxo.nome}</p><SeloEstado estado={fluxo.estado} /></div>
        {podeMexer && fluxo.estado !== "arquivado" && <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-[32px] w-[32px] shrink-0" disabled={busy} aria-label={`Mais ações de ${fluxo.nome}`}><MoreVertical className="h-[16px] w-[16px]" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end"><DropdownMenuItem onSelect={onRenomear}>Renomear</DropdownMenuItem>{onPausar && <DropdownMenuItem onSelect={onPausar}>Pausar</DropdownMenuItem>}<DropdownMenuItem onSelect={onArquivar}>Arquivar</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>}
      </div>
      <div className="flex flex-wrap items-center gap-[6px]">
        {palavras.length ? <>{palavras.slice(0, 5).map((p, i) => <Badge key={`${p}-${i}`} variant="secondary" className="px-[8px] py-0 text-[11px] font-normal">{p}</Badge>)}{palavras.length > 5 && <span className="text-[12px] text-muted-foreground">+{palavras.length - 5}</span>}</> : <span className="text-muted-foreground">Sem palavra-chave</span>}
      </div>
      <p>{fluxo.gatilho?.post?.modo === "um" ? "Um post específico" : "Todos os posts"}</p>
      {fluxo.estado === "em_teste" && fluxo.palavra_teste && <p>Palavra de teste: <strong>{fluxo.palavra_teste}</strong></p>}
      {fluxo.publicada && <p className="text-muted-foreground">Versão {fluxo.publicada.numero}, publicada em {dataSP(fluxo.publicada.publicado_em)}</p>}
      {fluxo.tem_rascunho && fluxo.publicada && <Badge className="bg-warning text-warning-foreground">Há alterações não publicadas</Badge>}
      {erros > 0 && <p className="font-medium text-destructive">{plural(erros, "problema", "problemas")} para corrigir</p>}
      {avisos > 0 && <p className="font-medium text-warning">{plural(avisos, "aviso", "avisos")}</p>}
      <div className="border-t pt-[10px]">
        <div className="grid grid-cols-3 gap-[8px]">
          {([["Comentários", fluxo.n7?.entradas], ["Mensagens enviadas", fluxo.n7?.enviadas], ["Tocaram no botão", fluxo.n7?.tocaram]] as const).map(([rotulo, valor]) => <div key={rotulo}><p className="text-[18px] font-semibold tabular-nums">{fmtInt(valor)}</p><p className="text-[11px] text-muted-foreground">{rotulo}</p></div>)}
        </div>
        <p className="mt-[6px] text-[11px] text-muted-foreground">últimos 7 dias</p>
      </div>
      <p className="text-[12px] text-muted-foreground">Atualizado em {dataSP(fluxo.atualizado_em)}</p>
      {onAbrir && <Button variant="outline" size="sm" disabled={busy} onClick={onAbrir}>Abrir desenho</Button>}
    </CardContent>
  </Card>;
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <section className="space-y-[10px] border-t pt-[16px] first:border-t-0 first:pt-0"><h3 className="text-[14px] font-semibold">{titulo}</h3>{children}</section>;
}
const ajuda = "text-[12px] text-muted-foreground";

function Configuracoes({ estado, open, onOpenChange, busy, acao }: { estado: EstadoIg; open: boolean; onOpenChange: (v: boolean) => void; busy: boolean; acao: Acao }) {
  const qc = useQueryClient();
  const [testadores, setTestadores] = useState("");
  const [rodape, setRodape] = useState("");
  const [silDe, setSilDe] = useState("");
  const [silAte, setSilAte] = useState("");
  const [tetoHora, setTetoHora] = useState("");
  const [tetoMsg, setTetoMsg] = useState("");
  const [formato, setFormato] = useState(NAO_FORCAR);
  const [reservadas, setReservadas] = useState("");
  const [confirmarPublico, setConfirmarPublico] = useState(false);
  // Preenche os campos com o estado atual só ao abrir, para não apagar o que a pessoa está digitando.
  useEffect(() => {
    if (!open) return;
    setTestadores((estado.testadores ?? []).join("\n"));
    setRodape(estado.rodape_entrada ?? "");
    setSilDe(hhmm(estado.silencio?.de)); setSilAte(hhmm(estado.silencio?.ate));
    setTetoHora(String(estado.teto?.hora ?? "")); setTetoMsg(String(estado.teto?.mensagens_hora ?? ""));
    setFormato(estado.entrada_formato_forcado ?? NAO_FORCAR);
    setReservadas((estado.palavras_reservadas ?? []).join("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const guardar = (r: EstadoIg | null) => { if (r) qc.setQueryData(CHAVE_ESTADO, r); toast.success("Configuração salva."); };
  const salvar = (campos: () => Record<string, unknown>) => acao(async () => {
    guardar(await rpc<EstadoIg>("ig_auto_config_salvar", { p_teto_hora: null, p_teto_mensagens_hora: null, p_testadores: null, p_rodape_entrada: null, p_silencio_de: null, p_silencio_ate: null, ...campos() }));
  });
  const salvarAdmin = (campos: () => Record<string, unknown>, depois?: () => void) => acao(async () => {
    guardar(await rpc<EstadoIg>("ig_auto_config_admin_salvar", { p_publico_liberado: null, p_entrada_formato_forcado: null, p_palavras_reservadas: null, p_contar_cliques: null, p_link_base: null, p_link_fallback_url: null, p_link_dominios: null, p_utm_padrao: null, p_crm_ativo: null, ...campos() }));
    depois?.();
  });

  const letras = [...rodape].length;
  const limiteRodape = estado.limites?.rodape_chars;
  const semSilencio = !!estado.silencio?.de && hhmm(estado.silencio?.de) === hhmm(estado.silencio?.ate);
  const hora = /^\d{2}:\d{2}$/;

  return <>
    <Sheet open={open} onOpenChange={v => { if (!busy) onOpenChange(v); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-[640px]">
        <SheetHeader><SheetTitle>Configurações</SheetTitle><SheetDescription>Cada parte tem o seu botão Salvar.</SheetDescription></SheetHeader>
        <div className="mt-[20px] space-y-[20px] text-[13px]">
          <Secao titulo="Contas de teste">
            <p className={ajuda}>Só estas contas do Instagram disparam um fluxo em teste.</p>
            <p>{estado.testadores?.length ? estado.testadores.map(t => `@${t}`).join(" · ") : "Nenhuma conta de teste"}</p>
            <Label htmlFor="ig-testadores">Uma conta por linha</Label>
            <Textarea id="ig-testadores" rows={4} placeholder="Uma conta por linha" value={testadores} disabled={busy} onChange={ev => setTestadores(ev.target.value)} />
            <Button disabled={busy} onClick={() => void salvar(() => ({ p_testadores: linhas(testadores).map(v => v.replace(/^@+/, "").trim()).filter(Boolean) }))}>Salvar</Button>
          </Secao>

          <Secao titulo="Aviso no fim da primeira mensagem">
            <Textarea id="ig-rodape" aria-label="Aviso no fim da primeira mensagem" rows={3} value={rodape} disabled={busy} onChange={ev => setRodape(ev.target.value)} />
            <p className={`text-[12px] tabular-nums ${limiteRodape != null && letras > limiteRodape ? "text-destructive" : "text-muted-foreground"}`}>{fmtInt(letras)} de {fmtInt(limiteRodape)}</p>
            <p className={ajuda}>Entra no fim da primeira mensagem de todo fluxo. Diga que a mensagem é automática e como parar de receber. Exemplo: Mensagem automática. Para parar de receber, responda SAIR. Sem este aviso nenhum fluxo pode ser publicado.</p>
            <Button disabled={busy || !rodape.trim()} onClick={() => void salvar(() => { if (!rodape.trim()) throw new Error("Escreva o aviso antes de salvar."); return { p_rodape_entrada: rodape }; })}>Salvar</Button>
          </Secao>

          <Secao titulo="Horário de silêncio">
            <div className="grid gap-[12px] sm:grid-cols-2">
              <div className="space-y-[6px]"><Label htmlFor="ig-silencio-de">Das</Label><Input id="ig-silencio-de" type="time" value={silDe} disabled={busy} onChange={ev => setSilDe(ev.target.value)} /></div>
              <div className="space-y-[6px]"><Label htmlFor="ig-silencio-ate">Até as</Label><Input id="ig-silencio-ate" type="time" value={silAte} disabled={busy} onChange={ev => setSilAte(ev.target.value)} /></div>
            </div>
            {semSilencio && <p className="font-medium">Sem horário de silêncio</p>}
            <p className={ajuda}>Lembretes não saem nesse horário. Quem acabou de tocar num botão recebe a resposta na hora, em qualquer horário. Para desligar o silêncio, ponha a mesma hora nos dois campos.</p>
            <Button disabled={busy} onClick={() => void salvar(() => { const de = hhmm(silDe), ate = hhmm(silAte); if (!hora.test(de) || !hora.test(ate)) throw new Error("Preencha as duas horas do silêncio."); return { p_silencio_de: de, p_silencio_ate: ate }; })}>Salvar</Button>
          </Secao>

          {estado.pode_ligar_chave && <Secao titulo="Limites por hora">
            <div className="grid gap-[12px] sm:grid-cols-2">
              <div className="space-y-[6px]"><Label htmlFor="ig-teto-hora">Respostas privadas por hora</Label><Input id="ig-teto-hora" type="number" step={1} min={1} value={tetoHora} disabled={busy} onChange={ev => setTetoHora(ev.target.value)} /></div>
              <div className="space-y-[6px]"><Label htmlFor="ig-teto-msg">Mensagens seguintes por hora</Label><Input id="ig-teto-msg" type="number" step={1} min={1} value={tetoMsg} disabled={busy} onChange={ev => setTetoMsg(ev.target.value)} /></div>
            </div>
            <p className={ajuda}>A Meta tem um limite por hora. Se o valor passar do permitido, o sistema recusa e explica.</p>
            <Button disabled={busy} onClick={() => void salvar(() => { const nums = [tetoHora, tetoMsg].map(v => v.trim() === "" ? NaN : Number(v)); if (nums.some(v => !Number.isInteger(v) || v < 1)) throw new Error("Informe números inteiros maiores que zero."); return { p_teto_hora: nums[0], p_teto_mensagens_hora: nums[1] }; })}>Salvar</Button>
          </Secao>}

          {estado.pode_admin && <Secao titulo="Chaves da conta">
            <Label htmlFor="ig-publico" className="flex items-center gap-[8px]">
              <Switch id="ig-publico" checked={!!estado.publico_liberado} disabled={busy} onCheckedChange={v => { if (v) setConfirmarPublico(true); else void salvarAdmin(() => ({ p_publico_liberado: false })); }} />
              Abrir ao público liberado
            </Label>
            <div className="space-y-[6px]">
              <Label htmlFor="ig-formato">Forçar o formato da primeira mensagem</Label>
              <Select value={formato} onValueChange={setFormato} disabled={busy}>
                <SelectTrigger id="ig-formato"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NAO_FORCAR}>Não forçar (cada fluxo decide)</SelectItem>
                  <SelectItem value="botao">Com botão</SelectItem>
                  <SelectItem value="resposta_rapida">Com resposta rápida</SelectItem>
                  <SelectItem value="texto">Só texto</SelectItem>
                </SelectContent>
              </Select>
              <p className={ajuda}>Use só se a Meta recusar o botão na primeira mensagem. Vale para todos os fluxos.</p>
            </div>
            <div className="space-y-[6px]">
              <Label htmlFor="ig-reservadas">Palavras que o ManyChat ainda responde</Label>
              <Textarea id="ig-reservadas" rows={4} placeholder="Uma palavra por linha" value={reservadas} disabled={busy} onChange={ev => setReservadas(ev.target.value)} />
              <p className={ajuda}>Um fluxo com uma destas palavras pode ser publicado e testado, mas não abre ao público. Tire a palavra daqui só depois de desligar no ManyChat.</p>
            </div>
            <Button disabled={busy} onClick={() => void salvarAdmin(() => ({ p_entrada_formato_forcado: formato === NAO_FORCAR ? "" : formato, p_palavras_reservadas: linhas(reservadas) }))}>Salvar</Button>
          </Secao>}
        </div>
      </SheetContent>
    </Sheet>
    <Dialog open={confirmarPublico} onOpenChange={v => { if (!busy) setConfirmarPublico(v); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Liberar a abertura ao público</DialogTitle><DialogDescription>Liberar a abertura ao público? Só ligue depois do teste real com uma conta de fora da equipe. Cada fluxo ainda precisa ser testado e aberto um por um.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirmarPublico(false)}>Voltar</Button><Button disabled={busy} onClick={() => void salvarAdmin(() => ({ p_publico_liberado: true }), () => setConfirmarPublico(false))}>Liberar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}

function Conteudo({ estado }: { estado: EstadoIg }) {
  const qc = useQueryClient();
  const { busy, acao } = useIgAcao();
  const contas = estado.contas ?? [];
  const [contaId, setContaId] = useState<string | null>(null);
  const conta = contas.find(c => c.ig_user_id === contaId) ?? contas[0];
  const [arquivados, setArquivados] = useState(false);
  const lista = useIgFluxosLista(conta.ig_user_id, arquivados);
  const [confirmarLigar, setConfirmarLigar] = useState(false);
  const [config, setConfig] = useState(false);
  const [novo, setNovo] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [modelo, setModelo] = useState<"classico" | "em_branco">("classico");
  const [renomear, setRenomear] = useState<FluxoItem | null>(null);
  const [nomeEdit, setNomeEdit] = useState("");
  const [arquivar, setArquivar] = useState<FluxoItem | null>(null);
  const [abertoId, setAbertoId] = useState<string | null>(() => sessionStorage.getItem("ig-fluxos:aberto"));
  const [telaLarga, setTelaLarga] = useState(() => window.innerWidth >= 768);
  const [pausar, setPausar] = useState<FluxoItem | null>(null);
  const abrir = (id: string) => { setAbertoId(id); sessionStorage.setItem("ig-fluxos:aberto", id); };
  const fechar = () => { setAbertoId(null); sessionStorage.removeItem("ig-fluxos:aberto"); void qc.invalidateQueries({ queryKey: [CHAVE_LISTA] }); };
  useEffect(() => { const resize = () => setTelaLarga(window.innerWidth >= 768); window.addEventListener("resize", resize); return () => window.removeEventListener("resize", resize); }, []);
  useEffect(() => {
    if (!arquivados && lista.isSuccess && !lista.isFetching && abertoId && !lista.data?.some(f => f.regra_id === abertoId)) { setAbertoId(null); sessionStorage.removeItem("ig-fluxos:aberto"); }
  }, [arquivados, lista.isSuccess, lista.isFetching, lista.data, abertoId]);
  const pausa = (f: FluxoItem) => acao(async () => { await rpc("ig_auto_fluxo_ligar", { p_regra_id: f.regra_id, p_modo: "pausar", p_sem_teste_motivo: null }); setPausar(null); toast.success("Fluxo pausado."); });


  const chave = estado.chave;
  const ligada = !!chave?.ativo;
  const grafo = estado.motor === "grafo";
  const semPermissaoChave = ligada ? !estado.pode_mexer : !estado.pode_ligar_chave;
  const motorPendente = !ligada && estado.pode_ligar_chave && !grafo;
  const dicaChave = semPermissaoChave ? "Só administrador ou gerente liga a automação" : motorPendente ? "O motor de fluxos ainda não foi ligado. A automação fica desligada até lá." : undefined;
  const alternarChave = (ligar: boolean) => acao(async () => {
    const r = await rpc<EstadoIg>("ig_auto_chave", { p_ligar: ligar });
    if (r) qc.setQueryData(CHAVE_ESTADO, r);
    setConfirmarLigar(false);
    toast.success(ligar ? "Automação ligada." : "Automação desligada.");
  });

  const alertas = (estado.alertas ?? []).filter(a => a?.codigo !== "A10");
  const saude = estado.saude, diag = estado.diagnostico;
  const fluxos = lista.data ?? [];

  if (isPermError(lista.error)) return <SemPermissao />;
  return <div className="space-y-[16px]">
    {contas.length > 1 && <div className="flex flex-wrap items-center gap-[8px] text-[13px]">
      <Label htmlFor="ig-conta">Conta do Instagram</Label>
      <Select value={conta.ig_user_id} onValueChange={setContaId}>
        <SelectTrigger id="ig-conta" className="w-[240px]"><SelectValue /></SelectTrigger>
        <SelectContent>{contas.map(c => <SelectItem key={c.ig_user_id} value={c.ig_user_id}>@{c.username}</SelectItem>)}</SelectContent>
      </Select>
    </div>}

    <Bloco titulo="Automação do Instagram">
      <div className="flex flex-wrap items-center gap-[16px] text-[13px]">
        {chave?.freado_em ? <Badge className="bg-destructive text-destructive-foreground">Parada pelo freio</Badge> : ligada ? <Badge className="bg-success text-success-foreground">Ligada</Badge> : <Badge variant="outline">Desligada</Badge>}
        <Label htmlFor="ig-chave" className="flex items-center gap-[8px]" title={dicaChave}>
          <Switch id="ig-chave" checked={ligada} title={dicaChave} disabled={busy || semPermissaoChave || motorPendente} onCheckedChange={v => { if (v) setConfirmarLigar(true); else void alternarChave(false); }} />
          Automação ligada
        </Label>
        <span>Conta: <strong>@{conta.username}</strong></span>
        {estado.pode_mexer && <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfig(true)}><Settings className="mr-[6px] h-[14px] w-[14px]" />Configurações</Button>}
      </div>
      <div className="flex flex-wrap gap-x-[20px] gap-y-[4px] text-[13px]">
        <span>{fmtInt(estado.teto?.usadas_hora)} de {fmtInt(estado.teto?.hora)} respostas privadas nesta hora</span>
        <span>{fmtInt(estado.teto?.mensagens_usadas_hora)} de {fmtInt(estado.teto?.mensagens_hora)} mensagens seguintes nesta hora</span>
        <span>{estado.publico_liberado ? "Abrir ao público: liberado" : "Abrir ao público: bloqueado até o teste real"}</span>
      </div>
      {alertas.map((a, i) => <Alert key={`${a.codigo}-${i}`} variant={a.nivel === "erro" ? "destructive" : "default"} className={a.nivel === "aviso" ? "border-warning bg-warning/10" : undefined}>
        <AlertDescription className="text-[13px]"><p className="font-semibold">{a.mensagem}</p>{a.o_que_fazer && <p className="mt-[4px]">{a.o_que_fazer}</p>}</AlertDescription>
      </Alert>)}
      <p className="flex flex-wrap gap-x-[12px] gap-y-[2px] text-[12px] text-muted-foreground">
        <span>Última rodada automática: {dataSP(saude?.cron_em ?? null)}</span>
        <span>Último aviso da Meta: {dataSP(saude?.webhook_em ?? null)}</span>
        <span>Na fila: {fmtInt(saude?.na_fila)}</span>
        <span>Enviando: {fmtInt(saude?.andando)}</span>
        <span>Em espera: {fmtInt(saude?.em_espera)}</span>
        <span>Sem confirmação de entrega (24 h): {fmtInt(saude?.incertos_24h)}</span>
        <span>Recusas da Meta (24 h): {fmtInt(saude?.recusas_24h)}</span>
      </p>
      <details className="border-t pt-[12px]">
        <summary className="cursor-pointer text-[13px] font-semibold">Diagnóstico da Meta</summary>
        <div className="mt-[10px] space-y-[4px] text-[13px]">
          <p>Botão na primeira mensagem: {fmtInt(diag?.botao_entrada?.aceitos)} aceitos, {fmtInt(diag?.botao_entrada?.recusados)} recusados{diag?.botao_entrada?.ultimo_codigo ? ` (último código da Meta: ${diag.botao_entrada.ultimo_codigo})` : ""}</p>
          <p>Caminho de envio em uso: {diag?.no_envio || "ainda sem envio"}</p>
          <p>Identificação de quem comenta e de quem manda mensagem: {fmtInt(diag?.ids?.iguais)} iguais, {fmtInt(diag?.ids?.diferentes)} diferentes, {fmtInt(diag?.ids?.sem_recipient_id)} sem identificação</p>
          <p>Comentários de pessoas de fora da equipe: {fmtInt(diag?.publico?.comentarios_de_fora)}{diag?.publico?.ultimo_em ? ` (último em ${dataSP(diag.publico.ultimo_em)})` : ""}</p>
          <p>Mensagem depois do toque no botão: {fmtInt(diag?.toque_abre_janela?.ok)} aceitas, {fmtInt(diag?.toque_abre_janela?.recusas)} recusadas</p>
        </div>
      </details>
    </Bloco>

    <Bloco titulo="Fluxos" extra={<div className="flex flex-wrap items-center gap-[16px] text-[13px]">
      <Label htmlFor="ig-arquivados" className="flex items-center gap-[8px]"><Switch id="ig-arquivados" checked={arquivados} onCheckedChange={setArquivados} />Ver arquivados</Label>
      {estado.pode_mexer && <Button size="sm" disabled={busy} onClick={() => { setNovoNome(""); setModelo("classico"); setNovo(true); }}><Plus className="mr-[6px] h-[14px] w-[14px]" />Novo fluxo</Button>}
    </div>}>
      {!telaLarga && <p className="text-[13px] text-muted-foreground">Para desenhar um fluxo, abra no computador.</p>}
      {lista.isLoading ? <Skeleton className="h-[160px] w-full" /> : lista.error && !lista.data ? <ErrorBox error={lista.error} /> : <>
        {arquivados && <p className="text-[13px] font-semibold">Fluxos arquivados</p>}
        {fluxos.length ? <div className="grid gap-[12px] md:grid-cols-2 xl:grid-cols-3">
          {fluxos.map(f => <CartaoFluxo key={f.regra_id} fluxo={f} podeMexer={!!estado.pode_mexer} busy={busy} onRenomear={() => { setNomeEdit(f.nome); setRenomear(f); }} onArquivar={() => setArquivar(f)} onAbrir={telaLarga && f.estado !== "arquivado" ? () => abrir(f.regra_id) : undefined} onPausar={estado.pode_mexer && (f.estado === "em_teste" || f.estado === "no_ar") ? () => { if (f.estado === "no_ar" && estado.pode_abrir_publico !== true) setPausar(f); else void pausa(f); } : undefined} />)}
        </div> : <p className="text-[13px] text-muted-foreground">{arquivados ? "Nenhum fluxo arquivado." : "Nenhum fluxo ainda. Crie o primeiro para responder comentários com uma mensagem no direct."}</p>}
      </>}
    </Bloco>

    {estado.pode_mexer && <Configuracoes estado={estado} open={config} onOpenChange={setConfig} busy={busy} acao={acao} />}

    <Dialog open={confirmarLigar} onOpenChange={v => { if (!busy) setConfirmarLigar(v); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Ligar a automação</DialogTitle><DialogDescription>Ligar a automação do Instagram? Os fluxos em teste e no ar voltam a responder comentários.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirmarLigar(false)}>Voltar</Button><Button disabled={busy} onClick={() => void alternarChave(true)}>Confirmar</Button></DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={novo} onOpenChange={v => { if (!busy) setNovo(v); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo fluxo</DialogTitle><DialogDescription>O fluxo nasce como rascunho e não responde ninguém até ser publicado.</DialogDescription></DialogHeader>
        <form className="space-y-[16px]" onSubmit={ev => { ev.preventDefault(); const nome = novoNome.trim(); if (!nome) return; void acao(async () => {
          const r = await rpc<{ regra_id: string }>("ig_auto_fluxo_criar", { p_ig_user_id: conta.ig_user_id, p_nome: nome, p_modelo: modelo, p_grafo: null });
          setNovo(false); setArquivados(false); toast.success("Fluxo criado como rascunho.");
          if (telaLarga && r?.regra_id) abrir(r.regra_id);
        }); }}>
          <div className="space-y-[6px]"><Label htmlFor="ig-novo-nome">Nome do fluxo</Label><Input id="ig-novo-nome" required autoFocus value={novoNome} disabled={busy} onChange={ev => setNovoNome(ev.target.value)} /></div>
          <div className="space-y-[8px]">
            <Label id="ig-novo-modelo">Como começar</Label>
            <RadioGroup aria-labelledby="ig-novo-modelo" value={modelo} onValueChange={v => setModelo(v as "classico" | "em_branco")} disabled={busy} className="gap-[8px]">
              <Label htmlFor="ig-modelo-classico" className="flex cursor-pointer items-start gap-[10px] rounded-md border p-[12px] font-normal">
                <RadioGroupItem id="ig-modelo-classico" value="classico" className="mt-[2px]" />
                <span><span className="block text-[13px] font-semibold">Fluxo pronto para ajustar</span><span className="mt-[2px] block text-[12px] text-muted-foreground">Comentário, resposta pública, mensagem com botão e mensagem com link</span></span>
              </Label>
              <Label htmlFor="ig-modelo-branco" className="flex cursor-pointer items-start gap-[10px] rounded-md border p-[12px] font-normal">
                <RadioGroupItem id="ig-modelo-branco" value="em_branco" className="mt-[2px]" />
                <span className="text-[13px] font-semibold">Em branco</span>
              </Label>
            </RadioGroup>
          </div>
          <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setNovo(false)}>Voltar</Button><Button type="submit" disabled={busy || !novoNome.trim()}>Criar</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={!!renomear} onOpenChange={v => { if (!busy && !v) setRenomear(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Renomear fluxo</DialogTitle><DialogDescription>O nome aparece só para a equipe.</DialogDescription></DialogHeader>
        <form className="space-y-[16px]" onSubmit={ev => { ev.preventDefault(); const nome = nomeEdit.trim(); if (!nome || !renomear) return; void acao(async () => {
          await rpc("ig_auto_fluxo_renomear", { p_regra_id: renomear.regra_id, p_nome: nome });
          setRenomear(null); toast.success("Nome salvo.");
        }); }}>
          <div className="space-y-[6px]"><Label htmlFor="ig-renomear">Nome do fluxo</Label><Input id="ig-renomear" required autoFocus value={nomeEdit} disabled={busy} onChange={ev => setNomeEdit(ev.target.value)} /></div>
          <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setRenomear(null)}>Voltar</Button><Button type="submit" disabled={busy || !nomeEdit.trim()}>Salvar</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={!!arquivar} onOpenChange={v => { if (!busy && !v) setArquivar(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Arquivar fluxo</DialogTitle><DialogDescription>Arquivar "{arquivar?.nome}"? Ele para de responder e quem está no meio do caminho é cancelado. Nada é apagado.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setArquivar(null)}>Voltar</Button><Button disabled={busy} onClick={() => { if (!arquivar) return; void acao(async () => {
          await rpc("ig_auto_fluxo_arquivar", { p_regra_id: arquivar.regra_id });
          setArquivar(null); toast.success("Fluxo arquivado.");
        }); }}>Arquivar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!pausar} onOpenChange={v => { if (!busy && !v) setPausar(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Pausar fluxo</DialogTitle><DialogDescription>Pausar "{pausar?.nome}"? Ele está no ar e para de responder. Só um administrador ou gerente abre ao público de novo.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setPausar(null)}>Voltar</Button><Button disabled={busy} onClick={() => { if (pausar) void pausa(pausar); }}>Pausar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    {abertoId && telaLarga && <IgFluxoEditor regraId={abertoId} onFechar={fechar} />}
  </div>;
}

export function IgFluxosPainel() {
  const estado = useIgEstado({ atualizar: true });
  if (isPermError(estado.error)) return <SemPermissao />;
  if (estado.isLoading) return <div className="space-y-[16px]"><Skeleton className="h-[180px] w-full" /><Skeleton className="h-[240px] w-full" /></div>;
  if (!estado.data) return estado.error ? <ErrorBox error={estado.error} /> : null;
  if (!estado.data.contas?.length) return <Alert className="p-[16px]"><AlertDescription className="text-[13px]">Nenhuma conta do Instagram conectada</AlertDescription></Alert>;
  return <Conteudo estado={estado.data} />;
}
