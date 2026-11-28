# Relatório — Consórcio › Pagamentos

Conferência em 28/11/2026, data de America/Sao_Paulo. **Sem publicação e sem envio de mensagens.**

## Resultado

- Abas **Inadimplentes** e **Cancelados** ao lado de Por cota, Cliente e Empresa.
- Paginação no servidor: **50 cotas por página**, filtros e expansão da grade existente, com boletos e confirmação manual de pagamento.
- Inadimplentes: aviso de conferência Embracon, placar diário, próxima ação vencida/hoje primeiro, depois maior atraso e maior valor; promessa futura no fim em “Aguardando promessa”.
- Responsáveis começam vazios: **nenhuma atribuição automática**. Cobrador abre em Meus; admin/gestor em Todos. Responsável de cobrança é distinto do vendedor, que é o “Responsável” comercial da aba Por cota.
- Contato com canal, resultado, observação, promessa, valor opcional e próxima ação, com histórico imutável. Nas inadimplentes, a atualização de cobranca_status é opcional, explícita, somente nas parcelas cliente vencidas selecionadas, pelo hook existente. “Já pagou — conferir” não dá baixa nem muda situação. Cancelados não atualiza cobrança nem status da carta por contato.
- WhatsApp: texto editável com identificação da cota e linhas digitáveis disponíveis; abre somente wa.me por clique. Não usa send-boleto-whatsapp, Twilio ou envio automático. Abrir a mensagem não registra contato sozinho.
- Tela Boletos e os caminhos antigos de envio permanecem intactos.

## Contagens atuais

| Indicador | Resultado |
|---|---:|
| Cotas inadimplentes | **1.331** |
| Parcelas cliente vencidas e não pagas dessas cotas | **2.905** |
| Valor vencido registrado | **R$ 3.328.983,50** |
| Cotas canceladas | **384** |
| Canceladas em novembro com data registrada no histórico | **26** |
| Canceladas com data de cancelamento registrada | **372** |
| Canceladas sem data registrada (exibem —) | **12** |
| Total MCF pago em cotas canceladas | **R$ 547.201,09** |
| Novos contatos gravados durante a implementação | **0** |
| Responsáveis atribuídos durante a implementação | **0** |

Os valores refletem o banco atual, **não conciliação com os mapas Embracon**. Parcelas já pagas sem baixa ainda podem aparecer como atraso.

## Status usados

Status reais encontrados: ativo (1.682), cancelado (384), contemplado (42), descontemplado (3).

Cancelados usa **somente `cancelado`**. `descontemplado` não é cancelado. Inadimplentes inclui qualquer cota não cancelada com parcela `cliente`, vencimento anterior a hoje em São Paulo, sem data de pagamento e status diferente de `pago`; parcelas `empresa` não entram na fila.

Data de cancelamento: última atividade `card_status_changed` com `after_value.status = cancelado`; ausência fica “—”, sem inferir data por atualização da carta. Motivo usa `consortium_cards.observacoes`: não existe campo específico de motivo de cancelamento.

## Estruturas criadas

### Tabelas

- `consorcio_cobranca_responsavel`: card_id, responsavel_id, atribuido_por, atribuido_em. Gestão pode atribuir/reatribuir apenas um usuário com o papel cobranca_consorcio.
- `consorcio_cobranca_contatos`: id, card_id, installment_ids, canal, resultado, observacao, data_promessa, proxima_acao_em, valor_prometido, criado_por, criado_nome, criado_em. Autor, nome e data preenchidos no servidor; validação de canal, resultado, promessa e pertencimento das parcelas.

### Consultas e funções

