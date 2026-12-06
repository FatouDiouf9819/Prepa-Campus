import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getPackDetails } from '@/lib/validations/payment';
import { normalizePartnerCode, PARTNER_COOKIE_NAME } from '@/lib/partners/config';
import { CONTACT_CONFIG } from '@/config/contact';

const StripeCheckoutSchema = z.object({
  packId: z.enum(['pack_essentiel', 'pack_reussite', 'pack_intensif'], {
    errorMap: () => ({
      message: 'Veuillez sélectionner un pack payant valide (Essentiel, Réussite ou Intensif).',
    }),
  }),
  partnerCode: z.string().max(32).optional(),
});

interface StripeSessionResponse {
  id?: string;
  url?: string;
  error?: {
    message?: string;
  };
}

/**
 * POST /api/payments/stripe/checkout
 * Crée une session Stripe Checkout via l'API REST officielle (sans SDK externe).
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
        { error: 'Non authentifié. Veuillez vous connecter pour effectuer un paiement.' },
        { status: 401 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Corps de requête JSON invalide.' }, { status: 400 });
    }

    const validation = StripeCheckoutSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.errors[0]?.message || 'Données de paiement invalides.';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { packId, partnerCode: bodyPartnerCode } = validation.data;
    const pack = getPackDetails(packId);
    if (!pack || pack.priceEUR <= 0) {
      return NextResponse.json({ error: 'Pack de simulations payant non valide.' }, { status: 400 });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      return NextResponse.json(
        {
          code: 'STRIPE_PENDING',
          error: `Le paiement automatique par carte (Stripe) est en cours d'activation. Veuillez régler par Wave ou Orange Money au +${CONTACT_CONFIG.whatsappNumber} puis activer votre code prépayé.`,
        },
        { status: 503 }
      );
    }

    const cookieRef = request.cookies?.get?.(PARTNER_COOKIE_NAME)?.value || '';
    const resolvedPartnerCode = normalizePartnerCode(bodyPartnerCode || cookieRef);
    const reference = `PC-ST-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    const origin =
      request.nextUrl?.origin ||
      new URL(request.url).origin ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://prepas-campus.vercel.app';

    const formParams = new URLSearchParams();
    formParams.append('mode', 'payment');
    if (user.email) {
      formParams.append('customer_email', user.email);
    }
    formParams.append('line_items[0][price_data][currency]', 'eur');
    formParams.append('line_items[0][price_data][unit_amount]', String(Math.round(pack.priceEUR * 100)));
    formParams.append('line_items[0][price_data][product_data][name]', `PrépaCampus — ${pack.name}`);
    formParams.append(
      'line_items[0][price_data][product_data][description]',
      `${pack.credits} simulation${pack.credits > 1 ? 's' : ''} d'entretien Campus France`
    );
    formParams.append('line_items[0][quantity]', '1');
    formParams.append('metadata[userId]', user.id);
    formParams.append('metadata[userEmail]', user.email || '');
    formParams.append('metadata[packId]', pack.id);
    formParams.append('metadata[partnerCode]', resolvedPartnerCode);
    formParams.append('metadata[reference]', reference);
    formParams.append('success_url', `${origin}/tarifs?payment=success&provider=stripe&session_id={CHECKOUT_SESSION_ID}`);
    formParams.append('cancel_url', `${origin}/tarifs?payment=cancelled`);

    const stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formParams.toString(),
    });

    const session = (await stripeResponse.json()) as StripeSessionResponse;

    if (!stripeResponse.ok || !session.url || !session.id) {
      return NextResponse.json(
        { error: session.error?.message || 'Impossible de créer la session Stripe Checkout.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id,
      reference,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Erreur interne du serveur Stripe.';
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
