import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';

export const dynamic = 'force-dynamic';

const PayoutSchema = z.object({
  partnerId: z.string().uuid('Identifiant partenaire invalide.'),
  payoutReference: z.string().max(80).optional().default(''),
});

/**
 * POST /api/admin/payouts
 * Marque toutes les commissions en attente d'une agence partenaire comme PAYÉES
 * après virement Wave / Orange Money.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
    }

    const { isAdmin } = await checkAdminStatus(supabase, user);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = PayoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Données de versement invalides.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc('admin_mark_commissions_paid', {
      p_partner_id: parsed.data.partnerId,
      p_payout_reference: parsed.data.payoutReference,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur enregistrement du versement.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
