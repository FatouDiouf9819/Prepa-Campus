import crypto from 'crypto';

/**
 * Vérifie en temps constant que le hash SHA-512 reçu de PayDunya correspond à PAYDUNYA_MASTER_KEY.
 */
export function verifyPaydunyaHash(
  receivedHash: string | null | undefined,
  masterKey: string | null | undefined
): boolean {
  if (!receivedHash || !masterKey) {
    return false;
  }

  const normalizedReceived = receivedHash.trim().toLowerCase();
  if (!normalizedReceived) {
    return false;
  }

  const expectedHash = crypto
    .createHash('sha512')
    .update(masterKey, 'utf8')
    .digest('hex')
    .toLowerCase();

  const receivedBuf = Buffer.from(normalizedReceived, 'utf8');
  const expectedBuf = Buffer.from(expectedHash, 'utf8');

  if (receivedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(receivedBuf, expectedBuf);
}

/**
 * Vérifie l'en-tête Stripe-Signature (`t=...,v1=...`) via HMAC-SHA256 et comparaison en temps constant.
 */
export function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  webhookSecret: string | null | undefined,
  toleranceSeconds: number = 300
): boolean {
  if (!signatureHeader || !webhookSecret) {
    return false;
  }

  let timestampStr = '';
  const v1Signatures: string[] = [];

  for (const part of signatureHeader.split(',')) {
    const trimmed = part.trim();
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();

    if (key === 't' && value) {
      timestampStr = value;
    } else if (key === 'v1' && value) {
      v1Signatures.push(value.toLowerCase());
    }
  }

  if (!timestampStr || v1Signatures.length === 0) {
    return false;
  }

  const timestamp = Number(timestampStr);
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return false;
  }

  if (toleranceSeconds > 0) {
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
      return false;
    }
  }

  const signedPayload = `${timestampStr}.${rawBody}`;
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex')
    .toLowerCase();
  const expectedBuf = Buffer.from(expectedHex, 'utf8');

  for (const candidateSig of v1Signatures) {
    const candidateBuf = Buffer.from(candidateSig, 'utf8');
    if (candidateBuf.length === expectedBuf.length && crypto.timingSafeEqual(candidateBuf, expectedBuf)) {
      return true;
    }
  }

  return false;
}
