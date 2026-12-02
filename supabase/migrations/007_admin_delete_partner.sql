-- ==============================================================================
-- MIGRATION 007 : SUPPRESSION SÉCURISÉE D'UNE AGENCE PARTENAIRE (ADMIN)
-- Révoque automatiquement ses codes prépayés non utilisés avant suppression.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.admin_delete_partner(p_partner_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_deleted_name TEXT;
  v_revoked_count INT := 0;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  -- 1. Révoquer automatiquement les codes prépayés encore actifs (non utilisés)
  WITH revoked AS (
    UPDATE public.voucher_codes
    SET status = 'REVOKED'
    WHERE partner_id = p_partner_id
      AND status = 'ACTIVE'
    RETURNING id
  )
  SELECT COUNT(*) INTO v_revoked_count FROM revoked;

  -- 2. Supprimer l'agence partenaire
  DELETE FROM public.partners
  WHERE id = p_partner_id
  RETURNING agency_name INTO v_deleted_name;

  IF v_deleted_name IS NULL THEN
    RAISE EXCEPTION 'Agence partenaire introuvable.';
  END IF;

  RETURN jsonb_build_object(
    'success', TRUE,
    'deleted_agency_name', v_deleted_name,
    'revoked_vouchers_count', v_revoked_count
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;
