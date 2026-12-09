-- Funções da Sala de crise como estavam antes do alerta persistente (cópia para o teste isolado).
CREATE OR REPLACE FUNCTION sc_private.eh_mod(u uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN u IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=u AND r.role::text IN ('admin','moderador_sala_crise'));
END $function$;
CREATE OR REPLACE FUNCTION sc_private.pode_ver(c uuid, u uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r record;
BEGIN
  IF u IS NULL OR c IS NULL THEN RETURN false; END IF;
  IF sc_private.eh_mod(u) OR sc_private.eh_gestor(u) THEN RETURN true; END IF;
  SELECT responsavel_id, responsavel_bu INTO r FROM sala_crise_casos WHERE id=c;
  IF NOT FOUND THEN RETURN false; END IF;
  RETURN coalesce(r.responsavel_id=u, false)
      OR coalesce(r.responsavel_bu IS NOT NULL AND EXISTS (SELECT 1 FROM profiles p WHERE p.id=u AND r.responsavel_bu = ANY(coalesce(p.squad,'{}'))), false);
END $function$;
CREATE OR REPLACE FUNCTION sc_private.pode_tratar(c uuid, u uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN IF u IS NULL OR c IS NULL THEN RETURN false; END IF; RETURN sc_private.eh_mod(u) OR EXISTS (SELECT 1 FROM sala_crise_casos WHERE id=c AND responsavel_id=u); END $function$;
CREATE OR REPLACE FUNCTION sc_private.tg_imutavel()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN RAISE EXCEPTION 'Registro imutável da Sala de crise'; END $function$;
CREATE OR REPLACE FUNCTION sc_private.tg_historico()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,para,detalhe,autor_id) VALUES (NEW.id,'aberto',NEW.status,jsonb_build_object('canal',NEW.canal,'protocolo',NEW.protocolo),NEW.autor_id);
    RETURN NEW;
  END IF;
  NEW.updated_at := now();
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,de,para,autor_id) VALUES (NEW.id,'status',OLD.status,NEW.status,auth.uid());
  END IF;
  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id OR NEW.responsavel_bu IS DISTINCT FROM OLD.responsavel_bu THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,de,para,detalhe,autor_id) VALUES (NEW.id,'delegacao',
      (SELECT full_name FROM profiles WHERE id=OLD.responsavel_id),(SELECT full_name FROM profiles WHERE id=NEW.responsavel_id),
      jsonb_build_object('bu_de',OLD.responsavel_bu,'bu_para',NEW.responsavel_bu),auth.uid());
  END IF;
  IF NEW.contact_id IS DISTINCT FROM OLD.contact_id THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,de,para,autor_id) VALUES (NEW.id,'vinculo',OLD.contact_id::text,NEW.contact_id::text,auth.uid());
  END IF;
  IF NEW.mesclado_em_id IS DISTINCT FROM OLD.mesclado_em_id THEN
    INSERT INTO sala_crise_eventos(caso_id,evento,para,autor_id) VALUES (NEW.id,'mesclado',(SELECT protocolo FROM sala_crise_casos WHERE id=NEW.mesclado_em_id),auth.uid());
  END IF;
  RETURN NEW;
END $function$;
CREATE OR REPLACE FUNCTION sc_private.caso_json(c sala_crise_casos, u uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object('id',c.id,'protocolo',c.protocolo,'status',c.status,'gravidade',c.gravidade,'bu',c.bu,'produto',c.produto,
    'tipo',(SELECT nome FROM sala_crise_tipos WHERE id=c.tipo_id),'tipo_id',c.tipo_id,'canal',c.canal,'nome',c.nome,'contact_id',c.contact_id,
    'cliente',(SELECT name FROM crm_contacts WHERE id=c.contact_id),'sem_vinculo',c.contact_id IS NULL,
    'responsavel_id',c.responsavel_id,'responsavel',(SELECT full_name FROM profiles WHERE id=c.responsavel_id),'responsavel_bu',c.responsavel_bu,
    'autor',(SELECT full_name FROM profiles WHERE id=c.autor_id),'created_at',c.created_at,'delegado_em',c.delegado_em,
    'prazo_delegacao',c.prazo_delegacao,'prazo_solucao',c.prazo_solucao,'pausado_desde',c.pausado_desde,'sla_pausado_segundos',c.sla_pausado_segundos,
    'sla_delegacao_horas',c.sla_delegacao_horas,'sla_solucao_horas',c.sla_solucao_horas,
    'resolvido_em',c.resolvido_em,'encerrado_em',c.encerrado_em,'mesclado_em',(SELECT protocolo FROM sala_crise_casos WHERE id=c.mesclado_em_id),
    'pode_ver',sc_private.pode_ver(c.id,u),'pode_tratar',sc_private.pode_tratar(c.id,u))
$function$;
CREATE OR REPLACE FUNCTION sc_private.delegar(_caso uuid, _resp uuid, _bu text, _motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c record;
BEGIN
  IF NOT sc_private.eh_mod(auth.uid()) THEN RAISE EXCEPTION 'Só moderadores delegam'; END IF;
  SELECT * INTO c FROM sala_crise_casos WHERE id=_caso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF c.status IN ('encerrado','mesclado') THEN RAISE EXCEPTION 'Caso encerrado ou mesclado'; END IF;
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id=_resp) THEN RAISE EXCEPTION 'Responsável inválido'; END IF;
  IF c.delegado_em IS NOT NULL AND coalesce(trim(_motivo),'')='' THEN RAISE EXCEPTION 'Informe o motivo da redelegação'; END IF;
  UPDATE sala_crise_casos SET responsavel_id=_resp, responsavel_bu=nullif(_bu,''), moderador_id=auth.uid(),
     delegado_em=coalesce(delegado_em,now()), status=CASE WHEN status IN ('novo') THEN 'delegado' ELSE status END WHERE id=_caso;
  IF coalesce(trim(_motivo),'')<>'' THEN
    INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,'nota','Redelegação: '||trim(_motivo),auth.uid());
  END IF;
