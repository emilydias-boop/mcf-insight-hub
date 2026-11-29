# Desempenho — cobrança Consórcio

## Método e limites
Diagnóstico orientado por **database-optimization**. `pg_stat_statements` confirmou as consultas lentas: fila ~12,74–12,83 s, quadro filtrado ~11,30 s. O usuário mediu quadro 11,7 s, filtro 11,2 s e fila ~13 s.

As medições comparáveis abaixo foram feitas no banco real, na mesma sessão SQL transacional por rodada, com `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`, papel `authenticated` e identidade de administrador existente. Nenhum token foi criado ou exposto. Não são medidas de rede/navegador: o tempo de ida/volta do PostgREST e renderização não está incluído.

As conexões comuns de leitura não tinham permissão para executar os RPCs protegidos. O diagnóstico foi executado pelas migrações, assumindo o papel autenticado dentro da transação; as regras de RLS continuaram ativas. Os resultados foram guardados apenas como comentário técnico da view, sem tabela de diagnóstico nem alteração de dados de aplicação.

## Antes/depois
Depois = média de três execuções; nenhum máximo ultrapassou 2 segundos.

| Consulta | Antes SQL | Depois médio SQL | Máximo depois |
|---|---:|---:|---:|
| `consorcio_cobranca_quadro()` | 6.543,300 ms | 205,689 ms | 217,797 ms |
| Quadro: responsável com 289 novo + 49 escalado | 6.537,188 ms | 194,129 ms | 197,614 ms |
| `consorcio_cobranca_fila()` | 8.216,454 ms | 1.084,104 ms | 1.085,146 ms |
| Fila: mesmo responsável | não medido antes | 1.081,477 ms | 1.083,113 ms |
| Fila Cancelados | 7.555,730 ms | 1.153,959 ms | 1.157,190 ms |
| `consorcio_cobranca_placar()` | 163,605 ms | 2,887 ms | 3,093 ms |
| `consorcio_cobranca_quadro_placar()` | 6.373,261 ms | 192,734 ms | 194,520 ms |
| `SELECT * FROM consorcio_cobranca_cotas` | 9.394,162 ms | 1.201,604 ms | 1.202,670 ms |

Tempos do teste informado pelo usuário e do diagnóstico SQL têm contextos de carga/execução diferentes; não foram apresentados como a mesma amostra.

## Gargalo confirmado
O plano da agregação do quadro era um `Seq Scan` nas **485.220 parcelas**, removendo **480.345** depois dos filtros. O filtro incluía `can_access_consorcio_pii(auth.uid())` avaliado linha a linha. Mesmo só devolvendo **4.875 parcelas** relevantes, consumiu **7.200,558 ms** e **1.451.332 blocos compartilhados consultados**.

Depois, o mesmo plano usa `BitmapOr` dos dois índices parciais, com **4.709 vencidas cliente + 166 pagamentos recentes**, validação de acesso em `InitPlan` e **9,059 ms** de execução. Não remove linhas pelo filtro: já entra nas parcelas pertinentes. Esses números incluem cotas canceladas; o recorte final de Inadimplentes continua com 2.905 parcelas.

O plano bruto de agregação sem RLS levava ~232,769 ms, evidenciando que a agregação em si não era o maior custo. Não foi necessário criar tabela-resumo nem modificar as regras de classificação.

## O que mudou
1. As duas políticas de **leitura** de `consortium_cards` e `consortium_installments` passaram de `can_access_consorcio_pii(auth.uid())` para `(SELECT can_access_consorcio_pii(auth.uid()))`. É a mesma função, mesma identidade e mesmos papéis; apenas o resultado do teste de acesso, independente da linha, é calculado uma vez por consulta. Políticas de gravação/exclusão não foram tocadas.
2. Índices novos:
   - `consorcio_cobranca_cliente_abertas_idx`: `(data_vencimento, card_id) INCLUDE(valor_parcela)` apenas cliente, não pago e sem data de pagamento.
   - `consorcio_cobranca_cliente_pago_data_idx`: `(data_pagamento, card_id) INCLUDE(valor_parcela, pagamento_confirmado_por)` apenas cliente com pagamento registrado.
   - `consorcio_cobranca_cancelamento_idx`: `(card_id, created_at DESC)` apenas eventos de mudança para cancelado.
