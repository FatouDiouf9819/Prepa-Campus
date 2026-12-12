import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkAdminStatus } from '@/lib/auth/admin';
import { isResendConfigured, sendFollowUpRelanceEmail } from '@/lib/email/resend';

export const dynamic = 'force-dynamic';

const RecipientSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide.'),
  fullName: z.string().trim().max(120, 'Nom trop long.').optional(),
});

const RelanceSchema = z
  .object({
    email: z.string().trim().email('Adresse e-mail invalide.').optional(),
    fullName: z.string().trim().max(120, 'Nom trop long.').optional(),
    recipients: z.array(RecipientSchema).max(50, 'Maximum 50 destinataires par envoi.').optional(),
    customSubject: z
      .string()
      .trim()
      .max(180, 'Objet trop long (180 caractères maximum).')
      .optional(),
    customMessage: z
      .string()
      .trim()
      .max(2500, 'Message personnalisé trop long (2500 caractères maximum).')
      .optional(),
  })
  .refine((data) => Boolean(data.email) || Boolean(data.recipients && data.recipients.length > 0), {
    message: 'Veuillez sélectionner au moins un destinataire.',
  });

/**
 * GET /api/admin/students/relance
 * Indique à l'interface admin si l'envoi automatique Resend est actif.
 */
export async function GET() {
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

    return NextResponse.json({
      resendConfigured: isResendConfigured(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur vérification relance.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/admin/students/relance
 * Envoie un ou plusieurs e-mails de relance ciblés via Resend (accès admin strict).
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

    if (!isResendConfigured()) {
      return NextResponse.json(
        {
          success: false,
          code: 'RESEND_NOT_CONFIGURED',
          error:
            "Resend n'est pas encore configuré sur Vercel (RESEND_API_KEY manquante). Utilisez « Ouvrir dans mon Mail / Gmail » ou « Copier le texte » dans le panneau de relance.",
        },
        { status: 503 }
      );
    }

    const rawList = [
      ...(parsed.data.recipients || []),
      ...(parsed.data.email ? [{ email: parsed.data.email, fullName: parsed.data.fullName }] : []),
    ];

    const deduped = new Map<string, { email: string; fullName?: string }>();
    for (const item of rawList) {
      const normalized = item.email.trim().toLowerCase();
      if (!deduped.has(normalized)) {
        deduped.set(normalized, { email: item.email.trim(), fullName: item.fullName });
      }
    }

    const targets = Array.from(deduped.values());
    let sentCount = 0;
    const failedEmails: Array<{ email: string; error: string }> = [];
    let lastId: string | null = null;

    for (const target of targets) {
      const result = await sendFollowUpRelanceEmail({
        to: target.email,
        fullName: target.fullName,
        customSubject: parsed.data.customSubject,
        customMessage: parsed.data.customMessage,
      });
      if (result.sent) {
        sentCount += 1;
        lastId = result.id ?? lastId;
      } else {
        failedEmails.push({
          email: target.email,
          error: result.error || 'Échec d’envoi Resend.',
        });
      }
    }

    if (sentCount === 0 && failedEmails.length > 0) {
      return NextResponse.json(
        {
          success: false,
          sentCount: 0,
          failedCount: failedEmails.length,
          failedEmails,
          error: failedEmails[0]?.error || "Échec de l'envoi des e-mails de relance.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      id: lastId,
      sentCount,
      failedCount: failedEmails.length,
      failedEmails,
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
