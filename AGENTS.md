# Architecture rules
- Collection board stages are computed by consorcio_cobranca_etapa_calcular; board reads use a lean invoker model and 50 rows per column, manual writes use guarded private RPCs, contact triggers and board synchronization append only stage history without touching portfolio data or outbound integrations.
- Consortium read policies evaluate the unchanged user-level PII guard via a scalar initplan; partial unpaid/payment indexes keep collection reads selective without bypassing RLS or adding summary-maintenance triggers.
- Consórcio collection queues: RLS-preserving paginated reads, append-only contacts, separate manual assignments, collector names via guarded private helper; WhatsApp only opens wa.me after confirmation.
- Payment-page role exceptions are opt-in on ResourceGuard and do not change resource permissions elsewhere, because collection staff may hold multiple roles without a global CRM grant.
- The quota installment RPC joins only the latest non-failed boleto through an indexed lateral lookup; boleto PDF paths are nullable, so display/copy stays read-only and PDF-dependent sending rejects missing files before side effects.
- Consórcio schedule, Embracon valuation and commission logic live in supabase/functions/_shared with stable src facades, so browser and webhook use one generator without importing browser code into Edge Functions. Payments summaries use RLS-preserving invoker RPCs; the quota grid fetches only a numbered block and reuses usePayInstallment/ConfirmPaymentDateDialog.

- Incorporador daily commercial audit uses the three auditoria_* read models with São Paulo business-day rules; auditoria-diaria-email is reachable only by an admin or a single-use database-issued cron ticket, and Brevo sends are deduplicated per data_ref.

- Pós-Venda recurring manager availability lives in pos_venda_disponibilidade and uses São Paulo slot starts; booking validation only applies to configured managers in pos_venda_reunioes, preserving the separate closer agendas and unconfigured managers.

- Revenue summaries classify portfolio payments by period-wide deduplicated gross per existing sale identity before row attribution, so all grouping modes preserve attribution and share the same new-sale boundary.

- Commercial team dashboards share their filter bar and KPI-card renderer; BU-specific data and table columns stay in dedicated page/table adapters to preserve each BU's business rules.- BU Pós Venda is isolated by its single origin id (`POS_VENDA_ORIGIN_ID` in src/lib/posVenda.ts); its stage-deliverable lock is a crm_deals trigger with a WHEN clause on that origin, so other pipelines never run it.
- Pós Venda ingestion: hubla_transactions trigger → pos_venda_registrar_cliente covers all sale sources; failures go to pos_venda_entrada_falhas. Existing clients (lower(email) or 9-digit phone + first name) keep their card and only get a pos_venda_compras row.
- Manager distribution for Pós Venda lives only in pos_venda_distribuicao and is applied only inside pos_venda_registrar_cliente, so other BUs' lead distribution is never affected.
- Leaving the "Novos licenciados" stage requires a recent pos_venda_nota_contato activity, enforced by a crm_deals trigger scoped to the Pós Venda origin; client BU movements are logged to crm_cliente_timeline for the future timeline screen.
- Contact freshness for Pós-Venda is derived by kanban_resumo_lote and mirrored in kanban_filtrados; card/header share estadoContato and legacy summaries reuse the RPC, so missing evidence cannot fall back to a call timestamp. Other origins retain their existing semantics.

