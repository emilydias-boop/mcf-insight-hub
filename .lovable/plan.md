# Envio automático e completo das cartas de consórcio ao HARVEY

## Respostas à verificação pedida (item 5)

- **Noruylk Pinto de Lira tem 3 cotas aqui**, todas ativas, grupo 7272, cotas 929, 2414 e 2543, Parcelinha, crédito de R$ 120.000 cada, contratadas em 15/07/2026.
- **O cadastro dele tem CPF** (11 dígitos) e e-mail nas três cotas. Ele não aparece no HARVEY simplesmente porque nenhuma das três foi enviada: só 6 cotas foram enviadas até hoje (2 do Thobson e 4 do Diego).
- **Causa do "Sem documento":** o envio atual manda os campos `cpf` e `cnpj` separados e nunca manda `documento`. Por isso até as cotas do Thobson, que têm CPF no cadastro, chegaram sem documento. As 4 cotas do Diego Alexandre Braga Carielo realmente estão sem CPF no cadastro.
- **Carteira hoje:** 1.542 ativas, 41 contempladas, 5 descontempladas (1.588 a enviar), 641 canceladas e 4 inativas. **45 cotas da carteira estão sem CPF/CNPJ no cadastro.**

## O que será entregue

### 1. Conteúdo novo do envio (v2)

Formato exatamente como você descreveu (`consorcio.relatorio_cota.v2`), com `cota`, `adimplencia` e `meses` (este igual ao atual).

De onde vem cada campo:

| Campo | Fonte |
|---|---|
| documento | CPF (pessoa física) ou CNPJ (pessoa jurídica) da cota, só dígitos; se o tipo estiver errado, usa o que existir |
| email | e-mail da cota; em PJ, cai no e-mail comercial |
| tipo_produto_label | rótulo cadastrado nas opções de tipo de produto ("Select", "Parcelinha") |
| status | situação da cota (ativo, contemplado, descontemplado, cancelado) |
| data/motivo de contemplação | cadastro da cota |
| adimplência | parcelas da cota em Pagamentos Consórcio |
| atualizado_em | momento do cálculo |

Regras de adimplência propostas (mesmo critério de atraso já usado em Inadimplentes, sem alterar nada lá):
- `parcelas_total` e `parcelas_pagas`: cronograma inteiro da cota.
- `parcelas_em_atraso` e `valor_em_atraso`: parcelas do cliente não pagas com vencimento anterior a hoje (horário de São Paulo).
- `proxima_parcela`: primeira parcela do cliente em aberto com vencimento de hoje em diante.
- `situacao`: "em_atraso" se houver alguma em atraso; "adimplente" se não houver; "sem_informacao" quando a cota não tem cronograma.

**Campos que não existem hoje e irão como informado abaixo:**
- **administradora**: não há esse campo na cota. Proposta: enviar "Embracon" fixo (todas as cotas são dela); se preferir, vai `null`.
- **status "quitada"**: não existe essa situação no cadastro. Proposta: enviar "quitada" quando a cota tem cronograma e nenhuma parcela em aberto; caso contrário segue a situação do cadastro.
- **4 cotas "inativas"**: não há equivalente na sua lista. Proposta: tratar como "cancelada".

### 2. Sincronização automática diária

- Nova rotina que roda todo dia às **06:11 (Brasília)**, 1 vez por dia.
- Monta o conteúdo de todas as cotas ativas, contempladas e descontempladas e **só envia as que mudaram** desde o último envio aceito (comparação por impressão digital do conteúdo, ignorando o `atualizado_em`).
- Cota que virou cancelada/inativa ou foi excluída é enviada **uma última vez** como "cancelada" e depois sai da rotina. Para a excluída, usa a última ficha enviada.
- Envio com erro é tentado de novo no dia seguinte.
- Como são 1.588 cotas, a rotina trabalha em blocos e continua sozinha de onde parou até terminar.
- O envio manual do admin (uma cota) continua, agora no formato v2 e gravando a mesma impressão digital.

### 3. Carga inicial

Logo depois de pronto, primeiro envio só das 3 cotas do Noruylk para você conferir no HARVEY; em seguida a carteira inteira. Resumo no fim: enviadas, erros e cotas sem documento (com a lista).

### 4. Aba Relatório da Cota (só admin)