- View `consorcio_cobranca_cotas`: agregados de atraso, pagamentos, MCF pago, contato recente, responsável e cancelamento, preservando RLS.
- `consorcio_cobranca_acesso`: valida os papéis já existentes.
- `consorcio_cobradores`: consulta protegida de nomes e IDs dos cobradores.
- `consorcio_cobranca_private.cobradores`: auxiliar privado para nomes, sem expor profiles completos.
- `consorcio_cobranca_validar`: validação das novas tabelas; dois gatilhos, somente nessas tabelas.
- `consorcio_cobranca_fila`: filtros, ordenação, totais e página de 50.
- `consorcio_cobranca_placar`: contatos/promessas hoje e parcelas cliente pagas hoje; pagamento atribuído ao confirmador manual, ou ao responsável da cota quando não há confirmador, com categoria Sem responsável quando necessário.
- `consorcio_cobranca_grade_resumo`: reaproveita `consorcio_resumo_cotas`, com paginação interna para encontrar a cota exata mesmo após o limite antigo de 200 resultados.
- `consorcio_cobranca_detalhe`: parcelas cliente vencidas e último boleto não failed por parcela, mais últimos 50 contatos.

Não foi criado evento/enum novo no histórico da carta: os eventos existentes não representam contato de cobrança. Os contatos ficam apenas na tabela nova.

## Acessos

| Papel | Ler filas/histórico | Registrar contato | Atribuir responsável |
|---|---|---|---|
| admin | Sim | Sim | Sim |
| manager (gestor) | Sim | Sim | Sim |
| cobranca_consorcio | Sim | Sim | Não |
| Outros papéis isolados | Não | Não | Não |
| Visitante sem login | Não | Não | Não |

Papéis reaproveitados, sem conceder cargos novos a usuários. Equipe encontrada com cobranca_consorcio: **Antony Nicolas Gomes Rosa, Emily Caroline Dias, Ithaline Clara dos Santos e Rodrigo dos Santos Martinho**. Homônimos sem esse papel não entram na seleção.

Contatos: sem permissão de edição/exclusão para usuários autenticados, inclusive gestão, e sem políticas dessas operações; service_role preserva acesso administrativo. Atribuições: edição restrita por RLS a admin/manager, sem exclusão por usuários autenticados. Visitantes não têm acesso às tabelas/view nem às consultas de fila.

O acesso de cobranca_consorcio a Pagamentos considera todos os papéis da sessão, sem conceder permissão global de CRM nem alterar outras telas.

## Preservação dos dados

Impressões digitais das linhas completas, ordenadas por ID, **iguais antes e depois**:

| Tabela existente | Linhas preservadas | MD5 antes = depois |
|---|---:|---|
| consortium_cards | 2.111 | f8bf4ddd3dfb02ad9ecb0e1a0765df71 |
| consortium_installments | 485.220 | 655fa1350697afa7a91dfa66711a56aa |
| consorcio_boletos | 170 | 013b9b6a9dd88969fd0fb7af1292d26d |
| consortium_card_activity_log | 294.705 | 97171e58a732fd944e33255811fd0e67 |

**Nenhum dado existente foi alterado, excluído ou inserido nessas tabelas durante esta implementação.** Contatos e atribuições novos permanecem vazios. Nenhuma confirmação real de pagamento foi executada nos testes.

## Validação e limitações

- Testes locais passaram: atraso estrito/data São Paulo, exclusão empresa/cancelado, descontemplado, pagamentos, promessa, prioridade, papéis, padrão Meus/Todos, wa.me, preservação da grade e cálculos A receber.
- Compilação da prévia: OK.
- Conferência visual **isolada com dados simulados** em computador e celular: abas, página 2, expansão/boletos, mensagem editável, registro simulado de promessa refletido na fila e contato sem alteração de parcela em Cancelados; sem erros de execução. Nenhuma gravação simulada atingiu o banco real.
- **Fluxo autenticado com dados reais não verificado:** o Supabase externo deste projeto não disponibiliza sessão de teste ao agente. RLS/privilégios foram conferidos por consultas administrativas; não se afirma teste real de gravação/baixa/atribuição.
- Nenhum alerta de segurança novo restante; **671 apontamentos anteriores** permaneceram fora do escopo.
- **Não publicado.** A conferência final fica com o usuário e a decisão de publicação com Grimaldo.