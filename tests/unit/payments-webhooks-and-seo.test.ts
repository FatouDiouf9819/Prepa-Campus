import crypto from 'crypto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn();
const mockCheckAdminStatus = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock('@/lib/auth/admin', () => ({
  checkAdminStatus: (...args: unknown[]) => mockCheckAdminStatus(...args),
}));

import { verifyStripeSignature, verifyPaydunyaHash } from '@/lib/payments/webhookVerify';
import { POST as paydunyaCheckoutPost } from '@/app/api/payments/paydunya/checkout/route';
import { POST as stripeCheckoutPost } from '@/app/api/payments/stripe/checkout/route';
import { GET as relanceGet, POST as relancePost } from '@/app/api/admin/students/relance/route';
import { isResendConfigured, sendWelcomeEmail } from '@/lib/email/resend';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

describe('Paiements Webhooks, Relance Email & SEO PrépaCampus', () => {
  const envBackup = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...envBackup };
  });

  afterEach(() => {
    process.env = envBackup;
  });

  describe('Vérification cryptographique des webhooks', () => {
    it('valide une signature Stripe HMAC-SHA256 authentique et rejette les signatures invalides ou expirées', () => {
      const secret = 'whsec_test_prepacampus_12345';
      const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
      const now = Math.floor(Date.now() / 1000);
      const sig = crypto.createHmac('sha256', secret).update(`${now}.${payload}`, 'utf8').digest('hex');

      expect(verifyStripeSignature(payload, `t=${now},v1=${sig}`, secret)).toBe(true);
      expect(verifyStripeSignature(payload, `t=${now},v1=${'0'.repeat(64)}`, secret)).toBe(false);

      const expiredTs = now - 600;
      const expiredSig = crypto.createHmac('sha256', secret).update(`${expiredTs}.${payload}`, 'utf8').digest('hex');
      expect(verifyStripeSignature(payload, `t=${expiredTs},v1=${expiredSig}`, secret, 300)).toBe(false);
    });

    it('valide un hash IPN PayDunya SHA-512 authentique et rejette un hash falsifié', () => {
      const masterKey = 'pk_master_test_98765';
      const validHash = crypto.createHash('sha512').update(masterKey, 'utf8').digest('hex');

      expect(verifyPaydunyaHash(validHash, masterKey)).toBe(true);
      expect(verifyPaydunyaHash(validHash.toUpperCase(), masterKey)).toBe(true);
      expect(verifyPaydunyaHash('faux_hash_invalide', masterKey)).toBe(false);
      expect(verifyPaydunyaHash('', masterKey)).toBe(false);
    });
  });

  describe('Gardes des routes Checkout quand clés marchandes absentes', () => {
    it('renvoie 401 si non authentifié sur PayDunya & Stripe checkout', async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
      const req1 = new NextRequest('http://localhost:3000/api/payments/paydunya/checkout', {
        method: 'POST',
        body: JSON.stringify({ packId: 'pack_reussite' }),
      });
      const res1 = await paydunyaCheckoutPost(req1);
      expect(res1.status).toBe(401);

      mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
      const req2 = new NextRequest('http://localhost:3000/api/payments/stripe/checkout', {
        method: 'POST',
        body: JSON.stringify({ packId: 'pack_reussite' }),
      });
      const res2 = await stripeCheckoutPost(req2);
      expect(res2.status).toBe(401);
    });

    it('renvoie 503 PAYDUNYA_PENDING / STRIPE_PENDING quand les clés API ne sont pas configurées', async () => {
      delete process.env.PAYDUNYA_MASTER_KEY;
      delete process.env.PAYDUNYA_PRIVATE_KEY;
      delete process.env.PAYDUNYA_TOKEN;
      delete process.env.STRIPE_SECRET_KEY;

      mockGetUser.mockResolvedValue({
        data: { user: { id: '11111111-1111-4111-8111-111111111111', email: 'student@example.com' } },
        error: null,
      });

      const resPaydunya = await paydunyaCheckoutPost(
        new NextRequest('http://localhost:3000/api/payments/paydunya/checkout', {
          method: 'POST',
          body: JSON.stringify({ packId: 'pack_reussite' }),
        })
      );
      expect(resPaydunya.status).toBe(503);
      expect((await resPaydunya.json()).code).toBe('PAYDUNYA_PENDING');

      const resStripe = await stripeCheckoutPost(
        new NextRequest('http://localhost:3000/api/payments/stripe/checkout', {
          method: 'POST',
          body: JSON.stringify({ packId: 'pack_reussite' }),
        })
      );
      expect(resStripe.status).toBe(503);
      expect((await resStripe.json()).code).toBe('STRIPE_PENDING');
    });
  });

  describe('Relance Admin & Client Resend', () => {
    it('retourne RESEND_NOT_CONFIGURED proprement sans planter si RESEND_API_KEY est absente', async () => {
      delete process.env.RESEND_API_KEY;
      expect(isResendConfigured()).toBe(false);

      const res = await sendWelcomeEmail({ to: 'etudiant@example.com', fullName: 'Awa' });
      expect(res.sent).toBe(false);
      expect(res.skipped).toBe(true);
      expect(res.reason).toBe('RESEND_NOT_CONFIGURED');
    });

    it('protège POST /api/admin/students/relance (401, 403 et 503 si non configuré)', async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null } });
      const r401 = await relancePost(
        new NextRequest('http://localhost:3000/api/admin/students/relance', {
          method: 'POST',
          body: JSON.stringify({ email: 'a@b.com' }),
        })
      );
      expect(r401.status).toBe(401);

      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'u-1', email: 'user@example.com' } },
      });
      mockCheckAdminStatus.mockResolvedValueOnce({ isAdmin: false, schemaReady: true });
      const r403 = await relancePost(
        new NextRequest('http://localhost:3000/api/admin/students/relance', {
          method: 'POST',
          body: JSON.stringify({ email: 'a@b.com' }),
        })
      );
      expect(r403.status).toBe(403);

      delete process.env.RESEND_API_KEY;
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'u-admin', email: 'admin@example.com' } },
      });
      mockCheckAdminStatus.mockResolvedValueOnce({ isAdmin: true, schemaReady: true });
      const r503 = await relancePost(
        new NextRequest('http://localhost:3000/api/admin/students/relance', {
          method: 'POST',
          body: JSON.stringify({ email: 'etudiant@example.com' }),
        })
      );
      expect(r503.status).toBe(503);
      expect((await r503.json()).code).toBe('RESEND_NOT_CONFIGURED');
    });

    it('retourne resendConfigured sur GET et déduplique les lots sur POST /api/admin/students/relance', async () => {
      delete process.env.RESEND_API_KEY;
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'u-admin', email: 'admin@example.com' } },
      });
      mockCheckAdminStatus.mockResolvedValueOnce({ isAdmin: true, schemaReady: true });
      const gRes = await relanceGet();
      expect(gRes.status).toBe(200);
      expect(await gRes.json()).toEqual({ resendConfigured: false });

      process.env.RESEND_API_KEY = 're_test_12345';
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify({ id: 'email_99' }), { status: 200 }));

      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'u-admin', email: 'admin@example.com' } },
      });
      mockCheckAdminStatus.mockResolvedValueOnce({ isAdmin: true, schemaReady: true });

      const batchRes = await relancePost(
        new NextRequest('http://localhost:3000/api/admin/students/relance', {
          method: 'POST',
          body: JSON.stringify({
            recipients: [
              { email: 'awa@example.com' },
              { email: 'AWA@example.com' },
              { email: 'moussa@example.com' },
            ],
            customSubject: 'Objet test',
            customMessage: 'Message test personnalisé',
          }),
        })
      );
      expect(batchRes.status).toBe(200);
      const batchJson = await batchRes.json();
      expect(batchJson.sentCount).toBe(2);
      expect(batchJson.failedCount).toBe(0);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      fetchSpy.mockRestore();
    });
  });

  describe('SEO (robots.ts & sitemap.ts)', () => {
    it('génère robots.txt autorisant les pages publiques et bloquant /admin et /api/', () => {
      const cfg = robots();
      const firstRule = Array.isArray(cfg.rules) ? cfg.rules[0] : cfg.rules;
      expect(firstRule.disallow).toContain('/admin');
      expect(firstRule.disallow).toContain('/api/');
      expect(firstRule.allow).toContain('/tarifs');
      expect(cfg.sitemap).toMatch(/\/sitemap\.xml$/);
    });

    it('inclut les pages publiques et légales dans sitemap.xml', () => {
      const entries = sitemap();
      const urls = entries.map((e) => e.url);
      expect(urls.some((u) => u.endsWith('/tarifs'))).toBe(true);
      expect(urls.some((u) => u.endsWith('/cgu'))).toBe(true);
      expect(urls.some((u) => u.endsWith('/mentions-legales'))).toBe(true);
      expect(urls.some((u) => u.endsWith('/confidentialite'))).toBe(true);
    });
  });
});