- Botão **"Sincronizar tudo agora"** com confirmação.
- Painel: último sincronismo (quando, quem/automático, duração), totais (cotas na carteira, enviadas, sem mudança, com erro, sem documento, canceladas enviadas).
- Lista de cotas **com erro** (com o motivo e botão para reenviar) e **sem documento** (com link para a cota), com exportação.
- A prévia da cota passa a mostrar também o bloco de adimplência que o cliente verá.

### 5. Segurança

- Endereço e chave do HARVEY continuam nos segredos; nada no código.
- A rotina só aceita dois chamadores: administrador logado ou um bilhete interno de uso único emitido pelo próprio banco (mesmo modelo já usado no e-mail de auditoria diária). Chamada pública sem isso é recusada.
- Registro de envios e painel visíveis só para admin.

### O que não muda

Regras de cobrança, atribuição de cobrador, parcelas, boletos e cadastro das cotas: só leitura. Nenhum dado apagado. Nenhuma mensagem ao cliente.

## Detalhes técnicos

- **Banco (migração aditiva):**
  - `consorcio_harvey_envios`: novas colunas `payload_hash text`, `versao text`, `origem text` ('manual'|'automatico'), `execucao_id uuid`; chave única (card_id, mes_referencia) mantida.
  - `consorcio_harvey_sync_estado` (card_id sem FK, último hash aceito, último status enviado, ficha `cota` enviada, `sem_documento`, último erro, `encerrado_em`) — permite detectar cota excluída e o "último envio como cancelada".
  - `consorcio_harvey_sync_execucoes` (início, fim, origem, disparado_por, totais, cursor) e `consorcio_harvey_sync_tickets` (uso único, validade curta).
  - RLS: leitura só admin; escrita só service_role; GRANTs explícitos.
  - Schema `harvey_private`: `relatorio_cota_v2(card_id)` (reusa `consorcio_relatorio_cota` para `meses`), `pendentes(limite)` em conjunto (uma agregação de parcelas por cota usando os índices parciais existentes; hash = md5 do jsonb sem `atualizado_em`), `cron_disparar()` (emite ticket e chama a função via pg_net). Wrappers públicos só para o painel (`consorcio_harvey_sync_painel`), admin-only. EXECUTE revogado de PUBLIC/anon.
- **Edge functions:**
  - `supabase/functions/_shared/harveyCota.ts`: assinatura HMAC, envio e gravação (usado pelas duas funções).
  - `harvey-relatorio-cota`: passa a montar v2 pelo helper (mantém admin-only e o corpo atual).
  - `harvey-cotas-sync` (nova, `verify_jwt = false`, validação em código: admin por JWT ou header de ticket): busca pendentes, envia com concorrência limitada e orçamento de tempo; se sobrar, emite novo ticket e se reinvoca; grava execução.
- **Agendamento:** `cron.schedule('harvey-cotas-sync-diario', '11 9 * * *', 'select harvey_private.cron_disparar()')` via run_sql (URL específica do projeto).
- **Front:** `src/lib/harveyCotasSync.ts` (+teste dos rótulos/totais), hook `useHarveyCotasSync`, `HarveySyncPainel.tsx` dentro de `RelatorioCotaTab`; `relatorioCota.ts` ganha os tipos de adimplência.
- **Testes:** PGlite para `relatorio_cota_v2`/`pendentes` (documento PF/PJ, rótulo, atraso, próxima parcela, quitada, hash estável sem mudança, cancelada uma única vez, excluída) e RLS; teste Deno do helper de assinatura. Typecheck e build.
- **Regras:** linha no AGENTS.md raiz (substituindo a do Relatório da Cota) e memória.

## Perguntas em aberto (sigo com o padrão indicado se não responder)

1. O HARVEY **já aceita o v2** hoje? Padrão: implemento, testo com as 3 cotas do Noruylk e só rodo a carteira inteira depois da sua confirmação.
2. Administradora: "Embracon" fixo ou `null`?
3. "quitada" derivada (sem parcela em aberto) e "inativa" como "cancelada": ok?
4. `parcelas_pagas/total` contam o cronograma inteiro (incluindo as parcelas pagas pela MCF) ou só as do cliente? Padrão: cronograma inteiro; atraso só das parcelas do cliente.
5. As 641 canceladas antigas (nunca enviadas): ficam de fora, ou envio uma vez como "cancelada"? Padrão: ficam de fora; só as que forem canceladas daqui em diante (ou já enviadas antes) recebem o último envio.
6. As 45 cotas sem documento: enviar mesmo assim com `documento: null` (e listar no painel) ou segurar até corrigir o cadastro? Padrão: enviar e listar.
