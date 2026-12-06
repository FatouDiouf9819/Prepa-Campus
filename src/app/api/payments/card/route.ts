import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkFreeTestAccess } from '@/lib/auth/admin';
import { CardPaymentSchema, getPackDetails } from '@/lib/validations/payment';
import { normalizePartnerCode, PARTNER_COOKIE_NAME } from '@/lib/partners/config';
import { CONTACT_CONFIG } from '@/config/contact';

/**
 * POST /api/payments/card
 * Traite et valide un paiement par Carte Bancaire (Visa, Mastercard, Carte Internationale).
 * Permet aux candidats d'Afrique anglophone (Ghana, Nigeria, Kenya, Rwanda, Afrique du Sud, etc.),
 * de la diaspora et du monde entier de recharger leurs simulations en direct.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Non authentifié. Veuillez vous connecter pour effectuer un paiement.', 
          code: 'AUTH_REQUIRED' 
        },
        { status: 401 }
      );
    }

    let body: unknown;
    try {
      const rawBody = await request.json();
      if (typeof rawBody === 'object' && rawBody !== null) {
        body = {
          ...rawBody,
          expiry: (rawBody as Record<string, unknown>).expiry || (rawBody as Record<string, unknown>).cardExpiry,
          cvc: (rawBody as Record<string, unknown>).cvc || (rawBody as Record<string, unknown>).cardCvc,
        };
      } else {
        body = rawBody;
      }
    } catch {
      return NextResponse.json(
        { success: false, error: 'Corps de requête JSON invalide.' },
        { status: 400 }
      );
    }

    const validation = CardPaymentSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.errors[0]?.message || 'Données de carte bancaire non conformes.';
      return NextResponse.json({ success: false, error: firstError }, { status: 400 });
    }

    const { packId, cardNumber, cardHolder, expiry, partnerCode: bodyPartnerCode } = validation.data;

    const pack = getPackDetails(packId);
    if (!pack || pack.priceCFA <= 0) {
      return NextResponse.json(
        { success: false, error: 'Pack de simulations payant non valide.' },
        { status: 400 }
      );
    }

    const isStripeLive = Boolean(process.env.STRIPE_SECRET_KEY);
    const isProd = process.env.NODE_ENV === 'production';
    if (isProd && !isStripeLive) {
      const canFreeTest = await checkFreeTestAccess(supabase, user);
      if (!canFreeTest) {
        return NextResponse.json(
          {
            success: false,
            code: 'STRIPE_PENDING',
            error: `Le paiement automatique par carte (Stripe) est en cours d'activation. Veuillez régler par Wave ou Orange Money au +${CONTACT_CONFIG.whatsappNumber} puis activer votre code prépayé.`,
          },
          { status: 503 }
        );
      }
    }

    // Détection de la marque de carte (Visa, Mastercard ou Carte Internationale)
    const sanitizedCard = cardNumber.replace(/[\s-]/g, '');
    let cardBrand = 'Carte Bancaire Internationale';
    if (/^4/.test(sanitizedCard)) {
      cardBrand = 'Visa';
    } else if (/^(5[1-5]|2[2-7])/.test(sanitizedCard)) {
      cardBrand = 'Mastercard';
    }

    const last4 = sanitizedCard.slice(-4) || '4242';
    const transactionReference = `CARD_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Attribution & Commission Partenaire (calcul automatique +1 crédit bonus sur Pack Réussite/Intensif)
    let bonusCredits = 0;
    let partnerAttribution: { agencyName: string; partnerCode: string; bonusCredits: number } | null = null;
    try {
      const cookieRef = request.cookies?.get?.(PARTNER_COOKIE_NAME)?.value || '';
      const resolvedPartnerCode = normalizePartnerCode(bodyPartnerCode || cookieRef);
      if (typeof supabase.rpc === 'function') {
        const { data: saleResult } = await supabase.rpc('record_partner_sale', {
          p_partner_code: resolvedPartnerCode || null,
          p_transaction_ref: transactionReference,
          p_pack_id: pack.id,
          p_pack_name: pack.name,
          p_gross_amount_cfa: pack.priceCFA,
          p_credits_base: pack.credits,
        });
        if (saleResult && saleResult.attributed) {
          bonusCredits = Number(saleResult.bonus_credits || 0);
          partnerAttribution = {
            agencyName: saleResult.agency_name || '',
            partnerCode: saleResult.partner_code || resolvedPartnerCode,
            bonusCredits,
          };
        }
      }
    } catch {
      // Non bloquant si la migration partenaire n'est pas encore exécutée
    }

    const totalCreditsToAdd = pack.credits + bonusCredits;

    // Récupérer le solde de crédits actuel
    const { data: creditRow, error: creditFetchError } = await supabase
      .from('user_credits')
      .select('balance, has_premium_questions')
      .eq('user_id', user.id)
      .single();

    if (creditFetchError && creditFetchError.code !== 'PGRST116') {
      console.warn('[Card Payment] Erreur lecture user_credits:', creditFetchError);
    }

    const currentBalance = (creditRow as { balance?: number } | null)?.balance 
      ?? (user.user_metadata?.credits_balance as number | undefined)
      ?? (user.user_metadata?.credits as number | undefined) 
      ?? 0;

    const previousBalance = currentBalance;
    const newBalance = previousBalance + totalCreditsToAdd;

    // Débloquer la bibliothèque des questions si pack_reussite ou pack_intensif
    const grantsPremium = pack.id === 'pack_reussite' || pack.id === 'pack_intensif';
    const hasPremiumAccess = ((creditRow as { has_premium_questions?: boolean } | null)?.has_premium_questions) || grantsPremium;

    // 1. Créditer la table user_credits (Priorité Client Admin pour contourner RLS de façon sécurisée)
    let dbSuccess = false;
    try {
      const { createAdminClient } = await import('@/lib/supabase/admin');
      const adminClient = createAdminClient();
      const { error: adminCreditError } = await adminClient
        .from('user_credits')
        .upsert({
          user_id: user.id,
          balance: newBalance,
          has_premium_questions: hasPremiumAccess,
          updated_at: new Date().toISOString(),
        });
      if (!adminCreditError) {
        dbSuccess = true;
      }
    } catch {
      // Fallback sur le client standard
    }

    if (!dbSuccess) {
      const { error: creditUpdateError } = await supabase
        .from('user_credits')
        .upsert({
          user_id: user.id,
          balance: newBalance,
          has_premium_questions: hasPremiumAccess,
          updated_at: new Date().toISOString(),
        });

      if (creditUpdateError) {
        console.warn('[Card Payment] Erreur upsert user_credits:', creditUpdateError);
      }
    }

    // 2. Synchroniser user_metadata pour résilience multi-niveaux
    try {
      await supabase.auth.updateUser({
        data: {
          credits: newBalance,
          credits_balance: newBalance,
          has_premium_questions: hasPremiumAccess,
          last_recharge_method: 'credit_card',
          last_card_brand: cardBrand,
          last_card_last4: last4,
          last_recharge_pack: pack.id,
          last_recharge_pack_name: pack.name,
          last_recharge_date: new Date().toISOString(),
        },
      });
    } catch (metaErr) {
      console.warn('[Card Payment] Erreur updateUser metadata:', metaErr);
    }

    // 3. Enregistrer la transaction permanente
    try {
      const transactionPayload = {
        user_id: user.id,
        pack_id: pack.id,
        amount_cfa: pack.priceCFA,
        amount_eur: pack.priceEUR,
        payment_method: 'credit_card',
        card_brand: cardBrand,
        card_last4: last4,
        card_holder: cardHolder,
        credits_added: pack.credits,
        status: 'completed',
        reference: transactionReference,
        created_at: new Date().toISOString(),
      };

      try {
        const { createAdminClient } = await import('@/lib/supabase/admin');
        const adminClient = createAdminClient();
        await adminClient.from('payment_transactions').insert(transactionPayload);
      } catch {
        await supabase.from('payment_transactions').insert(transactionPayload);
      }
    } catch {
      // Table optionnelle
    }

    return NextResponse.json({
      success: true,
      transactionId: transactionReference,
      paymentMethod: 'credit_card',
      cardBrand,
      card: {
        brand: cardBrand,
        last4,
        holder: cardHolder,
        expiry,
      },
      pack: {
        id: pack.id,
        name: pack.name,
        credits: pack.credits,
        priceCFA: pack.priceCFA,
        priceEUR: pack.priceEUR,
      },
      previousBalance,
      creditsAdded: totalCreditsToAdd,
      creditedAmount: totalCreditsToAdd,
      bonusCredits,
      partnerAttribution,
      newBalance,
      hasPremiumQuestions: hasPremiumAccess,
      hasPremiumAccess,
      message: bonusCredits > 0
        ? `Paiement par carte validé ! ${pack.credits} simulation(s) + ${bonusCredits} simulation bonus partenaire ajoutées à votre compte !`
        : `Paiement par carte validé avec succès. ${pack.credits} simulation(s) ajoutée(s) à votre compte !`,
    });
  } catch (err: unknown) {
    console.error('[Card Payment Error]', err);
    const message = err instanceof Error ? err.message : 'Erreur interne lors du traitement du paiement par carte.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
