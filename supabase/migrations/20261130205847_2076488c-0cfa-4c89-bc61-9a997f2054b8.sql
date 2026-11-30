create or replace function public.consorcio_boletos_vencimento(p_vencimento date)
returns table(
  installment_id uuid, card_id uuid, data_vencimento date, grupo text, cota text, cliente text, documento text,
  numero_parcela int, tipo text, valor_parcela numeric, status text,
  boleto_id uuid, situacao text, qtd_itens int, linha_digitavel text, codigo_barras text, valor_boleto numeric,
  nosso_numero text, storage_path text, pagador_nome text, tem_individual_antigo boolean
)
language sql stable security invoker set search_path = public as $$
  select i.id, c.id, i.data_vencimento, c.grupo::text, c.cota::text,
    coalesce(nullif(c.razao_social,''), c.nome_completo)::text,
    coalesce(nullif(c.cnpj,''), c.cpf)::text,
    i.numero_parcela, i.tipo::text, i.valor_parcela, i.status::text,
    b.id,
    case when b.id is null then 'sem_boleto' when coalesce(b.agrupado,false) then 'agrupado' else 'individual' end,
    b.qtd_itens, b.linha_digitavel, b.codigo_barras, b.valor_extraido, b.nosso_numero, b.storage_path, b.pagador_nome,
    (coalesce(b.agrupado,false) and exists (
      select 1 from consorcio_boletos o where o.installment_id = i.id and o.status <> 'failed'
        and coalesce(o.agrupado,false) = false and o.id <> b.id))
  from consortium_installments i
  join consortium_cards c on c.id = i.card_id and c.status is distinct from 'cancelado'
  left join lateral (
    select x.* from (
      select bb.*, 0 as pri from consorcio_boleto_itens it join consorcio_boletos bb on bb.id = it.boleto_id
       where it.installment_id = i.id and bb.status <> 'failed'
      union all
      select bb.*, 1 from consorcio_boletos bb where bb.installment_id = i.id and bb.status <> 'failed'
    ) x order by coalesce(x.agrupado,false) desc, x.pri, x.created_at desc limit 1
  ) b on true
  where i.data_vencimento = p_vencimento
  order by c.grupo, c.cota, i.numero_parcela;
$$;

create or replace function public.consorcio_boletos_vencimentos(p_inicio date, p_fim date)
returns table(data_vencimento date, parcelas bigint)
language sql stable security invoker set search_path = public as $$
  select i.data_vencimento, count(*) from consortium_installments i
  join consortium_cards c on c.id = i.card_id and c.status is distinct from 'cancelado'
  where i.data_vencimento between p_inicio and p_fim group by 1 order by 1;
$$;

revoke all on function public.consorcio_boletos_vencimento(date) from public, anon;
revoke all on function public.consorcio_boletos_vencimentos(date, date) from public, anon;
grant execute on function public.consorcio_boletos_vencimento(date) to authenticated, service_role;
grant execute on function public.consorcio_boletos_vencimentos(date, date) to authenticated, service_role;