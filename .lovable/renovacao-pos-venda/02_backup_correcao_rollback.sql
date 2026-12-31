-- APLICADO em 31/12/2026, com o ok do Thobson; backup e correção executados (lote renovacao_20261231). Para desfazer: select public.pos_venda_renovacao_rollback();
-- Ordem de uso depois de aplicado:
--   select public.pos_venda_renovacao_backup();     -- grava plano + estado anterior
--   select public.pos_venda_renovacao_corrigir();   -- executa exatamente o plano gravado
--   select public.pos_venda_renovacao_rollback();   -- desfaz (se necessário)
create table public.backup_renovacao_pos_venda_20261231 (
  id bigserial primary key, lote text not null, tabela text not null, registro_id text not null, papel text, dados jsonb not null,
  criado_em timestamptz not null default now());
create index backup_renovacao_pv_lote_idx on public.backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id);
grant select on public.backup_renovacao_pos_venda_20261231 to authenticated;
grant all on public.backup_renovacao_pos_venda_20261231 to service_role;
alter table public.backup_renovacao_pos_venda_20261231 enable row level security;
create policy "Somente admin le backup renovacao" on public.backup_renovacao_pos_venda_20261231 for select to authenticated using (has_role(auth.uid(),'admin'::app_role));

create or replace function public.pos_venda_renovacao_plano()
returns table(deal_id uuid, tl_id uuid, nome text, cpf text, etapa_atual uuid, dono_atual uuid, outro_id uuid, nomes_divergentes boolean, principal_id uuid, secundario_id uuid, nova_etapa uuid, novo_dono uuid, acao text)
language sql stable security definer set search_path to 'public' as $f$
  with k as (select 'b05a0000-0000-4000-8000-000000000002'::uuid pv, 'b05a0001-0000-4000-8000-000000000000'::uuid novos, 'b05a0001-0000-4000-8000-000000000006'::uuid renov,
                    array['b05a0001-0000-4000-8000-000000000001','b05a0001-0000-4000-8000-000000000002','b05a0001-0000-4000-8000-000000000003']::uuid[] andamento,
                    array['b05a0001-0000-4000-8000-000000000000','b05a0001-0000-4000-8000-000000000004','b05a0001-0000-4000-8000-000000000005']::uuid[] parados),
  ent as (select distinct on (t.deal_id) t.id tl_id, t.deal_id, t.metadata->>'gerente' ger_ini
          from crm_cliente_timeline t, k where t.evento = 'entrada_venda' and t.origin_para = k.pv
            and t.created_at >= now() - interval '90 days' and t.metadata->>'produto_codigo' = 'A006'
          order by t.deal_id, t.created_at),
  g as (select e.tl_id, e.ger_ini, d.id, d.name, d.stage_id, d.owner_profile_id, d.contact_id,
               lower(btrim(c.email)) email, right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) suf, lower(split_part(btrim(c.name),' ',1)) pn,
               nullif(regexp_replace(coalesce(d.cpf,''),'\D','','g'),'') cpfd,
               (exists (select 1 from deal_activities a where a.deal_id = d.id::text and a.activity_type = 'pos_venda_nota_contato')
                 or exists (select 1 from pos_venda_reunioes r where r.deal_id = d.id)) trab
        from ent e join crm_deals d on d.id = e.deal_id join crm_contacts c on c.id = d.contact_id, k
        where d.origin_id = k.pv and coalesce(d.is_archived,false) = false and d.merged_into_deal_id is null),
  x as (select g.*, o.id o_id, o.stage_id o_stage, o.owner_profile_id o_owner,
               o.id is not null and translate(lower(split_part(btrim(g.name),' ',1)),'áàâãéêíóôõúç','aaaaeeiooouc')
                 <> translate(lower(split_part(btrim(o.name),' ',1)),'áàâãéêíóôõúç','aaaaeeiooouc') diverge
        from g left join lateral (
          select o.id, o.stage_id, o.owner_profile_id, o.name from crm_deals o join crm_contacts oc on oc.id = o.contact_id, k
           where o.origin_id = k.pv and o.id <> g.id and coalesce(o.is_archived,false) = false and o.merged_into_deal_id is null
             and (o.contact_id = g.contact_id or (g.email is not null and lower(btrim(oc.email)) = g.email)
               or (g.cpfd is not null and length(g.cpfd) = 11 and regexp_replace(coalesce(o.cpf,''),'\D','','g') = g.cpfd)
               or (length(g.suf) = 9 and g.pn <> '' and right(regexp_replace(coalesce(oc.phone,''),'\D','','g'),9) = g.suf and lower(split_part(btrim(oc.name),' ',1)) = g.pn))
           order by o.created_at limit 1) o on true),
  y as (select x.*, (x.o_id is not null and not x.diverge) unir,
               case when x.o_id is null or x.diverge then x.id
                    when x.stage_id = any(k.andamento) and not (x.o_stage = any(k.andamento)) then x.id else x.o_id end principal
        from x, k)
  select y.id, y.tl_id, y.name, y.cpfd, y.stage_id, y.owner_profile_id, y.o_id, y.diverge,
         y.principal, case when y.unir then case when y.principal = y.id then y.o_id else y.id end end,
         case when y.unir then case when (case when y.principal = y.id then y.stage_id else y.o_stage end) = any(k.parados) then k.renov
                                    else case when y.principal = y.id then y.stage_id else y.o_stage end end
              when y.stage_id = k.novos then k.renov else y.stage_id end,
         case when y.unir then coalesce(case when y.principal = y.id and y.trab then y.owner_profile_id end, y.o_owner, y.owner_profile_id)
              when y.stage_id <> k.novos or y.trab or y.owner_profile_id::text is distinct from y.ger_ini then y.owner_profile_id
              else coalesce(pos_venda_gerente_atual(y.contact_id, y.email, y.suf, y.pn, y.cpfd, y.id), y.owner_profile_id) end, -- sem gerente atual: mantém o dono (decisão do Thobson, 31/12/2026)
         case when y.unir then 'unir' when y.stage_id = k.novos then 'mover' else 'so_etiqueta' end
  from y, k
