import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';
import { normalizePartnerCode } from '@/lib/partners/config';

export const dynamic = 'force-dynamic';

const CreatePartnerSchema = z.object({
  agencyName: z.string().min(2, 'Le nom de l\'agence est requis (min 2 caractères).').max(120),
  contactName: z.string().min(2, 'Le nom du responsable est requis.').max(120),
  contactEmail: z.string().email('Adresse e-mail invalide.'),
  phone: z.string().max(30).optional().default(''),
  country: z.string().max(60).optional().default('Sénégal'),
  city: z.string().max(60).optional().default(''),
  partnerCode: z.string().min(3, 'Le code partenaire doit contenir au moins 3 caractères.').max(24),
  commissionRate: z.number().int().min(5).max(40).default(20),
  bonusCredits: z.number().int().min(0).max(3).default(1),
  notes: z.string().max(500).optional().default(''),
});

const UpdatePartnerSchema = z.object({
  partnerId: z.string().uuid('Identifiant partenaire invalide.'),
  commissionRate: z.number().int().min(5).max(40).optional(),
  bonusCredits: z.number().int().min(0).max(3).optional(),
  status: z.enum(['ACTIVE', 'PAUSED']).optional(),
  phone: z.string().max(30).optional(),
  notes: z.string().max(500).optional(),
});

const DeletePartnerSchema = z.object({
  partnerId: z.string().uuid('Identifiant partenaire invalide.'),
});

/**
 * POST /api/admin/partners
 * Crée une nouvelle agence partenaire.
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
    const parsed = CreatePartnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Données invalides.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanCode = normalizePartnerCode(d.partnerCode);
    if (cleanCode.length < 3) {
      return NextResponse.json(
        { error: 'Le code partenaire doit contenir au moins 3 caractères alphanumériques.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc('admin_create_partner', {
      p_agency_name: d.agencyName,
      p_contact_name: d.contactName,
      p_contact_email: d.contactEmail,
      p_phone: d.phone,
      p_country: d.country,
      p_city: d.city,
      p_partner_code: cleanCode,
      p_commission_rate: d.commissionRate,
      p_bonus_credits: d.bonusCredits,
      p_notes: d.notes,
    });

    if (error) {
      const friendly = error.message.includes('uq_partners_code_upper')
        ? `Le code partenaire "${cleanCode}" est déjà utilisé par une autre agence.`
        : error.message.includes('uq_partners_email_lower')
        ? `L'adresse e-mail "${d.contactEmail}" est déjà associée à une agence.`
        : error.message;
      return NextResponse.json({ error: friendly }, { status: 400 });
    }

    return NextResponse.json({ success: true, partner: data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur création partenaire.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/partners
 * Met à jour le taux de commission, le statut ou les coordonnées d'une agence.
 */
export async function PATCH(request: NextRequest) {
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
    const parsed = UpdatePartnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Données de mise à jour invalides.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await supabase.rpc('admin_update_partner', {
      p_partner_id: d.partnerId,
      p_commission_rate: d.commissionRate ?? null,
      p_bonus_credits: d.bonusCredits ?? null,
      p_status: d.status ?? null,
      p_phone: d.phone ?? null,
      p_notes: d.notes ?? null,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, partner: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur mise à jour partenaire.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/partners
 * Supprime définitivement une agence partenaire et révoque ses codes prépayés non utilisés.
 */
export async function DELETE(request: NextRequest) {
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
    const parsed = DeletePartnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Identifiant partenaire invalide.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc('admin_delete_partner', {
      p_partner_id: parsed.data.partnerId,
    });

    if (error) {
      const msg = error.message || '';
      if (msg.includes('Could not find the function') || error.code === 'PGRST202') {
        return NextResponse.json(
          { error: 'Exécutez le script SQL 007_admin_delete_partner.sql dans Supabase pour activer la suppression.' },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data || { success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur suppression partenaire.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
