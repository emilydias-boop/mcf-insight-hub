# Painel do CEO — pedido atual (Thobson)
- [x] Confirmar aceite no main e ler decisões 1–11.
- [x] Leituras agregadas/detalhe por BU e tabela de pesos/foto diária aditiva.
- [x] Abas com filtros, operação, drill down, SLA e Ranking.
- [x] Leitura anual de contratos sem R1 otimizada (mesma população); atribuição e meses do Ranking conferidos.
- [x] Testes ROLLBACK, Resumo/Visão Diária e tempos anuais conferidos; >2s em Incorporador/Consórcio/Ranking: proposta de resumo diário no relatório.
- [x] Navegador isolado desktop/mobile, build/typecheck e 40 testes locais OK; relatório docs/qa/ceo-painel-2026-12-08.md registra limites de sessão real e HARVEY. Não publicado.

# Roadmap
- [x] Thobson — Cliente 360 - Consulta: busca agrupada por cliente (consulta nova, a antiga intacta para a Sala de crise), selo "N cadastros", principal = Pós-Venda ou vigente mais antigo. Banco isolado, leitura real desfeita e tela simulada (desktop/celular) passaram; sem publicar. Nenhum contato alterado.
- [ ] Thobson — decidir a proposta de mesclagem segura e de prevenção de novos cadastros repetidos (2.694 clientes, 3.615 excedentes).
- [x] Thobson — Sala de crise: barra de etapas com próximo a agir, "Finalizar atendimento" com lista do que falta e confirmação com resumo, indicadores gravados por caso (tabela nova + carga de 7 casos: delegação 6 dentro/1 fora, solução 5 dentro/2 fora), card de encerramento com selos, moderação encerra/reabre pelo resumo, aba Indicadores com filtros, ranking e lista de casos. Banco isolado, teste real desfeito e telas simuladas (desktop/celular) passaram; sessão real indisponível; sem publicar. Único encerramento automático: reembolso pago.
- [x] Thobson — HARVEY: categoria do bem (objetivo da cota, herança por grupo unânime) e histórico de lances registrados em `cota`; carteira 1.508 imóvel/54 automóvel/3 sem categoria (2 pesado, 1 em grupo misto). Teste em banco isolado e leitura real da cota 862 conferidos; sem publicar nem sincronizar.
- [x] Thobson — posicionamento da loteria por cota: tabela de resultado por consulta, gravação ao calcular, campo `posicionamento` no Relatório da Cota/HARVEY v2 e na prévia. Testes em banco isolado, teste real desfeito e telas com dados simulados passaram; sessão real indisponível; sem publicar. Amanhã 06:11 a carteira inteira é reenviada uma vez (campo novo).
- [x] Thobson — RH: contratos PJ (45 documentos, conferência, importação de PDFs), admissão pelo contrato, 7 modelos de PDI e 1:1 mensal com card no Dossiê, cobrança e painel. Testes em banco isolado e telas com dados simulados passaram; sessão real indisponível. 10 vinculados/5 a confirmar/14 pendentes; 1 admissão preenchida; 4 PDIs; dezembro/2026 aberto para 41 ativos, sem avisos.
- [ ] Thobson — enviar o .zip dos contratos em RH › Contratos PJ; vincular os 14 pendentes e confirmar os 5 por primeiro+último nome; definir gestor direto de 23 ativos sem gestor.
- [x] Thobson — consultas originais restauradas sem pipeline nas quatro telas, inclusive duplicação (Git confirmou seleção antes do destino); testes isolados de consultas/alternância e regras BU aprovados, sem alterar BU/gatilhos/webhooks ou publicar.
- [x] Thobson — textos completos nos seletores de responsável; navegador isolado 320/375/1280 e testes PostgreSQL aprovados. Exceções: nem todas as telas têm fallback sem pipeline; histórico registra service_role sem bloquear. Sem sessão real, dados alterados ou publicação; relatório docs/qa/responsavel-bu-2026-12-06.md.
- [x] Thobson — Visão 360 autenticada: causa real era o domínio principal usando bundle anterior com selo por pontuação; banco testado como Thobson/authenticated retornou Daniel A/265 dias/consórcio. Interface de trabalho mostra Selo A, fatores reais e erro explícito sem fallback; UI simulada e build OK. Domínio principal não publicado, como solicitado.
- [x] Thobson — vitalícios: cadastro ativo e piso A, A+ com investimento e adimplência, dica “Membro vitalício”; testes isolados OK; 134 vitalícios (52 A+/82 A), sem publicar.
- [x] Thobson — A006: classificação, RPC com quatro papéis, tela Financeiro com filtros/CSV/prioridade e encaminhamento para pipeline 06 - Renovação, oportunidade na Visão 360. 209 expirados/5 inativos/77 vencendo em 90 dias; 2 inconsistências, 40 renovaram e expiraram, 249 nunca compraram; 289 oportunidades e 53 com OS em andamento. Testes isolados e UI simulada OK; nenhuma oportunidade real criada e nada publicado.
- [x] Thobson — cadastro HARVEY: grants service_role, 1.833 avisos reprocessados sem apagar dados (1.710 ok/123 pendências), teste HMAC real 200/ok; 1.833 cadastros, 1.710 vinculados, selos e três exemplos conferidos; Daniel 265 dias; sem publicar.
- [x] Thobson — dica do selo: compras cronológicas completas/resumo de cinco; testes SQL isolados e UI simulada desktop/mobile passaram, dados reais dos três clientes consultados; classificação preservada, sessão real indisponível; sem publicar.
- [x] Grimaldo — registro posterior de negociação: autorização por parcela, unicidade serializada e etiqueta após 10 minutos; seis testes passaram, build automático OK e UI simulada desktop/mobile conferida. Todos os caminhos de baixa preenchem autoria; SELECT confirmou 0 registros/duplicatas e somente gatilho de validação. Sessão real indisponível (Supabase externo); sem alterar dados/publicar.
- [x] Grimaldo — atraso real separado de baixa em dia; data vazia obrigatória para cliente vencida. Seis testes passaram e build automático OK; UI isolada desktop/mobile conferida, sessão real indisponível. SELECT dezembro: 5/R$3.094,70 atraso + 513/R$527.296,41 em dia = 518/R$530.391,11. Apenas funções de leitura/front/testes, sem dados alterados/publicação.
- [x] Grimaldo — negociação append-only após baixa existente, indicadores e cotas recuperadas; testes locais/SQL e navegador isolado passaram, tabela nova vazia, build OK; sessão real indisponível, alterações concorrentes impedem afirmar hash global idêntico; sem publicar.
- [x] Grimaldo — desempenho cobrança: EXPLAIN real authenticated/admin; quadro 6,54→0,206 s, filtro 6,54→0,194 s, fila 8,22→1,084 s, Cancelados 7,56→1,154 s, placares 0,003/0,193 s; 3 rodadas máximas <2 s. Guard de leitura equivalente em InitPlan, 3 índices, laterais cancelamento condicionais; view/hash dados/matriz etapas-responsáveis idênticos, 1.331/2.905/R$3.328.983,50. Testes de regressão e permissões passaram; sem tabelas-resumo/dados/triggers/envios/publicação. Relatório docs/qa/consorcio-cobranca-desempenho-2026-11-29.md.
- [x] Grimaldo — quadro em Inadimplentes: 7 etapas, histórico imutável, filtros/50 por coluna, menu/arraste, detalhes reutilizados e placar; 1.111 novo/220 escalado/demais 0. Três migrations, trigger só histórico de contato, hashes iguais em cartas/parcelas/contatos/responsáveis/boletos; testes PostgreSQL isolado e navegador desktop/mobile passaram, build OK; sessão real/tempo de RPC indisponíveis. Sem CRM/envios/publicação; relatório docs/qa/consorcio-cobranca-quadro-2026-11-29.md.
- [x] Grimaldo — Cancelados corrigidos: 811 parcelas/R$ 873.340,04 (cliente 724/R$ 783.004,62; MCF 87/R$ 90.335,42), corte local no cancelamento ou antes de hoje nas 12 sem data; divisão e tooltip na tela. Inadimplentes intactos: 1.331/2.905/R$ 3.328.983,50; 2.111 cartas/485.220 parcelas/170 boletos/294.705 logs preservados, contatos/responsáveis vazios. Testes, typecheck/build e UI isolada desktop/mobile passaram; sessão real indisponível; sem dados alterados/publicação.
- [x] Grimaldo — abas Inadimplentes/Cancelados: 50 cotas/página, contatos imutáveis, responsáveis manuais, placar, grade/boletos reaproveitados, WhatsApp editável só wa.me; status cancelado, 1.331 inadimplentes/384 canceladas. Hashes idênticos para 2.111 cartas/485.220 parcelas/170 boletos/294.705 logs; novas tabelas vazias. Testes e UI isolada desktop/mobile passaram, sem sessão real disponível; sem envios/publicação. Relatório em docs/qa/consorcio-cobranca-2026-11-28.md.
- [x] Grimaldo — boletos Newcon na grade Por cota: migration de estrutura/RPC, PDF opcional e ações de cópia/PDF; 34 inseridos, 0 pulados/parciais, 34 logs boleto_uploaded. Hashes iguais para 485.220 parcelas/2.111 cartas/136 boletos antigos; 36 linhas digitáveis duplicadas preexistentes impedem índice único (não corrigidas). Testes locais/Deno/build e UI isolada desktop/mobile passaram; sessão real indisponível e RPC direto negado na conexão comum, SELECT equivalente conferido; sem envios/publicação.
- [x] Grimaldo — etapa 2 de dados: backup 435 = reclassificadas 435 (20 pagas, 46 cotas); 556 inserções conferidas em três cotas, depois lotes de 28.391 e 28.237. Total 57.184 inserções em 270 cotas, 485.220 parcelas finais; 0 puladas/duplicatas/restantes. Todas as inserções conferidas contra o cálculo compartilhado com fallback crédito/prazo; impressão digital confirma 428.036 parcelas anteriores e 2.111 cartas preservadas. Um histórico por cota, sem envios/publicação.
- [x] Grimaldo — Pagamentos Consórcio: três migrations somente de estrutura/funções, cronograma integral compartilhado e confirmação manual, aba Por cota 50/blocos 12, situação no banco; 0 duplicatas, 2.111 cartas/428.036 parcelas e campos novos vazios. Testes em memória e UI isolada passaram; sessão real indisponível, baixa real e webhook não invocados; sem publicar.
- [x] Auditoria comercial diária Incorporador: funções SQL, feriados/destinatários/envios, edge de e-mail, cron 07h SP, dry_run e teste somente para Thobson (Brevo aceito).
- [x] Grimaldo: criadas somente app_pascoa/app_dias_uteis/painel_app_metas com SQL do anexo (arquivo gerado omite apenas quebra de linha final); privilégios painel anon=false/authenticated=true; sem publicar.
- [ ] Grimaldo Painel: testes READ ONLY com perfil e JSON mês/semana/hoje bloqueados por 42501 ao SET LOCAL ROLE authenticated; consulta dias úteis também negada. Requer conexão autorizada a assumir authenticated; não contornar nem alterar permissões.
- [x] Pós-venda: novo agendamento/troca de gerente atribui o cartão ao gerente escolhido, independentemente do dono anterior; Thobson/Rebeca confirmado HARVEY 200; Vinicius/William correto no Gestão, reenvio HARVEY bloqueado por CPF duplicado (409). Quatro verificações SQL passaram; compilação OK.
- [ ] Vinicius: HARVEY precisa resolver CPF duplicado (409) antes de aceitar o gerente William; não alterar CPF ou escolher cadastro duplicado por suposição.
- [x] Governança RH — Fase 1: hierarquia (setor pai/responsável, cargo reporta a/faixa), histórico de cargos (34 carregados), funções de hierarquia, regras de alçada e aba Governança
- [x] Governança RH — Fase 2: ficha/lista/filtros, validação no servidor, atores previstos e vínculo de admissão; 10 regras locais e navegador com dados simulados passaram, compilação automática OK. Login real indisponível (Supabase externo); assinaturas reservadas à Fase 5; site não publicado.
- [x] Governança RH — Fase 3: dossiê no perfil e Meu RH, registros/ciência/adendos, imutabilidade de 24h no servidor, confidenciais e anexos privados, resumo 3/6/12 meses, legado sem alterações. 7 regras locais e fluxo simulado desktop/mobile passaram; login real e upload real não verificáveis (Supabase externo); sem publicar o site. 626 alertas de segurança preexistentes fora do escopo.
- [x] Governança RH — Fase 4: solicitações sigilosas, evidências/feedback construtivo confirmado, signatários/substitutos e remoções validadas por RH; envio congela sem alterar employees. 25 regras locais passaram; fluxo simulado desktop/mobile conferido, compilação OK e permissões diretas revogadas/verificadas. Login/fluxo real indisponível (Supabase externo); sem publicar. Fases 5–6 aguardam revisão desta entrega.
- [ ] Governança RH — Fase 5: assinatura digital interna; decisão confirmada: quem entra somente por Google usa aval vinculado ao login Google e consentimento explícito por documento, sem senha do sistema. Validar identidade/conta e autorização no servidor, vinculando o aval à versão/hash e à trilha de assinatura; login sozinho não assina documentos. Implementação aguarda início da fase.
- [ ] Governança RH — Fase 6: auditoria e indicadores
- [x] Contato Pós-Venda — nota específica + mudança de estágio exigidas na leitura e etiqueta; 6 verificações locais e 4 casos SQL passaram, build OK; consulta real negada por permissão e tela autenticada indisponível (Supabase externo); sem publicar o site.
- [x] Automação — automation-processor publicado; diff entregue e regressões simuladas passaram sem envios reais; build OK, typecheck separado não disponível.
- [x] Jornada Pós-Venda — CPF automático e backfill de 1.182, fases f3–f8/mapa e ficha somente leitura; consulta pública Nívia 200/f4 e inexistente 404; relatório completo entregue; site não publicado, telas com login real não verificadas (Supabase externo).

