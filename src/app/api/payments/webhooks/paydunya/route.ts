import { NextRequest, NextResponse } from 'next/server';
import { fulfillPaidPackOrder } from '@/lib/payments/fulfillOrder';
import { verifyPaydunyaHash } from '@/lib/payments/webhookVerify';

interface PaydunyaCustomData {
  userId?: unknown;
  userEmail?: unknown;
  packId?: unknown;
  partnerCode?: unknown;
  reference?: unknown;
}

interface PaydunyaWebhookData {
  hash?: unknown;
  status?: unknown;
  token?: unknown;
  invoice?: {
    token?: unknown;
    total_amount?: unknown;
  };
  customer?: {
    phone?: unknown;
    email?: unknown;
  };
  custom_data?: PaydunyaCustomData;
}

function setNestedValue(root: Record<string, unknown>, pathSegments: string[], value: string): void {
  let cursor: Record<string, unknown> = root;
  for (let i = 0; i < pathSegments.length; i += 1) {
    const key = pathSegments[i];
    if (!key) continue;

    if (i === pathSegments.length - 1) {
      cursor[key] = value;
    } else {
      const existing = cursor[key];
      if (typeof existing !== 'object' || existing === null || Array.isArray(existing)) {
        cursor[key] = {};
      }
      cursor = cursor[key] as Record<string, unknown>;
    }
  }
}

function extractPaydunyaData(rawBody: string, contentType: string): PaydunyaWebhookData | null {
  const trimmed = rawBody.trim();
  if (!trimmed) {
    return null;
  }

  if (contentType.includes('application/json') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
        return parsed.data as PaydunyaWebhookData;
      }
      return parsed as PaydunyaWebhookData;
    } catch {
      return null;
    }
  }

  const params = new URLSearchParams(rawBody);
  const rawDataParam = params.get('data');
  if (rawDataParam && rawDataParam.trim().startsWith('{')) {
    try {
      return JSON.parse(rawDataParam) as PaydunyaWebhookData;
    } catch {
      // Poursuivre avec le parsing clé/valeur
    }
  }

  const nested: Record<string, unknown> = {};
  params.forEach((value, rawKey) => {
    const bracketMatches = rawKey.match(/^([^[\]]+)((?:\[[^[\]]*\])+)$/);
    if (bracketMatches) {
      const baseKey = bracketMatches[1];
      const innerKeys = Array.from(bracketMatches[2].matchAll(/\[([^[\]]*)\]/g)).map((m) => m[1]);
      setNestedValue(nested, [baseKey, ...innerKeys], value);
    } else {
      nested[rawKey] = value;
    }
  });

  if (nested.data && typeof nested.data === 'object' && !Array.isArray(nested.data)) {
    return nested.data as PaydunyaWebhookData;
  }

  return nested as PaydunyaWebhookData;
}

/**
 * POST /api/payments/webhooks/paydunya
 * Webhook IPN PayDunya : vérifie le hash SHA-512 et crédite la commande de façon idempotente.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const contentType = request.headers.get('content-type') || '';
    const data = extractPaydunyaData(rawBody, contentType);

    if (!data) {
      return NextResponse.json({ error: 'Payload PayDunya invalide.' }, { status: 400 });
    }

    const receivedHash = typeof data.hash === 'string' ? data.hash : null;
    const isValid = verifyPaydunyaHash(receivedHash, process.env.PAYDUNYA_MASTER_KEY);

    if (!isValid) {
      return NextResponse.json({ error: 'Signature PayDunya invalide.' }, { status: 401 });
    }

    if (data.status === 'completed') {
      const customData = data.custom_data || {};
      const userId = typeof customData.userId === 'string' ? customData.userId : '';
      const packId = typeof customData.packId === 'string' ? customData.packId : '';
      const userEmail =
        typeof customData.userEmail === 'string' && customData.userEmail
          ? customData.userEmail
          : typeof data.customer?.email === 'string'
            ? data.customer.email
            : null;
      const partnerCode = typeof customData.partnerCode === 'string' ? customData.partnerCode : null;

      const invoiceToken =
        typeof data.invoice?.token === 'string'
          ? data.invoice.token
          : typeof data.token === 'string'
            ? data.token
            : '';
      const transactionReference =
        typeof customData.reference === 'string' && customData.reference
          ? customData.reference
          : invoiceToken;

      if (!userId || !packId || !transactionReference) {
        return NextResponse.json(
          { error: 'Données custom_data PayDunya incomplètes (userId, packId ou reference manquant).' },
          { status: 400 }
        );
      }

      const rawAmountCFA = Number(data.invoice?.total_amount);
      const amountPaidCFA = Number.isFinite(rawAmountCFA) && rawAmountCFA > 0 ? rawAmountCFA : undefined;
      const phoneNumber = typeof data.customer?.phone === 'string' ? data.customer.phone : undefined;

      await fulfillPaidPackOrder({
        userId,
        userEmail,
        packId,
        paymentMethod: 'paydunya',
        transactionReference,
        operatorId: 'paydunya',
        phoneNumber,
        partnerCode,
        amountPaidCFA,
      });
    }

    return NextResponse.json({ received: true });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Erreur interne du webhook PayDunya.';
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