- Front-end telemetry only via src/lib/telemetry.ts → app_telemetry, fire-and-forget.
- Manual Academy track assignment uses the admin/RH-validated academia_atribuir_trilhas RPC; additional tracks reuse extension records and expose every assigned phase, preserving existing tasks and progress.
- Process materials library (processos/processo_etapas/processo_materiais) is display/edit-only: it never feeds automation_templates or any sending path; /pos-venda/fluxo injects it as window.__MATERIAIS__ and falls back to the HTML's embedded data.
- Flow document dialogs live outside the sandboxed iframe; accept material messages only from its contentWindow and queried material IDs, and keep dialog state independent of flow refetches.
- Script Piloto pilots are derived on read by script_piloto_reunioes (R1 completed, 2–3 unrefunded paid attendees), so they enter and leave automatically without a table or job; AI-generated drafts are never stored and only become official through script_publicar_versao.
- Weekly closer summary: only resumo-semanal-closers (Monday cron), deduped per week+BU in resumo_semanal_closers_envios.
- CRM timeline, notes, and call history share presentation-only recording and note renderers under timeline/; data fetching and mutations stay in their original hooks so legacy tabs keep their behavior.
- Deal drawer contact logging goes only through the registrar_contato RPC (src/components/crm/drawer/); next-action reminders come from the DB cron, so the front end never inserts into alertas for them.
- CRM Overview classifies stage moves via src/lib/crmStageClassification.ts (metadata.to_stage_id > UUID to_stage > name resolved in crm_stages), because trigger rows store stage names.
- Consórcio HARVEY v2: harvey_private payload/hash/state RPCs; manual admin and ticket-only batch share _shared/harveyCota.ts; unchanged payloads skipped, deleted quotas get one final cancellation; asset category comes from cards.objetivo (categoria is the sales channel) and bids only from salvo rows. Billing/assignment untouched.
- Agenda grids/lists read briefing only via the batched useBriefingsResumo (one query per screen); full BriefingLeadCard/ResumoAnamneseCard mount only inside meeting details via MeetingBriefingSection, to avoid per-card fetches.
- Daily presence/capacity is derived on read by capacidade_dia/equipe_agora from page_access_log plus leader corrections (presenca_correcoes); person exceptions live only in presenca_config_pessoas, so closer/sdr records are never edited for capacity rules. FinanceHub reads them only via the external-query whitelist.

- Pós-Venda journey: jornada_calcular serves deal card and public consultar-jornada (phase from jornada_mapa_estagios + deal_activities); CPF logic isolated to Pós-Venda origin; legacy jornada_eventos kept unused.
- Hiring/termination governance reuses employees/departamentos/cargos_catalogo; hierarchy is resolved only by gov_* SQL functions (cargo reporta_a → current occupant via employee_cargo_historico, fallback employees.gestor_id) so all phases share one source of truth. Approval-rule (alçada) writes are restricted to admin/rh.
- Hiring requisitions freeze at submission through a database trigger and store prospective actors from gov hierarchy/alçadas; approval decisions remain unavailable until the shared signing engine exists, preventing unsigned approval bypasses. Privileged request-option helpers live in gov_private behind invoker API wrappers.
- Employee dossiers use gov_dossie_registros with database-enforced 24-hour immutability and linked addenda; acknowledgments are separate immutable records, attachments use a private record-scoped bucket, and legacy notes/PDIs/flags remain read-only in this view without altering their existing flows.
- Org-structure screen (/rh/estrutura) reads only via gov_estrutura_em (safe subset, salary bands RH-only) and builds hierarchy client-side in src/lib/estruturaOrg.ts; edits go only through gov_* wrapper RPCs backed by gov_private, with cycle-guard and audit_logs triggers on departamentos/cargos_catalogo/employee_cargo_historico.
- Termination requests write only through gov_private-backed RPCs, enforce employee self-exclusion even for RH, freeze on submission and preserve employees unchanged; suggested-signatory removals require separate RH validation and the RH role cannot be removed. Decisions await the shared signing engine.
- Pós-Venda cross-BU scheduling goes only through pos_venda_encaminhar_bu (public invoker wrapper over pv_private), which finds or creates the destination-BU card and logs tag/timeline/activity; scheduling then reuses that BU's QuickScheduleModal inside a BUProvider, so other BUs' agendas and rules stay untouched.

