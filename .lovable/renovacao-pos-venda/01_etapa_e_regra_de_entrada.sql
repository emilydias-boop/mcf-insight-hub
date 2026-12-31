-- NÃO APLICADO. Aguarda ok do Thobson. Testado em 31/12/2026 dentro de transação desfeita.
-- 1) Etapa "Renovação" logo depois de "Novos licenciados" (as demais descem uma posição)
update crm_stages set stage_order = stage_order + 1 where origin_id = 'b05a0000-0000-4000-8000-000000000002' and stage_order >= 1;
insert into crm_stages (id, clint_id, stage_name, stage_order, color, is_active, origin_id, is_won_stage)
values ('b05a0001-0000-4000-8000-000000000006','pos-venda-renovacao','Renovação',1,'#f59e0b',true,'b05a0000-0000-4000-8000-000000000002',false);

-- 2) Gerente atual do cliente: dono do cartão ativo; senão, gerente que o HARVEY tem; senão, ninguém
create or replace function public.pos_venda_gerente_atual(p_contact uuid, p_email text, p_suf text, p_first text, p_cpf text, p_excluir uuid default null)
returns uuid language plpgsql stable security definer set search_path to 'public' as $f$
declare v uuid; v_pv constant uuid := 'b05a0000-0000-4000-8000-000000000002';
begin
  select d.owner_profile_id into v from crm_deals d join crm_contacts c on c.id = d.contact_id
   where d.origin_id = v_pv and coalesce(d.is_archived,false) = false and d.merged_into_deal_id is null
     and d.owner_profile_id is not null and (p_excluir is null or d.id <> p_excluir)
     and (d.contact_id = p_contact
       or (p_email is not null and lower(trim(c.email)) = p_email)
       or (length(coalesce(p_cpf,'')) = 11 and regexp_replace(coalesce(d.cpf,''),'\D','','g') = p_cpf)
       or (length(coalesce(p_suf,'')) = 9 and coalesce(p_first,'') <> ''
           and right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = p_suf and lower(split_part(trim(c.name),' ',1)) = p_first))
   order by d.created_at limit 1;
  if v is not null then return v; end if;
  select e.gerente_id into v from pos_venda_harvey_gerente_envios e join crm_deals d on d.id = e.deal_id
   where e.status = 'enviado' and e.gerente_id is not null and d.contact_id = p_contact and (p_excluir is null or d.id <> p_excluir)
     and exists (select 1 from user_roles ur where ur.user_id = e.gerente_id and ur.role = 'gerente_relacionamento')
   order by e.created_at desc limit 1;
  if v is not null then return v; end if;
  select p.id into v from crm_externo_encaminhamentos x join profiles p on lower(btrim(p.email)) = lower(btrim(x.gerente_email))
   where x.gerente_email is not null
     and ((p_email is not null and lower(btrim(x.cliente_email)) = p_email)
       or (length(coalesce(p_cpf,'')) = 11 and regexp_replace(coalesce(x.cliente_documento,''),'\D','','g') = p_cpf))
     and exists (select 1 from user_roles ur where ur.user_id = p.id and ur.role = 'gerente_relacionamento')
   order by x.recebido_em desc limit 1;
  return v;
end $f$;
revoke all on function public.pos_venda_gerente_atual(uuid,text,text,text,text,uuid) from public, anon, authenticated;

-- 3) Etiqueta "Renovação de Parceria": só com A006 ou produto com "renova" (A009 sozinho sai da regra)
create or replace function public.pos_venda_marcar_renovacao() returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if NEW.origin_id = 'b05a0000-0000-4000-8000-000000000002'
     and not ('Renovação de Parceria' = any(coalesce(NEW.tags,'{}')))
     and exists (select 1 from jsonb_array_elements(coalesce(NEW.custom_fields->'pos_venda_compras','[]'::jsonb)) c
                 where c->>'produto_codigo' = 'A006' or coalesce(c->>'produto','') ~* 'renova') then
    NEW.tags := coalesce(NEW.tags,'{}') || array['Renovação de Parceria'];
  end if;
  return NEW;
