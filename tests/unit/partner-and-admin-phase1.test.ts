import { describe, it, expect, afterEach } from 'vitest';
import {
  calculatePackEconomics,
  normalizePartnerCode,
  normalizeVoucherCode,
  buildPartnerReferralLink,
} from '@/lib/partners/config';
import { isEnvAdminEmail } from '@/lib/auth/admin';
import { CardPaymentSchema, MobileMoneyPaymentSchema } from '@/lib/validations/payment';

describe('Phase 1 — Programme Partenaires, Rentabilité & Admin', () => {
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  describe('1. Calculs de rentabilité exacts (Unit Economics)', () => {
    it('calcule les marges exactes pour le Pack Réussite (5 000 FCFA, 3+1 bonus) à 20%', () => {
      const eco = calculatePackEconomics(5000, 3, 20, 1);
      expect(eco.totalSimulations).toBe(4);
      expect(eco.aiCostCfa).toBe(400);
      expect(eco.paymentFeeCfa).toBe(150);
      expect(eco.agencyCommissionCfa).toBe(1000);
      expect(eco.netProfitCfa).toBe(3450);
      expect(eco.netMarginPercent).toBe(69);
    });

    it('calcule les marges exactes pour le Pack Réussite à 25% VIP et 30% max', () => {
      const vip = calculatePackEconomics(5000, 3, 25, 1);
      expect(vip.agencyCommissionCfa).toBe(1250);
      expect(vip.netProfitCfa).toBe(3200);
      expect(vip.netMarginPercent).toBe(64);

      const max = calculatePackEconomics(5000, 3, 30, 1);
      expect(max.agencyCommissionCfa).toBe(1500);
      expect(max.netProfitCfa).toBe(2950);
      expect(max.netMarginPercent).toBe(59);
    });

    it('calcule les marges exactes pour le Pack Intensif (9 000 FCFA, 6+1 bonus) à 20%', () => {
      const eco = calculatePackEconomics(9000, 6, 20, 1);
      expect(eco.aiCostCfa).toBe(700);
      expect(eco.paymentFeeCfa).toBe(270);
      expect(eco.agencyCommissionCfa).toBe(1800);
      expect(eco.netProfitCfa).toBe(6230);
      expect(eco.netMarginPercent).toBe(69);
    });

    it('garantit une marge nette positive sur tous les packs même au taux maximum de 30%', () => {
      const packs = [
        { price: 2000, credits: 1, bonus: 0 },
        { price: 5000, credits: 3, bonus: 1 },
        { price: 9000, credits: 6, bonus: 1 },
      ];
      for (const p of packs) {
        const eco = calculatePackEconomics(p.price, p.credits, 30, p.bonus);
        expect(eco.netProfitCfa).toBeGreaterThan(1000);
        expect(eco.netMarginPercent).toBeGreaterThanOrEqual(59);
      }
    });
  });

  describe('2. Normalisation des codes partenaires, vouchers et liens', () => {
    it('normalise proprement les codes partenaires et supprime les caractères dangereux', () => {
      expect(normalizePartnerCode('  dakar-20!@# ')).toBe('DAKAR-20');
      expect(normalizePartnerCode('')).toBe('');
      expect(normalizePartnerCode(null)).toBe('');
    });

    it('normalise les codes prépayés (vouchers)', () => {
      expect(normalizeVoucherCode(' pc-dak-8x4m2k ')).toBe('PC-DAK-8X4M2K');
    });

    it('construit un lien d affiliation propre sans double slash', () => {
      expect(buildPartnerReferralLink('https://prepas-campus.vercel.app/', 'dakar20')).toBe(
        'https://prepas-campus.vercel.app/?ref=DAKAR20'
      );
    });
  });

  describe('3. Sécurité Admin & Validation Paiements avec code partenaire', () => {
    it('vérifie strictement ADMIN_EMAILS insensible à la casse', () => {
      process.env.ADMIN_EMAILS = 'Fatima@PrepaCampus.com, admin@test.sn';
      expect(isEnvAdminEmail('fatima@prepacampus.com')).toBe(true);
      expect(isEnvAdminEmail('  ADMIN@TEST.SN ')).toBe(true);
      expect(isEnvAdminEmail('student@gmail.com')).toBe(false);
      expect(isEnvAdminEmail(null)).toBe(false);
    });

    it('accepte un partnerCode optionnel dans MobileMoneyPaymentSchema et CardPaymentSchema', () => {
      const mm = MobileMoneyPaymentSchema.safeParse({
        packId: 'pack_reussite',
        operatorId: 'wave_sn',
        phoneNumber: '+221771234567',
        partnerCode: 'DAKAR20',
      });
      expect(mm.success).toBe(true);

      const card = CardPaymentSchema.safeParse({
        packId: 'pack_intensif',
        cardNumber: '4532 1234 5678 9012',
        cardHolder: 'Fatima Diallo',
        expiry: '12/28',
        cvc: '123',
        partnerCode: 'ABIDJAN25',
      });
      expect(card.success).toBe(true);
    });
  });
});
