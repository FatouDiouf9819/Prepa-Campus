import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';

export const dynamic = 'force-dynamic';

const AdjustCreditsSchema = z.object({
  userId: z.string().uuid('Identifiant utilisateur invalide.'),
  delta: z.number().int().min(-50).max(100),
  grantPremium: z.boolean().optional().default(false),
});

/**
 * POST /api/admin/students/credits
 * Permet à l'administrateur d'ajouter ou ajuster des crédits d'un étudiant en 1 clic.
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
    const parsed = AdjustCreditsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Données invalides.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc('admin_adjust_student_credits', {
      p_user_id: parsed.data.userId,
      p_delta: parsed.data.delta,
      p_grant_premium: parsed.data.grantPremium,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur ajustement crédits.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