$f$;

create or replace function public.pos_venda_renovacao_backup(p_lote text default 'renovacao_20261231')
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare ids uuid[]; n jsonb;
begin
  if exists (select 1 from backup_renovacao_pos_venda_20261231 where lote = p_lote) then
    raise exception 'Já existe cópia de segurança para o lote %', p_lote; end if;
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, papel, dados)
    select p_lote, 'plano', p.deal_id::text, p.acao, to_jsonb(p) from pos_venda_renovacao_plano() p;
  select array_agg(distinct z) into ids from (
    select unnest(array[(dados->>'deal_id')::uuid, (dados->>'principal_id')::uuid, (dados->>'secundario_id')::uuid, (dados->>'outro_id')::uuid]) z
    from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'plano') q where z is not null;
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'crm_deals', d.id::text, to_jsonb(d) from crm_deals d where d.id = any(ids);
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'crm_contacts', c.id::text, to_jsonb(c) from crm_contacts c where c.id in (select contact_id from crm_deals where id = any(ids));
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'crm_cliente_timeline', t.id::text, to_jsonb(t) from crm_cliente_timeline t where t.deal_id = any(ids);
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'deal_activities', a.id::text, to_jsonb(a) from deal_activities a where a.deal_id in (select i::text from unnest(ids) i);
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'pos_venda_reunioes', r.id::text, to_jsonb(r) from pos_venda_reunioes r where r.deal_id = any(ids);
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'gerente_historico', h.id::text, to_jsonb(h) from gerente_historico h where h.deal_id = any(ids);
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) select p_lote, 'pos_venda_distribuicao', x.profile_id::text, to_jsonb(x) from pos_venda_distribuicao x;
  select jsonb_object_agg(tabela, c) into n from (select tabela, count(*) c from backup_renovacao_pos_venda_20261231 where lote = p_lote group by 1) q;
  return n;
end $f$;

create or replace function public.pos_venda_renovacao_corrigir(p_lote text default 'renovacao_20261231')
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare p record; v_alvo uuid; v_dono uuid; v_n int := 0; v_unidos int := 0; v_movidos int := 0; v_sem_dono int := 0; v_troca int := 0;
  v_renov constant uuid := 'b05a0001-0000-4000-8000-000000000006';
