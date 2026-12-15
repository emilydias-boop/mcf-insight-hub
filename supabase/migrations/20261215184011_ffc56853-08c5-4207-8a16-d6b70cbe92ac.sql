CREATE OR REPLACE FUNCTION harvey_private.categoria_bem(p text)
 RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT CASE lower(btrim(coalesce(p, '')))
  WHEN 'imovel' THEN 'imovel' WHEN 'imóvel' THEN 'imovel' WHEN 'imoveis' THEN 'imovel' WHEN 'imóveis' THEN 'imovel'
  WHEN 'auto' THEN 'auto' WHEN 'automovel' THEN 'auto' WHEN 'automóvel' THEN 'auto'
  WHEN 'moto' THEN 'moto' WHEN 'motocicleta' THEN 'moto'
  WHEN 'servico' THEN 'servicos' WHEN 'serviço' THEN 'servicos' WHEN 'servicos' THEN 'servicos' WHEN 'serviços' THEN 'servicos'
  WHEN 'pesado' THEN 'pesados'
  END $$;
REVOKE ALL ON FUNCTION harvey_private.categoria_bem(text) FROM PUBLIC, anon, authenticated;

DO $migration$
DECLARE v_def text; v_old text := 'WHEN ''servicos'' THEN ''Serviços'' END';
BEGIN
  v_def := pg_get_functiondef('public.consorcio_relatorio_cota(uuid)'::regprocedure);
  IF strpos(v_def, v_old) = 0 THEN
    RAISE EXCEPTION 'Rótulo de categoria não encontrado; nenhuma alteração aplicada';
  END IF;
  EXECUTE replace(v_def, v_old, 'WHEN ''servicos'' THEN ''Serviços'' WHEN ''pesados'' THEN ''Pesados'' END');
END $migration$;