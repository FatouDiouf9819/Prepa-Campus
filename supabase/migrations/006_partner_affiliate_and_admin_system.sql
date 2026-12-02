-- ==============================================================================
-- MIGRATION 006 : SYSTÈME PARTENAIRES (AFFILIATION + LOTS PRÉPAYÉS) & ESPACE ADMIN
-- PrépaCampus — Architecture Phase 1 B2B2C Sécurisée (RLS + RPCs Atomiques)
-- ==============================================================================
-- INSTRUCTIONS :
-- 1. Copiez et exécutez l'intégralité de ce script dans Supabase > SQL Editor.
-- 2. Tout en bas du script, remplacez 'VOTRE_EMAIL_ADMIN_ICI' par votre adresse
--    e-mail de connexion PrépaCampus pour activer votre accès /admin.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. TABLE DES ADMINISTRATEURS AUTORISÉS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_admins (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;

-- Aucun accès direct depuis le client : tout passe par les RPC SECURITY DEFINER
DROP POLICY IF EXISTS "app_admins_no_direct_access" ON public.app_admins;
CREATE POLICY "app_admins_no_direct_access" ON public.app_admins
  FOR ALL USING (FALSE) WITH CHECK (FALSE);

-- Fonction de vérification stricte de l'administrateur connecté (JWT vérifié)
CREATE OR REPLACE FUNCTION public.is_app_admin()
RETURNS BOOLEAN AS $$
DECLARE
  v_email TEXT;
BEGIN
  v_email := lower(trim(COALESCE(auth.jwt() ->> 'email', '')));
  IF v_email = '' THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.app_admins WHERE lower(trim(email)) = v_email
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- ------------------------------------------------------------------------------
-- 2. TABLE DES AGENCES & PARTENAIRES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  country TEXT NOT NULL DEFAULT 'Sénégal',
  city TEXT DEFAULT '',
  partner_code TEXT NOT NULL,
  commission_rate INT NOT NULL DEFAULT 20 CHECK (commission_rate BETWEEN 5 AND 40),
  bonus_credits_on_pack INT NOT NULL DEFAULT 1 CHECK (bonus_credits_on_pack BETWEEN 0 AND 3),
  min_payout_cfa INT NOT NULL DEFAULT 10000 CHECK (min_payout_cfa >= 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED')),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_partners_code_upper ON public.partners (upper(partner_code));
CREATE UNIQUE INDEX IF NOT EXISTS uq_partners_email_lower ON public.partners (lower(contact_email));

ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "partners_select_self" ON public.partners;
CREATE POLICY "partners_select_self" ON public.partners
  FOR SELECT USING (
    lower(trim(contact_email)) = lower(trim(COALESCE(auth.jwt() ->> 'email', '')))
    OR public.is_app_admin()
  );

-- ------------------------------------------------------------------------------
-- 3. TABLE DE RATTACHEMENT ÉTUDIANT <-> PARTENAIRE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partner_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  student_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  student_email TEXT,
  source TEXT NOT NULL DEFAULT 'link' CHECK (source IN ('link', 'checkout_code', 'voucher')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_referrals_partner_id ON public.partner_referrals(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_student_id ON public.partner_referrals(student_user_id);

ALTER TABLE public.partner_referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "partner_referrals_select_own" ON public.partner_referrals;
CREATE POLICY "partner_referrals_select_own" ON public.partner_referrals
  FOR SELECT USING (
    auth.uid() = student_user_id
    OR public.is_app_admin()
  );

-- ------------------------------------------------------------------------------
-- 4. TABLE DES COMMISSIONS PARTENAIRES (VENTES PAYANTES UNIQUEMENT)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partner_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  student_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  student_email TEXT,
  transaction_reference TEXT NOT NULL UNIQUE,
  pack_id TEXT NOT NULL,
  pack_name TEXT NOT NULL,
  gross_amount_cfa INT NOT NULL CHECK (gross_amount_cfa >= 0),
  commission_rate INT NOT NULL CHECK (commission_rate BETWEEN 0 AND 50),
  commission_amount_cfa INT NOT NULL CHECK (commission_amount_cfa >= 0),
  estimated_net_profit_cfa INT NOT NULL DEFAULT 0,
  bonus_credits_granted INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'CANCELLED')),
  paid_at TIMESTAMPTZ,
  payout_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_commissions_partner_id ON public.partner_commissions(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_commissions_status ON public.partner_commissions(status);

ALTER TABLE public.partner_commissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "partner_commissions_select_admin" ON public.partner_commissions;
CREATE POLICY "partner_commissions_select_admin" ON public.partner_commissions
  FOR SELECT USING (public.is_app_admin());

-- ------------------------------------------------------------------------------
-- 5. TABLE DES CODES PRÉPAYÉS (VOUCHERS / LOTS EN GROS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.voucher_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL,
  batch_label TEXT DEFAULT '',
  credits_amount INT NOT NULL CHECK (credits_amount BETWEEN 1 AND 50),
  grants_premium_questions BOOLEAN NOT NULL DEFAULT TRUE,
  wholesale_price_cfa INT NOT NULL DEFAULT 0 CHECK (wholesale_price_cfa >= 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REDEEMED', 'REVOKED')),
  redeemed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  redeemed_by_email TEXT,
  redeemed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voucher_codes_partner_id ON public.voucher_codes(partner_id);
CREATE INDEX IF NOT EXISTS idx_voucher_codes_code ON public.voucher_codes(upper(code));
CREATE INDEX IF NOT EXISTS idx_voucher_codes_status ON public.voucher_codes(status);

ALTER TABLE public.voucher_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "voucher_codes_select_admin" ON public.voucher_codes;
CREATE POLICY "voucher_codes_select_admin" ON public.voucher_codes
  FOR SELECT USING (public.is_app_admin());

-- S'assurer que la colonne has_premium_questions existe sur user_credits
ALTER TABLE public.user_credits
  ADD COLUMN IF NOT EXISTS has_premium_questions BOOLEAN NOT NULL DEFAULT FALSE;

-- ==============================================================================
-- FONCTIONS RPC SÉCURISÉES & ATOMIQUES (SECURITY DEFINER)
-- ==============================================================================

-- A. Valider un code partenaire (lecture publique non sensible)
CREATE OR REPLACE FUNCTION public.validate_partner_code(p_code TEXT)
RETURNS JSONB AS $$
DECLARE
  v_partner RECORD;
BEGIN
  IF p_code IS NULL OR length(trim(p_code)) < 2 THEN
    RETURN jsonb_build_object('valid', FALSE);
  END IF;

  SELECT id, agency_name, partner_code, bonus_credits_on_pack, status
  INTO v_partner
  FROM public.partners
  WHERE upper(partner_code) = upper(trim(p_code))
    AND status = 'ACTIVE'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', FALSE);
  END IF;

  RETURN jsonb_build_object(
    'valid', TRUE,
    'partner_id', v_partner.id,
    'agency_name', v_partner.agency_name,
    'partner_code', v_partner.partner_code,
    'bonus_credits_on_pack', v_partner.bonus_credits_on_pack
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- B. Rattacher un étudiant connecté à une agence partenaire (premier contact)
CREATE OR REPLACE FUNCTION public.attribute_student_to_partner(
  p_partner_code TEXT,
  p_source TEXT DEFAULT 'link'
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_email TEXT;
  v_partner RECORD;
  v_existing RECORD;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('attributed', FALSE, 'reason', 'NOT_AUTHENTICATED');
  END IF;

  v_email := COALESCE(auth.jwt() ->> 'email', '');

  -- Vérifier si l'étudiant est déjà rattaché à une agence
  SELECT pr.partner_id, p.agency_name, p.partner_code
  INTO v_existing
  FROM public.partner_referrals pr
  JOIN public.partners p ON p.id = pr.partner_id
  WHERE pr.student_user_id = v_user_id
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'attributed', TRUE,
      'already_linked', TRUE,
      'partner_id', v_existing.partner_id,
      'agency_name', v_existing.agency_name,
      'partner_code', v_existing.partner_code
    );
  END IF;

  SELECT id, agency_name, partner_code, contact_email
  INTO v_partner
  FROM public.partners
  WHERE upper(partner_code) = upper(trim(COALESCE(p_partner_code, '')))
    AND status = 'ACTIVE'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('attributed', FALSE, 'reason', 'INVALID_CODE');
  END IF;

  -- Empêcher l'auto-parrainage par le compte de l'agence elle-même
  IF lower(trim(v_partner.contact_email)) = lower(trim(v_email)) THEN
    RETURN jsonb_build_object('attributed', FALSE, 'reason', 'SELF_REFERRAL_BLOCKED');
  END IF;

  INSERT INTO public.partner_referrals (partner_id, student_user_id, student_email, source)
  VALUES (
    v_partner.id,
    v_user_id,
    v_email,
    CASE WHEN p_source IN ('link', 'checkout_code', 'voucher') THEN p_source ELSE 'link' END
  )
  ON CONFLICT (student_user_id) DO NOTHING;

  RETURN jsonb_build_object(
    'attributed', TRUE,
    'already_linked', FALSE,
    'partner_id', v_partner.id,
    'agency_name', v_partner.agency_name,
    'partner_code', v_partner.partner_code
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- C. Enregistrer une vente payante et calculer la commission partenaire (idempotent)
CREATE OR REPLACE FUNCTION public.record_partner_sale(
  p_partner_code TEXT,
  p_transaction_ref TEXT,
  p_pack_id TEXT,
  p_pack_name TEXT,
  p_gross_amount_cfa INT,
  p_credits_base INT
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_email TEXT;
  v_partner RECORD;
  v_bonus_credits INT := 0;
  v_commission_cfa INT := 0;
  v_total_sims INT := 0;
  v_ai_cost_cfa INT := 0;
  v_payment_fee_cfa INT := 0;
  v_net_profit_cfa INT := 0;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('attributed', FALSE, 'bonus_credits', 0);
  END IF;

  -- Zéro commission sur les packs gratuits
  IF p_gross_amount_cfa IS NULL OR p_gross_amount_cfa <= 0 THEN
    RETURN jsonb_build_object('attributed', FALSE, 'bonus_credits', 0);
  END IF;

  v_email := COALESCE(auth.jwt() ->> 'email', '');

  -- 1. Chercher d'abord le partenaire déjà rattaché à l'étudiant
  SELECT p.*
  INTO v_partner
  FROM public.partner_referrals pr
  JOIN public.partners p ON p.id = pr.partner_id
  WHERE pr.student_user_id = v_user_id
    AND p.status = 'ACTIVE'
  LIMIT 1;

  -- 2. Sinon, utiliser le code partenaire fourni au moment du paiement
  IF NOT FOUND AND p_partner_code IS NOT NULL AND length(trim(p_partner_code)) >= 2 THEN
    SELECT p.*
    INTO v_partner
    FROM public.partners p
    WHERE upper(p.partner_code) = upper(trim(p_partner_code))
      AND p.status = 'ACTIVE'
    LIMIT 1;

    IF FOUND AND lower(trim(v_partner.contact_email)) != lower(trim(v_email)) THEN
      INSERT INTO public.partner_referrals (partner_id, student_user_id, student_email, source)
      VALUES (v_partner.id, v_user_id, v_email, 'checkout_code')
      ON CONFLICT (student_user_id) DO NOTHING;
    ELSE
      v_partner := NULL;
    END IF;
  END IF;

  IF v_partner IS NULL OR v_partner.id IS NULL THEN
    RETURN jsonb_build_object('attributed', FALSE, 'bonus_credits', 0);
  END IF;

  -- Bonus de +1 simulation offert uniquement sur Pack Réussite & Pack Intensif
  IF p_pack_id IN ('pack_reussite', 'pack_intensif') THEN
    v_bonus_credits := COALESCE(v_partner.bonus_credits_on_pack, 1);
  ELSE
    v_bonus_credits := 0;
  END IF;

  v_commission_cfa := ROUND((p_gross_amount_cfa * v_partner.commission_rate)::NUMERIC / 100.0);
  v_total_sims := GREATEST(COALESCE(p_credits_base, 1), 1) + v_bonus_credits;
  v_ai_cost_cfa := v_total_sims * 100; -- Coût max sécurisé : 100 FCFA / simulation
  v_payment_fee_cfa := ROUND(p_gross_amount_cfa * 0.03); -- Frais paiement ~3%
  v_net_profit_cfa := p_gross_amount_cfa - v_commission_cfa - v_ai_cost_cfa - v_payment_fee_cfa;

  INSERT INTO public.partner_commissions (
    partner_id,
    student_user_id,
    student_email,
    transaction_reference,
    pack_id,
    pack_name,
    gross_amount_cfa,
    commission_rate,
    commission_amount_cfa,
    estimated_net_profit_cfa,
    bonus_credits_granted,
    status
  ) VALUES (
    v_partner.id,
    v_user_id,
    v_email,
    p_transaction_ref,
    p_pack_id,
    p_pack_name,
    p_gross_amount_cfa,
    v_partner.commission_rate,
    v_commission_cfa,
    v_net_profit_cfa,
    v_bonus_credits,
    'PENDING'
  )
  ON CONFLICT (transaction_reference) DO NOTHING;

  RETURN jsonb_build_object(
    'attributed', TRUE,
    'partner_id', v_partner.id,
    'agency_name', v_partner.agency_name,
    'partner_code', v_partner.partner_code,
    'commission_rate', v_partner.commission_rate,
    'commission_amount_cfa', v_commission_cfa,
    'estimated_net_profit_cfa', v_net_profit_cfa,
    'bonus_credits', v_bonus_credits
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- D. Activer un code prépayé (Voucher) de façon ATOMIQUE (verrou FOR UPDATE anti double-utilisation)
CREATE OR REPLACE FUNCTION public.redeem_voucher_code(p_code TEXT)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_email TEXT;
  v_voucher RECORD;
  v_partner_name TEXT := NULL;
  v_new_balance INT;
  v_has_premium BOOLEAN;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Connexion requise pour activer un code.');
  END IF;

  IF p_code IS NULL OR length(trim(p_code)) < 4 THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Veuillez saisir un code d''activation valide.');
  END IF;

  v_email := COALESCE(auth.jwt() ->> 'email', '');

  -- Verrou exclusif sur la ligne pour empêcher toute course concurrente
  SELECT *
  INTO v_voucher
  FROM public.voucher_codes
  WHERE upper(code) = upper(trim(p_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Code introuvable. Vérifiez les caractères saisis.');
  END IF;

  IF v_voucher.status = 'REDEEMED' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Ce code d''activation a déjà été utilisé.');
  END IF;

  IF v_voucher.status != 'ACTIVE' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Ce code d''activation n''est plus actif.');
  END IF;

  IF v_voucher.expires_at IS NOT NULL AND v_voucher.expires_at < NOW() THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Ce code d''activation a expiré.');
  END IF;

  -- Marquer le voucher comme utilisé
  UPDATE public.voucher_codes
  SET status = 'REDEEMED',
      redeemed_by = v_user_id,
      redeemed_by_email = v_email,
      redeemed_at = NOW()
  WHERE id = v_voucher.id;

  -- Créditer atomiquement user_credits
  INSERT INTO public.user_credits (user_id, balance, has_premium_questions, updated_at)
  VALUES (v_user_id, 1 + v_voucher.credits_amount, v_voucher.grants_premium_questions, NOW())
  ON CONFLICT (user_id) DO UPDATE
  SET balance = public.user_credits.balance + v_voucher.credits_amount,
      has_premium_questions = public.user_credits.has_premium_questions OR v_voucher.grants_premium_questions,
      updated_at = NOW()
  RETURNING balance, has_premium_questions INTO v_new_balance, v_has_premium;

  -- Rattacher l'étudiant à l'agence si le code appartient à un partenaire
  IF v_voucher.partner_id IS NOT NULL THEN
    SELECT agency_name INTO v_partner_name FROM public.partners WHERE id = v_voucher.partner_id;
    INSERT INTO public.partner_referrals (partner_id, student_user_id, student_email, source)
    VALUES (v_voucher.partner_id, v_user_id, v_email, 'voucher')
    ON CONFLICT (student_user_id) DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'success', TRUE,
    'code', v_voucher.code,
    'credits_added', v_voucher.credits_amount,
    'new_balance', v_new_balance,
    'has_premium_questions', v_has_premium,
    'partner_name', v_partner_name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- E. Tableau de bord privé de l'Agence Partenaire (/partenaire)
CREATE OR REPLACE FUNCTION public.partner_get_dashboard_data()
RETURNS JSONB AS $$
DECLARE
  v_email TEXT;
  v_partner RECORD;
  v_referrals_count INT := 0;
  v_sales_count INT := 0;
  v_gross_sales_cfa INT := 0;
  v_pending_cfa INT := 0;
  v_paid_cfa INT := 0;
  v_commissions JSONB := '[]'::jsonb;
  v_vouchers JSONB := '[]'::jsonb;
  v_referrals JSONB := '[]'::jsonb;
BEGIN
  v_email := lower(trim(COALESCE(auth.jwt() ->> 'email', '')));
  IF v_email = '' THEN
    RETURN jsonb_build_object('is_partner', FALSE);
  END IF;

  SELECT *
  INTO v_partner
  FROM public.partners
  WHERE lower(trim(contact_email)) = v_email
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('is_partner', FALSE);
  END IF;

  SELECT COUNT(*) INTO v_referrals_count
  FROM public.partner_referrals WHERE partner_id = v_partner.id;

  SELECT
    COUNT(*) FILTER (WHERE status != 'CANCELLED'),
    COALESCE(SUM(gross_amount_cfa) FILTER (WHERE status != 'CANCELLED'), 0),
    COALESCE(SUM(commission_amount_cfa) FILTER (WHERE status = 'PENDING'), 0),
    COALESCE(SUM(commission_amount_cfa) FILTER (WHERE status = 'PAID'), 0)
  INTO v_sales_count, v_gross_sales_cfa, v_pending_cfa, v_paid_cfa
  FROM public.partner_commissions
  WHERE partner_id = v_partner.id;

  SELECT COALESCE(jsonb_agg(row_to_json(c) ORDER BY c.created_at DESC), '[]'::jsonb)
  INTO v_commissions
  FROM (
    SELECT
      id,
      transaction_reference,
      pack_name,
      gross_amount_cfa,
      commission_rate,
      commission_amount_cfa,
      bonus_credits_granted,
      status,
      paid_at,
      payout_reference,
      created_at,
      CASE
        WHEN student_email IS NULL OR position('@' in student_email) = 0 THEN 'Étudiant'
        ELSE left(student_email, 2) || '***@' || split_part(student_email, '@', 2)
      END AS student_masked
    FROM public.partner_commissions
    WHERE partner_id = v_partner.id
    ORDER BY created_at DESC
    LIMIT 100
  ) c;

  SELECT COALESCE(jsonb_agg(row_to_json(v) ORDER BY v.created_at DESC), '[]'::jsonb)
  INTO v_vouchers
  FROM (
    SELECT
      id,
      code,
      batch_label,
      credits_amount,
      grants_premium_questions,
      wholesale_price_cfa,
      status,
      redeemed_at,
      created_at,
      CASE
        WHEN redeemed_by_email IS NULL OR position('@' in redeemed_by_email) = 0 THEN NULL
        ELSE left(redeemed_by_email, 2) || '***@' || split_part(redeemed_by_email, '@', 2)
      END AS redeemed_by_masked
    FROM public.voucher_codes
    WHERE partner_id = v_partner.id
    ORDER BY CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END, created_at DESC
    LIMIT 200
  ) v;

  SELECT COALESCE(jsonb_agg(row_to_json(r) ORDER BY r.created_at DESC), '[]'::jsonb)
  INTO v_referrals
  FROM (
    SELECT
      pr.id,
      pr.source,
      pr.created_at,
      CASE
        WHEN pr.student_email IS NULL OR position('@' in pr.student_email) = 0 THEN 'Étudiant'
        ELSE left(pr.student_email, 2) || '***@' || split_part(pr.student_email, '@', 2)
      END AS student_masked,
      EXISTS (
        SELECT 1 FROM public.partner_commissions pc
        WHERE pc.partner_id = v_partner.id AND pc.student_user_id = pr.student_user_id AND pc.status != 'CANCELLED'
      ) AS has_purchased
    FROM public.partner_referrals pr
    WHERE pr.partner_id = v_partner.id
    ORDER BY pr.created_at DESC
    LIMIT 100
  ) r;

  RETURN jsonb_build_object(
    'is_partner', TRUE,
    'partner', row_to_json(v_partner),
    'stats', jsonb_build_object(
      'referrals_count', v_referrals_count,
      'sales_count', v_sales_count,
      'gross_sales_cfa', v_gross_sales_cfa,
      'pending_commission_cfa', v_pending_cfa,
      'paid_commission_cfa', v_paid_cfa,
      'total_earned_cfa', v_pending_cfa + v_paid_cfa
    ),
    'commissions', v_commissions,
    'vouchers', v_vouchers,
    'referrals', v_referrals
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- ==============================================================================
-- FONCTIONS RPC STRICTEMENT RÉSERVÉES À L'ADMINISTRATEUR (/admin)
-- ==============================================================================

-- F. Vue complète Administrateur
CREATE OR REPLACE FUNCTION public.admin_get_dashboard_data()
RETURNS JSONB AS $$
DECLARE
  v_total_students INT := 0;
  v_total_interviews INT := 0;
  v_active_partners INT := 0;
  v_total_commission_sales_cfa INT := 0;
  v_total_vouchers_wholesale_cfa INT := 0;
  v_pending_commissions_cfa INT := 0;
  v_paid_commissions_cfa INT := 0;
  v_net_profit_commissions_cfa INT := 0;
  v_net_profit_vouchers_cfa INT := 0;
  v_partners JSONB := '[]'::jsonb;
  v_commissions JSONB := '[]'::jsonb;
  v_vouchers JSONB := '[]'::jsonb;
  v_students JSONB := '[]'::jsonb;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  SELECT COUNT(*) INTO v_total_students FROM auth.users;
  SELECT COUNT(*) INTO v_total_interviews FROM public.interview_sessions;
  SELECT COUNT(*) INTO v_active_partners FROM public.partners WHERE status = 'ACTIVE';

  SELECT
    COALESCE(SUM(gross_amount_cfa) FILTER (WHERE status != 'CANCELLED'), 0),
    COALESCE(SUM(commission_amount_cfa) FILTER (WHERE status = 'PENDING'), 0),
    COALESCE(SUM(commission_amount_cfa) FILTER (WHERE status = 'PAID'), 0),
    COALESCE(SUM(estimated_net_profit_cfa) FILTER (WHERE status != 'CANCELLED'), 0)
  INTO v_total_commission_sales_cfa, v_pending_commissions_cfa, v_paid_commissions_cfa, v_net_profit_commissions_cfa
  FROM public.partner_commissions;

  SELECT
    COALESCE(SUM(wholesale_price_cfa) FILTER (WHERE status != 'REVOKED'), 0),
    COALESCE(SUM(wholesale_price_cfa - (credits_amount * 100)) FILTER (WHERE status != 'REVOKED'), 0)
  INTO v_total_vouchers_wholesale_cfa, v_net_profit_vouchers_cfa
  FROM public.voucher_codes;

  -- Liste des partenaires avec stats agrégées
  SELECT COALESCE(jsonb_agg(row_to_json(p_agg) ORDER BY p_agg.created_at DESC), '[]'::jsonb)
  INTO v_partners
  FROM (
    SELECT
      p.*,
      (SELECT COUNT(*) FROM public.partner_referrals pr WHERE pr.partner_id = p.id) AS referrals_count,
      (SELECT COUNT(*) FROM public.partner_commissions pc WHERE pc.partner_id = p.id AND pc.status != 'CANCELLED') AS sales_count,
      (SELECT COALESCE(SUM(pc.gross_amount_cfa), 0) FROM public.partner_commissions pc WHERE pc.partner_id = p.id AND pc.status != 'CANCELLED') AS gross_revenue_cfa,
      (SELECT COALESCE(SUM(pc.commission_amount_cfa), 0) FROM public.partner_commissions pc WHERE pc.partner_id = p.id AND pc.status = 'PENDING') AS pending_commission_cfa,
      (SELECT COALESCE(SUM(pc.commission_amount_cfa), 0) FROM public.partner_commissions pc WHERE pc.partner_id = p.id AND pc.status = 'PAID') AS paid_commission_cfa,
      (SELECT COALESCE(SUM(pc.estimated_net_profit_cfa), 0) FROM public.partner_commissions pc WHERE pc.partner_id = p.id AND pc.status != 'CANCELLED') AS net_profit_cfa,
      (SELECT COUNT(*) FROM public.voucher_codes vc WHERE vc.partner_id = p.id) AS vouchers_total,
      (SELECT COUNT(*) FROM public.voucher_codes vc WHERE vc.partner_id = p.id AND vc.status = 'REDEEMED') AS vouchers_redeemed
    FROM public.partners p
  ) p_agg;

  -- Dernières commissions
  SELECT COALESCE(jsonb_agg(row_to_json(c_row) ORDER BY c_row.created_at DESC), '[]'::jsonb)
  INTO v_commissions
  FROM (
    SELECT
      pc.*,
      p.agency_name,
      p.partner_code
    FROM public.partner_commissions pc
    JOIN public.partners p ON p.id = pc.partner_id
    ORDER BY pc.created_at DESC
    LIMIT 100
  ) c_row;

  -- Derniers vouchers
  SELECT COALESCE(jsonb_agg(row_to_json(v_row) ORDER BY v_row.created_at DESC), '[]'::jsonb)
  INTO v_vouchers
  FROM (
    SELECT
      vc.*,
      p.agency_name,
      p.partner_code
    FROM public.voucher_codes vc
    LEFT JOIN public.partners p ON p.id = vc.partner_id
    ORDER BY vc.created_at DESC
    LIMIT 200
  ) v_row;

  -- Liste des étudiants inscrits
  SELECT COALESCE(jsonb_agg(row_to_json(s_row) ORDER BY s_row.created_at DESC), '[]'::jsonb)
  INTO v_students
  FROM (
    SELECT
      u.id,
      u.email,
      u.created_at,
      u.last_sign_in_at,
      COALESCE(uc.balance, 1) AS credits_balance,
      COALESCE(uc.has_premium_questions, FALSE) AS has_premium_questions,
      COALESCE(ap.is_completed, FALSE) AS profile_completed,
      COALESCE(ap.country_residence, '') AS country_residence,
      COALESCE(ap.field_of_study, '') AS field_of_study,
      (SELECT COUNT(*) FROM public.interview_sessions s WHERE s.user_id = u.id) AS interviews_count,
      p.agency_name AS partner_agency_name,
      p.partner_code AS partner_code
    FROM auth.users u
    LEFT JOIN public.user_credits uc ON uc.user_id = u.id
    LEFT JOIN public.academic_profiles ap ON ap.user_id = u.id
    LEFT JOIN public.partner_referrals pr ON pr.student_user_id = u.id
    LEFT JOIN public.partners p ON p.id = pr.partner_id
    ORDER BY u.created_at DESC
    LIMIT 150
  ) s_row;

  RETURN jsonb_build_object(
    'kpis', jsonb_build_object(
      'total_students', v_total_students,
      'total_interviews', v_total_interviews,
      'active_partners', v_active_partners,
      'total_commission_sales_cfa', v_total_commission_sales_cfa,
      'total_vouchers_wholesale_cfa', v_total_vouchers_wholesale_cfa,
      'total_revenue_cfa', v_total_commission_sales_cfa + v_total_vouchers_wholesale_cfa,
      'pending_commissions_cfa', v_pending_commissions_cfa,
      'paid_commissions_cfa', v_paid_commissions_cfa,
      'estimated_net_profit_cfa', v_net_profit_commissions_cfa + v_net_profit_vouchers_cfa
    ),
    'partners', v_partners,
    'commissions', v_commissions,
    'vouchers', v_vouchers,
    'students', v_students
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- G. Créer une agence partenaire
CREATE OR REPLACE FUNCTION public.admin_create_partner(
  p_agency_name TEXT,
  p_contact_name TEXT,
  p_contact_email TEXT,
  p_phone TEXT,
  p_country TEXT,
  p_city TEXT,
  p_partner_code TEXT,
  p_commission_rate INT DEFAULT 20,
  p_bonus_credits INT DEFAULT 1,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB AS $$
DECLARE
  v_clean_code TEXT;
  v_clean_email TEXT;
  v_inserted public.partners;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  v_clean_code := upper(regexp_replace(trim(p_partner_code), '[^A-Za-z0-9_-]', '', 'g'));
  v_clean_email := lower(trim(p_contact_email));

  IF length(v_clean_code) < 3 THEN
    RAISE EXCEPTION 'Le code partenaire doit contenir au moins 3 caractères alphanumériques.';
  END IF;

  INSERT INTO public.partners (
    agency_name,
    contact_name,
    contact_email,
    phone,
    country,
    city,
    partner_code,
    commission_rate,
    bonus_credits_on_pack,
    notes
  ) VALUES (
    trim(p_agency_name),
    trim(p_contact_name),
    v_clean_email,
    trim(COALESCE(p_phone, '')),
    trim(COALESCE(NULLIF(p_country, ''), 'Sénégal')),
    trim(COALESCE(p_city, '')),
    v_clean_code,
    GREATEST(5, LEAST(40, COALESCE(p_commission_rate, 20))),
    GREATEST(0, LEAST(3, COALESCE(p_bonus_credits, 1))),
    trim(COALESCE(p_notes, ''))
  )
  RETURNING * INTO v_inserted;

  RETURN row_to_json(v_inserted)::jsonb;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- H. Mettre à jour une agence partenaire (taux %, statut, infos)
CREATE OR REPLACE FUNCTION public.admin_update_partner(
  p_partner_id UUID,
  p_commission_rate INT DEFAULT NULL,
  p_bonus_credits INT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_updated public.partners;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  UPDATE public.partners
  SET
    commission_rate = COALESCE(GREATEST(5, LEAST(40, p_commission_rate)), commission_rate),
    bonus_credits_on_pack = COALESCE(GREATEST(0, LEAST(3, p_bonus_credits)), bonus_credits_on_pack),
    status = CASE WHEN p_status IN ('ACTIVE', 'PAUSED') THEN p_status ELSE status END,
    phone = COALESCE(p_phone, phone),
    notes = COALESCE(p_notes, notes),
    updated_at = NOW()
  WHERE id = p_partner_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partenaire introuvable.';
  END IF;

  RETURN row_to_json(v_updated)::jsonb;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- I. Générer un lot de codes prépayés (Vouchers en gros)
CREATE OR REPLACE FUNCTION public.admin_generate_vouchers(
  p_partner_id UUID,
  p_quantity INT,
  p_credits_per_voucher INT,
  p_wholesale_unit_cfa INT,
  p_batch_label TEXT DEFAULT '',
  p_grants_premium BOOLEAN DEFAULT TRUE
)
RETURNS JSONB AS $$
DECLARE
  v_prefix TEXT := 'PC';
  v_qty INT;
  v_i INT := 0;
  v_code TEXT;
  v_codes TEXT[] := ARRAY[]::TEXT[];
  v_chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_rand TEXT;
  v_j INT;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  v_qty := GREATEST(1, LEAST(100, COALESCE(p_quantity, 1)));

  IF p_partner_id IS NOT NULL THEN
    SELECT upper(left(regexp_replace(partner_code, '[^A-Za-z0-9]', '', 'g'), 4))
    INTO v_prefix
    FROM public.partners
    WHERE id = p_partner_id;
    v_prefix := COALESCE(NULLIF(v_prefix, ''), 'AG');
  END IF;

  WHILE v_i < v_qty LOOP
    v_rand := '';
    FOR v_j IN 1..6 LOOP
      v_rand := v_rand || substr(v_chars, 1 + floor(random() * length(v_chars))::INT, 1);
    END LOOP;
    v_code := 'PC-' || v_prefix || '-' || v_rand;

    BEGIN
      INSERT INTO public.voucher_codes (
        code,
        partner_id,
        batch_label,
        credits_amount,
        grants_premium_questions,
        wholesale_price_cfa,
        status
      ) VALUES (
        v_code,
        p_partner_id,
        COALESCE(NULLIF(trim(p_batch_label), ''), 'Lot ' || to_char(NOW(), 'DD/MM/YYYY')),
        GREATEST(1, LEAST(50, COALESCE(p_credits_per_voucher, 3))),
        COALESCE(p_grants_premium, TRUE),
        GREATEST(0, COALESCE(p_wholesale_unit_cfa, 0)),
        'ACTIVE'
      );
      v_codes := array_append(v_codes, v_code);
      v_i := v_i + 1;
    EXCEPTION WHEN unique_violation THEN
      -- Regénérer si collision rarissime
      NULL;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'success', TRUE,
    'count', array_length(v_codes, 1),
    'codes', to_jsonb(v_codes)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- J. Marquer les commissions en attente d'un partenaire comme PAYÉES
CREATE OR REPLACE FUNCTION public.admin_mark_commissions_paid(
  p_partner_id UUID,
  p_payout_reference TEXT DEFAULT ''
)
RETURNS JSONB AS $$
DECLARE
  v_count INT := 0;
  v_total INT := 0;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  WITH updated AS (
    UPDATE public.partner_commissions
    SET status = 'PAID',
        paid_at = NOW(),
        payout_reference = COALESCE(NULLIF(trim(p_payout_reference), ''), 'WAVE-' || to_char(NOW(), 'YYYYMMDD-HH24MI'))
    WHERE partner_id = p_partner_id
      AND status = 'PENDING'
    RETURNING commission_amount_cfa
  )
  SELECT COUNT(*), COALESCE(SUM(commission_amount_cfa), 0)
  INTO v_count, v_total
  FROM updated;

  RETURN jsonb_build_object(
    'success', TRUE,
    'paid_count', v_count,
    'paid_total_cfa', v_total
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- K. Ajuster manuellement les crédits d'un étudiant depuis /admin
CREATE OR REPLACE FUNCTION public.admin_adjust_student_credits(
  p_user_id UUID,
  p_delta INT,
  p_grant_premium BOOLEAN DEFAULT FALSE
)
RETURNS JSONB AS $$
DECLARE
  v_new_balance INT;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis.';
  END IF;

  INSERT INTO public.user_credits (user_id, balance, has_premium_questions, updated_at)
  VALUES (p_user_id, GREATEST(0, 1 + p_delta), p_grant_premium, NOW())
  ON CONFLICT (user_id) DO UPDATE
  SET balance = GREATEST(0, public.user_credits.balance + p_delta),
      has_premium_questions = public.user_credits.has_premium_questions OR p_grant_premium,
      updated_at = NOW()
  RETURNING balance INTO v_new_balance;

  RETURN jsonb_build_object(
    'success', TRUE,
    'user_id', p_user_id,
    'new_balance', v_new_balance
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- ==============================================================================
-- ACTIVATION DE VOTRE COMPTE ADMINISTRATEUR
-- Remplacez par l'adresse e-mail exacte avec laquelle vous vous connectez :
-- ==============================================================================
-- INSERT INTO public.app_admins (email) VALUES ('votre-email@exemple.com') ON CONFLICT DO NOTHING;