- [x] Disponibilidade individual Pós-Venda: seis horários da Rebeca de segunda a sexta confirmados no banco; horários livres no agendamento e visão individual; testes e compilação OK; sem publicação e sem teste com login real (Supabase externo).

- [x] Faturamento Closer/SDR/Canal — carteira separada, ex-SDRs agrupados e P2/Outside conciliados; testes dos três modos e compilação automática OK; navegador com dados simulados confirmou carteira e detalhe. Verificação autenticada indisponível (Supabase externo); sem banco/publicação.

- [x] Abrir documentos da biblioteca em popup no fluxo Pós-venda; 21 testes e compilação automática OK; navegador com dados simulados confirmou popup, recarga e Ir para a tela em computador/celular, sem banco/publicação.

- [x] Academia MCF — aba Atribuir trilhas no Admin RH, trilhas adicionais por nome e todas as fases; 4 testes passaram, compilação OK; atribuição com login real não verificada (Supabase externo sem sessão disponível)

- [x] Inventário do fluxo de qualificação pré-R1 (entregue no plano)
- [x] Criar `src/components/crm/qualification/CreditoQualificationQuestions.ts` (novo, textos exatos)
- [x] Criar `src/components/crm/qualification/CreditoQualificationQuestionnaire.tsx` (novo, mesmo visual do QualificationQuestionnaire)
- [x] Validar: typecheck + build OK; nenhum arquivo existente alterado
- [ ] (próxima mensagem) Integração da qualificação de Crédito no fluxo
- [ ] Venda Consórcio: recompra — regra nova simulada (14 casos mudam, não 1); aguardando decisão do dono antes de aplicar
- [x] BU Pós Venda — Fase 1: BU, menu, pipeline "Relacionamento - Pós venda" (3 etapas), perfil Gerente de Relacionamento, entregáveis obrigatórios, tag HARVEY, discador
- [x] BU Pós Venda — Fase 2: entrada automática pelas vendas pagas A001/A003/A004/A009
- [x] BU Pós Venda — Fase 3: janela Crédito/Consórcio em Viabilidade Concluída
- [x] BU Pós Venda — recebimento próprio da anamnese (pos-venda-anamnese); falta habilitar envio no HARVEY
- [ ] BU Pós Venda — Agenda de Viabilidade 1/2 + gravações (PARADO: ~20 telas listam responsáveis de todas as BUs; aguarda decisão do dono)
- [x] Textos venda direta A003 / A001 (VincularVendaDiretaDialog, AgendaMeetingDrawer, useVendaDiretaR1)
- [x] Relatório de operações 14/10 — retorno jsonb_pretty completo colado (só leitura)
- [x] Agenda R2 — aba Pendentes via RPC r2_pendentes_agendar(): seções Recentes/Antigos, badge só com recentes (só front, sem publicar)

