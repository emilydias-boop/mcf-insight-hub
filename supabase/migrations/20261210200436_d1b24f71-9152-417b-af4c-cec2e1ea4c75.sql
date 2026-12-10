-- Pedido de reembolso aguardando aprovação (status 'solicitado') não é reembolso efetivo: Cliente 360, selo e renovação passam a ignorá-lo.
DO $$
DECLARE f record; v_def text; v_de text := 'FROM ar_reembolsos rr WHERE rr.titulo_id=t.id)'; v_para text := 'FROM ar_reembolsos rr WHERE rr.titulo_id=t.id AND rr.status<>''solicitado'')'; n int := 0;
BEGIN
  FOR f IN SELECT p.oid, n.nspname || '.' || p.proname AS nome FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE (n.nspname, p.proname) IN (('public','cliente_360'), ('hc_private','cliente_selo'), ('hc_private','cliente_renovacao'), ('hc_private','renovacao_oportunidades_lista'))
             AND p.prosrc LIKE '%ar_reembolsos%'
  LOOP
    v_def := pg_get_functiondef(f.oid);
    IF (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de) <> 1 THEN RAISE EXCEPTION 'Trecho esperado não encontrado exatamente uma vez em %', f.nome; END IF;
    EXECUTE replace(v_def, v_de, v_para);
    n := n + 1;
  END LOOP;
  IF n <> 4 THEN RAISE EXCEPTION 'Esperava ajustar 4 funções, ajustei %', n; END IF;
END $$;