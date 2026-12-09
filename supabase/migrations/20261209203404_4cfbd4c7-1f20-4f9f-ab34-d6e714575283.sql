-- RH/Governança: contratos PJ, PDI por função e 1:1 mensal. Somente aditivo.

CREATE OR REPLACE FUNCTION gov_private.nome_norm(t text) RETURNS text LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT nullif(btrim(regexp_replace(lower(public.unaccent(coalesce(t,''))), '\s+', ' ', 'g')), '') $$;

-- A coluna "Documento" manda: devolve função, BU, etapa e a chave do modelo de PDI.
CREATE OR REPLACE FUNCTION gov_private.contrato_funcao(p_documento text) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN d LIKE 'distrato%' THEN jsonb_build_object('funcao',NULL,'bu',NULL,'etapa',NULL,'modelo',NULL)
    WHEN d LIKE 'v2 sdr r01 incorporador%' THEN jsonb_build_object('funcao','SDR R01','bu','Incorporador','etapa','R01','modelo','sdr_r01_incorporador')
    WHEN d LIKE 'v2 sdr r02 incorporador%' THEN jsonb_build_object('funcao','SDR R02','bu','Incorporador','etapa','R02','modelo','sdr_r02_incorporador')
    WHEN d LIKE 'v2 sdr consorcio%' THEN jsonb_build_object('funcao','SDR','bu','Consórcio','etapa','—','modelo','sdr_consorcio')
    WHEN d LIKE 'v2 closer r01 incorporador%' THEN jsonb_build_object('funcao','Closer R01','bu','Incorporador','etapa','R01','modelo','closer_r01_incorporador')
    WHEN d LIKE 'v2 closer r02 incorporador%' THEN jsonb_build_object('funcao','Closer R02','bu','Incorporador','etapa','R02','modelo','closer_r02_incorporador')
    WHEN d LIKE 'v2 closer consorcio%' THEN jsonb_build_object('funcao','Closer','bu','Consórcio','etapa','—','modelo','closer_consorcio')
    WHEN d LIKE 'v2 closer mcf solar%' THEN jsonb_build_object('funcao','Closer','bu','MCF Solar','etapa','—','modelo','closer_mcf_solar')
    WHEN d LIKE 'sdr nivel%' THEN jsonb_build_object('funcao','SDR (modelo antigo)','bu',NULL,'etapa','—','modelo',NULL)
    WHEN d LIKE 'closer nivel%' THEN jsonb_build_object('funcao','Closer (modelo antigo)','bu',NULL,'etapa','—','modelo',NULL)
    ELSE jsonb_build_object('funcao',NULL,'bu',NULL,'etapa',NULL,'modelo',NULL) END
  FROM (SELECT gov_private.nome_norm(p_documento) d) x $$;

-- ===================== 1) Contratos PJ =====================
CREATE TABLE public.gov_contratos_pj (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  pessoa_chave text NOT NULL,
  parceiro_nome text NOT NULL,
  documento text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('contrato_v1','contrato_v2','distrato')),
  funcao text, bu text, etapa text, modelo_chave text,
  substituicao boolean NOT NULL DEFAULT false,
  cabecalho text, nivel_politica text,
  assinado_em date NOT NULL,
  inicio_vigencia date,
  rescisao_em date,
  remuneracao_fixa numeric(12,2),
  remuneracao_variavel text,
  pasta text,
  arquivo text NOT NULL UNIQUE,
  storage_path text,
  document_id uuid REFERENCES public.employee_documents(id) ON DELETE SET NULL,
  vinculo_status text NOT NULL DEFAULT 'pendente' CHECK (vinculo_status IN ('vinculado','pendente','divergente')),
  observacao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gov_contratos_pj_employee_idx ON public.gov_contratos_pj (employee_id);