- [x] Relatório diário por BU de 15/10 (só leitura) — Grimaldo
- [x] Relatório de operações 15/10 — retorno jsonb_pretty completo colado (só leitura)
- [ ] Passar o card do Kawer (Pós Venda) da Karen para o William — aguardando nova aprovação

- [x] Leitura relatorio_diario_bu de 16/10, 17/10 e 18/10 (somente leitura)

- [x] Relatório diário por BU de 19/10 (somente leitura)

- [x] Painel do Negócio — etapa 2A: itens 1–10 implementados, players/notas compartilhados; 46 assertions passaram e navegador com dados simulados conferiu filtros, gravação sob demanda, qualificação e resumo IA em desktop/mobile. Compilação automática OK; fluxo autenticado real indisponível (Supabase externo); sem remover abas, banco ou publicação.
- [x] Visão geral CRM: perdas/ganhos por id da etapa; timelines escondem cópia UUID de movimento automático (só visual)
- [x] Pós-venda: agendar reunião em outra BU (Consórcio, War Room, Crédito); typecheck OK, fluxo com login real não testado
- [x] CriativosTable: Subtotal sem anúncio e custo médio no TOTAL BU
- [x] weekly-manager-report: pular R2 cancelada/reagendada no casamento; erro e nota do visao_diaria_bus (Matheus)
- [x] PDF I.T. Jornada do Cliente Licenciado (Thobson) — aguardando aprovação do plano

