CREATE OR REPLACE FUNCTION sc_private.pode_ver(c uuid, u uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r record;
BEGIN
  IF u IS NULL OR c IS NULL THEN RETURN false; END IF;
  IF sc_private.eh_mod(u) OR sc_private.eh_gestor(u) THEN RETURN true; END IF;
  SELECT responsavel_id, responsavel_bu INTO r FROM sala_crise_casos WHERE id=c;
  IF NOT FOUND THEN RETURN false; END IF;
  RETURN coalesce(r.responsavel_id=u, false)
      OR coalesce(r.responsavel_bu IS NOT NULL AND EXISTS (SELECT 1 FROM profiles p WHERE p.id=u AND r.responsavel_bu = ANY(coalesce(p.squad,'{}'))), false);
END $$;

CREATE OR REPLACE FUNCTION sc_private.indicadores(_de date, _ate date) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid := auth.uid();
BEGIN
  IF NOT (sc_private.eh_mod(u) OR sc_private.eh_gestor(u)) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN (WITH b AS (SELECT c.*, (SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id) tipo FROM sala_crise_casos c
            WHERE c.status<>'mesclado' AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate)
  SELECT jsonb_build_object(
    'total',(SELECT count(*) FROM b),
    'resolvidos',(SELECT count(*) FROM b WHERE resolvido_em IS NOT NULL),
    'taxa_resolucao',(SELECT round(100.0*count(*) FILTER (WHERE resolvido_em IS NOT NULL)/nullif(count(*),0),1) FROM b),
    'horas_media_delegar',(SELECT round(avg(extract(epoch FROM delegado_em-created_at)/3600)::numeric,1) FROM b WHERE delegado_em IS NOT NULL),
    'horas_media_resolver',(SELECT round(avg(greatest(0, extract(epoch FROM resolvido_em-created_at)-sla_pausado_segundos)/3600)::numeric,1) FROM b WHERE resolvido_em IS NOT NULL),
    'pct_sla_delegacao',(SELECT round(100.0*count(*) FILTER (WHERE delegado_em<=prazo_delegacao)/nullif(count(*),0),1) FROM b WHERE delegado_em IS NOT NULL OR now()>prazo_delegacao),
    'pct_sla_solucao',(SELECT round(100.0*count(*) FILTER (WHERE resolvido_em<=prazo_solucao)/nullif(count(*),0),1) FROM b WHERE resolvido_em IS NOT NULL OR (now()>prazo_solucao AND pausado_desde IS NULL)),
    'por_bu',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT coalesce(bu,'sem BU') k,count(*) n FROM b GROUP BY 1) x),
    'por_tipo',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT coalesce(tipo,'sem tipo') k,count(*) n FROM b GROUP BY 1) x),
    'por_gravidade',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT gravidade k,count(*) n FROM b GROUP BY 1) x),
    'por_desfecho',(SELECT coalesce(jsonb_agg(jsonb_build_object('chave',k,'n',n) ORDER BY n DESC),'[]') FROM (SELECT desfecho k,count(*) n FROM b WHERE desfecho IS NOT NULL GROUP BY 1) x),
    'reincidentes',(SELECT count(*) FROM (SELECT coalesce(c.contact_id::text,c.cpf) k FROM sala_crise_casos c WHERE c.status<>'mesclado' AND c.created_at > now()-interval '90 days' AND coalesce(c.contact_id::text,c.cpf) IS NOT NULL GROUP BY 1 HAVING count(*)>=2) r)
  ) FROM (SELECT 1) z);
END $$;

REVOKE ALL ON public.sala_crise_tipos, public.sala_crise_casos, public.sala_crise_interacoes, public.sala_crise_eventos, public.sala_crise_anexos, public.sala_crise_envios_publicos FROM anon;