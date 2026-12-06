DO $$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('hc_private.credito_painel(date,date,text,uuid,text)'::regprocedure);
  d := replace(d, '(SELECT m.etapa_id FROM jornada_mapa_estagios m WHERE m.stage_id=f.stage_id LIMIT 1) fase',
                  '(SELECT coalesce(je.slug, je.titulo) FROM jornada_mapa_estagios m JOIN jornada_etapas je ON je.id=m.etapa_id WHERE m.stage_id=f.stage_id LIMIT 1) fase');
  EXECUTE d;
END $$;