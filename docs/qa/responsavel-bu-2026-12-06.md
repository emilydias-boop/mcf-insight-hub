# Verificação dos seletores de responsável — 06/12/2026

## Resultado visual
OwnerChangeDialog, BulkTransferDialog, BulkDistributeSdrsDialog, DuplicateToInsideDialog, LeadDistributionConfig, ImportarNegocios e DealFormDialog usam texto completo com rótulo abaixo. Seletores fechados também quebram linha. A ordem e as consultas de elegibilidade não foram alteradas.

Navegador isolado com os componentes reais e dados fictícios: 320/375/1280 px, nomes/e-mails longos, três rótulos, seleção e valor selecionado; nenhuma largura excedida ou reticência. Sem sessão real: não testado no cartão real do Joab nem executadas transferências/distribuições/importações.

## Regras verificadas
- SQL real consultado: crm_private.crm_owner_opcoes_ids filtra `tipo_calc IS NOT NULL OR _admin`. Pipeline sem BU mostra todos como `bu`, não como `fora`.
- Teste PostgreSQL isolado das migrations reais: authenticated não-admin recebeu gerente/onboarding e zero fora; admin recebeu fora; pipeline sem BU recebeu todos.
- OwnerChangeDialog, BulkTransferDialog e DealFormDialog mantêm consulta antiga quando originId/defaultOriginId vazio.
- Correção posterior às 22:24: o Git confirmou que a ausência de opções era regressão do filtro BU. BulkDistributeSdrsDialog (sem originIds nem originId), LeadDistributionConfig, ImportarNegocios e DuplicateToInsideDialog agora recuperam suas consultas exatas de `7a25a46d0^` quando não há pipeline. Duplicação antes permitia selecionar responsável antes do destino; isso foi restaurado, mantendo destino/estágio obrigatórios para confirmar.
- Auditoria ignora service_role e auth.uid nulo; histórico gerente NÃO ignora service_role: registra trocas Pós-Venda. Ambos capturam exceções e retornam NEW. Teste isolado com tabelas de log removidas confirmou que a gravação segue funcionando.
- Consulta direta à RPC na conexão disponível recusada por permissão; nenhuma sessão autenticada real foi usada. Não equivaler o teste isolado a um teste de produção.

## Escopo histórico
Intervalo comprovado: 5ebea5da2^ até f9448ece7 (tabela de histórico de gerente até a conclusão do filtro BU). Nenhum arquivo de edge function foi alterado nesse intervalo. Não há definição alterada de pos_venda_registrar_cliente/distribuição automática, consultar-jornada nem consulta pública por CPF. cliente_timeline mudou para acrescentar histórico de gerente (Visão 360).

Funções: hc_private.tg_gerente_historico; hc_private.cliente_gerente_onboarding; public.gerente_primeiro_contato; public.cliente_timeline; public.crm_bus_da_origem; public.crm_owner_opcoes e crm_private.crm_owner_opcoes (movida de schema); public.tg_crm_owner_fora_bu_log; crm_private.crm_owner_opcoes_ids; public.crm_owner_opcoes_ids.
Gatilhos: trg_gerente_historico; crm_owner_fora_bu_log_trg.

Arquivos no intervalo:
```text
".lovable/plan/sprint-3-respons\303\241vel-do-cart\303\243o-filtrado-pela-bu-da-pipeline-2026-12-06.md"
AGENTS.md
src/components/cliente360/CreditoTab.tsx
src/components/cliente360/tipos.ts
src/components/crm/BuOwnerNotice.tsx
src/components/crm/BulkDistributeSdrsDialog.tsx
src/components/crm/BulkMovePipelineDialog.tsx
src/components/crm/BulkTransferDialog.tsx
src/components/crm/DealFormDialog.tsx
src/components/crm/DealKanbanCard.tsx
src/components/crm/DuplicateToInsideDialog.tsx
src/components/crm/LeadDistributionConfig.tsx
src/components/crm/OwnerChangeDialog.tsx
src/hooks/useBuOwnerOptions.ts
src/integrations/supabase/types.ts
src/pages/Cliente360.tsx
src/pages/crm/ImportarNegocios.tsx
src/pages/crm/Negocios.tsx
supabase/migrations/20261206213649_a6a82891-fb31-46c0-b642-d5a1fe94110f.sql
supabase/migrations/20261206213836_a4626e54-1db8-45f3-a271-ab42bddf7fd9.sql
supabase/migrations/20261206215715_6f687a03-14a8-419e-8424-6e3636d8cc18.sql
supabase/migrations/20261206215851_14eb223d-e541-4f88-b937-ce2e43d7d967.sql
supabase/migrations/20261206220132_d2cf1240-d6c9-41a6-8fd6-5531ad2872f4.sql
```

Ajuste atual: somente apresentação dos seletores, teste isolado e documentação; nenhuma migration ou função existente alterada. Nada publicado; nenhum cartão real gravado.

Correção posterior: teste `ownerLegacyFallback.test.ts` executa os componentes com hooks isolados, verifica vazio/nulo/ausente e a escolha entre lista antiga/BU mesmo com ambas em cache. Também executa as consultas com respostas simuladas e compara operações/resultados com o Git original (incluindo deduplicação da roleta, ordenação da duplicação e propagação de erro). Os testes PostgreSQL de BU/gatilhos continuam passando. Importação preserva exatamente `profiles.select('id, email').order('email')`: a consulta histórica não tinha filtro `access_status`, apesar do comentário “usuários ativos”. Não foram adicionadas regras novas. Sem chamadas ao banco real ou teste autenticado de distribuição/importação.
