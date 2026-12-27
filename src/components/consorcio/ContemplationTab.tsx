import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Eye, Target, Dices, Calculator, AlertTriangle, Info, Settings, ChevronsUpDown, X, Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { useContemplationCards, useGruposDisponiveis, useRegistrarConsultaLoteria } from '@/hooks/useContemplacao';
import { linhasResultadoLoteria } from '@/lib/consultaLoteriaResultado';
import { ConsorcioCard } from '@/types/consorcio';
import { getCorChanceFaixa, type RecomendacaoFaixa } from '@/lib/contemplacao';
import {
  calcularConsultaLoteria,
  mascararPeriodo,
  periodoValido,
  textoVagasGrupo,
  ERRO_PERIODO,
  type ResultadoGrupoLoteria,
} from '@/lib/consultaLoteriaCalculo';
import {
  useFaixasRecomendacao,
  useHistoricoAssembleiasGrupos,
  type CategoriaBem,
} from '@/hooks/useContemplacaoEngine';
import { VerificarSorteioModal } from './VerificarSorteioModal';
import { LanceModal } from './LanceModal';
import { ContemplationDetailsDrawer } from './ContemplationDetailsDrawer';
import { FaixasConfigDialog } from './FaixasConfigDialog';
import { HistoricoAssembleiaPanel } from './HistoricoAssembleiaPanel';

const POS_LABELS: Record<string, string> = {
  a_venda: 'À venda',
  manter: 'Manter',
  em_transferencia: 'Em transferência',
  transferida: 'Transferida',
};

function getPosContemplacaoBadge(decisao?: string | null) {
  if (!decisao) return <span className="text-muted-foreground text-xs">—</span>;
  const label = POS_LABELS[decisao] || decisao;
  if (decisao === 'a_venda') {
    return <Badge className="bg-amber-500 text-white text-xs">{label}</Badge>;
  }
  if (decisao === 'transferida') return <Badge className="bg-slate-600 text-white text-xs">{label}</Badge>;
  if (decisao === 'em_transferencia') return <Badge className="bg-indigo-600 text-white text-xs">{label}</Badge>;
  return <Badge variant="secondary" className="text-xs">{label}</Badge>;
}

function getContemplationBadge(card: ConsorcioCard) {
  if (!card.motivo_contemplacao) {
    return <Badge variant="outline" className="text-xs">Não contemplada</Badge>;
  }
  if (card.motivo_contemplacao === 'sorteio') {
    return <Badge className="bg-green-600 text-xs">Sorteio</Badge>;
  }
  if (card.motivo_contemplacao === 'lance' || card.motivo_contemplacao === 'lance_fixo') {
    return <Badge className="bg-blue-600 text-xs">Lance</Badge>;
  }
  return <Badge className="bg-purple-600 text-xs">{card.motivo_contemplacao}</Badge>;
}

