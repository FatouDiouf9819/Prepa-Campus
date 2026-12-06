import { createAdminClient } from '@/lib/supabase/admin';
import { getPackDetails } from '@/lib/validations/payment';
import type { PricingPack } from '@/config/pricing';
import { calculatePackEconomics, normalizePartnerCode } from '@/lib/partners/config';

export interface FulfillPaidPackOrderInput {
  userId: string;
  userEmail?: string | null;
  packId: string;
  paymentMethod: string;
  transactionReference: string;
  operatorId?: string | null;
  phoneNumber?: string | null;
  partnerCode?: string | null;
  amountPaidCFA?: number | null;
  amountPaidEUR?: number | null;
}

export interface PartnerAttributionSummary {
  agencyName: string;
  partnerCode: string;
  bonusCredits: number;
}

export type FulfillPaidPackOrderResult =
  | {
      alreadyProcessed: true;
      transactionReference: string;
    }
  | {
      alreadyProcessed: false;
      transactionReference: string;
      pack: PricingPack;
      previousBalance: number;
      creditsAdded: number;
      bonusCredits: number;
      newBalance: number;
      hasPremiumAccess: boolean;
      partnerAttribution: PartnerAttributionSummary | null;
    };

interface PartnerRecord {
  id: string;
  agency_name: string | null;
  partner_code: string;
  contact_email: string | null;
  commission_rate: number | null;
  bonus_credits_on_pack: number | null;
  status: string;
}

interface PartnerSaleRpcResult {
  attributed?: boolean;
  agency_name?: string;
  partner_code?: string;
  bonus_credits?: number;
}

const ALLOWED_DB_PAYMENT_METHODS = new Set([
  'credit_card',
  'mobile_money',
  'wave',
  'orange_money',
  'free_money',
  'mtn_momo',
]);

function resolveDbPaymentMethod(paymentMethod: string): string {
  if (paymentMethod === 'paydunya') {
    return 'mobile_money';
  }
  if (paymentMethod === 'stripe') {
    return 'credit_card';
  }
  if (ALLOWED_DB_PAYMENT_METHODS.has(paymentMethod)) {
    return paymentMethod;
  }
  return 'credit_card';
}

async function resolvePartnerAttribution(params: {
  adminClient: ReturnType<typeof createAdminClient>;
  userId: string;
  userEmail: string;
  pack: PricingPack;
  transactionReference: string;
  partnerCode?: string | null;
}): Promise<{ bonusCredits: number; partnerAttribution: PartnerAttributionSummary | null }> {
  const { adminClient, userId, userEmail, pack, transactionReference, partnerCode } = params;
  const resolvedPartnerCode = normalizePartnerCode(partnerCode);

  // 1. Tenter la RPC SQL si une surcharge service-role ou une session est disponible
  try {
    const { data: rpcData, error: rpcError } = await adminClient.rpc('record_partner_sale', {
      p_partner_code: resolvedPartnerCode || null,
      p_transaction_ref: transactionReference,
      p_pack_id: pack.id,
      p_pack_name: pack.name,
      p_gross_amount_cfa: pack.priceCFA,
      p_credits_base: pack.credits,
    });

    const saleResult = rpcData as PartnerSaleRpcResult | null;
    if (!rpcError && saleResult?.attributed) {
      const bonusCredits = Number(saleResult.bonus_credits || 0);
      return {
        bonusCredits,
        partnerAttribution: {
          agencyName: saleResult.agency_name || '',
          partnerCode: saleResult.partner_code || resolvedPartnerCode,
          bonusCredits,
        },
      };
    }
  } catch {
    // Fallback direct ci-dessous si la RPC nécessite auth.uid() ou si non migrée
  }

  // 2. Fallback propre côté serveur via adminClient (les webhooks n'ont pas auth.uid())
  try {
    let activePartner: PartnerRecord | null = null;

    const { data: existingReferral } = await adminClient
      .from('partner_referrals')
      .select('partner_id')
      .eq('student_user_id', userId)
      .maybeSingle();

    const referredPartnerId = (existingReferral as { partner_id?: string } | null)?.partner_id;
    if (referredPartnerId) {
      const { data: partnerRow } = await adminClient
        .from('partners')
        .select('id, agency_name, partner_code, contact_email, commission_rate, bonus_credits_on_pack, status')
        .eq('id', referredPartnerId)
        .eq('status', 'ACTIVE')
        .maybeSingle();

      if (partnerRow) {
        activePartner = partnerRow as PartnerRecord;
      }
    }

    if (!activePartner && resolvedPartnerCode.length >= 2) {
      const { data: codePartnerRow } = await adminClient
        .from('partners')
        .select('id, agency_name, partner_code, contact_email, commission_rate, bonus_credits_on_pack, status')
        .ilike('partner_code', resolvedPartnerCode)
        .eq('status', 'ACTIVE')
        .maybeSingle();

      if (codePartnerRow) {
        const candidate = codePartnerRow as PartnerRecord;
        const partnerEmail = (candidate.contact_email || '').trim().toLowerCase();
        const studentEmail = userEmail.trim().toLowerCase();

        // Anti auto-parrainage
        if (!partnerEmail || !studentEmail || partnerEmail !== studentEmail) {
          activePartner = candidate;
          await adminClient
            .from('partner_referrals')
            .upsert(
              {
                partner_id: candidate.id,
                student_user_id: userId,
                student_email: userEmail,
                source: 'checkout_code',
              },
              { onConflict: 'student_user_id', ignoreDuplicates: true }
            );
        }
      }
    }

    if (!activePartner) {
      return { bonusCredits: 0, partnerAttribution: null };
    }

    const grantsBonus = pack.id === 'pack_reussite' || pack.id === 'pack_intensif';
    const bonusCredits = grantsBonus ? Number(activePartner.bonus_credits_on_pack ?? 1) : 0;
    const commissionRate = Number(activePartner.commission_rate ?? 20);
    const economics = calculatePackEconomics(pack.priceCFA, pack.credits, commissionRate, bonusCredits);

    await adminClient
      .from('partner_commissions')
      .upsert(
        {
          partner_id: activePartner.id,
          student_user_id: userId,
          student_email: userEmail,
          transaction_reference: transactionReference,
          pack_id: pack.id,
          pack_name: pack.name,
          gross_amount_cfa: pack.priceCFA,
          commission_rate: economics.commissionRate,
          commission_amount_cfa: economics.agencyCommissionCfa,
          estimated_net_profit_cfa: economics.netProfitCfa,
          bonus_credits_granted: bonusCredits,
          status: 'PENDING',
        },
        { onConflict: 'transaction_reference', ignoreDuplicates: true }
      );

    return {
      bonusCredits,
      partnerAttribution: {
        agencyName: activePartner.agency_name || '',
        partnerCode: activePartner.partner_code || resolvedPartnerCode,
        bonusCredits,
      },
    };
  } catch {
    // Non bloquant si les tables partenaires ne sont pas encore migrées
    return { bonusCredits: 0, partnerAttribution: null };
  }
}