END $function$;
CREATE OR REPLACE FUNCTION sc_private.interagir(_caso uuid, _tipo text, _texto text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v uuid;
BEGIN
  IF NOT sc_private.pode_tratar(_caso, auth.uid()) THEN RAISE EXCEPTION 'Só o responsável ou a moderação registram interações'; END IF;
  IF coalesce(trim(_texto),'')='' THEN RAISE EXCEPTION 'Escreva a interação'; END IF;
  INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,_tipo,left(trim(_texto),4000),auth.uid()) RETURNING id INTO v;
  RETURN v;
END $function$;
CREATE OR REPLACE FUNCTION sc_private.mudar_status(_caso uuid, _status text, p jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c record; u uuid := auth.uid(); v_pausa int; v_mod boolean := sc_private.eh_mod(auth.uid());
BEGIN
  SELECT * INTO c FROM sala_crise_casos WHERE id=_caso FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Caso não encontrado'; END IF;
  IF _status IN ('em_tratativa','aguardando_cliente','resolvido') THEN
    IF NOT sc_private.pode_tratar(_caso,u) THEN RAISE EXCEPTION 'Só o responsável ou a moderação tratam o caso'; END IF;
    IF c.status NOT IN ('delegado','em_tratativa','aguardando_cliente','reaberto') THEN RAISE EXCEPTION 'O caso precisa estar delegado'; END IF;
  ELSIF _status='encerrado' THEN
    IF NOT v_mod THEN RAISE EXCEPTION 'Só a moderação encerra'; END IF;
    IF c.status<>'resolvido' THEN RAISE EXCEPTION 'Só casos resolvidos podem ser encerrados'; END IF;
  ELSIF _status='reaberto' THEN
    IF NOT v_mod THEN RAISE EXCEPTION 'Só a moderação reabre'; END IF;
    IF c.status NOT IN ('resolvido','encerrado') THEN RAISE EXCEPTION 'Só casos resolvidos ou encerrados podem ser reabertos'; END IF;
  ELSE RAISE EXCEPTION 'Status inválido'; END IF;
  IF _status='resolvido' AND (coalesce(trim(p->>'causa_raiz'),'')='' OR coalesce(trim(p->>'solucao'),'')='' OR coalesce(p->>'satisfeito','') NOT IN ('sim','nao','sem_retorno') OR coalesce(p->>'desfecho','') NOT IN ('retido','perdido','indefinido')) THEN
    RAISE EXCEPTION 'Para resolver, informe causa raiz, solução, satisfação e desfecho';
  END IF;
  v_pausa := c.sla_pausado_segundos;
  IF c.status='aguardando_cliente' AND _status<>'aguardando_cliente' AND c.pausado_desde IS NOT NULL THEN
    v_pausa := v_pausa + extract(epoch FROM now()-c.pausado_desde)::int;
  END IF;
  UPDATE sala_crise_casos SET
    status=_status,
    sla_pausado_segundos=v_pausa,
    pausado_desde=CASE WHEN _status='aguardando_cliente' THEN coalesce(CASE WHEN c.status='aguardando_cliente' THEN c.pausado_desde END, now()) ELSE NULL END,
    prazo_solucao=created_at+make_interval(hours=>sla_solucao_horas)+make_interval(secs=>v_pausa),
    resolvido_em=CASE WHEN _status='resolvido' THEN now() WHEN _status='reaberto' THEN NULL ELSE resolvido_em END,
    encerrado_em=CASE WHEN _status='encerrado' THEN now() WHEN _status='reaberto' THEN NULL ELSE encerrado_em END,
    causa_raiz=CASE WHEN _status='resolvido' THEN left(trim(p->>'causa_raiz'),120) ELSE causa_raiz END,
    causa_raiz_detalhe=CASE WHEN _status='resolvido' THEN left(nullif(trim(p->>'causa_raiz_detalhe'),''),2000) ELSE causa_raiz_detalhe END,
    solucao=CASE WHEN _status='resolvido' THEN left(trim(p->>'solucao'),4000) ELSE solucao END,
    satisfeito=CASE WHEN _status='resolvido' THEN p->>'satisfeito' ELSE satisfeito END,
    desfecho=CASE WHEN _status='resolvido' THEN p->>'desfecho' ELSE desfecho END
  WHERE id=_caso;
  IF coalesce(trim(p->>'nota'),'')<>'' THEN
    INSERT INTO sala_crise_interacoes(caso_id,tipo,texto,autor_id) VALUES (_caso,'nota',left(trim(p->>'nota'),4000),u);
  END IF;
END $function$;
