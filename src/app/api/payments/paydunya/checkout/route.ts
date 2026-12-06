import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getPackDetails } from '@/lib/validations/payment';
import { normalizePartnerCode, PARTNER_COOKIE_NAME } from '@/lib/partners/config';
import { CONTACT_CONFIG } from '@/config/contact';

const PaydunyaCheckoutSchema = z.object({
  packId: z.enum(['pack_essentiel', 'pack_reussite', 'pack_intensif'], {
    errorMap: () => ({
      message: 'Veuillez sélectionner un pack payant valide (Essentiel, Réussite ou Intensif).',
    }),
  }),
  partnerCode: z.string().max(32).optional(),
});

interface PaydunyaInvoiceResponse {
  response_code?: string;
  response_text?: string;
  description?: string;
  token?: string;
}

/**
 * POST /api/payments/paydunya/checkout
 * Crée une facture PayDunya Checkout et retourne l'URL de paiement sécurisée.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non authentifié. Veuillez vous connecter pour recharger vos simulations.' },
        { status: 401 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Corps de requête JSON invalide.' }, { status: 400 });
    }

    const validation = PaydunyaCheckoutSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.errors[0]?.message || 'Données de paiement invalides.';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { packId, partnerCode: bodyPartnerCode } = validation.data;
    const pack = getPackDetails(packId);
    if (!pack || pack.priceCFA <= 0) {
      return NextResponse.json({ error: 'Pack de simulations payant non valide.' }, { status: 400 });
    }

    const masterKey = process.env.PAYDUNYA_MASTER_KEY;
    const privateKey = process.env.PAYDUNYA_PRIVATE_KEY;
    const token = process.env.PAYDUNYA_TOKEN;

    if (!masterKey || !privateKey || !token) {
      return NextResponse.json(
        {
          code: 'PAYDUNYA_PENDING',
          error: `Le paiement automatique PayDunya est en cours d'activation. Effectuez votre transfert Wave / Orange Money au +${CONTACT_CONFIG.whatsappNumber} puis activez votre code reçu sur WhatsApp.`,
        },
        { status: 503 }
      );
    }

    const cookieRef = request.cookies?.get?.(PARTNER_COOKIE_NAME)?.value || '';
    const resolvedPartnerCode = normalizePartnerCode(bodyPartnerCode || cookieRef);
    const reference = `PC-PD-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    const origin =
      request.nextUrl?.origin ||
      new URL(request.url).origin ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://prepas-campus.vercel.app';

    const endpoint =
      process.env.PAYDUNYA_MODE === 'test'
        ? 'https://app.paydunya.com/sandbox-api/v1/checkout-invoice/create'
        : 'https://app.paydunya.com/api/v1/checkout-invoice/create';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'PAYDUNYA-MASTER-KEY': masterKey,
      'PAYDUNYA-PRIVATE-KEY': privateKey,
      'PAYDUNYA-TOKEN': token,
    };

    if (process.env.PAYDUNYA_PUBLIC_KEY) {
      headers['PAYDUNYA-PUBLIC-KEY'] = process.env.PAYDUNYA_PUBLIC_KEY;
    }

    const paydunyaResponse = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        invoice: {
          total_amount: pack.priceCFA,
          description: `PrépaCampus — ${pack.name} (${pack.credits} simulation${pack.credits > 1 ? 's' : ''})`,
        },
        store: {
          name: 'PrépaCampus',
          tagline: 'Préparation aux entretiens Campus France',
          website_url: origin,
        },
        actions: {
          callback_url: `${origin}/api/payments/webhooks/paydunya`,
          return_url: `${origin}/tarifs?payment=success&provider=paydunya`,
          cancel_url: `${origin}/tarifs?payment=cancelled`,
        },
        custom_data: {
          userId: user.id,
          userEmail: user.email || '',
          packId: pack.id,
          partnerCode: resolvedPartnerCode,
          reference,
        },
      }),
    });

    const data = (await paydunyaResponse.json()) as PaydunyaInvoiceResponse;

    if (!paydunyaResponse.ok || data.response_code !== '00' || !data.response_text) {
      return NextResponse.json(
        {
          error:
            data.description ||
            data.response_text ||
            'Impossible d’initier la session de paiement PayDunya.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      checkoutUrl: data.response_text,
      token: data.token || '',
      reference,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Erreur interne du serveur PayDunya.';
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