export function ContemplationTab() {
  // Consultation fields
  const [consultaGrupos, setConsultaGrupos] = useState<string[]>([]);
  const [grupoPickerOpen, setGrupoPickerOpen] = useState(false);
  const [consultaPeriodo, setConsultaPeriodo] = useState('');
  const [consultaNumero, setConsultaNumero] = useState('');
  const [categoria, setCategoria] = useState<CategoriaBem>('imovel');
  const [resultados, setResultados] = useState<RecomendacaoFaixa[] | null>(null);
  const [porGrupo, setPorGrupo] = useState<ResultadoGrupoLoteria[] | null>(null);
  const [consultaAtiva, setConsultaAtiva] = useState(false);
  const [faixasOpen, setFaixasOpen] = useState(false);
  const [posFiltro, setPosFiltro] = useState<string>('todos');

  // Modal state
  const [selectedCard, setSelectedCard] = useState<ConsorcioCard | null>(null);
  const [sorteioOpen, setSorteioOpen] = useState(false);
  const [lanceOpen, setLanceOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { data: grupos = [] } = useGruposDisponiveis();
  const { data: cards, isLoading } = useContemplationCards({
    grupos: consultaGrupos.length > 0 ? consultaGrupos : undefined,
  });
  const registrarConsulta = useRegistrarConsultaLoteria();
  const { data: faixas = [] } = useFaixasRecomendacao();
  // Histórico de cada grupo selecionado: as vagas estimadas são sempre as do próprio grupo.
  const { porGrupo: historicoPorGrupo, carregando: historicoCarregando } = useHistoricoAssembleiasGrupos(consultaGrupos);
  const periodoOk = periodoValido(consultaPeriodo);

  const handleCalcular = () => {
    if (consultaGrupos.length === 0 || !periodoOk || !consultaNumero || !cards) return;

    // Cada grupo é calculado sozinho (maior cota, número aplicado, posição e vagas dele); a junção é só para exibir.
    const consulta = calcularConsultaLoteria(cards, consultaGrupos, consultaNumero, categoria, faixas, historicoPorGrupo, 2);
    setResultados(consulta.resultados);
    setPorGrupo(consulta.porGrupo);
    setConsultaAtiva(true);

    // Registrar uma consulta por grupo selecionado, com os valores do próprio grupo
    consulta.porGrupo.forEach((g) => {
      registrarConsulta.mutate({
        grupo: g.grupo,
        periodo: consultaPeriodo,
        numeroLoteria: consultaNumero,
        numeroBase: g.fallback.numeroBase,
        numeroAplicado: String(g.fallback.numeroAplicado),
        cotasMatch: g.recs.filter((r) => r.distancia === 0).length,
        cotasZona50: g.recs.filter((r) => r.distancia > 0 && r.distancia <= 50).length,
        cotasZona100: g.recs.filter((r) => r.distancia > 50 && r.distancia <= 100).length,
        detalhes: linhasResultadoLoteria(g.recs, g.grupo, categoria),
      });
    });
  };

  const handleLimpar = () => {
    setResultados(null);
    setPorGrupo(null);
    setConsultaAtiva(false);
  };

  const displayCards = useMemo(() => {
    if (!consultaAtiva || !resultados) return null;
    if (posFiltro === 'todos') return resultados;
    return resultados.filter((r) => {
      const d = (r.card as any).pos_contemplacao_decisao as string | null;
      return posFiltro === 'sem' ? !d : d === posFiltro;
    });
  }, [consultaAtiva, resultados, posFiltro]);

  const openSorteio = (card: ConsorcioCard) => { setSelectedCard(card); setSorteioOpen(true); };
  const openLance = (card: ConsorcioCard) => { setSelectedCard(card); setLanceOpen(true); };
  const openDetails = (card: ConsorcioCard) => { setSelectedCard(card); setDetailsOpen(true); };

  const periodoComErro = consultaPeriodo.length > 0 && !periodoOk;
  const canCalculate = consultaGrupos.length > 0 && periodoOk && consultaNumero.length >= 1 && !historicoCarregando;

  const toggleGrupo = (g: string) => {
    setConsultaGrupos((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };
  const selecionarTodos = () => setConsultaGrupos(grupos);
  const limparGrupos = () => setConsultaGrupos([]);

  return (
    <div className="space-y-4">
      {/* Consultation section */}
      <Card>
        <CardHeader className="pb-4 flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Consulta por Sorteio da Loteria Federal
          </CardTitle>
          <Button variant="outline" size="sm" onClick={() => setFaixasOpen(true)}>
            <Settings className="h-4 w-4 mr-2" /> Faixas
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div className="space-y-2">
              <Label>Grupo *</Label>
              <Popover open={grupoPickerOpen} onOpenChange={setGrupoPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between font-normal"
                  >
                    <span className={cn('truncate', consultaGrupos.length === 0 && 'text-muted-foreground')}>
                      {consultaGrupos.length === 0
                        ? 'Selecione os grupos'
                        : consultaGrupos.length === 1
                          ? `Grupo ${consultaGrupos[0]}`
                          : `${consultaGrupos.length} grupos selecionados`}
                    </span>
                    <ChevronsUpDown className="h-4 w-4 opacity-50 ml-2 shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[280px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Buscar grupo..." />
                    <div className="flex items-center justify-between px-2 py-1.5 border-b text-xs">
                      <button type="button" className="text-primary hover:underline" onClick={selecionarTodos}>
                        Selecionar todos
                      </button>
                      <button type="button" className="text-muted-foreground hover:underline" onClick={limparGrupos}>
                        Limpar
                      </button>
                    </div>
                    <CommandList>
                      <CommandEmpty>Nenhum grupo encontrado.</CommandEmpty>
                      <CommandGroup>
                        {grupos.map((g) => {
                          const checked = consultaGrupos.includes(g);
                          return (
                            <CommandItem key={g} value={g} onSelect={() => toggleGrupo(g)}>
                              <Check className={cn('mr-2 h-4 w-4', checked ? 'opacity-100' : 'opacity-0')} />
                              {g}
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {consultaGrupos.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {consultaGrupos.map((g) => (
                    <Badge key={g} variant="secondary" className="gap-1 pr-1">
                      {g}
                      <button
                        type="button"
                        onClick={() => toggleGrupo(g)}
                        className="ml-0.5 rounded hover:bg-muted-foreground/20 p-0.5"
                        aria-label={`Remover grupo ${g}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Categoria do bem *</Label>
              <Select value={categoria} onValueChange={(v) => setCategoria(v as CategoriaBem)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="imovel">Imóvel</SelectItem>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="moto">Moto</SelectItem>
                  <SelectItem value="servicos">Serviços</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="consulta-periodo">Assembleia / Período *</Label>
              <Input
                id="consulta-periodo"
                placeholder="MM/AAAA"
                inputMode="numeric"
                value={consultaPeriodo}
                onChange={(e) => setConsultaPeriodo(mascararPeriodo(e.target.value))}
                maxLength={7}
                aria-invalid={periodoComErro}
                aria-describedby={periodoComErro ? 'consulta-periodo-erro' : undefined}
                className={cn(periodoComErro && 'border-destructive focus-visible:ring-destructive')}
              />
              {periodoComErro && (
                <p id="consulta-periodo-erro" role="alert" className="text-xs text-destructive md:absolute md:top-full md:mt-1 md:whitespace-nowrap">
                  {ERRO_PERIODO}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Número da Loteria Federal *</Label>
              <Input
                placeholder="01600"
                value={consultaNumero}
                onChange={(e) => setConsultaNumero(e.target.value.replace(/\D/g, ''))}
                maxLength={5}
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleCalcular}
                disabled={!canCalculate || isLoading}
                className="flex-1"
              >
                <Calculator className="h-4 w-4 mr-2" />
                Calcular possibilidades
              </Button>
              {consultaAtiva && (
                <Button variant="outline" onClick={handleLimpar}>
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Histórico do grupo */}
      {consultaGrupos.length === 1 && (
        <HistoricoAssembleiaPanel grupo={consultaGrupos[0]} vagasFallback={2} />
      )}
      {consultaGrupos.length > 1 && (
        <Accordion type="multiple" className="w-full">
          {consultaGrupos.map((g) => (
            <AccordionItem key={g} value={g}>
              <AccordionTrigger>Histórico do grupo {g}</AccordionTrigger>
              <AccordionContent>
                <HistoricoAssembleiaPanel grupo={g} vagasFallback={2} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      {/* Legal disclaimer */}
      {consultaAtiva && porGrupo && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {porGrupo.length === 1 ? (
              <>Estimativa baseada em: faixas do tipo "{categoria}" + {textoVagasGrupo(porGrupo[0])}. Não substitui a apuração oficial da Embracon.</>
            ) : (
              <>
                Estimativa baseada em: faixas do tipo "{categoria}" + vagas estimadas pelo histórico de cada grupo:
                <ul className="mt-1 list-disc pl-5" data-testid="vagas-por-grupo">
                  {porGrupo.map((g) => (
                    <li key={g.grupo}>Grupo {g.grupo}: {textoVagasGrupo(g)}</li>
                  ))}
                </ul>
                <span className="block mt-1">Não substitui a apuração oficial da Embracon.</span>
              </>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary badges */}
      {consultaAtiva && resultados && porGrupo && (
        <>
          {porGrupo.filter((g) => g.fallback.fallbackAplicado).map((g) => (
            <Alert key={g.grupo}>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Número digitado <strong>{consultaNumero}</strong> fora do range do grupo{porGrupo.length > 1 ? ` ${g.grupo}` : ''}. Aplicado <strong>{g.fallback.numeroAplicado}</strong> por redução de dígitos. {g.fallback.motivoFallback}.
              </AlertDescription>
            </Alert>
          ))}
          <div className="flex items-center gap-3 flex-wrap">
            <Badge className="bg-emerald-600 text-white">
              Sorteio: {resultados.filter((r) => r.chanceLabel === 'Sorteio').length}
            </Badge>
            <Badge className="bg-blue-600 text-white">
              Chance alta: {resultados.filter((r) => r.chanceLabel === 'Alta').length}
            </Badge>
            <Badge className="bg-yellow-500 text-white">
              Chance média: {resultados.filter((r) => r.chanceLabel === 'Média').length}
            </Badge>
            <Badge className="bg-orange-500 text-white">
              Chance baixa: {resultados.filter((r) => r.chanceLabel === 'Baixa').length}
            </Badge>
            <Badge variant="outline">
              Fora das faixas: {resultados.filter((r) => r.chanceLabel === 'Fora').length}
            </Badge>
            <span className="text-sm font-medium ml-auto">
              {porGrupo.length === 1 ? (
                <>Número aplicado: <strong>{porGrupo[0].fallback.numeroAplicado}</strong></>
              ) : (
                <>Número aplicado: {porGrupo.map((g, i) => (
                  <span key={g.grupo}>{i > 0 && ' · '}grupo {g.grupo} <strong>{g.fallback.numeroAplicado}</strong></span>
                ))}</>
              )}
            </span>
          </div>
        </>
      )}

      {/* Pós-contemplação filter */}
      {consultaAtiva && (
        <div className="flex items-center gap-2">
          <Label className="text-sm">Pós-contemplação:</Label>
          <Select value={posFiltro} onValueChange={setPosFiltro}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas</SelectItem>
              <SelectItem value="a_venda">À venda</SelectItem>
              <SelectItem value="manter">Manter com consorciado</SelectItem>
              <SelectItem value="em_transferencia">Em transferência</SelectItem>
              <SelectItem value="transferida">Transferida</SelectItem>
              <SelectItem value="sem">Sem decisão</SelectItem>
            </SelectContent>
          </Select>
          {resultados && (
            <Badge className="bg-amber-500 text-white">
              À venda: {resultados.filter((r) => (r.card as any).pos_contemplacao_decisao === 'a_venda').length}
            </Badge>
          )}
        </div>
      )}

      {/* Results table */}
      <Card>
        <CardContent className="p-0">
          <Table cartoes>
            <TableHeader>
              <TableRow>
                <TableHead>Nome / Razão Social</TableHead>
                <TableHead>CPF / CNPJ</TableHead>
                <TableHead className="text-center">Grupo</TableHead>
                <TableHead className="text-center">Cota</TableHead>
                <TableHead className="text-right">Crédito</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Status Cota</TableHead>
                <TableHead>Contemplação</TableHead>
                <TableHead>Pós-contemplação</TableHead>
                {consultaAtiva && (
                  <>
                    <TableHead className="text-center">Distância</TableHead>
                    <TableHead>Faixa aplicada</TableHead>
                    <TableHead className="text-center">Posição</TableHead>
                    <TableHead>Chance</TableHead>
                    <TableHead>Lance recomendado</TableHead>
                    <TableHead className="text-right">Valor do lance</TableHead>
                  </>
                )}
                <TableHead className="w-32">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={consultaAtiva ? 16 : 10}><Skeleton className="h-10 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : consultaAtiva && displayCards ? (
                displayCards.length > 0 ? (
                  displayCards.map((rec) => {
                    const { card, distancia, chanceLabel, chancePercent, percentualSugerido, valorLance, justificativa, faixaAplicada, posicao } = rec;
                    const displayName = card.tipo_pessoa === 'pf' ? card.nome_completo : card.razao_social;
                    const doc = card.tipo_pessoa === 'pf' ? card.cpf : card.cnpj;
                    return (
                      <TableRow
                        key={card.id}
                        className={cn((card as any).pos_contemplacao_decisao === 'a_venda' && 'bg-amber-50 dark:bg-amber-950/30')}
                      >
                        <TableCell className="font-medium">{displayName || '-'}</TableCell>
                        <TableCell className="text-xs font-mono">{doc || '-'}</TableCell>
                        <TableCell className="text-center">{card.grupo}</TableCell>
                        <TableCell className="text-center font-medium">{card.cota}</TableCell>
                        <TableCell className="text-right">
                          R$ {Number(card.valor_credito).toLocaleString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-xs">{card.tipo_produto}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-xs">{card.status}</Badge>
                        </TableCell>
                        <TableCell>{getContemplationBadge(card)}</TableCell>
                        <TableCell>{getPosContemplacaoBadge((card as any).pos_contemplacao_decisao)}</TableCell>
                        <TableCell className="text-center text-sm font-semibold">{distancia}</TableCell>
                        <TableCell className="text-xs font-mono">{faixaAplicada}</TableCell>
                        <TableCell className="text-center text-sm">
                          <span className="font-semibold">{posicao}º</span>
                          <span className="text-muted-foreground"> / {rec.vagas}</span>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${getCorChanceFaixa(chanceLabel)} text-xs`}>
                            {chanceLabel} {chancePercent}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm" title={justificativa}>
                          {percentualSugerido === null ? (
                            <span className="text-muted-foreground">Não compensa</span>
                          ) : percentualSugerido === 0 ? (
                            <span className="text-emerald-600 font-medium">Sem lance</span>
                          ) : (
                            <span className="font-semibold">{percentualSugerido}%</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {valorLance > 0
                            ? `R$ ${valorLance.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`
                            : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" title="Ver detalhes" onClick={() => openDetails(card)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Verificar sorteio" onClick={() => openSorteio(card)}>
                              <Dices className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Simular lance" onClick={() => openLance(card)}>
                              <Target className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={16} className="text-center py-10 text-muted-foreground">
                      Nenhuma cota encontrada nas zonas de chance para este número
                    </TableCell>
                  </TableRow>
                )
              ) : (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">
                    Preencha grupo, categoria, período e número da loteria e clique em "Calcular possibilidades" para listar as cotas dentro das zonas de chance.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modals */}
      <VerificarSorteioModal open={sorteioOpen} onOpenChange={setSorteioOpen} card={selectedCard} />
      <LanceModal open={lanceOpen} onOpenChange={setLanceOpen} card={selectedCard} />
      <ContemplationDetailsDrawer open={detailsOpen} onOpenChange={setDetailsOpen} card={selectedCard} />
      <FaixasConfigDialog open={faixasOpen} onOpenChange={setFaixasOpen} />
    </div>
  );
}
