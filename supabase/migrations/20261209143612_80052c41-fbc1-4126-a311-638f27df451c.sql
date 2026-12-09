ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS can_transfer_leads_bu boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.profiles_block_self_capability_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.has_role(uid, 'admin'::app_role) OR public.has_role(uid, 'manager'::app_role) THEN
    RETURN NEW;
  END IF;

  IF NEW.can_book_r2 IS DISTINCT FROM OLD.can_book_r2
     OR NEW.can_manage_agenda IS DISTINCT FROM OLD.can_manage_agenda
     OR NEW.can_handle_no_show IS DISTINCT FROM OLD.can_handle_no_show
     OR NEW.can_link_contract IS DISTINCT FROM OLD.can_link_contract
     OR NEW.can_cancel_meeting IS DISTINCT FROM OLD.can_cancel_meeting
     OR NEW.can_transfer_leads IS DISTINCT FROM OLD.can_transfer_leads
     OR NEW.can_transfer_leads_bu IS DISTINCT FROM OLD.can_transfer_leads_bu
     OR NEW.agenda_visao_completa_bus IS DISTINCT FROM OLD.agenda_visao_completa_bus
     OR NEW.access_status IS DISTINCT FROM OLD.access_status
     OR NEW.blocked_until IS DISTINCT FROM OLD.blocked_until
     OR NEW.squad IS DISTINCT FROM OLD.squad
     OR NEW.show_on_tv IS DISTINCT FROM OLD.show_on_tv
     OR NEW.mcf_pay_closer_code IS DISTINCT FROM OLD.mcf_pay_closer_code
     OR NEW.mcf_pay_sdr_code IS DISTINCT FROM OLD.mcf_pay_sdr_code
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.id IS DISTINCT FROM OLD.id
  THEN
    RAISE EXCEPTION 'Apenas Admin ou Gestor podem alterar permissões, status de acesso, squad ou códigos de pagamento do perfil';
  END IF;

  RETURN NEW;
END;
$function$;