begin
  if not exists (select 1 from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'plano') then
    raise exception 'Faça a cópia de segurança antes (lote %)', p_lote; end if;
  if exists (select 1 from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'controle') then
    raise exception 'A correção do lote % já foi executada', p_lote; end if;
  insert into backup_renovacao_pos_venda_20261231 (lote, tabela, registro_id, dados) values (p_lote, 'controle', 'execucao', jsonb_build_object('executado_em', now()));
  for p in select (dados->>'deal_id')::uuid deal_id, (dados->>'tl_id')::uuid tl_id, (dados->>'principal_id')::uuid principal_id,
                  (dados->>'secundario_id')::uuid secundario_id, (dados->>'nova_etapa')::uuid nova_etapa, (dados->>'novo_dono')::uuid novo_dono, papel acao
           from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'plano' order by id
  loop
    v_alvo := p.principal_id; v_n := v_n + 1;
    if p.acao = 'unir' then
      update crm_deals pr set custom_fields = coalesce(pr.custom_fields,'{}'::jsonb) || jsonb_build_object('pos_venda_compras',
          coalesce(pr.custom_fields->'pos_venda_compras','[]'::jsonb) || coalesce((select jsonb_agg(c) from jsonb_array_elements(coalesce(s.custom_fields->'pos_venda_compras','[]'::jsonb)) c
            where not coalesce(pr.custom_fields->'pos_venda_compras','[]'::jsonb) @> jsonb_build_array(jsonb_build_object('transacao', c->>'transacao'))), '[]'::jsonb))
        from crm_deals s where pr.id = p.principal_id and s.id = p.secundario_id;
      update crm_cliente_timeline t set deal_id = p.principal_id, contact_id = (select contact_id from crm_deals where id = p.principal_id) where t.deal_id = p.secundario_id;
      update deal_activities set deal_id = p.principal_id::text where deal_id = p.secundario_id::text;
      update pos_venda_reunioes set deal_id = p.principal_id where deal_id = p.secundario_id;
      update crm_deals set is_archived = true, archived_at = now(), merged_into_deal_id = p.principal_id, merged_at = now() where id = p.secundario_id;
      v_unidos := v_unidos + 1;
    end if;
    update crm_cliente_timeline set evento = 'entrada_renovacao',
           metadata = coalesce(metadata,'{}'::jsonb) || jsonb_build_object('reclassificado_de','entrada_venda','lote',p_lote) where id = p.tl_id;
    update crm_deals set tags = case when v_alvo = p.deal_id then array_remove(coalesce(tags,'{}'),'Novo licenciado') else coalesce(tags,'{}') end
                                || case when 'Renovação de Parceria' = any(coalesce(tags,'{}')) then '{}'::text[] else array['Renovação de Parceria'] end
     where id = v_alvo;
    if (select stage_id from crm_deals where id = v_alvo) is distinct from p.nova_etapa then
      update crm_deals set stage_id = p.nova_etapa where id = v_alvo;
      if p.nova_etapa = v_renov then v_movidos := v_movidos + 1; end if;
    end if;
    select owner_profile_id into v_dono from crm_deals where id = v_alvo;
    if v_dono is distinct from p.novo_dono then
      update crm_deals set owner_profile_id = p.novo_dono, owner_id = (select email from profiles where id = p.novo_dono) where id = v_alvo;
      v_troca := v_troca + 1;
    end if;
    if p.novo_dono is null then v_sem_dono := v_sem_dono + 1; end if;
    insert into deal_activities (deal_id, activity_type, description, metadata)
    values (v_alvo::text, 'pos_venda_renovacao_correcao', 'Cartão reclassificado como Renovação (correção de 31/12/2026)', jsonb_build_object('lote', p_lote, 'acao', p.acao));
  end loop;
  -- a correção não é atendimento: devolve a data de "último trabalho" que o registro da atividade adiantou
  update crm_deals d set last_worked_at = (b.dados->>'last_worked_at')::timestamptz
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_deals' and d.id = b.registro_id::uuid
     and d.last_worked_at is distinct from (b.dados->>'last_worked_at')::timestamptz;
  return jsonb_build_object('cartoes', v_n, 'unidos', v_unidos, 'movidos_para_renovacao', v_movidos, 'trocas_de_dono', v_troca, 'sem_dono', v_sem_dono);
end $f$;

