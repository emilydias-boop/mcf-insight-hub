create or replace function ceo_private.credito_sla_resumo() returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare r jsonb;
begin
 perform ceo_private.assert_admin();
 select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) into r from (
  select s.status,max(s.status_rotulo) rotulo,count(*) n,
   count(*) filter(where situacao='vencido') vencido,count(*) filter(where situacao='atencao') atencao,
   count(*) filter(where situacao='no_prazo') no_prazo,count(*) filter(where estimada) estimadas,
   coalesce(sum(valor),0) valor
  from ceo_private.credito_os_sla() s group by s.status
 ) z;
 return r;
end $$;
create or replace function ceo_private.credito_sla_registros(p_status text,p_situacao text,p_limit int,p_offset int) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare r jsonb;
begin
 perform ceo_private.assert_admin();
 with f as materialized(select * from ceo_private.credito_os_sla() s
  where (p_status is null or s.status=p_status) and (p_situacao is null or s.situacao=p_situacao)),
 p as (select * from f order by entrada_em nulls last,os_id limit least(greatest(coalesce(p_limit,25),1),100) offset greatest(coalesce(p_offset,0),0))
 select jsonb_build_object('total',(select count(*) from f),'registros',coalesce((select jsonb_agg(to_jsonb(p)) from p),'[]'::jsonb)) into r;
 return r;
end $$;
create or replace function public.ceo_credito_sla_resumo() returns jsonb language sql stable set search_path=public as $$select ceo_private.credito_sla_resumo()$$;
create or replace function public.ceo_credito_sla_registros(p_status text default null,p_situacao text default null,p_limit int default 25,p_offset int default 0) returns jsonb language sql stable set search_path=public as $$select ceo_private.credito_sla_registros(p_status,p_situacao,p_limit,p_offset)$$;
revoke all on function ceo_private.credito_sla_resumo(),ceo_private.credito_sla_registros(text,text,int,int) from public,anon;
revoke all on function public.ceo_credito_sla_resumo(),public.ceo_credito_sla_registros(text,text,int,int) from public,anon;
grant execute on function ceo_private.credito_sla_resumo(),ceo_private.credito_sla_registros(text,text,int,int),public.ceo_credito_sla_resumo(),public.ceo_credito_sla_registros(text,text,int,int) to authenticated,service_role;