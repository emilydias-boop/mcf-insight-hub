# Sprint 1 — Crédito do HARVEY no MCF Gestão (só integração e armazenamento)

## O que já confirmei
- A anamnese (`pos-venda-anamnese`) NÃO usa HMAC: compara uma chave fixa no cabeçalho `x-crm-key`. O padrão HMAC com `X-MCF-Signature` já existe em `crm-externo-callback` (e nos envios `harvey-gerente-sync` / `harvey-relatorio-cota`). Vou seguir o de `crm-externo-callback`.
- Não existe papel de crédito no app. Os papéis são: admin, manager, viewer, sdr, closer, coordenador, rh, financeiro, closer_sombra, gr, marketing, assistente_administrativo, cobranca_consorcio, gerente_relacionamento. O crédito é separado pela BU "credito" do menu (`/credito/crm`), não por papel.
- CPF hoje: `crm_deals.cpf` (1.367 negócios preenchidos). `crm_deals.custom_fields` tem `harvey_cliente_id` em 1.314 negócios.

## Decisão sobre leitura
Leitura das tabelas novas: admin, manager e coordenador. Não vou criar papel novo nesta sprint. Se quiser que analistas de crédito leiam, a opção seria liberar por BU "credito" (via `user_bus`/mapa de BU já usado no app) — fica para você decidir; por padrão fica fora.

## Onde ficam as coisas
- Edge function: `supabase/functions/harvey-credito-sync/index.ts` (+ `verify_jwt = false` no `supabase/config.toml`).
- Tabelas em `public`, criadas por uma única migração aditiva.
- Funções de lógica (casamento, upsert, reprocessar) em schema privado `hc_private`, chamadas só pela service role; um wrapper público de reprocessamento só para admin.
- Tela: `/admin/integracoes/harvey-credito`, item "Integração HARVEY — Crédito" no grupo de administração do menu, `requiredRoles: ["admin"]`.

## Tabelas
- `harvey_sync_recebidos`: id, tipo, payload jsonb, assinatura_ok, status (ok/erro/adiado/pendente), erro, recebido_em, processado_em.
- `harvey_credito_os`: harvey_os_id único, numero_os, contact_id (nulo permitido), cpf, harvey_cliente_id, email, telefone, nome_cliente, tipo_credito, status, valor_solicitado, valor_imovel, prazo_meses, responsavel_harvey_id, responsavel_nome, atribuido_em, criado_em_harvey, atualizado_em_harvey, recebido_em, updated_at. Upsert só sobrescreve quando o `atualizado_em_harvey` recebido é maior ou igual ao gravado.
- `harvey_credito_eventos`: harvey_evento_id único, harvey_os_id, numero_os, tipo (transferencia/historico), de_nome, para_nome, acao, descricao, motivo, interno, ocorrido_em, recebido_em. `INSERT ... ON CONFLICT DO NOTHING`.
- `harvey_sync_pendencias`: id, recebido_id, harvey_os_id, harvey_cliente_id, cpf, email, nome, motivo (sem_casamento/multiplos_candidatos), candidatos jsonb, status (aberta/resolvida), resolvida_em, tentativas.
- Todas com RLS ligada; GRANT SELECT para authenticated (policies admin/manager/coordenador via `has_role`), GRANT ALL para service_role; nenhuma policy de escrita.

## Fluxo da função
```text
POST -> lê corpo bruto -> HMAC-SHA256(HARVEY_CREDITO_WEBHOOK_SECRET) == X-MCF-Signature (comparação em tempo constante)
  inválida -> 401, grava em harvey_sync_recebidos com assinatura_ok=false, status erro
  válida -> Zod valida; aceita item único ou { itens: [...] } (limite p.ex. 500 por lote)
     para cada item: grava recebido -> processa por tipo -> atualiza status
       credito.os.v1              -> casa cliente -> upsert OS
       credito.os_transferencia.v1 -> evento tipo transferencia
       credito.os_evento.v1       -> evento tipo historico
       credito.preanalise.v1 / holding.aporte.v1 -> status adiado
  resposta: resumo por item (ok/erro/adiado/pendente); erro de um item não derruba o lote
```

## Casamento com contato
1. CPF com 11 dígitos contra `crm_deals.cpf` normalizado (e CPF das compras Hubla, se houver coluna/campo confiável — confirmo no primeiro passo da implementação).
2. `crm_deals.custom_fields->>'harvey_cliente_id'`.
3. `lower(email)` em `crm_contacts`.
Reaproveita a normalização já usada na deduplicação (lower(email), sufixo de 9 dígitos do telefone só como desempate informativo, não como casamento). Cada passo coleta contact_id distintos: 1 -> casa; 0 -> próximo passo; >1 -> para e cria pendência `multiplos_candidatos`. Sem casamento: OS gravada com contact_id nulo + pendência `sem_casamento`. Nunca rejeita o aviso.
Reprocessar: refaz o casamento da pendência; se casar, preenche contact_id na OS e marca resolvida.

## Tela de monitor (admin)
- Cartões com contagem por status (últimas 24 h e total).
- Tabela dos últimos 100 avisos (tipo, status, erro, horário), com payload em painel lateral.
- Lista de pendências abertas com motivo, candidatos e botão "Reprocessar" (e "Reprocessar todas").

## Lista de alterações
- Nova migração (tabelas, grants, RLS, funções privadas, wrapper de reprocessamento, índices).
- `supabase/functions/harvey-credito-sync/index.ts` (novo) e um teste Deno ao lado.
- `supabase/config.toml` (bloco da função nova).
- Página nova de monitor + hook; rota em `App.tsx`; item no `AppSidebar.tsx`.
- `AGENTS.md`: regra da integração.
- Nada em Visão 360, Jornada, consulta por CPF ou webhooks existentes.

## Segredo
`HARVEY_CREDITO_WEBHOOK_SECRET`: valor compartilhado com o time do HARVEY. Você gera (ex.: `openssl rand -hex 32`), passa ao HARVEY e salva em Project Settings → Secrets. A função responde 500 "integração não configurada" até existir.

## Testes
Todos com dados fictícios (prefixo `TESTE-`), e removidos ao final só eles; nada existente é alterado.
- Assinatura válida -> 200; inválida e ausente -> 401.
- OS nova -> linha criada, casada por CPF.
- OS atualizada fora de ordem -> envio com `atualizado_em` mais antigo não altera status/responsável.
- Transferência repetida (mesmo harvey_evento_id) -> uma única linha.
- Cliente sem casamento -> OS com contact_id nulo + pendência; depois reprocessar após casamento fictício.
- Múltiplos candidatos -> pendência com a lista.
- Lote com 3 itens misturados (OS, evento, preanalise) -> resumo por item, preanalise como adiado.
- Teste Deno de verificação HMAC + chamadas reais pela ferramenta de teste de funções; build/typecheck.

## URL para o HARVEY
`https://rehcfgqvigfcekiipqkc.supabase.co/functions/v1/harvey-credito-sync`
Método POST, `Content-Type: application/json`, cabeçalho `X-MCF-Signature: <hex do HMAC-SHA256 do corpo bruto>`.

## Fora do escopo
Sem publicação, sem alterar dados existentes, sem tratar pré-análise/aporte (Sprint 4), sem mostrar na Visão 360 (Sprint 2).
