DO $m$ DECLARE s text; BEGIN
SELECT pg_get_functiondef('cr_private.api(text,jsonb)'::regprocedure) INTO s;
s:=replace(s,'o record;','v_os record;');
s:=replace(s,'SELECT * INTO o FROM harvey_credito_os WHERE id=r.os_ids[1]','SELECT * INTO v_os FROM harvey_credito_os WHERE id=r.os_ids[1]');
s:=replace(s,'ARRAY[o.contact_id]','ARRAY[v_os.contact_id]');
s:=replace(s,'trim(o.email)','trim(v_os.email)');
s:=replace(s,'coalesce(o.telefone','coalesce(v_os.telefone');
s:=replace(s,'IF _acao=''usuarios'' THEN',$x$IF _acao='selo_os' THEN
IF NOT cr_private.gestao() THEN RAISE EXCEPTION 'Apenas gestão'; END IF;
SELECT * INTO v_os FROM harvey_credito_os WHERE id=(_p->>'id')::uuid;
RETURN hc_private.cliente_selo(ARRAY[v_os.contact_id],ARRAY[lower(trim(v_os.email))],ARRAY[right(regexp_replace(coalesce(v_os.telefone,''),'\D','','g'),9)]);
ELSIF _acao='usuarios' THEN$x$);
EXECUTE s;
END $m$;