- A receber management tabs (Agenda, Pendências, Inadimplência, Resultados, side panel) derive all values from src/lib/arCobrancaCalc.ts over useArCarteira, so pendências and histórico share one source and existing listagem/esteira logic stays untouched.
- A receber never deletes remaining installments automatically and batch settlement only posts the unpaid remainder, so recurring plans and received totals are never lost or doubled; judicial titles appear only in the Cobrança Jurídica tab (useArTitulos excluir_judicial).
- Presence/idle telemetry flows only through src/lib/presenca.ts → telemetry-proxy edge function (email taken from JWT), which writes app_telemetry and forwards best-effort to Centro de Controle; admin views read only via telemetria_presenca/telemetria_atividade_dia RPCs so non-admins never read others' heartbeats.
- Pós-Venda relationship manager = Pós-Venda card owner present in pos_venda_gerente_contato (phone source); consultar-jornada returns it and harvey-gerente-sync (triggered on owner change) posts it to a dedicated HARVEY webhook, logged in pos_venda_harvey_gerente_envios, so the Relatório da Cota webhook stays untouched.
- Pós-Venda meeting ownership stays in pos_venda_reuniao_define_dono: non-cancelled creation or manager change assigns the selected manager regardless of previous owner, so Jornada and HARVEY share the meeting's relationship manager.
- Documentos internos e avisos gerais: aceites/ciências ficam em tabelas próprias imutáveis (documentos_internos_aceites, avisos_gerais_ciencias); overlays globais montados só no MainLayout, para que o log de assinatura nunca seja editável pelo cliente.
- Phase 5 signing (gov_assinatura_versoes/etapas) is started by triggers on submission and decided only through the gov-assinar edge function (password re-auth or Google account + explicit confirmation) calling the service-only gov_assinatura_decidir_servico; steps are sequential, one per person, and resubmission creates a new hashed version, so no client can approve directly.
- Pós-Venda Backlog stage (b05a0001-...-000000000004) holds the 08/10 migrated portfolio; ingestion never targets it and it maps to the Novos licenciados phase.
- Pós-Venda lost clients go to its 'Perdido' stage via MarkAsLostModal; DealKanbanBoard hides lost-status columns for that origin unless the Perdidos status filter is on, so other BUs' boards are unchanged.
- Pós-Venda third-party cards come only from harvey-vinculo-terceiro via pv_private.registrar_vinculo_terceiro; revocation never deletes cards.
- HARVEY: ingest only harvey-credito-sync (HMAC)→hc_private; unmatched→harvey_sync_pendencias; seal=hc_private.cliente_selo; cadastro evaluated on read.
- PV manager history: gerente_historico via error-swallowing PV trigger; backfill only real dates. Visão 360 phases via hc_private.cliente_gerente_onboarding (f7=1st OS, f8=1st aport); public jornada untouched.
- Card owner options: useBuOwnerOptions→crm_owner_opcoes (BU via bu_origin_mapping); out-of-BU changes only logged, never blocked, to spare webhooks.
- Bulk/import/roleta owner pickers: useBuOwnerOptions(Multi), per-card pipelines, union across BUs.
- Visão 360 reads: c360_pode_ler (active user or unchanged _c360_pode_ver); edits via c360_permissoes + guarded RPCs.
- Cliente 360 carteira lista só compras; negócios do CRM só em Oportunidades.
- Crédito painel/alertas: pode_ler_credito RPCs; selo distribution = daily credito_selo_snapshot (live calc ~40 s).
- Sala de crise: writes via sc_private RPCs, immutable history, public form only via sala-crise-publico. War Room: display-only, never selo/index.
- Presence banner exemptions: presenca_aviso_isentos, visual only; failed lookup never hides it.
- A receber: duplicates never deleted, only ar_marcar/desfazer_duplicado (reversible, audited); Esteira reads via useArEsteira, not the 500-row useArTitulos.
- Font scale: tema-mcf.css only, not index.css.
- Loteria: per-group math in src/lib/consultaLoteriaCalculo.ts (merge is display-only); immutable per-quota snapshot; month's latest consultation publishes as `posicionamento`.
