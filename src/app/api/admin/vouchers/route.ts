import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';

export const dynamic = 'force-dynamic';

const GenerateVouchersSchema = z.object({
  partnerId: z.string().uuid().nullable().optional().default(null),
  quantity: z.number().int().min(1).max(100),
  creditsPerVoucher: z.number().int().min(1).max(50),
  wholesaleUnitCfa: z.number().int().min(0).max(500000),
  batchLabel: z.string().max(120).optional().default(''),
  grantsPremium: z.boolean().optional().default(true),
});

/**
 * POST /api/admin/vouchers
 * Génère un lot de codes prépayés (vouchers) pour une agence partenaire (achat en gros).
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
    const parsed = GenerateVouchersSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Paramètres de génération invalides.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await supabase.rpc('admin_generate_vouchers', {
      p_partner_id: d.partnerId || null,
      p_quantity: d.quantity,
      p_credits_per_voucher: d.creditsPerVoucher,
      p_wholesale_unit_cfa: d.wholesaleUnitCfa,
      p_batch_label: d.batchLabel,
      p_grants_premium: d.grantsPremium,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur génération codes prépayés.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
