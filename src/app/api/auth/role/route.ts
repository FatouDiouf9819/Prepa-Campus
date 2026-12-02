import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/role
 * Retourne le rôle de l'utilisateur connecté (admin / partenaire / étudiant).
 * Utilisé de manière légère pour afficher les accès adaptés dans la navigation.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        email: null,
        isAdmin: false,
        isPartner: false,
        schemaReady: true,
      });
    }

    const { isAdmin, schemaReady } = await checkAdminStatus(supabase, user);

    let isPartner = false;
    if (schemaReady && user.email) {
      try {
        const { data } = await supabase
          .from('partners')
          .select('id')
          .ilike('contact_email', user.email.trim())
          .maybeSingle();
        if (data?.id) {
          isPartner = true;
        }
      } catch {
        // Ignorer si la table n'est pas encore déployée
      }
    }

    return NextResponse.json({
      authenticated: true,
      email: user.email || null,
      isAdmin,
      isPartner,
      schemaReady,
    });
  } catch {
    return NextResponse.json({
      authenticated: false,
      email: null,
      isAdmin: false,
      isPartner: false,
      schemaReady: true,
    });
  }
}
