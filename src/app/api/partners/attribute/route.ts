import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { normalizePartnerCode, PARTNER_COOKIE_NAME } from '@/lib/partners/config';

export const dynamic = 'force-dynamic';

/**
 * POST /api/partners/attribute
 * Rattache l'étudiant connecté à l'agence partenaire correspondant au code d'affiliation.
 * Attribution au premier contact (idempotente).
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ attributed: false, reason: 'NOT_AUTHENTICATED' }, { status: 401 });
    }

    let bodyCode = '';
    let source = 'link';
    try {
      const body = await request.json();
      if (typeof body?.partnerCode === 'string') bodyCode = body.partnerCode;
      if (typeof body?.source === 'string') source = body.source;
    } catch {
      // Lecture depuis le cookie si corps vide
    }

    const cookieCode = request.cookies.get(PARTNER_COOKIE_NAME)?.value || '';
    const code = normalizePartnerCode(bodyCode || cookieCode);

    if (!code || code.length < 3) {
      return NextResponse.json({ attributed: false, reason: 'NO_CODE' });
    }

    const { data, error } = await supabase.rpc('attribute_student_to_partner', {
      p_partner_code: code,
      p_source: source,
    });

    if (error) {
      return NextResponse.json({ attributed: false, reason: 'SCHEMA_NOT_READY' });
    }

    return NextResponse.json(data || { attributed: false });
  } catch {
    return NextResponse.json({ attributed: false });
  }
}
