CREATE FUNCTION pg_temp.proximo_util_20261128(d date) RETURNS date LANGUAGE plpgsql AS $$ DECLARE p date; BEGIN LOOP p:=public.app_pascoa(extract(year FROM d)::integer); EXIT WHEN extract(isodow FROM d)<6 AND to_char(d,'MM-DD') NOT IN('01-01','04-21','05-01','09-07','10-12','11-02','11-15','12-25') AND d NOT IN(p-2,p-47,p-48,p+60); d:=d+1; END LOOP; RETURN d; END $$;
DO $$
DECLARE c record;v_n integer;v_last date;v_max integer;v_missing integer[];v_num integer;v_step integer;v_date date;v_month date;v_day integer;v_amount numeric;v_comm numeric;v_payload jsonb;v_inserted integer;v_total integer:=0;v_cards integer:=0;v_oldhash text;v_newhash text;
BEGIN
PERFORM set_config('request.jwt.claim.role','service_role',true);
PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
LOCK TABLE public.consortium_installments IN SHARE ROW EXCLUSIVE MODE;
FOR c IN SELECT * FROM public.consortium_cards WHERE id IN('00375a34-6bef-4f30-83b0-7dc25ea559b8','2ef145fc-33bd-4949-a247-dc814fef4d95','e08b5081-c2ee-4075-9215-b112cda2ff00') ORDER BY id LOOP
 IF c.status='cancelado' OR c.dia_vencimento IS NULL OR c.prazo_meses IS NULL THEN RAISE EXCEPTION 'Cota de teste inelegível'; END IF;
 SELECT count(*),max(numero_parcela),md5(string_agg(md5(to_jsonb(i)::text),'' ORDER BY id)) INTO v_n,v_max,v_oldhash FROM public.consortium_installments i WHERE card_id=c.id;
 IF (c.id='e08b5081-c2ee-4075-9215-b112cda2ff00' AND v_n<>0) OR (c.id<>'e08b5081-c2ee-4075-9215-b112cda2ff00' AND v_n<>12) THEN RAISE EXCEPTION 'Quantidade de teste inesperada'; END IF;
 SELECT data_vencimento INTO v_last FROM public.consortium_installments WHERE card_id=c.id ORDER BY numero_parcela DESC LIMIT 1;
 SELECT array_agg(n ORDER BY n) INTO v_missing FROM generate_series(1,c.prazo_meses) n WHERE NOT EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.card_id=c.id AND i.numero_parcela=n);
 v_payload:='[]'::jsonb;v_step:=0;
 FOREACH v_num IN ARRAY v_missing LOOP
  v_step:=v_step+1;
  IF v_n>0 THEN
   IF v_last IS NULL THEN RAISE EXCEPTION 'Último vencimento ausente'; END IF;
   v_month:=(date_trunc('month',v_last)+make_interval(months=>v_step))::date;
   v_day:=least(c.dia_vencimento,extract(day FROM v_month+interval '1 month - 1 day')::integer);
   v_date:=pg_temp.proximo_util_20261128(v_month+v_day-1);
  ELSE
   IF v_num=1 THEN v_date:=coalesce(c.data_contratacao,c.data_reserva,c.created_at::date);
   ELSE
    v_month:=(date_trunc('month',coalesce(c.data_contratacao,c.data_reserva,c.created_at::date))+make_interval(months=>(CASE WHEN extract(day FROM coalesce(c.data_contratacao,c.data_reserva,c.created_at::date))>16 THEN 2 ELSE 1 END)+v_num-2))::date;
    v_day:=least(c.dia_vencimento,extract(day FROM v_month+interval '1 month - 1 day')::integer);
    v_date:=pg_temp.proximo_util_20261128(v_month+v_day-1);
   END IF;
  END IF;
  v_amount:=CASE c.id WHEN '00375a34-6bef-4f30-83b0-7dc25ea559b8' THEN 388.92 WHEN '2ef145fc-33bd-4949-a247-dc814fef4d95' THEN 1520 WHEN 'e08b5081-c2ee-4075-9215-b112cda2ff00' THEN c.valor_credito/c.prazo_meses END;
  v_comm:=CASE WHEN v_num>12 THEN 0 ELSE c.valor_credito*(CASE WHEN v_num=1 THEN 0.53 WHEN v_num<=4 THEN 0.43 ELSE 0.33 END)/100 END;
  v_payload:=v_payload||jsonb_build_array(jsonb_build_object('numero_parcela',v_num,'tipo',CASE WHEN v_num=ANY(coalesce(c.parcelas_mcf_numeros,ARRAY[]::integer[])) THEN 'empresa' ELSE 'cliente' END,'valor_parcela',v_amount,'valor_comissao',v_comm,'data_vencimento',v_date,'status',CASE WHEN c.tipo_registro='reserva' THEN 'previsto' ELSE 'pendente' END,'valor_estimado',true));
 END LOOP;
 v_inserted:=public.consorcio_gerar_parcelas(c.id,v_payload);
 IF v_inserted<>cardinality(v_missing) THEN RAISE EXCEPTION 'Inserções divergentes'; END IF;
 SELECT md5(string_agg(md5(to_jsonb(i)::text),'' ORDER BY id)) INTO v_newhash FROM public.consortium_installments i WHERE card_id=c.id AND created_at<'2026-11-28 20:07:16.911006+00'::timestamptz;
 IF v_oldhash IS DISTINCT FROM v_newhash THEN RAISE EXCEPTION 'Parcela existente foi alterada'; END IF;
 v_total:=v_total+v_inserted;v_cards:=v_cards+1;
END LOOP;
IF v_total<>556 OR v_cards<>3 THEN RAISE EXCEPTION 'Teste inesperado: % parcelas em % cotas',v_total,v_cards; END IF;
END $$;