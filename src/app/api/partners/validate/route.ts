import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { normalizePartnerCode } from '@/lib/partners/config';

export const dynamic = 'force-dynamic';

/**
 * GET /api/partners/validate?code=DAKAR20
 * Vérifie publiquement si un code partenaire existe et est actif.
 * Ne renvoie aucune donnée sensible (uniquement nom d'agence et bonus).
 */
export async function GET(request: NextRequest) {
  try {
    const rawCode = request.nextUrl.searchParams.get('code');
    const code = normalizePartnerCode(rawCode);

    if (!code || code.length < 3) {
      return NextResponse.json({ valid: false });
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc('validate_partner_code', {
      p_code: code,
    });

    if (error || !data || !data.valid) {
      return NextResponse.json({ valid: false });
    }

    return NextResponse.json({
      valid: true,
      agencyName: data.agency_name,
      partnerCode: data.partner_code,
      bonusCreditsOnPack: data.bonus_credits_on_pack ?? 1,
    });
  } catch {
    return NextResponse.json({ valid: false });
  }
}
