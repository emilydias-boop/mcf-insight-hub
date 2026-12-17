-- Busca do Cliente 360 agrupada por cliente (mesma identidade da Visão 360: e-mail ou 9 dígitos do telefone).
-- Aditiva: public.c360_buscar segue igual (a Sala de crise usa um item por contato para vincular).
CREATE OR REPLACE FUNCTION hc_private.c360_buscar_agrupado(_q text, _limite integer DEFAULT 30)
 RETURNS TABLE(id uuid, name text, email text, phone text, emails text[], phones text[], cadastros integer)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE q text := trim(coalesce(_q,'')); dig text := regexp_replace(coalesce(_q,''),'\D','','g');
  lim int := least(greatest(coalesce(_limite,30),1),50);
BEGIN
  IF NOT public.c360_usuario_ativo() AND NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF length(q) < 3 THEN RETURN; END IF;
  RETURN QUERY
  WITH m AS MATERIALIZED (  -- mesmo critério de c360_buscar
    SELECT c.id cid, c.id::text l, c.name nm, nullif(lower(trim(c.email)),'') e,
           CASE WHEN length(right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9))=9
                THEN right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) END p
      FROM crm_contacts c
     WHERE c.name ILIKE '%'||q||'%' OR lower(c.email) LIKE '%'||lower(q)||'%'
        OR (length(dig)>=8 AND right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = right(dig,9))
        OR (length(dig)=11 AND EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id=c.id AND regexp_replace(coalesce(d.cpf,''),'\D','','g')=dig))
     ORDER BY c.name, c.id LIMIT lim * 20),  -- só os primeiros por nome entram no agrupamento, para a busca seguir rápida
  -- Contatos encontrados que dividem e-mail ou telefone recebem o mesmo rótulo (4 passadas cobrem as cadeias da base).
  r1 AS (SELECT cid,nm,e,p, least(CASE WHEN e IS NOT NULL THEN min(l) OVER (PARTITION BY e) ELSE l END, CASE WHEN p IS NOT NULL THEN min(l) OVER (PARTITION BY p) ELSE l END) l FROM m),
  r2 AS (SELECT cid,nm,e,p, least(CASE WHEN e IS NOT NULL THEN min(l) OVER (PARTITION BY e) ELSE l END, CASE WHEN p IS NOT NULL THEN min(l) OVER (PARTITION BY p) ELSE l END) l FROM r1),
  r3 AS (SELECT cid,nm,e,p, least(CASE WHEN e IS NOT NULL THEN min(l) OVER (PARTITION BY e) ELSE l END, CASE WHEN p IS NOT NULL THEN min(l) OVER (PARTITION BY p) ELSE l END) l FROM r2),
  r4 AS (SELECT cid,nm,e,p, least(CASE WHEN e IS NOT NULL THEN min(l) OVER (PARTITION BY e) ELSE l END, CASE WHEN p IS NOT NULL THEN min(l) OVER (PARTITION BY p) ELSE l END) l FROM r3),
  g AS (  -- o limite conta clientes, na mesma ordem (nome) da busca atual
    SELECT r4.l, min(r4.nm) ord, array_agg(r4.cid) ids,
           coalesce(array_agg(DISTINCT r4.e) FILTER (WHERE r4.e IS NOT NULL), '{}') es,
           coalesce(array_agg(DISTINCT r4.p) FILTER (WHERE r4.p IS NOT NULL), '{}') ps
      FROM r4 GROUP BY r4.l ORDER BY min(r4.nm), r4.l LIMIT lim),
  pr AS (  -- principal: quem tem negócio no Pós-Venda; senão o cadastro vigente mais antigo
    SELECT g.ord, g.l, x.pid
      FROM g CROSS JOIN LATERAL (
        SELECT c.id pid FROM crm_contacts c
         WHERE c.id = ANY(g.ids) OR lower(trim(c.email)) = ANY(g.es)
            OR right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = ANY(g.ps)
         ORDER BY EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id=c.id AND d.origin_id='b05a0000-0000-4000-8000-000000000002') DESC,
                  (c.merged_into_contact_id IS NULL) DESC, c.created_at, c.id
         LIMIT 1) x),
  un AS (SELECT DISTINCT ON (pr.pid) pr.pid, pr.ord, pr.l FROM pr ORDER BY pr.pid, pr.ord, pr.l)
  SELECT c.id, c.name, c.email, c.phone, i.emails,
         (SELECT coalesce(array_agg(t.ph ORDER BY t.ph), '{}') FROM (
            SELECT DISTINCT ON (right(regexp_replace(o.phone,'\D','','g'),9)) o.phone ph
              FROM crm_contacts o
             WHERE o.id = ANY(i.contact_ids) AND length(right(regexp_replace(coalesce(o.phone,''),'\D','','g'),9))=9
             ORDER BY right(regexp_replace(o.phone,'\D','','g'),9), length(o.phone) DESC, o.phone) t),
         coalesce(array_length(i.contact_ids,1),1)
    FROM un JOIN crm_contacts c ON c.id=un.pid CROSS JOIN LATERAL public._c360_ident(un.pid) i
   ORDER BY c.name, c.id;  -- exibe na ordem do nome mostrado no cartão
END $function$;

CREATE OR REPLACE FUNCTION public.c360_buscar_agrupado(_q text, _limite integer DEFAULT 30)
 RETURNS TABLE(id uuid, name text, email text, phone text, emails text[], phones text[], cadastros integer)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$ SELECT * FROM hc_private.c360_buscar_agrupado(_q, _limite) $function$;

REVOKE ALL ON FUNCTION hc_private.c360_buscar_agrupado(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.c360_buscar_agrupado(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION hc_private.c360_buscar_agrupado(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.c360_buscar_agrupado(text, integer) TO authenticated, service_role;