/**
 * Exécute de manière idempotente la livraison d'un pack payé (crédits, accès premium,
 * attribution partenaire, journalisation transactionnelle et reçu email optionnel).
 */
export async function fulfillPaidPackOrder(
  input: FulfillPaidPackOrderInput
): Promise<FulfillPaidPackOrderResult> {
  const {
    userId,
    userEmail,
    packId,
    paymentMethod,
    transactionReference,
    operatorId,
    phoneNumber,
    partnerCode,
    amountPaidCFA,
    amountPaidEUR,
  } = input;

  if (!userId || !transactionReference) {
    throw new Error('userId et transactionReference sont requis pour valider la commande.');
  }

  const pack = getPackDetails(packId);
  if (!pack || pack.priceCFA <= 0) {
    throw new Error(`Pack de simulations payant non valide: ${packId}`);
  }

  const adminClient = createAdminClient();

  // 1. Idempotence obligatoire : éviter tout double crédit sur la même référence
  try {
    const { data: existingTx } = await adminClient
      .from('payment_transactions')
      .select('id, reference, status')
      .eq('reference', transactionReference)
      .eq('status', 'completed')
      .maybeSingle();

    if (existingTx) {
      return {
        alreadyProcessed: true,
        transactionReference,
      };
    }
  } catch (idempotencyErr) {
    console.warn('[fulfillPaidPackOrder] Idempotency check warning:', idempotencyErr);
  }

  // 2. Récupérer les informations Auth de l'utilisateur et le solde courant
  let resolvedEmail = (userEmail || '').trim();
  let existingUserMetadata: Record<string, unknown> = {};

  try {
    const { data: authData } = await adminClient.auth.admin.getUserById(userId);
    if (authData?.user) {
      if (!resolvedEmail && authData.user.email) {
        resolvedEmail = authData.user.email;
      }
      if (authData.user.user_metadata && typeof authData.user.user_metadata === 'object') {
        existingUserMetadata = authData.user.user_metadata;
      }
    }
  } catch (authFetchErr) {
    console.warn('[fulfillPaidPackOrder] getUserById warning:', authFetchErr);
  }

  let creditRow: { balance?: number | null; has_premium_questions?: boolean | null } | null = null;
  try {
    const { data } = await adminClient
      .from('user_credits')
      .select('balance, has_premium_questions')
      .eq('user_id', userId)
      .maybeSingle();
    creditRow = data as { balance?: number | null; has_premium_questions?: boolean | null } | null;
  } catch (creditSelectErr) {
    console.warn('[fulfillPaidPackOrder] user_credits select warning:', creditSelectErr);
  }

  // 3. Attribution partenaire + bonus (+1 sur Pack Réussite / Intensif)
  const { bonusCredits, partnerAttribution } = await resolvePartnerAttribution({
    adminClient,
    userId,
    userEmail: resolvedEmail,
    pack,
    transactionReference,
    partnerCode,
  });

  const totalCreditsToAdd = pack.credits + bonusCredits;

  let previousBalance = 0;
  if (typeof creditRow?.balance === 'number') {
    previousBalance = creditRow.balance;
  } else if (typeof existingUserMetadata.credits_balance === 'number') {
    previousBalance = existingUserMetadata.credits_balance;
  } else if (typeof existingUserMetadata.credits === 'number') {
    previousBalance = existingUserMetadata.credits;
  }

  const newBalance = previousBalance + totalCreditsToAdd;
  const grantsPremium = pack.id === 'pack_reussite' || pack.id === 'pack_intensif';
  const hasPremiumAccess =
    Boolean(creditRow?.has_premium_questions) ||
    Boolean(existingUserMetadata.has_premium_questions) ||
    grantsPremium;

  const nowIso = new Date().toISOString();

  // 4. Mettre à jour user_credits (upsert)
  const { error: upsertError } = await adminClient
    .from('user_credits')
    .upsert(
      {
        user_id: userId,
        balance: newBalance,
        has_premium_questions: hasPremiumAccess,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    );

  if (upsertError) {
    console.warn('[fulfillPaidPackOrder] user_credits upsert warning:', upsertError.message);
  }

  // 5. Synchroniser user_metadata via Auth Admin
  const { error: metaUpdateError } = await adminClient.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...existingUserMetadata,
      credits: newBalance,
      credits_balance: newBalance,
      has_premium_questions: hasPremiumAccess,
      last_recharge_reference: transactionReference,
      last_recharge_pack: pack.id,
      last_recharge_pack_name: pack.name,
      last_recharge_credits: totalCreditsToAdd,
      last_recharge_method: paymentMethod,
      ...(operatorId ? { last_recharge_operator: operatorId } : {}),
      last_recharge_date: nowIso,
    },
  });

  if (metaUpdateError) {
    console.warn('[fulfillPaidPackOrder] updateUserById warning:', metaUpdateError.message);
  }

  // 6. Enregistrer la transaction permanente
  const finalAmountCFA = Math.round(amountPaidCFA ?? pack.priceCFA);
  const finalAmountEUR = Math.round(amountPaidEUR ?? pack.priceEUR);

  try {
    const { error: txInsertError } = await adminClient.from('payment_transactions').insert({
      user_id: userId,
      pack_id: pack.id,
      amount_cfa: finalAmountCFA,
      amount_eur: finalAmountEUR,
      payment_method: resolveDbPaymentMethod(paymentMethod),
      operator_id: operatorId ?? (paymentMethod === 'paydunya' ? 'paydunya' : null),
      phone_number: phoneNumber ?? null,
      card_brand: paymentMethod === 'stripe' ? 'Stripe' : null,
      credits_added: totalCreditsToAdd,
      status: 'completed',
      reference: transactionReference,
      created_at: nowIso,
    });

    if (txInsertError) {
      console.warn('[fulfillPaidPackOrder] payment_transactions insert warning:', txInsertError.message);
    }
  } catch (txErr) {
    console.warn('[fulfillPaidPackOrder] payment_transactions insert catch:', txErr);
  }

  // 7. Option non bloquante : envoi de reçu via Resend si configuré et présent
  if (process.env.RESEND_API_KEY && resolvedEmail) {
    try {
      const resendModule = await import('@/lib/email/resend');

      if (typeof resendModule.sendPackReceiptEmail === 'function') {
        const amountLabel =
          paymentMethod === 'stripe'
            ? `${Number(amountPaidEUR ?? pack.priceEUR)} €`
            : `${finalAmountCFA} FCFA`;

        await resendModule.sendPackReceiptEmail({
          to: resolvedEmail,
          packName: pack.name,
          creditsAdded: totalCreditsToAdd,
          newBalance,
          reference: transactionReference,
          amountLabel,
        });
      }
    } catch (emailErr) {
      console.warn('[fulfillPaidPackOrder] Resend receipt non-blocking skip:', emailErr);
    }
  }

  return {
    alreadyProcessed: false,
    transactionReference,
    pack,
    previousBalance,
    creditsAdded: totalCreditsToAdd,
    bonusCredits,
    newBalance,
    hasPremiumAccess,
    partnerAttribution,
  };
}
