/**
 * Configuration métier & calculs de rentabilité du programme Partenaires B2B2C
 * PrépaCampus — Phase 1 (Affiliation + Lots prépayés en gros)
 */

export const PARTNER_COOKIE_NAME = 'pc_partner_ref';
export const PARTNER_STORAGE_KEY = 'pc_partner_ref';
export const PARTNER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 jours

/** Coût IA maximal sécurisé par simulation complète (Whisper + GPT-4o-mini + TTS HD) */
export const AI_COST_PER_SIMULATION_CFA = 100;

/** Frais moyens des passerelles de paiement (Mobile Money / Carte bancaire) */
export const PAYMENT_GATEWAY_FEE_RATE = 0.03;

/** Taux de commission standards proposés dans le tableau de bord Admin */
export const COMMISSION_RATE_OPTIONS = [15, 20, 25, 30] as const;
export const DEFAULT_COMMISSION_RATE = 20;
export const DEFAULT_MIN_PAYOUT_CFA = 10000;

/** Lots grossistes recommandés (Codes prépayés / Vouchers) */
export const WHOLESALE_BUNDLES = [
  {
    id: 'lot_20_reussite',
    label: 'Lot Découverte Agence (10 Packs Réussite = 30 simus)',
    quantity: 10,
    creditsPerVoucher: 3,
    wholesaleUnitCfa: 3000,
    recommendedResaleCfa: 5000,
  },
  {
    id: 'lot_50_simus',
    label: 'Lot Agence Standard (50 simulations unitaires ou packs)',
    quantity: 50,
    creditsPerVoucher: 1,
    wholesaleUnitCfa: 1000,
    recommendedResaleCfa: 2000,
  },
  {
    id: 'lot_20_intensif',
    label: 'Lot Cabinet Pro (15 Packs Intensif = 90 simus)',
    quantity: 15,
    creditsPerVoucher: 6,
    wholesaleUnitCfa: 5400,
    recommendedResaleCfa: 9000,
  },
] as const;

export interface PackEconomicsBreakdown {
  grossCfa: number;
  baseCredits: number;
  bonusCredits: number;
  totalSimulations: number;
  aiCostCfa: number;
  paymentFeeCfa: number;
  commissionRate: number;
  agencyCommissionCfa: number;
  netProfitCfa: number;
  netMarginPercent: number;
}

/**
 * Calcule la répartition financière exacte d'un pack vendu via un partenaire.
 * Garantit une transparence totale sur les coûts IA, frais de paiement, part agence et marge nette.
 */
export function calculatePackEconomics(
  grossCfa: number,
  baseCredits: number,
  commissionRate: number,
  bonusCredits: number = 0
): PackEconomicsBreakdown {
  const safeGross = Math.max(0, Math.round(grossCfa));
  const safeBase = Math.max(1, Math.round(baseCredits));
  const safeBonus = Math.max(0, Math.round(bonusCredits));
  const safeRate = Math.max(0, Math.min(50, Math.round(commissionRate)));

  const totalSimulations = safeBase + safeBonus;
  const aiCostCfa = totalSimulations * AI_COST_PER_SIMULATION_CFA;
  const paymentFeeCfa = Math.round(safeGross * PAYMENT_GATEWAY_FEE_RATE);
  const agencyCommissionCfa = Math.round((safeGross * safeRate) / 100);
  const netProfitCfa = safeGross - aiCostCfa - paymentFeeCfa - agencyCommissionCfa;
  const netMarginPercent = safeGross > 0 ? Math.round((netProfitCfa / safeGross) * 100) : 0;

  return {
    grossCfa: safeGross,
    baseCredits: safeBase,
    bonusCredits: safeBonus,
    totalSimulations,
    aiCostCfa,
    paymentFeeCfa,
    commissionRate: safeRate,
    agencyCommissionCfa,
    netProfitCfa,
    netMarginPercent,
  };
}

/**
 * Normalise un code partenaire (MAJUSCULES, alphanumérique + tirets/underscores).
 */
export function normalizePartnerCode(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

/**
 * Normalise un code prépayé (Voucher).
 */
export function normalizeVoucherCode(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 32);
}

/**
 * Construit le lien d'affiliation complet d'une agence partenaire.
 */
export function buildPartnerReferralLink(origin: string, partnerCode: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const cleanCode = normalizePartnerCode(partnerCode);
  return `${cleanOrigin}/?ref=${encodeURIComponent(cleanCode)}`;
}
