# Quadro de cobrança — Consórcio / Inadimplentes

## Resultado
- Lista | Quadro, escolha local preservada; filtros compartilhados e lista anterior preservada.
- Sete colunas, contadores/somas, 50 cartões por coluna, carregar mais, ordenação por valor vencido decrescente.
- Movimento pelo menu e arraste (também teclado); automático não aceita movimento manual. Validação no servidor: cobrador só move sua cota, gestor/admin qualquer cota inadimplente.
- Detalhe reutiliza GradeCobranca/CotaParcelasGrade, contato e mensagem editável; WhatsApp abre somente com clique explícito.
- Placar: movimentos para promessa por autor; regularizados hoje por responsável atual (data da última parcela de cliente paga).

## Migrações
1. `20261129015824_96ec688c-0b91-48d2-9543-28f011df93fd.sql`: duas tabelas, funções, permissões e trigger de histórico após novos contatos.
2. `20261129015859_5b97a83d-3aca-4952-87e1-93deef24ed81.sql`: revoga acesso direto à função do trigger e acesso anônimo às funções novas.
3. `20261129020154_b1807fb5-aad6-4e0d-b008-092a521a6419.sql`: promessa vencida volta a tentar antes da escolha manual; leitura exclui parcelas futuras; histórico sem edição/exclusão.

## Tabelas e funções novas
Tabelas: `consorcio_cobranca_etapa`, `consorcio_cobranca_etapa_hist`.

Funções públicas:
- `consorcio_cobranca_etapa_calcular`
- `consorcio_cobranca_quadro_base`
- `consorcio_cobranca_quadro`
- `consorcio_cobranca_mover`
- `consorcio_cobranca_contato_etapa`
- `consorcio_cobranca_quadro_sincronizar`
- `consorcio_cobranca_quadro_placar`

Funções privadas: `consorcio_cobranca_private.mover`, `consorcio_cobranca_private.sincronizar`.

## Trigger e efeitos
Único trigger novo: `cobranca_contato_etapa`, AFTER INSERT em `consorcio_cobranca_contatos`.
Efeito: acrescenta histórico motivo `contato`; não modifica o contato nem qualquer parcela/cota/responsável/boleto.
Movimento manual altera somente a tabela nova de etapa e acrescenta histórico. Abertura/atualização do quadro registra transições automáticas somente na tabela nova de histórico, sem cron, webhook ou automação.
Nenhuma chamada a CRM, send-boleto-whatsapp, Twilio, FinanceHub, MCF Pay, Asaas ou outro serviço externo.
Nenhum trigger de carteiras/parcelas foi criado e nenhum backfill foi executado.

## Contagem atual (leitura em 29/11/2026 UTC, 28/11 em São Paulo)
| Etapa | Cotas |
|---|---:|
| novo | 1.111 |
| tentando | 0 |
| negociando | 0 |
| promessa | 0 |
| escalado | 220 |
| regularizado | 0 |
| cancelada | 0 |
| Total | 1.331 |

Dados atuais têm 1.331 responsáveis e nenhum contato. As 220 escaladas são atrasos superiores a 90 dias sem contato; as etapas novas não receberam carga inicial. Canceladas/regularizadas exigem passagem pela cobrança e recência de 30 dias. Cotas canceladas anteriores não são adicionadas ao quadro apenas por estarem canceladas.
RPC protegido não pôde ser executado pela conexão de leitura (permissão negada); contagens foram conferidas com consultas equivalentes aos critérios SQL sobre os registros atuais. Nenhuma permissão foi ampliada para permitir o teste.

## Preservação — impressões digitais idênticas antes/depois
| Dados | Quantidade | Hash |
|---|---:|---|
| Cartas | 2.111 | acb2c05a593c533172d9cb1299926800 |
| Parcelas | 485.220 | d70505754e44e5e0a4adcf03055799da |
| Contatos | 0 | vazio |
| Responsáveis | 1.331 | 6a4150be0a56724660b5fb6f00024799 |
| Boletos | 170 | 686a4e8a1385439ca0bc3dfd09a0aed1 |

## Verificações
- `bun src/lib/consorcioCobrancaQuadro.test.ts`: SQL real das três migrações executado em PostgreSQL isolado; prioridades, limite 50, paginação, filtros, permissões, histórico por contato, regularização/cancelamento automáticos e deduplicação do histórico passaram.
- `bun src/lib/consorcioCobranca.test.ts`: regressão da cobrança anterior passou.
- Navegador isolado com dados simulados: computador/celular, menu, arraste por teclado, abertura do detalhe, diálogo WhatsApp editável, contato refletido no quadro, alternância/persistência e carregar mais passaram; zero erros de execução. Nada foi gravado no banco conectado.
- Compilação automática sem erros.
- Sessão autenticada real indisponível para Supabase externo; fluxo autenticado e tempo real de execução com RLS não verificados. Não há alegação de redução mensurada dos 13 segundos da lista.
- Nenhum alerta novo de segurança após correção; 671 alertas preexistentes permanecem fora do escopo.
- Não publicado.