end $f$;

-- 4) Sair de "Novos licenciados" para "Renovação" é reclassificação: não exige nota de contato
create or replace function public.pos_venda_checar_nota_novos() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if OLD.stage_id = 'b05a0001-0000-4000-8000-000000000000'
    and NEW.stage_id <> 'b05a0001-0000-4000-8000-000000000005'
    and NEW.stage_id <> 'b05a0001-0000-4000-8000-000000000006' and not exists (
    select 1 from deal_activities where deal_id = NEW.id::text and activity_type = 'pos_venda_nota_contato'
      and created_at > now() - interval '15 minutes') then
    raise exception 'Para tirar o card de Novos licenciados registre a nota do contato' using errcode = 'P0001';
  end if;
  insert into crm_cliente_timeline (contact_id, deal_id, evento, origin_de, origin_para, stage_de, stage_para, actor_id)
  values (NEW.contact_id, NEW.id, 'mudanca_etapa', OLD.origin_id, NEW.origin_id, OLD.stage_id, NEW.stage_id, auth.uid());
  return NEW;
end $f$;

-- 5) Regra de entrada
create or replace function public.pos_venda_registrar_cliente(p_email text, p_phone text, p_name text, p_product_code text, p_product_name text, p_amount numeric, p_paid_at timestamp with time zone, p_fonte text, p_transaction_id text)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_origin uuid := 'b05a0000-0000-4000-8000-000000000002';
  v_novos uuid := 'b05a0001-0000-4000-8000-000000000000';
  v_etapa_renov uuid := 'b05a0001-0000-4000-8000-000000000006';
  v_stage uuid;
  v_email text := nullif(lower(trim(coalesce(p_email,''))),'');
  v_suf text := right(regexp_replace(coalesce(p_phone,''),'\D','','g'),9);
  v_first text := lower(split_part(trim(coalesce(p_name,'')),' ',1));
  v_contact uuid; v_deal uuid; v_cf jsonb; v_compra jsonb; v_owner uuid; v_owner_email text; v_aviso text;
  v_renov boolean := coalesce(p_product_code,'') = 'A006';
  v_cpf text; v_st uuid; v_own uuid; v_criado timestamptz; v_trab boolean; v_combo boolean := false; v_mover boolean := false; v_novo_dono uuid; v_erro text;
