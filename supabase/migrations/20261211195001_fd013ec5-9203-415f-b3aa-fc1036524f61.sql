DO $m$ DECLARE s text; BEGIN
SELECT pg_get_functiondef('cr_private.enviar(jsonb,boolean)'::regprocedure) INTO s;
s:=replace(s,'override:=(_p->''destinos''->>ch)::uuid','override:=nullif(_p->''destinos''->>ch,'''')::uuid');
s:=replace(s,'cargas:=jsonb_set(cargas,ARRAY[dest->>''dupla_id''],to_jsonb(coalesce((cargas->>(dest->>''dupla_id''))::int,0)+1));','IF NOT _gravar THEN cargas:=jsonb_set(cargas,ARRAY[dest->>''dupla_id''],to_jsonb(coalesce((cargas->>(dest->>''dupla_id''))::int,0)+1)); END IF;');
EXECUTE s;
END $m$;