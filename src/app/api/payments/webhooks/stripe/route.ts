import { NextRequest, NextResponse } from 'next/server';
import { fulfillPaidPackOrder } from '@/lib/payments/fulfillOrder';
import { verifyStripeSignature } from '@/lib/payments/webhookVerify';

interface StripeCheckoutSessionObject {
  id?: string;
  payment_status?: string;
  amount_total?: number | null;
  customer_email?: string | null;
  customer_details?: {
    email?: string | null;
  } | null;
  metadata?: Record<string, string | undefined>;
}

interface StripeWebhookEvent {
  type?: string;
  data?: {
    object?: StripeCheckoutSessionObject;
  };
}

/**
 * POST /api/payments/webhooks/stripe
 * Reçoit les événements Stripe signés et crédite la commande sur checkout.session.completed.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('stripe-signature');

    if (!signatureHeader) {
      return NextResponse.json({ error: 'En-tête Stripe-Signature manquant.' }, { status: 400 });
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!verifyStripeSignature(rawBody, signatureHeader, webhookSecret)) {
      return NextResponse.json({ error: 'Signature Stripe invalide.' }, { status: 401 });
    }

    let event: StripeWebhookEvent;
    try {
      event = JSON.parse(rawBody) as StripeWebhookEvent;
    } catch {
      return NextResponse.json({ error: 'Corps JSON Stripe invalide.' }, { status: 400 });
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data?.object;
      if (session && session.payment_status === 'paid') {
        const metadata = session.metadata || {};
        const userId = metadata.userId || '';
        const packId = metadata.packId || '';
        const userEmail =
          metadata.userEmail || session.customer_details?.email || session.customer_email || null;
        const partnerCode = metadata.partnerCode || null;
        const transactionReference = metadata.reference || session.id || '';

        if (!userId || !packId || !transactionReference) {
          return NextResponse.json(
            { error: 'Metadata Stripe incomplètes (userId, packId ou reference manquant).' },
            { status: 400 }
          );
        }

        const amountPaidEUR =
          typeof session.amount_total === 'number' && Number.isFinite(session.amount_total)
            ? session.amount_total / 100
            : undefined;

        await fulfillPaidPackOrder({
          userId,
          userEmail,
          packId,
          paymentMethod: 'stripe',
          transactionReference,
          partnerCode,
          amountPaidEUR,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Erreur interne du webhook Stripe.';
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