begin
  if v_email is null and length(v_suf) < 9 then return jsonb_build_object('ok',false,'motivo','sem_identificacao'); end if;
  v_compra := jsonb_build_object('produto_codigo',p_product_code,'produto',p_product_name,'valor',p_amount,
    'pago_em',p_paid_at,'fonte',p_fonte,'transacao',p_transaction_id);

  if v_renov then
    begin
      select nullif(regexp_replace(coalesce(h.customer_document,''),'\D','','g'),'') into v_cpf
        from hubla_transactions h where h.hubla_id = p_transaction_id limit 1;
      if v_cpf is null and p_transaction_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        select nullif(regexp_replace(coalesce(h.customer_document,''),'\D','','g'),'') into v_cpf
          from hubla_transactions h where h.id = p_transaction_id::uuid;
      end if;
      if length(coalesce(v_cpf,'')) <> 11 then v_cpf := null; end if;
    exception when others then v_cpf := null; end;
  end if;

  select d.id, d.custom_fields, d.contact_id into v_deal, v_cf, v_contact from crm_deals d join crm_contacts c on c.id = d.contact_id
   where d.origin_id = v_origin and coalesce(d.is_archived,false) = false
     and ((v_email is not null and lower(trim(c.email)) = v_email)
       or (length(v_suf) = 9 and right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = v_suf
           and v_first <> '' and lower(split_part(trim(c.name),' ',1)) = v_first))
   order by d.created_at limit 1;

  -- só para renovação: o histórico de compras (CPF) ajuda a achar o cartão do cliente
  if v_deal is null and v_renov and v_cpf is not null then
    select d.id, d.custom_fields, d.contact_id into v_deal, v_cf, v_contact from crm_deals d join crm_contacts c on c.id = d.contact_id
     where d.origin_id = v_origin and coalesce(d.is_archived,false) = false and d.merged_into_deal_id is null
       and (regexp_replace(coalesce(d.cpf,''),'\D','','g') = v_cpf
         or lower(trim(c.email)) in (select lower(btrim(h.customer_email)) from hubla_transactions h
              where h.customer_document is not null and h.customer_email is not null
                and regexp_replace(coalesce(h.customer_document,''),'\D','','g') = v_cpf))
     order by d.created_at limit 1;
  end if;

  if v_deal is not null then
    if coalesce(v_cf->'pos_venda_compras','[]'::jsonb) @> jsonb_build_array(jsonb_build_object('transacao',p_transaction_id)) then
      return jsonb_build_object('ok',true,'deal_id',v_deal,'acao','ja_registrado');
    end if;
    update crm_deals set custom_fields = coalesce(custom_fields,'{}'::jsonb)
      || jsonb_build_object('pos_venda_compras', coalesce(custom_fields->'pos_venda_compras','[]'::jsonb) || jsonb_build_array(v_compra))
     where id = v_deal;
    insert into crm_cliente_timeline (contact_id, deal_id, evento, origin_para, metadata)
    values (v_contact, v_deal, 'nova_compra', v_origin, v_compra);
    if not v_renov then
      return jsonb_build_object('ok',true,'deal_id',v_deal,'acao','compra_adicionada');
    end if;
    begin
      select stage_id, owner_profile_id, created_at into v_st, v_own, v_criado from crm_deals where id = v_deal;
      v_trab := exists (select 1 from deal_activities a where a.deal_id = v_deal::text and a.activity_type = 'pos_venda_nota_contato')
             or exists (select 1 from pos_venda_reunioes r where r.deal_id = v_deal);
      -- A009 (ou outro) + A006 em seguida: o cartão recém-criado como novo vira renovação
      v_combo := v_st = v_novos and v_criado > now() - interval '7 days' and not v_trab;
      -- só sai do lugar o cartão parado (Novos licenciados, Backlog, Perdido); em atendimento fica onde está
      v_mover := v_st in (v_novos, 'b05a0001-0000-4000-8000-000000000004', 'b05a0001-0000-4000-8000-000000000005');
      v_novo_dono := case when v_combo or v_own is null
                          then pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, v_deal) else v_own end;
      if v_mover then
        update crm_deals set stage_id = v_etapa_renov, tags = array_remove(coalesce(tags,'{}'),'Novo licenciado') where id = v_deal;
      end if;
      if v_novo_dono is distinct from v_own then
        update crm_deals set owner_profile_id = v_novo_dono, owner_id = (select email from profiles where id = v_novo_dono) where id = v_deal;
      end if;
      if v_combo then
        update crm_cliente_timeline set evento = 'entrada_renovacao', stage_para = v_etapa_renov,
               metadata = coalesce(metadata,'{}'::jsonb) || jsonb_build_object('reclassificado_de','entrada_venda','gerente',v_novo_dono)
         where deal_id = v_deal and evento = 'entrada_venda';
        if v_own is not null then
          update pos_venda_distribuicao set recebidos = greatest(recebidos - 1, 0) where profile_id = v_own;
        end if;
      end if;
      insert into crm_cliente_timeline (contact_id, deal_id, evento, origin_para, stage_de, stage_para, metadata)
      values (v_contact, v_deal, 'renovacao', v_origin, v_st, case when v_mover then v_etapa_renov else v_st end,
              v_compra || jsonb_build_object('gerente', v_novo_dono, 'movido', v_mover, 'combo', v_combo));
      insert into deal_activities (deal_id, activity_type, description, to_stage, metadata)
      values (v_deal::text, 'pos_venda_renovacao', 'Renovação registrada pela compra de '||coalesce(p_product_name,p_product_code,'renovação')||' ('||coalesce(p_fonte,'venda')||')',
              case when v_mover then 'Renovação' end, v_compra);
    exception when others then
      v_erro := sqlerrm;
      begin
        insert into crm_cliente_timeline (contact_id, deal_id, evento, origin_para, metadata)
        values (v_contact, v_deal, 'renovacao', v_origin, v_compra || jsonb_build_object('erro', v_erro));
      exception when others then null; end;
    end;
    return jsonb_build_object('ok',true,'deal_id',v_deal,'acao','renovacao_registrada','movido',v_mover and v_erro is null,'gerente',v_novo_dono,'aviso',v_erro);
  end if;

  select id into v_contact from crm_contacts c
   where merged_into_contact_id is null and coalesce(is_archived,false) = false
     and ((v_email is not null and lower(trim(email)) = v_email)
       or (length(v_suf) = 9 and right(regexp_replace(coalesce(phone,''),'\D','','g'),9) = v_suf
           and v_first <> '' and lower(split_part(trim(c.name),' ',1)) = v_first))
   order by created_at limit 1;
  if v_contact is null then
    begin
      insert into crm_contacts (clint_id, name, email, phone, origin_id)
      values ('pos-venda-'||gen_random_uuid(), coalesce(nullif(trim(p_name),''), v_email, 'Cliente'), v_email, p_phone, v_origin)
      returning id into v_contact;
    exception when others then
      -- a regra geral do CRM não deixa repetir telefone: usa o cadastro existente e avisa
      select id into v_contact from crm_contacts
       where merged_into_contact_id is null and length(v_suf) = 9
         and right(regexp_replace(coalesce(phone,''),'\D','','g'),9) = v_suf
       order by created_at limit 1;
      if v_contact is null then raise; end if;
      v_aviso := 'telefone_de_outro_cadastro';
    end;
  end if;

  if v_renov then
    v_stage := v_etapa_renov;                       -- renovação: fora do rodízio
    v_owner := pos_venda_gerente_atual(v_contact, v_email, v_suf, v_first, v_cpf, null);
  else
    v_stage := v_novos;
    v_owner := pos_venda_escolher_gerente();
  end if;
  if v_owner is not null then select email into v_owner_email from profiles where id = v_owner; end if;

  insert into crm_deals (clint_id, name, contact_id, origin_id, stage_id, value, product_name, data_source, tags, custom_fields, owner_profile_id, owner_id)
  values ('pos-venda-'||gen_random_uuid(), coalesce(nullif(trim(p_name),''), v_email, 'Cliente'), v_contact, v_origin, v_stage,
    p_amount, p_product_name, 'webhook',
    case when v_renov then array['Pós Venda','Renovação de Parceria','A006'] else array['Pós Venda','Novo licenciado', coalesce(p_product_code,'MCF')] end,
    jsonb_build_object('pos_venda_compras', jsonb_build_array(v_compra), 'pos_venda_entrada_em', now(), 'pos_venda_fonte', p_fonte)
      || case when v_aviso is not null then jsonb_build_object('pos_venda_aviso', v_aviso, 'comprador_email', v_email, 'comprador_telefone', p_phone) else '{}'::jsonb end,
    v_owner, v_owner_email)
  returning id into v_deal;

  insert into deal_activities (deal_id, activity_type, description, to_stage, metadata)
  values (v_deal::text, 'pos_venda_entrada', 'Cliente entrou no Pós Venda pela compra de '||coalesce(p_product_name,p_product_code,'produto MCF')||' ('||coalesce(p_fonte,'venda')||')',
    case when v_renov then 'Renovação' else 'Novos licenciados' end, v_compra);
  insert into crm_cliente_timeline (contact_id, deal_id, evento, origin_para, stage_para, metadata)
  values (v_contact, v_deal, case when v_renov then 'entrada_renovacao' else 'entrada_venda' end, v_origin, v_stage, v_compra || jsonb_build_object('gerente', v_owner));

  begin perform pos_venda_aplicar_anamnese_pendente(v_deal); exception when others then null; end;
  return jsonb_build_object('ok',true,'deal_id',v_deal,'acao','criado','gerente',v_owner,'renovacao',v_renov);
end $f$;
