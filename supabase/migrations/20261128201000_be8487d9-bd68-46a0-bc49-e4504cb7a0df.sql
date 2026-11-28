CREATE FUNCTION pg_temp.proximo_util_20261128(d date) RETURNS date LANGUAGE plpgsql AS $$ DECLARE p date; BEGIN LOOP p:=public.app_pascoa(extract(year FROM d)::integer); EXIT WHEN extract(isodow FROM d)<6 AND to_char(d,'MM-DD') NOT IN('01-01','04-21','05-01','09-07','10-12','11-02','11-15','12-25') AND d NOT IN(p-2,p-47,p-48,p+60); d:=d+1; END LOOP; RETURN d; END $$;
DO $$
DECLARE c record;v_n integer;v_last date;v_missing integer[];v_num integer;v_step integer;v_date date;v_month date;v_day integer;v_amount numeric;v_comm numeric;v_payload jsonb;v_inserted integer;v_total integer:=0;v_cards integer:=0;v_oldhash text;v_newhash text;v_hash text;
BEGIN
PERFORM set_config('request.jwt.claim.role','service_role',true);PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
LOCK TABLE public.consortium_installments IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE public.consortium_cards IN SHARE MODE;
SELECT md5(string_agg(md5(to_jsonb(ca)::text),'' ORDER BY id)) INTO v_hash FROM public.consortium_cards ca;
IF v_hash<>'acb2c05a593c533172d9cb1299926800' THEN RAISE EXCEPTION 'Cartas divergiram da leitura inicial'; END IF;
FOR c IN
 SELECT ca.*,v.primeira,v.demais FROM public.consortium_cards ca LEFT JOIN (VALUES
 (120000,240,'parcelinha',508.92,388.92),(120000,200,'parcelinha',574,454),
 (130000,240,'parcelinha',551.33,421.33),(140000,240,'parcelinha',593.83,453.83),
 (150000,240,'parcelinha',636.15,486.15),(160000,240,'parcelinha',678.56,518.56),
 (200000,240,'parcelinha',848.2,648.2),(240000,240,'parcelinha',1018,778),
 (400000,240,'parcelinha',1696.67,1296.67),(500000,240,'parcelinha',2120.83,1620.83),
 (150000,240,'select',1975,475),(480000,240,'select',6320,1520),(500000,240,'select',6583.33,1583.33),
 (45000,100,'parcelinha',450,450),(50000,100,'parcelinha',500,500),(60000,100,'parcelinha',600,600),
 (140000,100,'parcelinha',1400,1400),(150000,100,'parcelinha',1500,1500),(170000,100,'parcelinha',1700,1700)
 ) v(credito,prazo,produto,primeira,demais) ON v.credito=ca.valor_credito AND v.prazo=ca.prazo_meses AND v.produto=ca.tipo_produto
 WHERE ca.status<>'cancelado' AND ca.dia_vencimento IS NOT NULL AND ca.prazo_meses IS NOT NULL AND ca.id<='8316d63f-6f57-42e6-a592-d68e86b01489'::uuid
 AND (SELECT count(*) FROM public.consortium_installments i WHERE i.card_id=ca.id)<ca.prazo_meses ORDER BY ca.id
LOOP
 IF c.primeira IS NULL OR c.demais IS NULL OR c.condicao_pagamento IS DISTINCT FROM '50' OR coalesce(c.inclui_seguro_vida,false) OR c.dia_vencimento NOT BETWEEN 1 AND 31 OR c.prazo_meses NOT IN(100,200,240) THEN RAISE EXCEPTION 'Parâmetros inesperados na cota %',c.id; END IF;
 SELECT count(*),md5(string_agg(md5(to_jsonb(i)::text),'' ORDER BY id)) INTO v_n,v_oldhash FROM public.consortium_installments i WHERE card_id=c.id;
 SELECT data_vencimento INTO v_last FROM public.consortium_installments WHERE card_id=c.id ORDER BY numero_parcela DESC LIMIT 1;
 IF v_n=0 OR v_last IS NULL THEN RAISE EXCEPTION 'Cota sem último vencimento'; END IF;
 SELECT array_agg(n ORDER BY n) INTO v_missing FROM generate_series(1,c.prazo_meses) n WHERE NOT EXISTS(SELECT 1 FROM public.consortium_installments i WHERE i.card_id=c.id AND i.numero_parcela=n);
 IF cardinality(v_missing)<>c.prazo_meses-v_n THEN RAISE EXCEPTION 'Duplicação ou parcela fora do prazo'; END IF;
 v_payload:='[]'::jsonb;v_step:=0;
 FOREACH v_num IN ARRAY v_missing LOOP
  IF v_num<=12 AND c.id NOT IN('673f3294-6a05-4e9f-b9fe-d1607143f715','9cd67e3e-9f5d-4940-bd65-7fb7a8efbfd0') THEN RAISE EXCEPTION 'Lacuna inicial inesperada'; END IF;
  v_step:=v_step+1;v_month:=(date_trunc('month',v_last)+make_interval(months=>v_step))::date;
  v_day:=least(c.dia_vencimento,extract(day FROM v_month+interval '1 month - 1 day')::integer);
  v_date:=pg_temp.proximo_util_20261128(v_month+v_day-1);
  v_amount:=CASE WHEN (c.tipo_produto='select' AND v_num=1) OR (c.tipo_produto<>'select' AND v_num<=12) THEN c.primeira ELSE c.demais END;
  v_comm:=CASE WHEN c.tipo_produto='select' THEN 0 WHEN v_num>12 THEN 0 ELSE c.valor_credito*(CASE WHEN v_num=1 THEN 0.53 WHEN v_num<=4 THEN 0.43 ELSE 0.33 END)/100 END;
  v_payload:=v_payload||jsonb_build_array(jsonb_build_object('numero_parcela',v_num,'tipo',CASE WHEN v_num=ANY(coalesce(c.parcelas_mcf_numeros,ARRAY[]::integer[])) THEN 'empresa' ELSE 'cliente' END,'valor_parcela',v_amount,'valor_comissao',v_comm,'data_vencimento',v_date,'status',CASE WHEN c.tipo_registro='reserva' THEN 'previsto' ELSE 'pendente' END,'valor_estimado',true));
 END LOOP;
 v_inserted:=public.consorcio_gerar_parcelas(c.id,v_payload);
 IF v_inserted<>cardinality(v_missing) THEN RAISE EXCEPTION 'Inserções divergentes'; END IF;
 SELECT md5(string_agg(md5(to_jsonb(i)::text),'' ORDER BY id)) INTO v_newhash FROM public.consortium_installments i WHERE card_id=c.id AND created_at<'2026-11-28 20:07:16.911006+00'::timestamptz;
 IF v_oldhash IS DISTINCT FROM v_newhash THEN RAISE EXCEPTION 'Parcela existente foi alterada'; END IF;
 v_total:=v_total+v_inserted;v_cards:=v_cards+1;
END LOOP;
IF v_total<>28391 OR v_cards<>134 THEN RAISE EXCEPTION 'Lote inesperado: % parcelas em % cotas',v_total,v_cards; END IF;
SELECT md5(string_agg(md5(to_jsonb(i)::text),'' ORDER BY id)) INTO v_hash FROM public.consortium_installments i WHERE created_at<'2026-11-28 20:07:16.911006+00'::timestamptz;
IF v_hash<>'d56cdc27259f4f1b360a4b28f59cf049' THEN RAISE EXCEPTION 'Parcelas anteriores foram alteradas'; END IF;
END $$;