3. View: condição `c.status='cancelado'` também dentro das duas consultas laterais de cancelamento, evitando calculá-las para as outras 1.727 cotas. O teste de acesso da view também é um `InitPlan`. Colunas, cortes e valores foram preservados.
4. As funções públicas do quadro/fila/placares não precisaram mudar o contrato nem a classificação; se beneficiam da leitura/indexação otimizada.

## Conferência exata
**1.331 cotas; 2.905 parcelas; R$ 3.328.983,50.**

| Responsável (id) | Novo | Escalado | Parcelas | Valor vencido |
|---|---:|---:|---:|---:|
| 102844d1-fb74-4663-a2f9-dba6f32c1646 | 254 | 61 | 673 | R$ 669.909,28 |
| 3e91331b-dc4c-4126-83e8-4435e3cc9b76 | 286 | 57 | 755 | R$ 614.111,23 |
| 411e4b5d-8183-4d6a-b841-88c71d50955f | 282 | 53 | 737 | R$ 631.753,03 |
| d77b494c-7b81-4714-a941-8e8d051b72f2 | 289 | 49 | 740 | R$ 1.413.209,96 |
| Total | 1.111 | 220 | 2.905 | R$ 3.328.983,50 |

Tentando, negociando, promessa, regularizado e cancelada: 0. A igualdade foi verificada no SQL com números completos, antes de arredondar os valores para apresentação. A impressão digital de **todas as colunas e todas as 2.111 linhas da view** é idêntica: `a62e216c97c91d3f1fc69f6278bd0cb3`.

Impressões digitais dos dados idênticas antes/depois:
- 2.111 cartas: `acb2c05a593c533172d9cb1299926800`.
- 485.220 parcelas: `d70505754e44e5e0a4adcf03055799da`.
- 1.331 responsáveis: `6a4150be0a56724660b5fb6f00024799`.
- 170 boletos: `686a4e8a1385439ca0bc3dfd09a0aed1`.
- Contatos: 0, sem carga ou gravação.

## Migrações
- `20261129021718_732613e4-9457-4d1c-9a7b-5cbcafb476a0.sql`: diagnóstico anterior.
- `20261129021929_aed1f7cf-cf2a-49b7-9ff0-8e5706de4081.sql`: execução única do guard nas leituras e três índices.
- `20261129022002_4b941042-fb65-4afc-adf3-f8a0c3aac9fa.sql`: diagnóstico intermediário e igualdade por etapa/responsável.
- `20261129022121_50181c79-91ed-4e2e-9a54-2d317a80daf0.sql`: consultas laterais condicionais na view, igualdade de todas as linhas.
- `20261129022217_59b2cb15-784c-4642-8cf0-55ffbfcaffa2.sql`: três medições finais, igualdade por etapa/responsável e validação dos totais reais.

## Testes e restrições
- `bun src/lib/consorcioCobrancaPerformance.test.ts`: migrações reais em PostgreSQL isolado; mesma leitura para admin/manager/cobranca_consorcio, leitor não cobrador e pessoa sem acesso; mesmos campos, cortes de cancelamento, parcelas futuras e impressões digitais.
- `bun src/lib/consorcioCobrancaQuadro.test.ts`: regressão das sete etapas, movimentos, paginação e histórico.
- `bun src/lib/consorcioCobranca.test.ts`: regressão da lista/cobrança.
- Nenhuma tabela-resumo, cron, função nova, trigger novo ou DML em dados existentes. Os diagnósticos não executaram a sincronização do quadro, evitando novas linhas de histórico.
- Nenhuma mensagem, webhook, FinanceHub, MCF Pay, Asaas ou publicação. Nenhum alerta novo de segurança; os 671 preexistentes permaneceram fora do escopo.
- Tempos atendem à meta na carga medida; não são garantia de latência sob qualquer concorrência futura.