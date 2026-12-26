-- Versão 2 da busca agrupada do Cliente 360: mesmo resultado de c360_buscar_agrupado, com a seleção inicial lida pelos índices
-- que já existem (nome e e-mail por trigramas, telefone pelos 9 dígitos, CPF pelos dígitos). Aditiva: nenhum índice novo;
-- c360_buscar_agrupado e c360_buscar seguem como estão.
CREATE OR REPLACE FUNCTION hc_private.c360_buscar_agrupado_v2(_q text, _limite integer DEFAULT 30)
 RETURNS TABLE(id uuid, name text, email text, phone text, emails text[], phones text[], cadastros integer)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE q text := trim(coalesce(_q,'')); dig text := regexp_replace(coalesce(_q,''),'\D','','g');
  lim int := least(greatest(coalesce(_limite,30),1),50);
BEGIN
  IF NOT public.c360_usuario_ativo() AND NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF length(q) < 3 THEN RETURN; END IF;
  -- Sem três letras ou números seguidos os índices de texto não ajudam: usa a busca original, que dá o mesmo resultado.
  IF q !~ '[[:alnum:]]{3}' THEN
    RETURN QUERY SELECT * FROM hc_private.c360_buscar_agrupado(_q, _limite);
    RETURN;
  END IF;
  RETURN QUERY
  WITH m AS MATERIALIZED (  -- mesmo critério de c360_buscar
    SELECT c.id cid, c.id::text l, c.name nm, nullif(lower(trim(c.email)),'') e,
           CASE WHEN length(right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9))=9
                THEN right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) END p
      FROM crm_contacts c
     WHERE c.id IN (  -- mesmos quatro critérios, cada um lido pelo seu índice (antes: uma varredura da tabela inteira)
       SELECT c1.id FROM crm_contacts c1 WHERE c1.name ILIKE '%'||q||'%'
       UNION ALL
       SELECT c2.id FROM crm_contacts c2 WHERE c2.email ILIKE '%'||q||'%'
       UNION ALL
       SELECT c3.id FROM crm_contacts c3
        WHERE length(dig)>=8 AND right(regexp_replace(coalesce(c3.phone,''),'\D','','g'),9) = right(dig,9)
       UNION ALL
       SELECT d.contact_id FROM crm_deals d
        WHERE length(dig)=11 AND d.cpf IS NOT NULL AND d.contact_id IS NOT NULL
          AND regexp_replace(coalesce(d.cpf,''),'\D','','g')=dig)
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
  cand AS (  -- todos os cadastros do cliente, pelos índices de id, e-mail e telefone
    SELECT g.ord, g.l, c.id pid, c.created_at ca, c.merged_into_contact_id mg FROM g JOIN crm_contacts c ON c.id = ANY(g.ids)
    UNION
    SELECT g.ord, g.l, c.id, c.created_at, c.merged_into_contact_id FROM g CROSS JOIN LATERAL unnest(g.es) x(v) JOIN crm_contacts c ON lower(trim(c.email)) = x.v
    UNION
    SELECT g.ord, g.l, c.id, c.created_at, c.merged_into_contact_id FROM g CROSS JOIN LATERAL unnest(g.ps) x(v) JOIN crm_contacts c ON right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = x.v),
  pr AS (  -- principal: quem tem negócio no Pós-Venda; senão o cadastro vigente mais antigo
    SELECT DISTINCT ON (cand.l) cand.l, cand.pid FROM cand
     ORDER BY cand.l, EXISTS (SELECT 1 FROM crm_deals d WHERE d.contact_id=cand.pid AND d.origin_id='b05a0000-0000-4000-8000-000000000002') DESC,
              (cand.mg IS NULL) DESC, cand.ca, cand.pid),
  un AS (SELECT DISTINCT ON (pr.pid) pr.pid FROM pr ORDER BY pr.pid),
  -- Cadastros que a Visão 360 unifica ao abrir o principal: mesma regra de _c360_ident, lida pelos índices.
  idn AS (
    SELECT un.pid, b.id cid, b.email em, b.phone ph FROM un JOIN crm_contacts b ON b.id=un.pid
    UNION
    SELECT un.pid, o.id, o.email, o.phone FROM un JOIN crm_contacts b ON b.id=un.pid
      JOIN crm_contacts o ON lower(trim(o.email)) = lower(trim(b.email))
     WHERE nullif(lower(trim(b.email)),'') IS NOT NULL
    UNION
    SELECT un.pid, o.id, o.email, o.phone FROM un JOIN crm_contacts b ON b.id=un.pid
      JOIN crm_contacts o ON right(regexp_replace(coalesce(o.phone,''),'\D','','g'),9) = right(regexp_replace(coalesce(b.phone,''),'\D','','g'),9)
     WHERE length(right(regexp_replace(coalesce(b.phone,''),'\D','','g'),9))=9),
  ag AS (
    SELECT idn.pid, count(DISTINCT idn.cid)::int n,
           coalesce(array_agg(DISTINCT nullif(lower(trim(idn.em)),'')) FILTER (WHERE nullif(lower(trim(idn.em)),'') IS NOT NULL), '{}') ems
      FROM idn GROUP BY idn.pid),
  fo AS (  -- o mesmo número em formatos diferentes aparece uma vez (o mais completo)
    SELECT t.pid, array_agg(t.ph ORDER BY t.ph) phs FROM (
      SELECT DISTINCT ON (idn.pid, right(regexp_replace(idn.ph,'\D','','g'),9)) idn.pid, idn.ph
        FROM idn WHERE length(right(regexp_replace(coalesce(idn.ph,''),'\D','','g'),9))=9
       ORDER BY idn.pid, right(regexp_replace(idn.ph,'\D','','g'),9), length(idn.ph) DESC, idn.ph) t GROUP BY t.pid)
  SELECT c.id, c.name, c.email, c.phone, ag.ems, coalesce(fo.phs, '{}'), ag.n
    FROM ag JOIN crm_contacts c ON c.id=ag.pid LEFT JOIN fo ON fo.pid=ag.pid
   ORDER BY c.name, c.id;
END $function$;

CREATE OR REPLACE FUNCTION public.c360_buscar_agrupado_v2(_q text, _limite integer DEFAULT 30)
 RETURNS TABLE(id uuid, name text, email text, phone text, emails text[], phones text[], cadastros integer)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$ SELECT * FROM hc_private.c360_buscar_agrupado_v2(_q, _limite) $function$;

REVOKE ALL ON FUNCTION hc_private.c360_buscar_agrupado_v2(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.c360_buscar_agrupado_v2(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION hc_private.c360_buscar_agrupado_v2(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.c360_buscar_agrupado_v2(text, integer) TO authenticated, service_role;