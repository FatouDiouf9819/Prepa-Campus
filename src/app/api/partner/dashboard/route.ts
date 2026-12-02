import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/partner/dashboard
 * Retourne les statistiques, commissions, filleuls et codes prépayés
 * de l'agence partenaire correspondant à l'utilisateur connecté.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ authenticated: false, isPartner: false }, { status: 200 });
    }

    const { data, error } = await supabase.rpc('partner_get_dashboard_data');

    if (error) {
      const msg = error.message || '';
      const schemaMissing =
        msg.includes('Could not find the function') ||
        msg.includes('does not exist') ||
        error.code === 'PGRST202' ||
        error.code === '42883';

      return NextResponse.json({
        authenticated: true,
        email: user.email,
        isPartner: false,
        schemaReady: !schemaMissing,
      });
    }

    if (!data || !data.is_partner) {
      return NextResponse.json({
        authenticated: true,
        email: user.email,
        isPartner: false,
        schemaReady: true,
      });
    }

    return NextResponse.json({
      authenticated: true,
      email: user.email,
      isPartner: true,
      schemaReady: true,
      partner: data.partner,
      stats: data.stats,
      commissions: data.commissions || [],
      vouchers: data.vouchers || [],
      referrals: data.referrals || [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur serveur';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
