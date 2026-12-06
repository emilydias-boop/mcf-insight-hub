# Sprint 3 — Gerente de contas e Onboarding na Visão 360

## Fontes encontradas (números reais, Pós-Venda, 1.567 cartões ativos)

| Fonte | Volume | Confiável para data de atribuição? |
|---|---|---|
| deal_activities `owner_change` (desde 12/11/2026, com de/para/quem trocou) | 481 registros; 228 cartões com troca para o gerente atual | Sim |
| Criação do cartão (fora da migração de 08/10) | 37 cartões criados já com o gerente | Sim (dono definido na entrada) |
| pos_venda_harvey_gerente_envios | 1.557 envios, mas 1.444 no dia 16/11 (carga em lote) | Não para a 1ª atribuição; só a partir de 17/11, e esses já estão nas trocas acima |
| crm_cliente_timeline | sem evento de troca de gerente | Não |
| Data de entrada (08/10, migração dos 1.170 do Backlog) | — | Não (data da migração, não da atribuição) |

Resultado: **265 cartões com "desde <data>" real**; **1.302 ficam "gerente atual, desde: sem dado"**.
Atenção: 39 cartões têm a Karen como dona hoje — pela regra ela não é gerente, então nesses aparece "Gerente: sem dado (cartão com a agendadora)".

## 1. Histórico de gerente
- Tabela `gerente_historico` (deal_id, contact_id, gerente_anterior_id, gerente_novo_id, alterado_em, alterado_por, origem 'trigger' | 'backfill_owner_change' | 'backfill_entrada'). Leitura: admin, manager, coordenador, gerente_relacionamento e BU Crédito; escrita só pelo banco.
- Gatilho AFTER UPDATE OF owner_profile_id em crm_deals, com WHEN restrito à origem Pós-Venda; erro capturado e ignorado (nunca bloqueia o cartão). Trocas envolvendo a Karen são gravadas mas marcadas como "não é gerente".
- Backfill só das duas fontes confiáveis acima, sem datas inventadas.
- Visão 360: quadro "Gerente de contas" com "desde <data>" ou "sem dado"; trocas (de → para, data, quem trocou) na Linha do Tempo e no Histórico (novo tipo "Troca de gerente" no filtro); marco "Gerente atribuído" com data.

## 2. Tempo até o primeiro contato
Proposta: primeiro registro **feito pelo próprio gerente** no cartão Pós-Venda entre: nota de contato, contato registrado, reunião agendada, ligação (click-to-call / Sonax). Reuniões e resumos são da reunião, não do contato inicial.
- Hoje só 162 cartões têm esse registro pelo gerente atual; os outros mostram "sem dado".
- Exibido na faixa da aba Crédito ("1º contato em X dias") e exposto numa função de leitura por cliente/gerente para a média da Sprint 5.
- Início da contagem: compra de entrada (a mesma da Visão 360). Se o gerente foi atribuído depois da compra, mostramos também "X dias após a atribuição" quando houver data.

## 3. Onboarding f3–f8
Estágios sem fase hoje:

| Estágio | Cartões | Proposta |
|---|---|---|
| Perdido | 1 | Sem fase (cliente perdido: mostra a última fase atingida + selo "Perdido") |

Todos os demais já estão mapeados: Novos licenciados (17) e Backlog (1.170) → f3; Reunião de Viabilidade 1 (311) e 2 (51) → f5; Viabilidade Concluída (17) → f6. Nenhuma alteração do mapeamento será aplicada sem sua aprovação.

Marcos f7/f8 — análise:
- f7 pela 1ª OS: 652 clientes do Pós-Venda têm OS, mas **499 abriram a OS antes de entrar no Pós-Venda** (ex.: os três de teste). Faz sentido como marco de data da f7, mas a faixa vai mostrar a f7 com data anterior às fases f3–f6. Proposta: usar a data da OS, marcar "registrado no HARVEY" e não reordenar as demais fases.
- f8 pelo 1º aporte: só 45 clientes do Pós-Venda têm aporte. Faz sentido, volume baixo.
- Fase sem registro aparece sem data; nada é inferido.

Permissão: a leitura das fases dentro da Visão 360 passa a incluir coordenador, manager e BU Crédito por uma função própria da Visão 360; a consulta pública por CPF e a função dela não mudam.

## O que muda nas telas
- Aba Crédito, faixa: Gerente com "desde", tempo até 1º contato, Onboarding com fase atual e datas de cada fase.
- Linha do Tempo/Histórico: trocas de gerente e marco "Gerente atribuído".

## Testes
- Daniel (Reunião de Viabilidade 1, gerente Vitor, OS em 06/09): esperado gerente "desde: sem dado" (sem troca registrada), 1º contato "sem dado", f3 e f5 com data de estágio quando houver, f7 em 06/09/2026.
- Joab (Backlog, Vitor, OS 03/08) e Fernando (Backlog, Rebeca, OS 12/08): f3 atual, f7 pela OS, demais sem data.
- Trocar o dono de um cartão de teste e conferir linha nova no histórico; simular erro no gatilho e confirmar que o cartão muda mesmo assim; usuário de outra BU não vê as fases.

## Detalhes técnicos
- Migração aditiva: tabela + grants + RLS, função do gatilho em schema privado (security definer, exception when others), backfill a partir de deal_activities.metadata (previous/new_owner_profile_id, transferred_by_id, changed_at).
- `cliente_360_extra` ganha blocos `gerente` (atual, desde, histórico), `primeiro_contato` e `onboarding` (fases com datas, usando jornada_mapa_estagios + histórico de estágios + OS/aporte).
- Nova função `gerente_primeiro_contato(gerente, período)` para a Sprint 5.
- Não tocar em jornada_calcular público, consultar-jornada, harvey-gerente-sync nem webhooks.
