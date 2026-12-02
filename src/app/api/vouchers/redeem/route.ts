import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { normalizeVoucherCode } from '@/lib/partners/config';

export const dynamic = 'force-dynamic';

/**
 * POST /api/vouchers/redeem
 * Active un code prépayé (voucher) acheté auprès d'une agence partenaire
 * et crédite immédiatement le compte de l'étudiant de façon atomique.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Veuillez vous connecter ou créer un compte gratuit pour activer votre code agence.',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      );
    }

    let rawCode = '';
    try {
      const body = await request.json();
      if (typeof body?.code === 'string') {
        rawCode = body.code;
      }
    } catch {
      return NextResponse.json(
        { success: false, error: 'Corps de requête invalide.' },
        { status: 400 }
      );
    }

    const cleanCode = normalizeVoucherCode(rawCode);
    if (!cleanCode || cleanCode.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Veuillez saisir un code d\'activation valide (ex: PC-DAK-8X4M2K).' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc('redeem_voucher_code', {
      p_code: cleanCode,
    });

    if (error) {
      console.error('[Voucher Redeem RPC Error]:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Le module des codes prépayés n\'est pas encore initialisé en base de données.',
        },
        { status: 503 }
      );
    }

    if (!data || !data.success) {
      return NextResponse.json(
        {
          success: false,
          error: data?.error || 'Code d\'activation invalide ou déjà utilisé.',
        },
        { status: 400 }
      );
    }

    const newBalance = Number(data.new_balance ?? 0);
    const creditsAdded = Number(data.credits_added ?? 0);
    const hasPremium = Boolean(data.has_premium_questions);

    // Synchroniser les métadonnées Auth pour cohérence multi-niveaux immédiate
    try {
      if (typeof supabase.auth.updateUser === 'function') {
        await supabase.auth.updateUser({
          data: {
            credits: newBalance,
            credits_balance: newBalance,
            has_premium_questions: hasPremium || Boolean(user.user_metadata?.has_premium_questions),
            last_recharge_method: 'voucher',
            last_voucher_code: cleanCode,
            last_recharge_date: new Date().toISOString(),
          },
        });
      }
    } catch {
      // Non bloquant : la source de vérité PostgreSQL est déjà mise à jour
    }

    return NextResponse.json({
      success: true,
      code: data.code || cleanCode,
      creditsAdded,
      newBalance,
      hasPremiumAccess: hasPremium,
      partnerName: data.partner_name || null,
      message: `Code activé ! +${creditsAdded} simulation(s) ajoutée(s) à votre compte.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur interne lors de l\'activation du code.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