- [x] Automações: templates WhatsApp via Meta (6 arquivos, sem Twilio)
- [ ] Secrets: aguardando Thobson dizer quais chaves

- [x] Remover aviso de transparência da telemetria (AvisoTelemetria) do front
- [x] Grimaldo: resumo_app criada
- [x] Thobson: carga inicial HARVEY — teste real HTTP 200; 1.439 clientes processados, 1.429 enviados com HTTP 200 e fila zerada.
- [ ] HARVEY: corrigir 9 usuários não encontrados (404) e 1 CPF duplicado (409) no serviço externo antes de reenviar; página externa da trilha ainda precisa exibir gerente.
- [x] Thobson — Contas a Receber (Leo LADS): marcação reversível de duplicado (ar_marcar/desfazer_duplicado), seção "Títulos repetidos" na Duplicidade, trava de cobrança 2+ em ar_create_from_hubla e esteira sem limite de 500. 904826 marcado como duplicado de 127226; outros 4 clientes e excedentes só listados. Testes em banco isolado e rollback real OK, 43 arquivos de teste e typecheck OK; sem sessão logada, sem publicar.
- [x] Matheus — automation-processor: dono por conditions.dono via resolve_deal_owner_automacao e texto por conditions.wa_texto; só 3 linhas alteradas, deploy concluído, sem execução real da fila.
- [x] Thobson — Jackson incluído manualmente em Novos licenciados do Pós-Venda, contato reutilizado, histórico registrado, sem compra ou reunião lançada; Karen já tem acesso de agendamento. Card 052f49d8-1854-4cd6-8c79-f4fe01983391 confirmado por consulta; tela logada não verificada.
- [x] Thobson — hc_private.reprocessar corrigida em duas linhas, assinatura/permissões mantidas; três testes reais com ROLLBACK passaram (individual vincula, individual pendente, todas 197→132 abertas/65 resolvidas); estado real permanece 197 abertas. Checagem automática de tipos/build OK e 43 arquivos de teste passaram; testes SQL guardados, sem publicar.