CREATE INDEX gov_contratos_pj_pessoa_idx ON public.gov_contratos_pj (pessoa_chave);
CREATE INDEX gov_contratos_pj_document_idx ON public.gov_contratos_pj (document_id);
GRANT SELECT ON public.gov_contratos_pj TO authenticated;
GRANT ALL ON public.gov_contratos_pj TO service_role;
ALTER TABLE public.gov_contratos_pj ENABLE ROW LEVEL SECURITY;
-- Valores de contrato: só admin/RH; o colaborador lê apenas os próprios.
CREATE POLICY gov_contratos_pj_ler ON public.gov_contratos_pj FOR SELECT TO authenticated
  USING (public.gov_is_rh_admin(auth.uid()) OR employee_id IN (SELECT e.id FROM public.employees e WHERE e.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION gov_private.contratos_preparar() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE f jsonb := gov_private.contrato_funcao(NEW.documento);
BEGIN
  NEW.funcao := f->>'funcao'; NEW.bu := f->>'bu'; NEW.etapa := f->>'etapa'; NEW.modelo_chave := f->>'modelo';
  NEW.substituicao := gov_private.nome_norm(NEW.documento) LIKE '%(substituicao)%';
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER gov_contratos_pj_preparar BEFORE INSERT OR UPDATE ON public.gov_contratos_pj FOR EACH ROW EXECUTE FUNCTION gov_private.contratos_preparar();

CREATE OR REPLACE FUNCTION gov_private.contratos_auditar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.audit_logs(action, table_name, record_id, old_data, new_data, user_id)
  VALUES (TG_OP, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END, CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END, auth.uid());
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER gov_contratos_pj_audit AFTER INSERT OR UPDATE OR DELETE ON public.gov_contratos_pj FOR EACH ROW EXECUTE FUNCTION gov_private.contratos_auditar();

INSERT INTO public.gov_contratos_pj (pessoa_chave,parceiro_nome,documento,tipo,assinado_em,inicio_vigencia,rescisao_em,cabecalho,nivel_politica,remuneracao_fixa,remuneracao_variavel,pasta,arquivo,observacao) VALUES
('bruno de souza albuquerque','Bruno de Souza Albuquerque','v2 Closer Consorcio','contrato_v2','2026-09-09','2026-09-01',NULL,'Closer · BU Consórcio (Efeito Alavanca)','Closer 01',4900.00,'R$ 2.100,00','1 Contratos - parceiros ativos','Bruno de Souza Albuquerque - v2 Closer Consorcio - 2026-09-09.pdf',NULL),
('caroline aparecida teixeira correa panhan','Caroline Aparecida Teixeira Corrêa Panhan','SDR Nivel 02','contrato_v1','2026-05-14','2025-10-01',NULL,NULL,'SDR nível 02',3150.00,'R$ 1.350,00','1 Contratos - parceiros ativos','Caroline Aparecida Teixeira Corrêa Panhan - SDR Nivel 02 - 2026-05-14.pdf',NULL),
('caroline aparecida teixeira correa panhan','Caroline Aparecida Teixeira Corrêa Panhan','SDR Nivel 03','contrato_v1','2026-05-14','2026-02-01',NULL,NULL,'SDR nível 03',3500.00,'R$ 1.500,00','1 Contratos - parceiros ativos','Caroline Aparecida Teixeira Corrêa Panhan - SDR Nivel 03 - 2026-05-14.pdf','Quadro resumo cita "(SDR nível 01)" na variável; considerado nível 03 conforme a coluna Documento.'),
('caroline aparecida teixeira correa panhan','Caroline Aparecida Teixeira Corrêa Panhan','v2 SDR R01 Incorporador (substituicao)','contrato_v2','2026-09-08','2026-03-01',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR03',2500.00,'15% base comissionável','1 Contratos - parceiros ativos','Caroline Aparecida Teixeira Corrêa Panhan - v2 SDR R01 Incorporador (substituicao) - 2026-09-08.pdf',NULL),
('cleiton anacleto lima','Cleiton Anacleto Lima','SDR Nivel 02','contrato_v1','2026-05-27','2026-01-05',NULL,NULL,'SDR nível 02',3150.00,'R$ 1.350,00','1 Contratos - parceiros ativos','Cleiton Anacleto Lima - SDR Nivel 02 - 2026-05-27.pdf',NULL),
('cleiton anacleto lima','Cleiton Anacleto Lima','SDR Nivel 01','contrato_v1','2026-05-27','2025-05-27',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','1 Contratos - parceiros ativos','Cleiton Anacleto Lima - SDR Nivel 01 - 2026-05-27.pdf',NULL),
('cleiton anacleto lima','Cleiton Anacleto Lima','v2 SDR Consorcio (substituicao)','contrato_v2','2026-09-09','2026-08-10',NULL,'SDR · BU Consórcio (Efeito Alavanca)','SDR05',4200.00,'R$ 1.800,00','1 Contratos - parceiros ativos','Cleiton Anacleto Lima - v2 SDR Consorcio (substituicao) - 2026-09-09.pdf',NULL),
('elnathan goncalves do nascimento','Elnathan Gonçalves do Nascimento','v2 Closer MCF Solar','contrato_v2','2026-09-15','2026-09-15',NULL,'Closer · BU MCF Solar','Closer 01',4900.00,'R$ 2.100,00','1 Contratos - parceiros ativos','Elnathan Gonçalves do Nascimento - v2 Closer MCF Solar - 2026-09-15.pdf',NULL),
('ithaline clara dos santos','Ithaline Clara dos Santos','SDR Nivel 01','contrato_v1','2026-05-27','2026-01-12',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','1 Contratos - parceiros ativos','Ithaline Clara dos Santos - SDR Nivel 01 - 2026-05-27.pdf','Ativa só com contrato do modelo antigo — migração para modelo v2 pendente.'),
('jessica martins marques','Jéssica Martins Marques','v2 Closer R02 Incorporador','contrato_v2','2026-10-05','2026-06-01',NULL,'Closer · BU Incorporador MCF · Reunião 02 (R02)','Closer R02',5400.00,'R$ 2.600,00','1 Contratos - parceiros ativos','Jéssica Martins Marques - v2 Closer R02 Incorporador - 2026-10-05.pdf',NULL),
('joao pedro martins vieira','João Pedro Martins Vieira','Closer Nivel 01','contrato_v1','2026-05-27','2025-12-01',NULL,NULL,'CLOSER nível 01',4900.00,'R$ 2.100,00','1 Contratos - parceiros ativos','João Pedro Martins Vieira - Closer Nivel 01 - 2026-05-27.pdf',NULL),
('joao pedro martins vieira','João Pedro Martins Vieira','Closer Nivel 02','contrato_v1','2026-05-27','2026-04-01',NULL,NULL,'CLOSER nível 02',5600.00,'R$ 2.400,00','1 Contratos - parceiros ativos','João Pedro Martins Vieira - Closer Nivel 02 - 2026-05-27.pdf',NULL),
('joao pedro martins vieira','João Pedro Martins Vieira','v2 Closer R01 Incorporador','contrato_v2','2026-09-03','2026-09-01',NULL,'Closer · BU Incorporador MCF · Reunião 01 (R01)','Closer 02',3500.00,'15% base comissionável','1 Contratos - parceiros ativos','João Pedro Martins Vieira - v2 Closer R01 Incorporador - 2026-09-03.pdf',NULL),
('julia caroline de souza silva','Julia Caroline de Souza Silva','SDR Nivel 02','contrato_v1','2026-05-15','2026-02-02',NULL,NULL,'SDR nível 02',3150.00,'R$ 1.350,00','1 Contratos - parceiros ativos','Julia Caroline de Souza Silva - SDR Nivel 02 - 2026-05-15.pdf',NULL),
('julia caroline de souza silva','Julia Caroline de Souza Silva','v2 SDR R01 Incorporador (substituicao)','contrato_v2','2026-09-08','2026-02-01',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR02',2250.00,'15% base comissionável','1 Contratos - parceiros ativos','Julia Caroline de Souza Silva - v2 SDR R01 Incorporador (substituicao) - 2026-09-08.pdf',NULL),
('julio caetano pinto','Julio Caetano Pinto','v2 Closer R01 Incorporador','contrato_v2','2026-09-08','2026-02-01',NULL,'Closer · BU Incorporador MCF · Reunião 01 (R01)','Closer 02',3500.00,'15% base comissionável','1 Contratos - parceiros ativos','Julio Caetano Pinto - v2 Closer R01 Incorporador - 2026-09-08.pdf',NULL),
('kariny maria guilherme caldas','Kariny Maria Guilherme Caldas','v2 SDR R01 Incorporador','contrato_v2','2026-09-15','2026-08-12',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR01',2000.00,'15% base comissionável','1 Contratos - parceiros ativos','Kariny Maria Guilherme Caldas - v2 SDR R01 Incorporador - 2026-09-15.pdf',NULL),
('leticia correia faustino','Leticia Correia Faustino','v2 SDR R01 Incorporador','contrato_v2','2026-09-09','2026-09-01',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR05',3000.00,'15% base comissionável','1 Contratos - parceiros ativos','Leticia Correia Faustino - v2 SDR R01 Incorporador - 2026-09-09.pdf',NULL),
('mayara souza bernasconi','Mayara Souza Bernasconi','SDR Nivel 01','contrato_v1','2026-05-14','2026-03-10',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','1 Contratos - parceiros ativos','Mayara Souza Bernasconi - SDR Nivel 01 - 2026-05-14.pdf',NULL),
('mayara souza bernasconi','Mayara Souza Bernasconi','v2 Closer R01 Incorporador','contrato_v2','2026-09-08',NULL,NULL,'Closer · BU Incorporador MCF · Reunião 01 (R01)','Closer 01',3000.00,'15% base comissionável','1 Contratos - parceiros ativos','Mayara Souza Bernasconi - v2 Closer R01 Incorporador - 2026-09-08.pdf','Data de início em branco na cláusula 6.1 — pendência de correção contratual.'),
('millena mikelly moreira da silva vieira','Millena Mikelly Moreira da Silva Vieira','SDR Nivel 01','contrato_v1','2026-05-15','2026-05-11',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','1 Contratos - parceiros ativos','Millena Mikelly Moreira da Silva Vieira - SDR Nivel 01 - 2026-05-15.pdf',NULL),
('millena mikelly moreira da silva vieira','Millena Mikelly Moreira da Silva Vieira','v2 SDR R01 Incorporador (substituicao)','contrato_v2','2026-09-08','2026-07-01',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR02',2250.00,'15% base comissionável','1 Contratos - parceiros ativos','Millena Mikelly Moreira da Silva Vieira - v2 SDR R01 Incorporador (substituicao) - 2026-09-08.pdf',NULL),
('muriel aparecido valerio robles mindin','Muriel Aparecido Valério Robles Mindin','v2 SDR R01 Incorporador','contrato_v2','2026-09-02','2026-08-17',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR01',2000.00,'15% base comissionável','1 Contratos - parceiros ativos','Muriel Aparecido Valério Robles Mindin - v2 SDR R01 Incorporador - 2026-09-02.pdf',NULL),
('nicola segantin ricci','Nicola Segantin Ricci','SDR Nivel 01','contrato_v1','2026-05-15','2026-04-22',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','1 Contratos - parceiros ativos','Nicola Segantin Ricci - SDR Nivel 01 - 2026-05-15.pdf',NULL),
('nicola segantin ricci','Nicola Segantin Ricci','v2 SDR R02 Incorporador (substituicao)','contrato_v2','2026-09-17','2026-09-17',NULL,'SDR · BU Incorporador MCF · Reunião 02 (R02)','SDR 03 (R02)',3500.00,'R$ 1.500,00','1 Contratos - parceiros ativos','Nicola Segantin Ricci - v2 SDR R02 Incorporador (substituicao) - 2026-09-17.pdf',NULL),
('rodrigo dos santos martinho','Rodrigo dos Santos Martinho','v2 Closer R01 Incorporador','contrato_v2','2026-09-08','2026-09-01',NULL,'Closer · BU Incorporador MCF · Reunião 01 (R01)','Closer 01',3000.00,'15% base comissionável','1 Contratos - parceiros ativos','Rodrigo dos Santos Martinho - v2 Closer R01 Incorporador - 2026-09-08.pdf','Promoção: SDR R01 (início 13/08/2026) → Closer R01 (início 01/09/2026); função atual = Closer R01.'),
('rodrigo dos santos martinho','Rodrigo dos Santos Martinho','v2 SDR R01 Incorporador','contrato_v2','2026-09-08','2026-08-13',NULL,'SDR · BU Incorporador MCF · Reunião 01 (R01)','SDR01',2000.00,'15% base comissionável','1 Contratos - parceiros ativos','Rodrigo dos Santos Martinho - v2 SDR R01 Incorporador - 2026-09-08.pdf','Promoção: SDR R01 (início 13/08/2026) → Closer R01 (início 01/09/2026); função atual = Closer R01.'),
('alexsandro dias dos santos','Alexsandro Dias dos Santos','SDR Nivel 01','contrato_v1','2026-05-15','2026-01-23',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','2 Contratos - ex-parceiros','Alexsandro Dias dos Santos - SDR Nivel 01 - 2026-05-15.pdf',NULL),
('andre de castro franca nucci','André de Castro França Nucci','Closer Nivel 01','contrato_v1','2026-06-12','2026-05-07',NULL,NULL,'CLOSER nível 01',4900.00,'R$ 2.100,00','2 Contratos - ex-parceiros','André de Castro França Nucci - Closer Nivel 01 - 2026-06-12.pdf',NULL),
('antony elias monteiro da silva','Antony Elias Monteiro da Silva','SDR Nivel 01','contrato_v1','2026-05-15','2025-08-08',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','2 Contratos - ex-parceiros','Antony Elias Monteiro da Silva - SDR Nivel 01 - 2026-05-15.pdf','Antony Elias Barbosa da Silva (distrato) e Antony Elias Monteiro da Silva (contrato) são a mesma pessoa (CNPJ 62.632.125/0001-91); sobrenome divergente nos documentos.'),
('caroline rodrigues de souza alves','Caroline Rodrigues de Souza Alves','SDR Nivel 02','contrato_v1','2026-05-15','2026-02-01',NULL,NULL,'SDR nível 02',3150.00,'R$ 1.350,00','2 Contratos - ex-parceiros','Caroline Rodrigues de Souza Alves - SDR Nivel 02 - 2026-05-15.pdf',NULL),
('elienai de oliveira damasceno','Elienai de Oliveira Damasceno','SDR Nivel 01','contrato_v1','2026-05-27','2026-05-27',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','2 Contratos - ex-parceiros','Elienai de Oliveira Damasceno - SDR Nivel 01 - 2026-05-27.pdf',NULL),
('giulio carlo carotti','Giulio Carlo Carotti','v2 Closer MCF Solar','contrato_v2','2026-09-02','2026-07-30',NULL,'Closer · BU MCF Solar','Closer 01',4900.00,'R$ 2.100,00','2 Contratos - ex-parceiros','Giulio Carlo Carotti - v2 Closer MCF Solar - 2026-09-02.pdf',NULL),
('leticia nunes dos santos','Leticia Nunes dos Santos','SDR Nivel 02','contrato_v1','2026-05-25','2026-02-01',NULL,NULL,'SDR nível 02',3150.00,'R$ 1.350,00','2 Contratos - ex-parceiros','Leticia Nunes dos Santos - SDR Nivel 02 - 2026-05-25.pdf',NULL),
('robert roger santos gusmao','Robert Roger Santos Gusmão','SDR Nivel 01','contrato_v1','2026-05-15','2026-02-02',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','2 Contratos - ex-parceiros','Robert Roger Santos Gusmão - SDR Nivel 01 - 2026-05-15.pdf',NULL),
('ygor ferreira macedo','Ygor Ferreira Macedo','SDR Nivel 01','contrato_v1','2026-05-27','2026-01-23',NULL,NULL,'SDR nível 01',2800.00,'R$ 1.200,00','2 Contratos - ex-parceiros','Ygor Ferreira Macedo - SDR Nivel 01 - 2026-05-27.pdf',NULL),
('alexsandro dias dos santos','Alexsandro Dias dos Santos','Distrato','distrato','2026-05-27','2026-01-23','2026-05-25',NULL,NULL,NULL,NULL,'3 Distratos','Alexsandro Dias dos Santos - Distrato - 2026-05-27.pdf',NULL),
('andre dos santos duarte','André dos Santos Duarte','Distrato v2','distrato','2026-09-04','2026-04-01','2026-09-04',NULL,NULL,NULL,NULL,'3 Distratos','André dos Santos Duarte - Distrato v2 - 2026-09-04.pdf','Só há distrato no pacote (contrato original não enviado).'),
('antony elias monteiro da silva','Antony Elias Barbosa da Silva','Distrato','distrato','2026-05-25','2025-08-08','2026-05-19',NULL,NULL,NULL,NULL,'3 Distratos','Antony Elias Barbosa da Silva - Distrato - 2026-05-25.pdf','Antony Elias Barbosa da Silva (distrato) e Antony Elias Monteiro da Silva (contrato) são a mesma pessoa (CNPJ 62.632.125/0001-91); sobrenome divergente nos documentos.'),
('caroline rodrigues de souza alves','Caroline Rodrigues de Souza Alves','Distrato','distrato','2026-05-25','2025-09-24','2026-05-19',NULL,NULL,NULL,NULL,'3 Distratos','Caroline Rodrigues de Souza Alves - Distrato - 2026-05-25.pdf',NULL),
('giulio carlo carotti','Giulio Carlo Carotti','Distrato v2','distrato','2026-09-15','2026-07-30','2026-09-11',NULL,NULL,NULL,NULL,'3 Distratos','Giulio Carlo Carotti - Distrato v2 - 2026-09-15.pdf',NULL),
('robert roger santos gusmao','Robert Roger Santos Gusmão','Distrato','distrato','2026-05-25','2026-02-02','2026-05-22',NULL,NULL,NULL,NULL,'3 Distratos','Robert Roger Santos Gusmão - Distrato - 2026-05-25.pdf',NULL),
('thaynar dos santos tavares vaz','Thaynar dos Santos Tavares Vaz','Distrato','distrato','2026-05-26','2025-05-05','2026-05-20',NULL,NULL,NULL,NULL,'3 Distratos','Thaynar dos Santos Tavares Vaz - Distrato - 2026-05-26.pdf','Só há distrato no pacote (contrato original não enviado).'),
('victoria da silva paz','Victoria da Silva Paz','Distrato','distrato','2026-05-30','2026-01-23','2026-05-22',NULL,NULL,NULL,NULL,'3 Distratos','Victoria da Silva Paz - Distrato - 2026-05-30.pdf','Só há distrato no pacote (contrato original não enviado).'),
('william ferreira do nascimento','William Ferreira do Nascimento','Distrato v2','distrato','2026-09-01','2026-04-01','2026-09-01',NULL,NULL,NULL,NULL,'3 Distratos','William Ferreira do Nascimento - Distrato v2 - 2026-09-01.pdf','Só há distrato no pacote (contrato original não enviado).');


-- Uma linha por pessoa: função atual = contrato não-distrato mais recente (assinatura; empate → maior início).
CREATE OR REPLACE FUNCTION gov_private.contratos_pessoas()
RETURNS TABLE(pessoa_chave text, employee_id uuid, parceiro_nome text, vinculo_status text, status_contratual text,
  documento_atual text, funcao_atual text, bu_atual text, etapa_atual text, nivel_atual text, modelo_chave text,
  admissao_sugerida date, admissao_fonte text, rescisao_em date, so_modelo_antigo boolean, total int, anexados int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH g AS (
    SELECT c.pessoa_chave,
      (array_agg(c.employee_id) FILTER (WHERE c.employee_id IS NOT NULL))[1] employee_id,
      (array_agg(c.parceiro_nome ORDER BY (c.tipo='distrato'), c.assinado_em DESC))[1] parceiro_nome,
      CASE WHEN bool_or(c.vinculo_status='pendente') THEN 'pendente' WHEN bool_or(c.vinculo_status='divergente') THEN 'divergente' ELSE 'vinculado' END vinculo_status,
      max(c.rescisao_em) rescisao_em,
      max(c.assinado_em) FILTER (WHERE c.tipo<>'distrato') ultimo_contrato,
      bool_or(c.pasta LIKE '1 %') pasta_ativos,
      bool_or(c.tipo='contrato_v1') AND NOT bool_or(c.tipo='contrato_v2') so_modelo_antigo,
      min(c.inicio_vigencia) admissao_sugerida,
      count(*)::int total, count(c.storage_path)::int anexados
    FROM public.gov_contratos_pj c GROUP BY c.pessoa_chave)
  SELECT g.pessoa_chave, g.employee_id, g.parceiro_nome, g.vinculo_status,
    CASE WHEN g.rescisao_em IS NOT NULL AND (g.ultimo_contrato IS NULL OR a.inicio_vigencia IS NULL OR a.inicio_vigencia <= g.rescisao_em) THEN 'distrato'
         WHEN g.pasta_ativos THEN 'ativo' ELSE 'ex_parceiro' END,
    a.documento, a.funcao, a.bu, a.etapa, a.nivel_politica, a.modelo_chave,
    g.admissao_sugerida, f.documento, g.rescisao_em, g.so_modelo_antigo, g.total, g.anexados
  FROM g
  LEFT JOIN LATERAL (SELECT c.* FROM public.gov_contratos_pj c WHERE c.pessoa_chave=g.pessoa_chave AND c.tipo<>'distrato'
    ORDER BY c.assinado_em DESC, c.inicio_vigencia DESC NULLS LAST, c.id LIMIT 1) a ON true
  LEFT JOIN LATERAL (SELECT c.documento FROM public.gov_contratos_pj c WHERE c.pessoa_chave=g.pessoa_chave AND c.inicio_vigencia=g.admissao_sugerida
    ORDER BY (c.tipo='distrato'), c.assinado_em, c.id LIMIT 1) f ON true $$;

-- Preenche admissão só quando vazia; demissão só quando vazia e o cadastro já está desligado. Nunca muda status.
CREATE OR REPLACE FUNCTION gov_private.contratos_aplicar_datas(p_employee uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record; v_adm int := 0; v_dem int := 0;
BEGIN
  FOR r IN SELECT p.*, e.data_admissao, e.data_demissao, e.status FROM gov_private.contratos_pessoas() p
           JOIN public.employees e ON e.id = p.employee_id
           WHERE p.vinculo_status = 'vinculado' AND (p_employee IS NULL OR p.employee_id = p_employee) LOOP
    IF r.data_admissao IS NULL AND r.admissao_sugerida IS NOT NULL THEN
      UPDATE public.employees SET data_admissao = r.admissao_sugerida WHERE id = r.employee_id AND data_admissao IS NULL;
      INSERT INTO public.audit_logs(action, table_name, record_id, old_data, new_data, user_id)
      VALUES ('gov_contrato_admissao_preenchida','employees',r.employee_id,jsonb_build_object('data_admissao',NULL),
        jsonb_build_object('data_admissao',r.admissao_sugerida,'fonte',r.admissao_fonte),auth.uid());
      v_adm := v_adm + 1;
    END IF;
    IF r.data_demissao IS NULL AND r.rescisao_em IS NOT NULL AND r.status = 'desligado' AND r.status_contratual = 'distrato' THEN
      UPDATE public.employees SET data_demissao = r.rescisao_em WHERE id = r.employee_id AND data_demissao IS NULL AND status = 'desligado';
      INSERT INTO public.audit_logs(action, table_name, record_id, old_data, new_data, user_id)
      VALUES ('gov_contrato_demissao_preenchida','employees',r.employee_id,jsonb_build_object('data_demissao',NULL),
        jsonb_build_object('data_demissao',r.rescisao_em,'fonte','distrato'),auth.uid());
      v_dem := v_dem + 1;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('admissoes_preenchidas',v_adm,'demissoes_preenchidas',v_dem);
END $$;

-- Casa pelo nome completo normalizado; senão primeiro+último nome (fica "divergente" até o RH confirmar); ambíguo ou sem par → pendente.
CREATE OR REPLACE FUNCTION gov_private.contratos_vincular_core() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record; v_ids uuid[]; v_ok int := 0; v_div int := 0; v_pend int := 0;
BEGIN
  FOR r IN SELECT c.pessoa_chave, array_agg(DISTINCT gov_private.nome_norm(c.parceiro_nome)) nomes
           FROM public.gov_contratos_pj c GROUP BY c.pessoa_chave HAVING bool_and(c.employee_id IS NULL) LOOP
    SELECT array_agg(e.id) INTO v_ids FROM public.employees e WHERE gov_private.nome_norm(e.nome_completo) = ANY(r.nomes);
    IF cardinality(v_ids) = 1 THEN
      UPDATE public.gov_contratos_pj SET employee_id = v_ids[1], vinculo_status = 'vinculado' WHERE pessoa_chave = r.pessoa_chave;
      v_ok := v_ok + 1; CONTINUE;
    END IF;
    IF v_ids IS NULL THEN
      SELECT array_agg(DISTINCT e.id) INTO v_ids FROM public.employees e, unnest(r.nomes) n
       WHERE split_part(gov_private.nome_norm(e.nome_completo),' ',1) = split_part(n,' ',1)
         AND (regexp_split_to_array(gov_private.nome_norm(e.nome_completo),' '))[array_upper(regexp_split_to_array(gov_private.nome_norm(e.nome_completo),' '),1)]
           = (regexp_split_to_array(n,' '))[array_upper(regexp_split_to_array(n,' '),1)];
      IF cardinality(v_ids) = 1 THEN
        UPDATE public.gov_contratos_pj SET employee_id = v_ids[1], vinculo_status = 'divergente' WHERE pessoa_chave = r.pessoa_chave;
        v_div := v_div + 1; CONTINUE;
      END IF;
    END IF;
    v_pend := v_pend + 1;
  END LOOP;
  RETURN jsonb_build_object('vinculados',v_ok,'divergentes',v_div,'pendentes',v_pend);
END $$;

-- ===================== 3) PDI por função =====================
CREATE TABLE public.gov_pdi_modelos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chave text NOT NULL,
  funcao text NOT NULL, bu text NOT NULL, etapa text NOT NULL DEFAULT '—',
  versao int NOT NULL DEFAULT 1,
  objetivo text NOT NULL DEFAULT '',
  competencias jsonb NOT NULL DEFAULT '[]'::jsonb,
  trilha_niveis jsonb NOT NULL DEFAULT '[]'::jsonb,
  acoes_70_20_10 jsonb NOT NULL DEFAULT '{}'::jsonb,
  indicadores jsonb NOT NULL DEFAULT '[]'::jsonb,
  criterios_progressao text NOT NULL DEFAULT '',
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chave, versao)
);
GRANT SELECT ON public.gov_pdi_modelos TO authenticated;
GRANT ALL ON public.gov_pdi_modelos TO service_role;
ALTER TABLE public.gov_pdi_modelos ENABLE ROW LEVEL SECURITY;
CREATE POLICY gov_pdi_modelos_ler ON public.gov_pdi_modelos FOR SELECT TO authenticated USING (true);
CREATE TRIGGER gov_pdi_modelos_audit AFTER INSERT OR UPDATE OR DELETE ON public.gov_pdi_modelos FOR EACH ROW EXECUTE FUNCTION gov_private.contratos_auditar();

CREATE TABLE public.gov_pdi_atribuicoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  modelo_id uuid NOT NULL REFERENCES public.gov_pdi_modelos(id),
  pdi_id uuid NOT NULL REFERENCES public.employee_pdi(id) ON DELETE CASCADE,
  ciclo text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, ciclo)
);
CREATE INDEX gov_pdi_atribuicoes_modelo_idx ON public.gov_pdi_atribuicoes (modelo_id);
CREATE INDEX gov_pdi_atribuicoes_pdi_idx ON public.gov_pdi_atribuicoes (pdi_id);
GRANT SELECT ON public.gov_pdi_atribuicoes TO authenticated;
GRANT ALL ON public.gov_pdi_atribuicoes TO service_role;
ALTER TABLE public.gov_pdi_atribuicoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY gov_pdi_atribuicoes_ler ON public.gov_pdi_atribuicoes FOR SELECT TO authenticated
  USING (public.gov_is_rh_admin(auth.uid()) OR employee_id IN (SELECT e.id FROM public.employees e WHERE e.user_id = auth.uid()));

INSERT INTO public.gov_pdi_modelos (chave,funcao,bu,etapa,versao,objetivo,competencias,trilha_niveis,acoes_70_20_10,indicadores,criterios_progressao) VALUES
('sdr_r01_incorporador','SDR R01','Incorporador','R01',1,'Qualificar leads de marketing e agendar R01 com qualidade (ponto de entrada da trilha).','["Diagnóstico e qualificação (BANT adaptado ao imobiliário)", "Cadência multicanal (ligação e WhatsApp)", "Registro impecável no CRM", "Gestão de agenda e no-show", "Comunicação e escuta", "Resiliência e disciplina"]'::jsonb,'["SDR01", "SDR02", "SDR03", "SDR04", "SDR05", "Closer R01"]'::jsonb,'{"70": "Prática com metas semanais de agendamento e revisão de gravações.", "20": "Shadowing de Closer R01 e role-play quinzenal com o gestor.", "10": "Trilha Academia MCF (produto Incorporador, objeções)."}'::jsonb,'["Leads trabalhados por dia", "Taxa de contato", "Taxa de agendamento R01", "Comparecimento (show rate)", "Vendas de contrato/caução originadas (base da variável de 15%)", "CRM atualizado em D0"]'::jsonb,'3 meses consecutivos acima da meta de agendamento e show rate, com zero pendência de CRM → avaliação para o nível seguinte; SDR05 → candidato a Closer R01.'),
('sdr_r02_incorporador','SDR R02','Incorporador','R02',1,'Agendar R02 com clientes que já compraram o contrato (etapa intermediária).','["Relacionamento pós-compra", "Preparação do briefing para o Closer R02", "Follow-up", "Leitura de indicadores"]'::jsonb,'["SDR R02 — nível atual", "Nível seguinte", "Closer R02"]'::jsonb,'{"70": "Acompanhar R02 ao vivo e executar o plano de follow-up.", "20": "Revisão mensal de objeções com o gestor.", "10": ""}'::jsonb,'["Taxa de agendamento (vendas de contrato pagas agendadas para R02)", "Taxa de conversão das R02 realizadas em high ticket", "Comparecimento", "Qualidade do briefing"]'::jsonb,'Metas de agendamento e conversão por 3 meses → nível seguinte / candidato a Closer R02.'),
('sdr_consorcio','SDR','Consórcio','—',1,'Qualificar e agendar para a BU Consórcio (Efeito Alavanca).','["Conhecimento de consórcio e alavancagem patrimonial", "Qualificação financeira (renda, lance, objetivo)", "Cadência e CRM"]'::jsonb,'["SDR — nível atual", "Nível seguinte", "Closer Consórcio"]'::jsonb,'{"70": "Role-play de simulação e prática de qualificação.", "20": "Shadowing de Closer Consórcio.", "10": "Trilha de produto consórcio."}'::jsonb,'["Agendamentos qualificados", "Show rate", "Vendas originadas", "Atingimento de OTE"]'::jsonb,'OTE ≥ meta por 3 meses → nível seguinte / Closer Consórcio.'),
('closer_r01_incorporador','Closer R01','Incorporador','R01',1,'Conduzir a R01 e fechar contrato/caução.','["Condução de reunião consultiva", "Apresentação do modelo Incorporador", "Contorno de objeções", "Negociação dentro de alçada", "Fechamento e formalização (assinatura, pagamento, documentação)", "CRM"]'::jsonb,'["Closer 01", "Closer 02", "Closer R02"]'::jsonb,'{"70": "Revisão semanal de gravações com o gestor (Script Piloto).", "20": "Role-play de objeções.", "10": "Trilha Academia de negociação."}'::jsonb,'["Reuniões realizadas", "Conversão R01 → venda de contrato/caução paga", "Ticket", "Reembolsos/chargebacks (deduzidos da base)", "CRM atualizado"]'::jsonb,'Conversão acima da meta e reembolso abaixo do limite por 3 meses → Closer 02; Closer 02 consolidado → candidato a Closer R02.'),
('closer_r02_incorporador','Closer R02','Incorporador','R02',1,'Conduzir a R02 e fechar high ticket.','["Venda consultiva de alto valor", "Estruturação patrimonial", "Negociação complexa", "Gestão de pipeline longo"]'::jsonb,'["Closer R02", "Revisão de nível/variável"]'::jsonb,'{"70": "Análise de deals perdidos.", "20": "Mentoria com a diretoria.", "10": "Estudo de cases."}'::jsonb,'["Taxa de conversão das R02 realizadas em high ticket (base da variável)", "Ticket médio", "Reembolsos"]'::jsonb,'Meta de conversão por 3 meses → revisão de nível/variável.'),
('closer_consorcio','Closer','Consórcio','—',1,'Fechar vendas de consórcio (Efeito Alavanca).','["Simulação e proposta de consórcio", "Estratégia de lance", "Alavancagem", "Fechamento e pós-fechamento com cadastro"]'::jsonb,'["Closer 01", "Closer 02"]'::jsonb,'{"70": "Revisão de propostas.", "20": "Role-play.", "10": "Trilha de produto/Embracon."}'::jsonb,'["Conversão", "Cartas/volume vendido", "Cadastro completo sem pendência", "Atingimento de OTE"]'::jsonb,'OTE ≥ meta por 3 meses → Closer 02.'),
('closer_mcf_solar','Closer','MCF Solar','—',1,'Fechar vendas de energia solar.','["Técnico-comercial de energia solar (dimensionamento básico, payback, financiamento)", "Proposta e fechamento"]'::jsonb,'["Closer 01", "Closer 02"]'::jsonb,'{"70": "Visitas acompanhadas e revisão de propostas.", "20": "", "10": "Capacitação técnica com parceiro."}'::jsonb,'["Conversão", "kWp/volume vendido", "Payback apresentado corretamente", "Atingimento de OTE"]'::jsonb,'OTE ≥ meta por 3 meses → Closer 02.');


CREATE OR REPLACE FUNCTION gov_private.pdi_texto(m public.gov_pdi_modelos) RETURNS text LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT concat_ws(E'\n\n',
    'Objetivo: ' || m.objetivo,
    'Competências:' || E'\n' || (SELECT string_agg('• ' || v, E'\n') FROM jsonb_array_elements_text(m.competencias) v),
    'Indicadores:' || E'\n' || (SELECT string_agg('• ' || v, E'\n') FROM jsonb_array_elements_text(m.indicadores) v),
    'Ações 70/20/10:' || E'\n' || concat_ws(E'\n', '• 70% ' || nullif(m.acoes_70_20_10->>'70',''), '• 20% ' || nullif(m.acoes_70_20_10->>'20',''), '• 10% ' || nullif(m.acoes_70_20_10->>'10','')),
    'Trilha de níveis: ' || (SELECT string_agg(v, ' → ') FROM jsonb_array_elements_text(m.trilha_niveis) v),
    'Critérios de progressão: ' || nullif(m.criterios_progressao,'')) $$;

-- Gera o PDI do ciclo (trimestre) para colaborador ativo, vinculado, cuja função atual tem modelo e que não tem PDI aberto.
CREATE OR REPLACE FUNCTION gov_private.pdi_gerar_core() RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record; v_pdi uuid; v_n int := 0;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_ciclo text := to_char(v_hoje,'YYYY') || '-T' || to_char(v_hoje,'Q');
BEGIN
  FOR r IN SELECT p.employee_id, p.nivel_atual, m AS modelo FROM gov_private.contratos_pessoas() p
           JOIN public.employees e ON e.id = p.employee_id AND e.status = 'ativo'
           JOIN public.gov_pdi_modelos m ON m.chave = p.modelo_chave AND m.ativo
            AND m.versao = (SELECT max(x.versao) FROM public.gov_pdi_modelos x WHERE x.chave = m.chave AND x.ativo)
           WHERE p.vinculo_status = 'vinculado' AND p.status_contratual <> 'distrato'
             AND NOT EXISTS (SELECT 1 FROM public.employee_pdi d WHERE d.employee_id = p.employee_id AND d.status IN ('nao_iniciado','em_andamento'))
             AND NOT EXISTS (SELECT 1 FROM public.gov_pdi_atribuicoes a WHERE a.employee_id = p.employee_id AND a.ciclo = v_ciclo) LOOP
    INSERT INTO public.employee_pdi(employee_id, titulo, descricao, categoria, status, prioridade, data_inicio, data_prevista, progresso, created_by)
    VALUES (r.employee_id, 'PDI ' || (r.modelo).funcao || ' · ' || (r.modelo).bu || ' — ciclo ' || v_ciclo || coalesce(' (' || r.nivel_atual || ')',''),
      gov_private.pdi_texto(r.modelo), 'competencia', 'nao_iniciado', 'media', v_hoje, (v_hoje + interval '3 months')::date, 0, auth.uid())
    RETURNING id INTO v_pdi;
    INSERT INTO public.gov_pdi_atribuicoes(employee_id, modelo_id, pdi_id, ciclo) VALUES (r.employee_id, (r.modelo).id, v_pdi, v_ciclo);
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END $$;

-- ===================== RPCs de contratos (admin/RH) =====================
CREATE OR REPLACE FUNCTION gov_private.exigir_rh() RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN IF auth.uid() IS NULL OR NOT public.gov_is_rh_admin(auth.uid()) THEN RAISE EXCEPTION 'Somente RH ou administrador' USING ERRCODE='42501'; END IF; END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_contratos_vincular() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v jsonb;
BEGIN
  PERFORM gov_private.exigir_rh();
  v := gov_private.contratos_vincular_core();
  RETURN v || gov_private.contratos_aplicar_datas(NULL) || jsonb_build_object('pdis_gerados', gov_private.pdi_gerar_core());
END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_contrato_vincular_manual(p_pessoa text, p_employee uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM gov_private.exigir_rh();
  IF NOT EXISTS (SELECT 1 FROM public.employees WHERE id = p_employee) THEN RAISE EXCEPTION 'Colaborador não encontrado'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.gov_contratos_pj WHERE pessoa_chave = p_pessoa) THEN RAISE EXCEPTION 'Contratos não encontrados'; END IF;
  IF EXISTS (SELECT 1 FROM public.gov_contratos_pj WHERE employee_id = p_employee AND pessoa_chave <> p_pessoa) THEN
    RAISE EXCEPTION 'Este colaborador já está vinculado aos contratos de outra pessoa';
  END IF;
  UPDATE public.employee_documents d SET employee_id = p_employee
   WHERE d.id IN (SELECT c.document_id FROM public.gov_contratos_pj c WHERE c.pessoa_chave = p_pessoa) AND d.employee_id <> p_employee;
  UPDATE public.gov_contratos_pj SET employee_id = p_employee, vinculo_status = 'vinculado' WHERE pessoa_chave = p_pessoa;
  RETURN gov_private.contratos_aplicar_datas(p_employee) || jsonb_build_object('pdis_gerados', gov_private.pdi_gerar_core());
END $$;

-- Registra o PDF já enviado ao bucket privado; com colaborador vinculado, cria/atualiza o documento dele (visível a ele).
CREATE OR REPLACE FUNCTION gov_private.gov_contrato_anexar(p_contrato uuid, p_path text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.gov_contratos_pj; v_doc uuid;
BEGIN
  PERFORM gov_private.exigir_rh();
  SELECT * INTO c FROM public.gov_contratos_pj WHERE id = p_contrato FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contrato não encontrado'; END IF;
  IF p_path IS NULL OR p_path NOT LIKE coalesce(c.employee_id::text,'sem-vinculo') || '/contratos-pj/%' THEN RAISE EXCEPTION 'Caminho do arquivo inválido'; END IF;
  v_doc := c.document_id;
  IF c.employee_id IS NOT NULL THEN
    IF v_doc IS NOT NULL THEN
      UPDATE public.employee_documents SET storage_path = p_path, employee_id = c.employee_id WHERE id = v_doc;
    ELSE
      INSERT INTO public.employee_documents(employee_id, tipo_documento, titulo, descricao, storage_path, data_emissao, status, obrigatorio, visivel_colaborador, uploaded_by)
      VALUES (c.employee_id, CASE WHEN c.tipo = 'distrato' THEN 'distrato' ELSE 'contrato_pj' END,
        CASE WHEN c.tipo = 'distrato' THEN 'Distrato' ELSE 'Contrato PJ — ' || c.documento END,
        c.arquivo, p_path, c.assinado_em, 'aprovado', false, true, auth.uid())
      RETURNING id INTO v_doc;
    END IF;
  END IF;
  UPDATE public.gov_contratos_pj SET storage_path = p_path, document_id = v_doc WHERE id = p_contrato;
  RETURN jsonb_build_object('document_id', v_doc, 'storage_path', p_path);
END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_contrato_aplicar_admissao(p_employee uuid) RETURNS date LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_data date; v_fonte text; v_antes date;
BEGIN
  PERFORM gov_private.exigir_rh();
  SELECT p.admissao_sugerida, p.admissao_fonte INTO v_data, v_fonte FROM gov_private.contratos_pessoas() p WHERE p.employee_id = p_employee;
  IF v_data IS NULL THEN RAISE EXCEPTION 'Não há data de contrato para este colaborador'; END IF;
  SELECT data_admissao INTO v_antes FROM public.employees WHERE id = p_employee FOR UPDATE;
  UPDATE public.employees SET data_admissao = v_data WHERE id = p_employee;
  INSERT INTO public.audit_logs(action, table_name, record_id, old_data, new_data, user_id)
  VALUES ('gov_contrato_admissao_aplicada','employees',p_employee,jsonb_build_object('data_admissao',v_antes),jsonb_build_object('data_admissao',v_data,'fonte',v_fonte),auth.uid());
  RETURN v_data;
END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_contratos_conferencia() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM gov_private.exigir_rh();
  RETURN (SELECT coalesce(jsonb_agg(x ORDER BY x->>'nome'), '[]'::jsonb) FROM (
    SELECT to_jsonb(p) || jsonb_build_object(
      'nome', coalesce(e.nome_completo, p.parceiro_nome),
      'cadastro_status', e.status, 'admissao_cadastrada', e.data_admissao, 'demissao_cadastrada', e.data_demissao,
      'admissao_divergente', (e.id IS NOT NULL AND e.data_admissao IS NOT NULL AND p.admissao_sugerida IS NOT NULL AND e.data_admissao <> p.admissao_sugerida),
      'alertas', (SELECT coalesce(jsonb_agg(DISTINCT a), '[]'::jsonb) FROM (
          SELECT c.observacao a FROM public.gov_contratos_pj c WHERE c.pessoa_chave = p.pessoa_chave AND nullif(c.observacao,'') IS NOT NULL
          UNION ALL SELECT 'Distrato assinado, mas o cadastro está ativo.' WHERE p.rescisao_em IS NOT NULL AND e.status = 'ativo'
          UNION ALL SELECT 'Cadastro desligado sem data de demissão.' WHERE e.status = 'desligado' AND e.data_demissao IS NULL
          UNION ALL SELECT 'Vínculo feito só por primeiro e último nome — confirme.' WHERE p.vinculo_status = 'divergente'
          UNION ALL SELECT 'Só tem contrato do modelo antigo — migração para modelo v2 pendente.' WHERE p.so_modelo_antigo AND e.status = 'ativo') z),
      'contratos', (SELECT jsonb_agg(to_jsonb(c) ORDER BY coalesce(c.inicio_vigencia, c.assinado_em), c.assinado_em, c.id) FROM public.gov_contratos_pj c WHERE c.pessoa_chave = p.pessoa_chave)) x
    FROM gov_private.contratos_pessoas() p LEFT JOIN public.employees e ON e.id = p.employee_id) s);
END $$;

-- "Admissão (fonte: contrato X)" no perfil: RH/admin ou o próprio colaborador.
CREATE OR REPLACE FUNCTION gov_private.gov_contrato_admissao_fonte(p_employee uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (public.gov_is_rh_admin(auth.uid()) OR EXISTS (SELECT 1 FROM public.employees e WHERE e.id = p_employee AND e.user_id = auth.uid())) THEN RETURN NULL; END IF;
  RETURN (SELECT jsonb_build_object('data', p.admissao_sugerida, 'documento', p.admissao_fonte) FROM gov_private.contratos_pessoas() p
          WHERE p.employee_id = p_employee AND p.vinculo_status = 'vinculado' AND p.admissao_sugerida IS NOT NULL);
END $$;

-- ===================== RPCs de PDI =====================
CREATE OR REPLACE FUNCTION gov_private.gov_pdi_gerar() RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN PERFORM gov_private.exigir_rh(); RETURN gov_private.pdi_gerar_core(); END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_pdi_modelo_salvar(p_id uuid, p_dados jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM gov_private.exigir_rh();
  IF jsonb_typeof(p_dados->'competencias') IS DISTINCT FROM 'array' OR jsonb_typeof(p_dados->'indicadores') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_dados->'trilha_niveis') IS DISTINCT FROM 'array' OR jsonb_typeof(p_dados->'acoes_70_20_10') IS DISTINCT FROM 'object'
     OR length(btrim(coalesce(p_dados->>'objetivo',''))) = 0 THEN RAISE EXCEPTION 'Preencha objetivo, competências, indicadores, trilha e ações'; END IF;
  UPDATE public.gov_pdi_modelos SET objetivo = btrim(p_dados->>'objetivo'), competencias = p_dados->'competencias', indicadores = p_dados->'indicadores',
    trilha_niveis = p_dados->'trilha_niveis', acoes_70_20_10 = p_dados->'acoes_70_20_10', criterios_progressao = coalesce(p_dados->>'criterios_progressao',''),
    ativo = coalesce((p_dados->>'ativo')::boolean, ativo), updated_at = now() WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Modelo não encontrado'; END IF;
  RETURN p_id;
END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_pdi_colaborador(p_employee uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.gov_dossie_gestor(p_employee) OR public.gov_meu_employee() = p_employee, false) THEN RAISE EXCEPTION 'Sem acesso' USING ERRCODE='42501'; END IF;
  RETURN (SELECT coalesce(jsonb_agg(to_jsonb(d) || jsonb_build_object('ciclo', a.ciclo, 'modelo', m.funcao || ' · ' || m.bu) ORDER BY d.created_at DESC), '[]'::jsonb)
          FROM public.employee_pdi d LEFT JOIN public.gov_pdi_atribuicoes a ON a.pdi_id = d.id LEFT JOIN public.gov_pdi_modelos m ON m.id = a.modelo_id
          WHERE d.employee_id = p_employee);
END $$;

CREATE OR REPLACE FUNCTION gov_private.gov_pdi_meta_salvar(p_pdi uuid, p_titulo text, p_descricao text, p_data_prevista date) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM gov_private.exigir_rh();
  IF length(btrim(coalesce(p_titulo,''))) = 0 THEN RAISE EXCEPTION 'Informe o título'; END IF;
  UPDATE public.employee_pdi SET titulo = btrim(p_titulo), descricao = p_descricao, data_prevista = p_data_prevista, updated_at = now() WHERE id = p_pdi;
  IF NOT FOUND THEN RAISE EXCEPTION 'PDI não encontrado'; END IF;
END $$;

-- ===================== 4) 1:1 mensal =====================
CREATE TABLE public.gov_one_on_one_competencias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  gestor_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  competencia text NOT NULL CHECK (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','realizado','concluido')),
  registro_id uuid REFERENCES public.gov_dossie_registros(id),
  aviso_enviado_em timestamptz,
  cobranca_gestor_em timestamptz,
  concluido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, competencia)
);
CREATE INDEX gov_one_on_one_comp_gestor_idx ON public.gov_one_on_one_competencias (gestor_id, competencia);
CREATE INDEX gov_one_on_one_comp_mes_idx ON public.gov_one_on_one_competencias (competencia);
CREATE INDEX gov_one_on_one_comp_registro_idx ON public.gov_one_on_one_competencias (registro_id);
GRANT SELECT ON public.gov_one_on_one_competencias TO authenticated;
GRANT ALL ON public.gov_one_on_one_competencias TO service_role;
ALTER TABLE public.gov_one_on_one_competencias ENABLE ROW LEVEL SECURITY;
CREATE POLICY gov_one_on_one_comp_ler ON public.gov_one_on_one_competencias FOR SELECT TO authenticated
  USING (public.gov_is_rh_admin(auth.uid()) OR employee_id = public.gov_meu_employee() OR gestor_id = public.gov_meu_employee());

-- Fechamento mensal (evolução individual) do 1:1: imutável, um por registro do dossiê.
CREATE TABLE public.gov_one_on_one_fechamentos (
  registro_id uuid PRIMARY KEY REFERENCES public.gov_dossie_registros(id),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  competencia text NOT NULL,
  pontos_fortes text NOT NULL, pontos_desenvolver text NOT NULL, andamento_pdi text NOT NULL, combinados text NOT NULL,
  em_nome_do_gestor boolean NOT NULL DEFAULT false,
  created_by uuid, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gov_one_on_one_fech_emp_idx ON public.gov_one_on_one_fechamentos (employee_id, competencia);
GRANT SELECT ON public.gov_one_on_one_fechamentos TO authenticated;
GRANT ALL ON public.gov_one_on_one_fechamentos TO service_role;
ALTER TABLE public.gov_one_on_one_fechamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY gov_one_on_one_fech_ler ON public.gov_one_on_one_fechamentos FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gov_dossie_registros r WHERE r.id = registro_id));

CREATE OR REPLACE FUNCTION gov_private.competencia_atual() RETURNS text LANGUAGE sql STABLE AS $$ SELECT to_char(now() AT TIME ZONE 'America/Sao_Paulo','YYYY-MM') $$;
CREATE OR REPLACE FUNCTION gov_private.competencia_rotulo(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT (ARRAY['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[split_part(p,'-',2)::int] || '/' || split_part(p,'-',1) $$;
CREATE OR REPLACE FUNCTION gov_private.usuario_do_colaborador(p_employee uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT u.id FROM public.employees e JOIN auth.users u ON u.id = coalesce(e.user_id, e.profile_id) WHERE e.id = p_employee $$;

-- Cria a competência do mês para todos os ativos. Com p_avisar, envia UM aviso por colaborador e um por gestor (só para quem ainda não foi avisado).
CREATE OR REPLACE FUNCTION gov_private.one_on_one_abrir(p_competencia text, p_avisar boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_criadas int; v_avisos int := 0; r record; v_user uuid; v_rot text := gov_private.competencia_rotulo(p_competencia);
BEGIN
  INSERT INTO public.gov_one_on_one_competencias(employee_id, gestor_id, competencia)
  SELECT e.id, public.gov_superior_imediato(e.id), p_competencia FROM public.employees e WHERE e.status = 'ativo'
  ON CONFLICT (employee_id, competencia) DO NOTHING;
  GET DIAGNOSTICS v_criadas = ROW_COUNT;
  IF p_avisar THEN
    FOR r IN SELECT c.gestor_id, count(*) n FROM public.gov_one_on_one_competencias c
             WHERE c.competencia = p_competencia AND c.aviso_enviado_em IS NULL AND c.status = 'pendente' AND c.gestor_id IS NOT NULL GROUP BY c.gestor_id LOOP
      v_user := gov_private.usuario_do_colaborador(r.gestor_id);
      IF v_user IS NOT NULL THEN
        INSERT INTO public.alertas(tipo, titulo, descricao, user_id, metadata)
        VALUES ('aviso', '1:1 mensal — ' || v_rot, 'Você tem ' || r.n || ' 1:1 com fechamento mensal a realizar neste mês. Veja em Meu RH › Dossiê.', v_user,
          jsonb_build_object('kind','one_on_one_gestor','competencia',p_competencia));
        v_avisos := v_avisos + 1;
      END IF;
    END LOOP;
    FOR r IN SELECT c.id, c.employee_id FROM public.gov_one_on_one_competencias c
             WHERE c.competencia = p_competencia AND c.aviso_enviado_em IS NULL AND c.status = 'pendente' LOOP
      v_user := gov_private.usuario_do_colaborador(r.employee_id);
      IF v_user IS NOT NULL THEN
        INSERT INTO public.alertas(tipo, titulo, descricao, user_id, metadata)
        VALUES ('aviso', '1:1 mensal — ' || v_rot, 'Você tem direito a um 1:1 neste mês com seu gestor direto. Se ainda não aconteceu, cobre seu gestor em Meu RH › Dossiê.', v_user,
          jsonb_build_object('kind','one_on_one','competencia',p_competencia,'employee_id',r.employee_id));
        v_avisos := v_avisos + 1;
      END IF;
      UPDATE public.gov_one_on_one_competencias SET aviso_enviado_em = now(), updated_at = now() WHERE id = r.id;
    END LOOP;
  END IF;
  RETURN jsonb_build_object('competencia',p_competencia,'criadas',v_criadas,'avisos',v_avisos);
END $$;

-- Roda todo dia: garante a competência do mês (inclusive para quem entrou no meio do mês) e só avisa no 1º dia útil (São Paulo).
CREATE OR REPLACE FUNCTION gov_private.one_on_one_cron() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; v_primeiro boolean;
BEGIN
  v_primeiro := public._auditoria_dia_util(v_hoje) AND NOT EXISTS (
    SELECT 1 FROM generate_series(date_trunc('month', v_hoje)::date, v_hoje - 1, interval '1 day') d WHERE public._auditoria_dia_util(d::date));
  RETURN gov_private.one_on_one_abrir(to_char(v_hoje,'YYYY-MM'), v_primeiro);
END $$;

-- Ciência do colaborador conclui a competência cujo registro é o 1:1 com fechamento. Nunca bloqueia a ciência.
CREATE OR REPLACE FUNCTION gov_private.one_on_one_tg_ciencia() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  BEGIN
    IF NEW.decisao = 'ciente' THEN
      UPDATE public.gov_one_on_one_competencias c SET status = 'concluido', concluido_em = now(), updated_at = now()
       WHERE c.registro_id = NEW.registro_id AND c.status = 'realizado'
         AND EXISTS (SELECT 1 FROM public.gov_one_on_one_fechamentos f WHERE f.registro_id = NEW.registro_id);
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING '1:1 mensal: status não atualizado (%)', SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER gov_one_on_one_ciencia AFTER INSERT ON public.gov_dossie_ciencias FOR EACH ROW EXECUTE FUNCTION gov_private.one_on_one_tg_ciencia();

-- Registro do dossiê tipo 1:1 só conta para o mês quando traz o fechamento mensal; o gatilho liga o fechamento à competência.
CREATE OR REPLACE FUNCTION gov_private.one_on_one_tg_fechamento() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.gov_one_on_one_competencias c SET registro_id = NEW.registro_id, status = 'realizado', concluido_em = NULL, updated_at = now()
   WHERE c.employee_id = NEW.employee_id AND c.competencia = NEW.competencia AND c.status <> 'concluido';
  RETURN NEW;
END $$;
CREATE TRIGGER gov_one_on_one_fechamento AFTER INSERT ON public.gov_one_on_one_fechamentos FOR EACH ROW EXECUTE FUNCTION gov_private.one_on_one_tg_fechamento();

CREATE OR REPLACE FUNCTION gov_private.gov_one_on_one_registrar(p_employee uuid, p_competencia text, p_ocorrido timestamptz, p_notas text,
  p_pontos_fortes text, p_pontos_desenvolver text, p_andamento_pdi text, p_combinados text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me uuid := public.gov_meu_employee(); v_sup uuid := public.gov_superior_imediato(p_employee);
  v_rh boolean := public.gov_is_rh_admin(auth.uid()); v_comp text; v_mes_ocorrido text; v_id uuid := gen_random_uuid(); v_status text; v_gestor text;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(v_rh OR (v_sup IS NOT NULL AND v_sup = v_me), false) THEN
    RAISE EXCEPTION 'Somente o gestor direto ou o RH registra o 1:1 mensal' USING ERRCODE='42501';
  END IF;
  IF v_me = p_employee THEN RAISE EXCEPTION 'Você não pode registrar o seu próprio 1:1' USING ERRCODE='42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.employees WHERE id = p_employee AND status = 'ativo') THEN RAISE EXCEPTION 'Colaborador não está ativo'; END IF;
  IF length(btrim(coalesce(p_pontos_fortes,''))) = 0 OR length(btrim(coalesce(p_pontos_desenvolver,''))) = 0
     OR length(btrim(coalesce(p_andamento_pdi,''))) = 0 OR length(btrim(coalesce(p_combinados,''))) = 0 THEN
    RAISE EXCEPTION 'Preencha o fechamento mensal: pontos fortes, pontos a desenvolver, andamento do PDI e combinados';
  END IF;
  p_ocorrido := coalesce(p_ocorrido, now());
  IF p_ocorrido > now() THEN RAISE EXCEPTION 'Data não pode ser futura'; END IF;
  v_mes_ocorrido := to_char(p_ocorrido AT TIME ZONE 'America/Sao_Paulo','YYYY-MM');
  v_comp := coalesce(nullif(p_competencia,''), v_mes_ocorrido);
  IF v_comp !~ '^\d{4}-(0[1-9]|1[0-2])$' OR v_comp > gov_private.competencia_atual() OR v_mes_ocorrido < v_comp THEN
    RAISE EXCEPTION 'A data do 1:1 não pode ser anterior ao mês de referência';
  END IF;
  INSERT INTO public.gov_one_on_one_competencias(employee_id, gestor_id, competencia) VALUES (p_employee, v_sup, v_comp)
  ON CONFLICT (employee_id, competencia) DO NOTHING;
  SELECT status INTO v_status FROM public.gov_one_on_one_competencias WHERE employee_id = p_employee AND competencia = v_comp FOR UPDATE;
  IF v_status = 'concluido' THEN RAISE EXCEPTION 'O 1:1 deste mês já está concluído'; END IF;
  SELECT nome_completo INTO v_gestor FROM public.employees WHERE id = v_sup;
  INSERT INTO public.gov_dossie_registros(id, employee_id, tipo, titulo, conteudo, ocorrido_em, status, confidencial)
  VALUES (v_id, p_employee, 'one_on_one', '1:1 mensal — ' || gov_private.competencia_rotulo(v_comp),
    concat_ws(E'\n\n', nullif(btrim(coalesce(p_notas,'')),''),
      'FECHAMENTO MENSAL — evolução individual',
      'Pontos fortes:' || E'\n' || btrim(p_pontos_fortes),
      'Pontos a desenvolver:' || E'\n' || btrim(p_pontos_desenvolver),
      'Andamento do PDI:' || E'\n' || btrim(p_andamento_pdi),
      'Combinados para o próximo mês:' || E'\n' || btrim(p_combinados),
      CASE WHEN v_sup IS DISTINCT FROM v_me THEN 'Registrado pelo RH em nome do gestor direto' || coalesce(' (' || btrim(v_gestor) || ')','') || '.' END),
    p_ocorrido, 'registrado', false);
  INSERT INTO public.gov_one_on_one_fechamentos(registro_id, employee_id, competencia, pontos_fortes, pontos_desenvolver, andamento_pdi, combinados, em_nome_do_gestor, created_by)
  VALUES (v_id, p_employee, v_comp, btrim(p_pontos_fortes), btrim(p_pontos_desenvolver), btrim(p_andamento_pdi), btrim(p_combinados), v_sup IS DISTINCT FROM v_me, auth.uid());
  UPDATE public.gov_one_on_one_competencias SET gestor_id = coalesce(gestor_id, v_sup) WHERE employee_id = p_employee AND competencia = v_comp;
  RETURN v_id;
END $$;

-- "Cobrar meu gestor": uma vez por competência, só enquanto Pendente no mês corrente.
CREATE OR REPLACE FUNCTION gov_private.gov_one_on_one_cobrar(p_competencia text) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me uuid := public.gov_meu_employee(); c public.gov_one_on_one_competencias; v_gestor uuid; v_user uuid; v_nome text;
BEGIN
  IF auth.uid() IS NULL OR v_me IS NULL THEN RAISE EXCEPTION 'Cadastro de colaborador não encontrado' USING ERRCODE='42501'; END IF;
  SELECT * INTO c FROM public.gov_one_on_one_competencias WHERE employee_id = v_me AND competencia = p_competencia FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Competência não encontrada'; END IF;
  IF c.status <> 'pendente' OR c.competencia <> gov_private.competencia_atual() THEN RAISE EXCEPTION 'A cobrança só vale para o 1:1 pendente do mês atual'; END IF;
  IF c.cobranca_gestor_em IS NOT NULL THEN RAISE EXCEPTION 'Você já cobrou seu gestor neste mês'; END IF;
  v_gestor := coalesce(public.gov_superior_imediato(v_me), c.gestor_id);
  v_user := gov_private.usuario_do_colaborador(v_gestor);
  IF v_user IS NULL THEN RAISE EXCEPTION 'Seu gestor direto não está definido no sistema. Procure o RH.'; END IF;
  SELECT nome_completo INTO v_nome FROM public.employees WHERE id = v_me;
  INSERT INTO public.alertas(tipo, titulo, descricao, user_id, metadata)
  VALUES ('aviso', '1:1 mensal pendente — ' || btrim(v_nome), btrim(v_nome) || ' pediu o 1:1 de ' || gov_private.competencia_rotulo(p_competencia) || '. Registre o 1:1 com o fechamento mensal no Dossiê.', v_user,
    jsonb_build_object('kind','one_on_one_cobranca','competencia',p_competencia,'employee_id',v_me));
  UPDATE public.gov_one_on_one_competencias SET cobranca_gestor_em = now(), gestor_id = coalesce(gestor_id, v_gestor), updated_at = now() WHERE id = c.id;
  RETURN now();
END $$;

CREATE OR REPLACE FUNCTION gov_private.one_on_one_status(p_status text, p_competencia text) RETURNS text LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN p_status IS NULL THEN 'sem_registro' WHEN p_status = 'concluido' THEN 'concluido'
              WHEN p_competencia < gov_private.competencia_atual() THEN 'atrasado' ELSE p_status END $$;

-- Card do Dossiê: mês atual + últimos 12 meses. Colaborador, cadeia de gestão ou RH.
CREATE OR REPLACE FUNCTION gov_private.gov_one_on_one_resumo(p_employee uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me uuid := public.gov_meu_employee(); v_sup uuid := public.gov_superior_imediato(p_employee); v_atual text := gov_private.competencia_atual();
  v_rh boolean := public.gov_is_rh_admin(auth.uid()); c public.gov_one_on_one_competencias;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(v_me = p_employee OR public.gov_dossie_gestor(p_employee), false) THEN RAISE EXCEPTION 'Sem acesso' USING ERRCODE='42501'; END IF;
  SELECT * INTO c FROM public.gov_one_on_one_competencias WHERE employee_id = p_employee AND competencia = v_atual;
  RETURN jsonb_build_object(
    'employee_id', p_employee, 'competencia', v_atual, 'proprio', coalesce(v_me = p_employee, false),
    'gestor_id', coalesce(v_sup, c.gestor_id),
    'gestor_nome', (SELECT btrim(nome_completo) FROM public.employees WHERE id = coalesce(v_sup, c.gestor_id)),
    'status', gov_private.one_on_one_status(c.status, v_atual), 'registro_id', c.registro_id, 'cobranca_gestor_em', c.cobranca_gestor_em,
    'pode_registrar', coalesce(v_me <> p_employee, true) AND (v_rh OR coalesce(v_sup = v_me, false)),
    'pode_cobrar', coalesce(v_me = p_employee, false) AND c.status = 'pendente' AND c.cobranca_gestor_em IS NULL,
    'meses', (SELECT jsonb_agg(jsonb_build_object('competencia', m.comp, 'status', gov_private.one_on_one_status(h.status, m.comp),
                'registro_id', h.registro_id, 'cobranca_gestor_em', h.cobranca_gestor_em, 'concluido_em', h.concluido_em) ORDER BY m.comp)
              FROM (SELECT to_char(g, 'YYYY-MM') comp FROM generate_series(to_date(v_atual,'YYYY-MM') - interval '11 months', to_date(v_atual,'YYYY-MM'), interval '1 month') g) m
              LEFT JOIN public.gov_one_on_one_competencias h ON h.employee_id = p_employee AND h.competencia = m.comp));
END $$;

-- "Meus 1:1 do mês": liderados diretos de quem chama.
CREATE OR REPLACE FUNCTION gov_private.gov_one_on_one_liderados(p_competencia text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me uuid := public.gov_meu_employee(); v_comp text := coalesce(nullif(p_competencia,''), gov_private.competencia_atual());
BEGIN
  IF auth.uid() IS NULL OR v_me IS NULL THEN RETURN '[]'::jsonb; END IF;
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('employee_id', e.id, 'nome', btrim(e.nome_completo), 'cargo', e.cargo, 'competencia', c.competencia,
            'status', gov_private.one_on_one_status(c.status, c.competencia), 'registro_id', c.registro_id, 'cobranca_gestor_em', c.cobranca_gestor_em) ORDER BY btrim(e.nome_completo)), '[]'::jsonb)
          FROM public.gov_one_on_one_competencias c JOIN public.employees e ON e.id = c.employee_id AND e.status = 'ativo'
          WHERE c.competencia = v_comp AND c.employee_id <> v_me AND public.gov_superior_imediato(c.employee_id) = v_me);
END $$;

-- Painel do RH: uma linha por colaborador da competência (a tela agrupa por gestor e por BU).
CREATE OR REPLACE FUNCTION gov_private.gov_one_on_one_aderencia(p_competencia text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_comp text := coalesce(nullif(p_competencia,''), gov_private.competencia_atual());
BEGIN
  PERFORM gov_private.exigir_rh();
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('employee_id', e.id, 'nome', btrim(e.nome_completo), 'bu', nullif(btrim(e.departamento),''),
            'gestor_id', c.gestor_id, 'gestor_nome', btrim(g.nome_completo), 'status', gov_private.one_on_one_status(c.status, c.competencia),
            'cobranca_gestor_em', c.cobranca_gestor_em, 'concluido_em', c.concluido_em) ORDER BY btrim(e.nome_completo)), '[]'::jsonb)
          FROM public.gov_one_on_one_competencias c JOIN public.employees e ON e.id = c.employee_id LEFT JOIN public.employees g ON g.id = c.gestor_id
          WHERE c.competencia = v_comp);
END $$;

-- ===================== Wrappers públicos (invoker) =====================
CREATE OR REPLACE FUNCTION public.gov_contratos_vincular() RETURNS jsonb LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_contratos_vincular() $$;
CREATE OR REPLACE FUNCTION public.gov_contrato_vincular_manual(p_pessoa text, p_employee uuid) RETURNS jsonb LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_contrato_vincular_manual(p_pessoa, p_employee) $$;
CREATE OR REPLACE FUNCTION public.gov_contrato_anexar(p_contrato uuid, p_path text) RETURNS jsonb LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_contrato_anexar(p_contrato, p_path) $$;
CREATE OR REPLACE FUNCTION public.gov_contrato_aplicar_admissao(p_employee uuid) RETURNS date LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_contrato_aplicar_admissao(p_employee) $$;
CREATE OR REPLACE FUNCTION public.gov_contratos_conferencia() RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT gov_private.gov_contratos_conferencia() $$;
CREATE OR REPLACE FUNCTION public.gov_contrato_admissao_fonte(p_employee uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT gov_private.gov_contrato_admissao_fonte(p_employee) $$;
CREATE OR REPLACE FUNCTION public.gov_pdi_gerar() RETURNS int LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_pdi_gerar() $$;
CREATE OR REPLACE FUNCTION public.gov_pdi_modelo_salvar(p_id uuid, p_dados jsonb) RETURNS uuid LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_pdi_modelo_salvar(p_id, p_dados) $$;
CREATE OR REPLACE FUNCTION public.gov_pdi_colaborador(p_employee uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT gov_private.gov_pdi_colaborador(p_employee) $$;
CREATE OR REPLACE FUNCTION public.gov_pdi_meta_salvar(p_pdi uuid, p_titulo text, p_descricao text, p_data_prevista date) RETURNS void LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_pdi_meta_salvar(p_pdi, p_titulo, p_descricao, p_data_prevista) $$;
CREATE OR REPLACE FUNCTION public.gov_one_on_one_registrar(p_employee uuid, p_competencia text, p_ocorrido timestamptz, p_notas text, p_pontos_fortes text, p_pontos_desenvolver text, p_andamento_pdi text, p_combinados text) RETURNS uuid LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_one_on_one_registrar(p_employee, p_competencia, p_ocorrido, p_notas, p_pontos_fortes, p_pontos_desenvolver, p_andamento_pdi, p_combinados) $$;
CREATE OR REPLACE FUNCTION public.gov_one_on_one_cobrar(p_competencia text) RETURNS timestamptz LANGUAGE sql SET search_path TO 'public' AS $$ SELECT gov_private.gov_one_on_one_cobrar(p_competencia) $$;
CREATE OR REPLACE FUNCTION public.gov_one_on_one_resumo(p_employee uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT gov_private.gov_one_on_one_resumo(p_employee) $$;
CREATE OR REPLACE FUNCTION public.gov_one_on_one_liderados(p_competencia text) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT gov_private.gov_one_on_one_liderados(p_competencia) $$;
CREATE OR REPLACE FUNCTION public.gov_one_on_one_aderencia(p_competencia text) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT gov_private.gov_one_on_one_aderencia(p_competencia) $$;

-- Permissões: nada para PUBLIC/anon; usuários logados só pelas RPCs (que conferem o papel); internas só para o serviço.
DO $$ DECLARE f record; BEGIN
  FOR f IN SELECT p.oid::regprocedure sig, n.nspname, p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE (n.nspname = 'gov_private' AND p.proname IN ('nome_norm','contrato_funcao','contratos_preparar','contratos_auditar','contratos_pessoas','contratos_aplicar_datas','contratos_vincular_core','pdi_texto','pdi_gerar_core','exigir_rh','competencia_atual','competencia_rotulo','usuario_do_colaborador','one_on_one_abrir','one_on_one_cron','one_on_one_tg_ciencia','one_on_one_tg_fechamento','one_on_one_status',
              'gov_contratos_vincular','gov_contrato_vincular_manual','gov_contrato_anexar','gov_contrato_aplicar_admissao','gov_contratos_conferencia','gov_contrato_admissao_fonte','gov_pdi_gerar','gov_pdi_modelo_salvar','gov_pdi_colaborador','gov_pdi_meta_salvar','gov_one_on_one_registrar','gov_one_on_one_cobrar','gov_one_on_one_resumo','gov_one_on_one_liderados','gov_one_on_one_aderencia'))
              OR (n.nspname = 'public' AND p.proname IN ('gov_contratos_vincular','gov_contrato_vincular_manual','gov_contrato_anexar','gov_contrato_aplicar_admissao','gov_contratos_conferencia','gov_contrato_admissao_fonte','gov_pdi_gerar','gov_pdi_modelo_salvar','gov_pdi_colaborador','gov_pdi_meta_salvar','gov_one_on_one_registrar','gov_one_on_one_cobrar','gov_one_on_one_resumo','gov_one_on_one_liderados','gov_one_on_one_aderencia')) LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    IF f.proname LIKE 'gov\_%' OR f.proname IN ('nome_norm','contrato_funcao','competencia_atual','competencia_rotulo','one_on_one_status','pdi_texto') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f.sig);
    ELSE
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM authenticated', f.sig);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.sig);
    END IF;
  END LOOP;
END $$;

-- Arquivos dos contratos no bucket privado já usado pelos documentos do colaborador.
CREATE POLICY "RH envia contratos PJ user-files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'user-files' AND public.has_role(auth.uid(), 'rh'::app_role) AND (storage.foldername(name))[2] = 'contratos-pj');
CREATE POLICY "RH e admin movem contratos PJ user-files" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'user-files' AND public.gov_is_rh_admin(auth.uid()) AND (storage.foldername(name))[2] = 'contratos-pj')
  WITH CHECK (bucket_id = 'user-files' AND public.gov_is_rh_admin(auth.uid()) AND (storage.foldername(name))[2] = 'contratos-pj');
