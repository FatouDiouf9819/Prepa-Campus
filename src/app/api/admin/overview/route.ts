import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/overview
 * Retourne l'ensemble des KPIs, agences partenaires, commissions, vouchers et étudiants.
 * Accès strictement réservé aux administrateurs vérifiés.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
    }

    const { isAdmin, schemaReady } = await checkAdminStatus(supabase, user);

    if (!schemaReady) {
      return NextResponse.json({
        authorized: false,
        schemaReady: false,
        userEmail: user.email || '',
        reason: 'SCHEMA_MISSING',
      });
    }

    if (!isAdmin) {
      return NextResponse.json(
        {
          authorized: false,
          schemaReady: true,
          userEmail: user.email || '',
          reason: 'FORBIDDEN',
        },
        { status: 403 }
      );
    }

    const { data, error } = await supabase.rpc('admin_get_dashboard_data');
    if (error) {
      return NextResponse.json(
        {
          authorized: false,
          schemaReady: true,
          userEmail: user.email || '',
          reason: 'RPC_FORBIDDEN',
          error: error.message,
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      authorized: true,
      schemaReady: true,
      userEmail: user.email || '',
      ...data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur interne admin';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
