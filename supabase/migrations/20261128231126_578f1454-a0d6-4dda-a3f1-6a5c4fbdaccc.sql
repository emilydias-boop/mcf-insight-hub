CREATE OR REPLACE FUNCTION public.consorcio_cobranca_grade_resumo(p_card_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public AS $$ DECLARE c public.consortium_cards%ROWTYPE; r record; off integer:=0; n integer; BEGIN
 IF NOT public.consorcio_cobranca_acesso() THEN RETURN NULL; END IF;
 SELECT * INTO c FROM public.consortium_cards WHERE id=p_card_id; IF NOT FOUND THEN RETURN NULL; END IF;
 LOOP
  n:=0;
  FOR r IN SELECT * FROM public.consorcio_resumo_cotas(p_limit=>200,p_offset=>off,p_busca=>c.cota,p_grupo=>c.grupo) LOOP
   n:=n+1; IF r.card_id=p_card_id THEN RETURN to_jsonb(r); END IF;
  END LOOP;
  IF n<200 THEN RETURN NULL; END IF; off:=off+200;
 END LOOP;
END $$;