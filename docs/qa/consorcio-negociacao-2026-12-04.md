# Negociação na baixa e cotas recuperadas

## Implementado
- Seção obrigatória somente para parcelas cliente vencidas antes de hoje em São Paulo; radio sem valor inicial, motivos/canal, quantidades, data restante e conversa validada após trim.
- Todos os cinco pontos solicitados usam os campos compartilhados; datas iniciais e `dadosConfirmacaoManual` preservados.
- A baixa é feita primeiro; só depois registra uma negociação por cota. Nos lotes, somente ids efetivamente retornados pela baixa entram no registro. Falha no registro avisa sem desfazer pagamentos e invalida `consorcio-cobranca`.
- Tabela nova com permissões de leitura existentes e inserção para qualquer autenticado no próprio nome; validação/autoria só no trigger da tabela nova. Usuários não podem editar/excluir.
- Recuperação mantém os campos anteriores e adiciona negociação/em-dia; detalhe por responsável atual, nomes iguais à view, valores, atrasos e negociações expansíveis.
- Se uma parcela tiver vários registros de negociação verdadeira, recebe um único crédito para a negociação verdadeira mais recente. Indicador “em dia” verifica a existência de registro falso, também sem multiplicar a parcela.

## Verificação
- Passaram: `bun src/lib/consorcioNegociacao.test.ts`, `bun src/lib/consorcioNegociacaoSql.test.ts`, `bun src/lib/consorcioPagamentoGrade.test.ts`, `bun src/lib/consorcioCobranca.test.ts`, `bun src/lib/consorcioCobrancaQuadro.test.ts` e `bun src/lib/consorcioCobrancaPerformance.test.ts`.
- SQL em PostgreSQL isolado: retorno anterior preservado, cortes mensais SP, autoria não forjável, INSERT sem cargo de cobrança, leitura protegida, rejeição de parcelas empresa/de outra cota, ausência de UPDATE/DELETE, negociação/em-dia e detalhe.
- Navegador isolado desktop/mobile: radio obrigatório, mínimo de conversa/data restante, empresa sem seção, data padrão preservada, baixa antes do registro, falha da baixa não registra, campos nulos em “em dia”, detalhe “3 de 5” e conversa expandida; sem erros de execução.
- Compilação automática do preview: `build OK`. Nenhum build/typecheck manual foi executado, conforme regra do ambiente; não existe resultado separado que permita afirmar um typecheck independente.
- SELECT conectado: tabela nova com **0 linhas**. Contagens antes/depois: **2.144 cartas, 495.074 parcelas, 385 boletos**. Hash dos boletos permaneceu `56d6f6eb95db3b021420717a2ccc0af3`.
- Hashes globais de cartas/parcelas mudaram durante a rodada: SELECT detectou **4 cartas e 2 parcelas** com `updated_at >= 2026-12-04T18:15:32Z`. Não é possível afirmar igualdade global em banco em uso; nesta tarefa foram executados somente SELECTs e duas migrations sem alterações de dados. Nenhuma baixa real foi realizada.
- Não foi possível obter sessão autenticada do Supabase externo. Fluxo completo em dados reais não verificado, para preservar a exigência de tabela nova vazia e não alterar parcelas.
- 675 avisos de segurança anteriores, nenhum introduzido pelas migrations; não tratados neste escopo.
- `AGENTS.md` foi lido, mas a gravação da regra nova foi recusada por orçamento de tamanho; conteúdo existente não foi condensado/modificado.
- Sem publicação, cron, webhook, edge function, gatilho existente alterado, envio ou evento novo.

## Arquivos
### Alterados
- `roadmap.md`
- `src/components/consorcio/ConfirmPaymentDateDialog.tsx`
- `src/components/consorcio/ConsorcioCardDrawer.tsx`
- `src/components/consorcio/pagamentos/CotaParcelasGrade.tsx`
- `src/components/consorcio/pagamentos/PagamentosTable.tsx`
- `src/components/consorcio/pagamentos/BoletoAgrupadoDialog.tsx`
- `src/components/consorcio/pagamentos/BoletosMesTab.tsx`
- `src/components/consorcio/pagamentos/CobrancaConsorcioTab.tsx`
- `src/hooks/useConsorcioCobranca.ts`
- `src/integrations/supabase/types.ts` (regenerado automaticamente)
### Novos
- `src/components/consorcio/NegociacaoCobrancaCampos.tsx`
- `src/components/consorcio/pagamentos/CotasRecuperadasDialog.tsx`
- `src/hooks/useRegistrarNegociacaoConsorcio.ts`
- `src/lib/consorcioNegociacao.ts`
- `src/lib/consorcioNegociacao.test.ts`
- `src/lib/consorcioNegociacaoSql.test.ts`
- Este relatório.
### Migrations
- `supabase/migrations/20261204181652_9849ef94-74a4-4e2e-9034-177f64557f58.sql`
- `supabase/migrations/20261204182120_b2e846ec-60d5-4f48-9816-a5263e283325.sql`