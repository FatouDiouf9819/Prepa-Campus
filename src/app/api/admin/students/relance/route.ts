import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';
import { sendFollowUpRelanceEmail } from '@/lib/email/resend';

export const dynamic = 'force-dynamic';

const RelanceSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide.'),
  fullName: z.string().trim().max(120, 'Nom trop long.').optional(),
  customMessage: z
    .string()
    .trim()
    .max(2000, 'Message personnalisé trop long (2000 caractères maximum).')
    .optional(),
});

/**
 * POST /api/admin/students/relance
 * Permet à l'administrateur d'envoyer un e-mail de relance ciblé à un étudiant via Resend.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié.' },
        { status: 401 }
      );
    }

    const { isAdmin } = await checkAdminStatus(supabase, user);
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès administrateur requis.' },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Corps de requête JSON invalide.' },
        { status: 400 }
      );
    }

    const parsed = RelanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.errors[0]?.message || 'Données invalides.',
        },
        { status: 400 }
      );
    }

    const result = await sendFollowUpRelanceEmail({
      to: parsed.data.email,
      fullName: parsed.data.fullName,
      customMessage: parsed.data.customMessage,
    });

    if (result.reason === 'RESEND_NOT_CONFIGURED') {
      return NextResponse.json(
        {
          success: false,
          code: 'RESEND_NOT_CONFIGURED',
          error:
            "Le service d'envoi d'e-mails Resend n'est pas configuré. Ajoutez la variable RESEND_API_KEY (et optionnellement RESEND_FROM_EMAIL) dans votre environnement serveur.",
        },
        { status: 503 }
      );
    }

    if (!result.sent) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Échec de l'envoi de l'e-mail de relance.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      id: result.id ?? null,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Erreur lors de la relance e-mail.';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