- [x] Thobson — etapa 1 visual MCF: tema isolado/layout/base; montagem 375/768/1440, público e claro conferidos, 43 testes e build OK. Sem sessão logada; sem publicar. QA: docs/qa/mcf-tema-etapa1.md.
- [x] Thobson — etapa 5 (final) visual MCF: tema claro com a mesma identidade e mesma escala de letra, Cliente 360/Crédito 360 seguindo o tema, c360.css herdando do tema global, Meu RH/Painel Comercial do Crédito/Script de Vendas conferidos. 117 telas × 5 larguras × 2 temas sem rolagem lateral nem texto <12px no celular; públicas/TV idênticas; 43 testes e build OK. Sem sessão logada; sem publicar. QA: docs/qa/mcf-tema-etapa5.md.

# Revisita de Clientes — pedido atual
- [x] Estrutura aditiva, RPCs seguras, distribuição por cliente e vínculo de nova OS.
- [x] Tela, detalhe, indicadores, equipe/duplas/complemento e navegação.
- [x] Testes PostgreSQL isolados com ROLLBACK, tipos e produção OK; 7 verificações no navegador com dados simulados. Nenhuma revisita real enviada; sessão real indisponível, sem publicar.

# HARVEY — cartas de Consórcio automáticas
- [x] Conferir Noruylk, carteira e envio atual; ensaiar e aplicar controle aditivo/permissões.
- [x] Conteúdo v2, rotina em blocos, botão/painel admin; testes PGlite/helper/totais/legado e compilação passaram. Painel conferido no navegador com dados simulados; sessão real indisponível.
- [x] Piloto real do Noruylk: 3 enviadas, HTTP 200, 0 erros, 0 sem documento. Thobson confirmou a exibição no HARVEY e autorizou a carteira completa.
- [x] Carga completa 5f4c5737 concluída: 1.581 envios HTTP 200, 0 erros, 46 sem documento, 3 canceladas; 3 sem mudança. Cota criada durante a carga enviada no complemento b91da758: 1/HTTP 200. Consulta final: carteira 1.581, 0 nunca enviadas, 0 erros, 45 ativas sem documento. Rotina diária 06:11 Brasília ativa; sem publicar o site.
