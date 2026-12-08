do $mig$
declare corpo text; anterior text; novo text;
begin
  select prosrc into corpo from pg_proc where oid='public.caucoes_orfas(date,date)'::regprocedure;
  if position('cand_ciclo AS MATERIALIZED (' in corpo)=0 then raise exception 'Corpo de origem não reconhecido'; end if;
  corpo := left(corpo, position('cand_ciclo AS MATERIALIZED (' in corpo)-1) || $body$
-- Comparações de identidade equivalentes, com joins por chave em vez de OR/ANY por candidato.
ck as materialized (
  select i.id, 'e:'||k as chave from ident i cross join lateral unnest(i.emails) k
  union select i.id, 'p:'||k from ident i cross join lateral unnest(i.phones) k
  union select i.id, 'd:'||k from ident i cross join lateral unnest(i.docs) k
  union select i.id, 'n:'||k::text from ident i cross join lateral unnest(i.deals) k
),
pk as materialized (
  select 'n:'||p.deal_id::text chave, p.refunded_at from pagos p where p.deal_id is not null
  union all select 'e:'||p.email, p.refunded_at from pagos p where p.email is not null
  union all select 'p:'||p.phone9, p.refunded_at from pagos p where p.phone9 is not null
),
pm as materialized (
  select ck.id, count(*) n, bool_or(pk.refunded_at is null) vigente, min(pk.refunded_at) reembolso
  from ck join pk on pk.chave=ck.chave group by ck.id
),
ak as materialized (
  select a.id, a.sale_date, 'e:'||a.email chave from contrato_all a where a.email is not null
  union all select a.id, a.sale_date, 'p:'||a.phone9 from contrato_all a where a.phone9 is not null
  union all select a.id, a.sale_date, 'd:'||a.doc from contrato_all a where a.doc is not null
),
am as materialized (
  select ck.id from ck join ak on ak.chave=ck.chave join cand c on c.id=ck.id
  where ak.id<>c.id and ak.sale_date < c.sale_date-interval '1 day' group by ck.id
),
orfas as (
  select c.* from cand c left join pm on pm.id=c.id left join am on am.id=c.id
  where (c.sale_date >= '2026-10-19 00:00:00-03'::timestamptz
         and pm.reembolso < c.sale_date-interval '1 day' and pm.vigente is false)
     or (am.id is null and pm.id is null)
)
select distinct on (coalesce(o.email,o.phone9,o.id::text))
       o.id,o.tx_date,o.sale_date,o.customer_name,o.email,o.product_name,o.net_value,o.linked_deal_id,o.source
from orfas o order by coalesce(o.email,o.phone9,o.id::text),o.sale_date;
$body$;
  execute format('create or replace function ceo_private.contratos_sem_r1(p_from date,p_to date)
    returns table(transaction_id uuid,tx_date date,sale_date timestamptz,customer_name text,customer_email text,product_name text,net_value numeric,linked_deal_id uuid,source text)
    language sql stable set search_path=public as %L',corpo);
  select prosrc into anterior from pg_proc where oid='ceo_private.ev_bu_incorporador(date,date,timestamptz,timestamptz,text[])'::regprocedure;
  novo := replace(anterior,'public.caucoes_orfas(p_ini, p_fim)', 'ceo_private.contratos_sem_r1(p_ini, p_fim)');
  novo := replace(novo, '(p_fim - p_ini) <= 92 and ', '');
  if novo=anterior then raise exception 'Leitura não encontrada'; end if;
  execute format('create or replace function ceo_private.ev_bu_incorporador(p_ini date,p_fim date,p_lo timestamptz,p_hi timestamptz,p_m text[]) returns setof ceo_private.ev language sql stable set search_path=public as %L',novo);
end $mig$;
revoke all on function ceo_private.contratos_sem_r1(date,date) from public,anon,authenticated;