create or replace function public.pos_venda_renovacao_rollback(p_lote text default 'renovacao_20261231')
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_em timestamptz; ids uuid[]; n1 int; n2 int; n3 int;
begin
  select (dados->>'executado_em')::timestamptz into v_em from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'controle';
  if v_em is null then raise exception 'O lote % não foi executado', p_lote; end if;
  select array_agg(registro_id::uuid) into ids from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'crm_deals';
  update crm_cliente_timeline t set deal_id = (b.dados->>'deal_id')::uuid, contact_id = (b.dados->>'contact_id')::uuid, evento = b.dados->>'evento', metadata = b.dados->'metadata'
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_cliente_timeline' and t.id = b.registro_id::uuid;
  update deal_activities a set deal_id = b.dados->>'deal_id' from backup_renovacao_pos_venda_20261231 b
   where b.lote = p_lote and b.tabela = 'deal_activities' and a.id = b.registro_id::uuid and a.deal_id is distinct from b.dados->>'deal_id';
  update pos_venda_reunioes r set deal_id = (b.dados->>'deal_id')::uuid from backup_renovacao_pos_venda_20261231 b
   where b.lote = p_lote and b.tabela = 'pos_venda_reunioes' and r.id = b.registro_id::uuid and r.deal_id is distinct from (b.dados->>'deal_id')::uuid;
  update crm_deals d set is_archived = coalesce((b.dados->>'is_archived')::boolean,false), archived_at = (b.dados->>'archived_at')::timestamptz,
         merged_into_deal_id = (b.dados->>'merged_into_deal_id')::uuid, merged_at = (b.dados->>'merged_at')::timestamptz,
         custom_fields = b.dados->'custom_fields',
         tags = case when jsonb_typeof(b.dados->'tags') = 'array' then array(select jsonb_array_elements_text(b.dados->'tags')) end
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_deals' and d.id = b.registro_id::uuid;
  get diagnostics n1 = row_count;
  update crm_deals d set stage_id = (b.dados->>'stage_id')::uuid
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_deals' and d.id = b.registro_id::uuid and d.stage_id is distinct from (b.dados->>'stage_id')::uuid;
  get diagnostics n2 = row_count;
  update crm_deals d set owner_profile_id = (b.dados->>'owner_profile_id')::uuid, owner_id = b.dados->>'owner_id'
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_deals' and d.id = b.registro_id::uuid and d.owner_profile_id is distinct from (b.dados->>'owner_profile_id')::uuid;
  get diagnostics n3 = row_count;
  update crm_deals d set stage_moved_at = (b.dados->>'stage_moved_at')::timestamptz
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_deals' and d.id = b.registro_id::uuid and d.stage_moved_at is distinct from (b.dados->>'stage_moved_at')::timestamptz;
  -- apaga só o que a correção e este desfazer geraram (mesmo instante da transação), nunca o que já existia
  delete from crm_cliente_timeline t where t.deal_id = any(ids) and t.created_at in (v_em, now())
    and not exists (select 1 from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_cliente_timeline' and b.registro_id = t.id::text);
  delete from deal_activities a where a.deal_id in (select i::text from unnest(ids) i) and a.created_at in (v_em, now())
    and not exists (select 1 from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'deal_activities' and b.registro_id = a.id::text);
  delete from gerente_historico h where h.deal_id = any(ids) and h.created_at in (v_em, now())
    and not exists (select 1 from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'gerente_historico' and b.registro_id = h.id::text);
  update crm_deals d set last_worked_at = (b.dados->>'last_worked_at')::timestamptz
    from backup_renovacao_pos_venda_20261231 b where b.lote = p_lote and b.tabela = 'crm_deals' and d.id = b.registro_id::uuid
     and d.last_worked_at is distinct from (b.dados->>'last_worked_at')::timestamptz;
  delete from backup_renovacao_pos_venda_20261231 where lote = p_lote and tabela = 'controle';
  return jsonb_build_object('cartoes_restaurados', n1, 'etapas_restauradas', n2, 'donos_restaurados', n3);
end $f$;
revoke all on function public.pos_venda_renovacao_plano(), public.pos_venda_renovacao_backup(text), public.pos_venda_renovacao_corrigir(text), public.pos_venda_renovacao_rollback(text) from public, anon, authenticated;
