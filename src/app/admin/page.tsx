'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navigation/Navbar';
import {
  Shield,
  Users,
  Handshake,
  Ticket,
  Wallet,
  TrendingUp,
  Plus,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Search,
  PauseCircle,
  PlayCircle,
  MessageCircle,
  Calculator,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  Mail,
  Send,
  ExternalLink,
  X,
} from 'lucide-react';
import { PRICING_PACKS } from '@/config/pricing';
import {
  AI_COST_PER_SIMULATION_CFA,
  buildPartnerReferralLink,
  calculatePackEconomics,
  COMMISSION_RATE_OPTIONS,
  WHOLESALE_BUNDLES,
} from '@/lib/partners/config';

type AdminTab = 'overview' | 'partners' | 'vouchers' | 'commissions' | 'students';

interface AdminKPIs {
  total_students: number;
  total_interviews: number;
  active_partners: number;
  total_commission_sales_cfa: number;
  total_vouchers_wholesale_cfa: number;
  total_revenue_cfa: number;
  pending_commissions_cfa: number;
  paid_commissions_cfa: number;
  estimated_net_profit_cfa: number;
}

interface PartnerRow {
  id: string;
  agency_name: string;
  contact_name: string;
  contact_email: string;
  phone: string;
  country: string;
  city: string;
  partner_code: string;
  commission_rate: number;
  bonus_credits_on_pack: number;
  min_payout_cfa: number;
  status: 'ACTIVE' | 'PAUSED';
  notes: string;
  created_at: string;
  referrals_count: number;
  sales_count: number;
  gross_revenue_cfa: number;
  pending_commission_cfa: number;
  paid_commission_cfa: number;
  net_profit_cfa: number;
  vouchers_total: number;
  vouchers_redeemed: number;
}

interface CommissionRow {
  id: string;
  partner_id: string;
  agency_name: string;
  partner_code: string;
  student_email: string;
  transaction_reference: string;
  pack_name: string;
  gross_amount_cfa: number;
  commission_rate: number;
  commission_amount_cfa: number;
  estimated_net_profit_cfa: number;
  bonus_credits_granted: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  paid_at: string | null;
  payout_reference: string | null;
  created_at: string;
}

interface VoucherRow {
  id: string;
  code: string;
  partner_id: string | null;
  agency_name: string | null;
  partner_code: string | null;
  batch_label: string;
  credits_amount: number;
  grants_premium_questions: boolean;
  wholesale_price_cfa: number;
  status: 'ACTIVE' | 'REDEEMED' | 'REVOKED';
  redeemed_by_email: string | null;
  redeemed_at: string | null;
  created_at: string;
}

interface StudentRow {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  credits_balance: number;
  has_premium_questions: boolean;
  profile_completed: boolean;
  country_residence: string;
  field_of_study: string;
  interviews_count: number;
  partner_agency_name: string | null;
  partner_code: string | null;
}

type StudentFilter = 'ALL' | 'ZERO_SIMU' | 'INCOMPLETE_PROFILE' | 'ZERO_CREDIT';

const RELANCE_STORAGE_KEY = 'prepacampus_relanced_students_v1';
const GMAIL_SENDER_ACCOUNT = 'prepacampus4@gmail.com';

const RELANCE_TEMPLATES = [
  {
    id: 'free_trial',
    label: '1ère simulation non utilisée',
    subject: 'Votre simulation Campus France offerte vous attend sur PrépaCampus',
    body: `Bonjour,

Vous avez créé votre compte sur PrépaCampus, mais vous n'avez pas encore lancé votre 1ère simulation vocale offerte.

Votre entretien Campus France demande de la pratique à l'oral : en 5 minutes depuis votre téléphone ou ordinateur, notre jury IA analyse vos réponses et vous montre les points à corriger avant le jour J.

Si quelque chose vous a bloqué (micro, inscription ou question), répondez simplement à ce message ou écrivez-nous sur WhatsApp (+221 76 484 40 51), je vous aide tout de suite.

Reprendre ici : https://prepas-campus.vercel.app/entretien/preparation

À très vite,
Fatima • PrépaCampus`,
  },
  {
    id: 'incomplete_profile',
    label: 'Profil académique incomplet',
    subject: 'Finalisez votre profil en 2 min pour tester votre entretien Campus France',
    body: `Bonjour,

Vous êtes à deux pas de tester votre entretien Campus France en conditions réelles ! Il ne vous reste qu'à terminer votre profil académique (2 minutes) pour lancer votre simulation offerte.

Connectez-vous ici pour reprendre exactement là où vous vous êtes arrêté(e) :
https://prepas-campus.vercel.app/profil

Besoin d'un coup de main ? Répondez à cet e-mail ou contactez-nous sur WhatsApp (+221 76 484 40 51).

Bonne préparation,
Fatima • PrépaCampus`,
  },
  {
    id: 'pack_upgrade',
    label: 'Passer à un Pack Réussite / Intensif',
    subject: 'Prêt(e) à viser 18/20 à votre entretien Campus France ?',
    body: `Bonjour,

Bravo pour votre entraînement sur PrépaCampus ! Plus votre rendez-vous approche, plus la répétition sur les questions pièges fait la différence.

Avec le Pack Réussite (5 000 FCFA — 3 simulations + les 50 Vraies Questions Pièges) ou le Pack Intensif (9 000 FCFA — 6 simulations), vous sécurisez votre discours sans abonnement.

Paiement rapide par Wave ou Orange Money au +221 76 484 40 51 ou directement sur :
https://prepas-campus.vercel.app/tarifs

Bon courage pour votre dossier,
Fatima • PrépaCampus`,
  },
] as const;

const fmtCFA = (n: number) => `${Math.round(n || 0).toLocaleString('fr-FR')} FCFA`;
const fmtDate = (iso: string | null) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [partnerToDelete, setPartnerToDelete] = useState<PartnerRow | null>(null);
  const [deletingPartner, setDeletingPartner] = useState(false);

  // Données Admin
  const [kpis, setKpis] = useState<AdminKPIs | null>(null);
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);

  // Simulateur de marge
  const [simRate, setSimRate] = useState<number>(20);

  // Formulaire création partenaire
  const [showCreatePartner, setShowCreatePartner] = useState(false);
  const [creatingPartner, setCreatingPartner] = useState(false);
  const [newPartner, setNewPartner] = useState({
    agencyName: '',
    contactName: '',
    contactEmail: '',
    phone: '',
    country: 'Sénégal',
    city: 'Dakar',
    partnerCode: '',
    commissionRate: 20,
    bonusCredits: 1,
    notes: '',
  });

  // Générateur de vouchers
  const [voucherForm, setVoucherForm] = useState({
    partnerId: '',
    quantity: 10,
    creditsPerVoucher: 3,
    wholesaleUnitCfa: 3000,
    batchLabel: '',
    grantsPremium: true,
  });
  const [generatingVouchers, setGeneratingVouchers] = useState(false);
  const [lastGeneratedCodes, setLastGeneratedCodes] = useState<string[]>([]);
  const [voucherFilter, setVoucherFilter] = useState<'ALL' | 'ACTIVE' | 'REDEEMED'>('ALL');

  // Paiements de commissions
  const [payoutRefMap, setPayoutRefMap] = useState<Record<string, string>>({});
  const [payingPartnerId, setPayingPartnerId] = useState<string | null>(null);

  // Recherche étudiants, segments de relance & ajustement crédits
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState<StudentFilter>('ALL');
  const [adjustingStudentId, setAdjustingStudentId] = useState<string | null>(null);
  const [resendConfigured, setResendConfigured] = useState<boolean | null>(null);
  const [relanceModalOpen, setRelanceModalOpen] = useState(false);
  const [relanceTargets, setRelanceTargets] = useState<StudentRow[]>([]);
  const [relanceTemplateId, setRelanceTemplateId] = useState<string>('free_trial');
  const [relanceSubject, setRelanceSubject] = useState<string>(RELANCE_TEMPLATES[0].subject);
  const [relanceMessage, setRelanceMessage] = useState<string>(RELANCE_TEMPLATES[0].body);
  const [sendingRelance, setSendingRelance] = useState(false);
  const [relancedMap, setRelancedMap] = useState<Record<string, string>>({});

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('error', 'Impossible de copier dans le presse-papiers.');
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const data = await res.json();
      setUserEmail(data.userEmail || '');

      if (res.ok && data.authorized) {
        setAuthorized(true);
        setKpis(data.kpis || null);
        setPartners(data.partners || []);
        setCommissions(data.commissions || []);
        setVouchers(data.vouchers || []);
        setStudents(data.students || []);
      } else {
        setAuthorized(false);
      }
    } catch {
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(RELANCE_STORAGE_KEY);
        if (raw) {
          setRelancedMap(JSON.parse(raw));
        }
      } catch {
        // Ignorer erreur localStorage
      }
    }
    fetch('/api/admin/students/relance', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.resendConfigured === 'boolean') {
          setResendConfigured(data.resendConfigured);
        }
      })
      .catch(() => {});
  }, [loadData]);

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingPartner(true);
    try {
      const res = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPartner),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Erreur lors de la création.');
        return;
      }
      showToast('success', `Agence "${newPartner.agencyName}" créée avec le code ${data.partner?.partner_code} !`);
      setNewPartner({
        agencyName: '',
        contactName: '',
        contactEmail: '',
        phone: '',
        country: 'Sénégal',
        city: 'Dakar',
        partnerCode: '',
        commissionRate: 20,
        bonusCredits: 1,
        notes: '',
      });
      setShowCreatePartner(false);
      await loadData();
    } catch {
      showToast('error', 'Erreur réseau lors de la création.');
    } finally {
      setCreatingPartner(false);
    }
  };

  const handleUpdatePartner = async (
    partnerId: string,
    payload: { commissionRate?: number; status?: 'ACTIVE' | 'PAUSED' }
  ) => {
    try {
      const res = await fetch('/api/admin/partners', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnerId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Erreur de mise à jour.');
        return;
      }
      showToast('success', 'Paramètres de l\'agence mis à jour.');
      await loadData();
    } catch {
      showToast('error', 'Erreur réseau.');
    }
  };

  const handleConfirmDeletePartner = async () => {
    if (!partnerToDelete) return;
    setDeletingPartner(true);
    try {
      const res = await fetch('/api/admin/partners', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnerId: partnerToDelete.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Impossible de supprimer cette agence.');
        return;
      }
      const revoked = Number(data.revoked_vouchers_count || 0);
      showToast(
        'success',
        `Agence "${partnerToDelete.agency_name}" supprimée${revoked > 0 ? ` (${revoked} code(s) non utilisé(s) révoqué(s))` : ''}.`
      );
      setPartnerToDelete(null);
      await loadData();
    } catch {
      showToast('error', 'Erreur réseau lors de la suppression.');
    } finally {
      setDeletingPartner(false);
    }
  };

  const handleGenerateVouchers = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingVouchers(true);
    try {
      const res = await fetch('/api/admin/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerId: voucherForm.partnerId || null,
          quantity: Number(voucherForm.quantity),
          creditsPerVoucher: Number(voucherForm.creditsPerVoucher),
          wholesaleUnitCfa: Number(voucherForm.wholesaleUnitCfa),
          batchLabel: voucherForm.batchLabel,
          grantsPremium: voucherForm.grantsPremium,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('error', data.error || 'Échec de génération des codes.');
        return;
      }
      setLastGeneratedCodes(data.codes || []);
      showToast('success', `${data.count} code(s) prépayé(s) généré(s) avec succès !`);
      await loadData();
    } catch {
      showToast('error', 'Erreur réseau.');
    } finally {
      setGeneratingVouchers(false);
    }
  };

  const handleMarkPaid = async (partnerId: string) => {
    setPayingPartnerId(partnerId);
    try {
      const res = await fetch('/api/admin/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerId,
          payoutReference: payoutRefMap[partnerId] || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Erreur lors du versement.');
        return;
      }
      showToast('success', `Versement enregistré : ${fmtCFA(data.paid_total_cfa)} (${data.paid_count} vente(s)).`);
      setPayoutRefMap((prev) => ({ ...prev, [partnerId]: '' }));
      await loadData();
    } catch {
      showToast('error', 'Erreur réseau.');
    } finally {
      setPayingPartnerId(null);
    }
  };

  const handleAdjustCredits = async (userId: string, delta: number) => {
    setAdjustingStudentId(userId);
    try {
      const res = await fetch('/api/admin/students/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, delta, grantPremium: delta >= 3 }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Erreur ajustement crédits.');
        return;
      }
      showToast('success', `Solde mis à jour : ${data.new_balance} simulation(s).`);
      await loadData();
    } catch {
      showToast('error', 'Erreur réseau.');
    } finally {
      setAdjustingStudentId(null);
    }
  };

  const markRelanced = (emails: string[]) => {
    const nowIso = new Date().toISOString();
    setRelancedMap((prev) => {
      const next = { ...prev };
      for (const em of emails) {
        next[em.trim().toLowerCase()] = nowIso;
      }
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(RELANCE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignorer
        }
      }
      return next;
    });
  };

  const openRelanceModal = (targets: StudentRow[]) => {
    if (targets.length === 0) {
      showToast('error', 'Aucun étudiant à relancer dans ce filtre.');
      return;
    }
    const first = targets[0];
    const autoTemplateId =
      targets.length === 1 && !first.profile_completed
        ? 'incomplete_profile'
        : targets.length === 1 && first.credits_balance <= 0
          ? 'pack_upgrade'
          : studentFilter === 'INCOMPLETE_PROFILE'
            ? 'incomplete_profile'
            : studentFilter === 'ZERO_CREDIT'
              ? 'pack_upgrade'
              : 'free_trial';

    const tpl = RELANCE_TEMPLATES.find((t) => t.id === autoTemplateId) || RELANCE_TEMPLATES[0];
    setRelanceTargets(targets);
    setRelanceTemplateId(tpl.id);
    setRelanceSubject(tpl.subject);
    setRelanceMessage(tpl.body);
    setRelanceModalOpen(true);
  };

  const handleSelectRelanceTemplate = (templateId: string) => {
    const tpl = RELANCE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setRelanceTemplateId(tpl.id);
    setRelanceSubject(tpl.subject);
    setRelanceMessage(tpl.body);
  };

  const handleSendRelanceResend = async () => {
    if (relanceTargets.length === 0) return;
    setSendingRelance(true);
    try {
      const res = await fetch('/api/admin/students/relance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipients: relanceTargets.map((s) => ({ email: s.email })),
          customSubject: relanceSubject,
          customMessage: relanceMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Impossible d\'envoyer l\'e-mail de relance.');
        return;
      }
      markRelanced(relanceTargets.map((s) => s.email));
      showToast(
        'success',
        `${data.sentCount || relanceTargets.length} e-mail(s) de relance envoyé(s) via Resend !`
      );
      setRelanceModalOpen(false);
    } catch {
      showToast('error', 'Erreur réseau lors de l\'envoi de la relance.');
    } finally {
      setSendingRelance(false);
    }
  };

  const buildMailtoHref = () => {
    const emails = relanceTargets.map((s) => s.email).filter(Boolean);
    const to = emails.length === 1 ? encodeURIComponent(emails[0]) : '';
    const bcc = emails.length > 1 ? `&bcc=${encodeURIComponent(emails.join(','))}` : '';
    return `mailto:${to}?subject=${encodeURIComponent(relanceSubject)}&body=${encodeURIComponent(relanceMessage)}${bcc}`;
  };

  const buildGmailWebHref = () => {
    const emails = relanceTargets.map((s) => s.email).filter(Boolean);
    const params = new URLSearchParams({
      view: 'cm',
      fs: '1',
      authuser: GMAIL_SENDER_ACCOUNT,
      su: relanceSubject,
      body: relanceMessage,
    });
    if (emails.length === 1) {
      params.set('to', emails[0]);
    } else if (emails.length > 1) {
      params.set('bcc', emails.join(','));
    }
    return `https://mail.google.com/mail/?${params.toString()}`;
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://prepas-campus.vercel.app';
  const filteredVouchers = vouchers.filter((v) => voucherFilter === 'ALL' || v.status === voucherFilter);
  const zeroSimuStudentsCount = students.filter((s) => s.interviews_count === 0).length;
  const incompleteProfileCount = students.filter((s) => !s.profile_completed).length;
  const zeroCreditCount = students.filter((s) => s.credits_balance <= 0).length;

  const filteredStudents = students.filter((s) => {
    if (studentFilter === 'ZERO_SIMU' && s.interviews_count > 0) return false;
    if (studentFilter === 'INCOMPLETE_PROFILE' && s.profile_completed) return false;
    if (studentFilter === 'ZERO_CREDIT' && s.credits_balance > 0) return false;
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase();
    return (
      (s.email || '').toLowerCase().includes(q) ||
      (s.country_residence || '').toLowerCase().includes(q) ||
      (s.partner_agency_name || '').toLowerCase().includes(q) ||
      (s.partner_code || '').toLowerCase().includes(q)
    );
  });

  // Calcul temps réel de la rentabilité du lot de vouchers en cours de création
  const lotTotalSimus = Number(voucherForm.quantity) * Number(voucherForm.creditsPerVoucher);
  const lotTotalCash = Number(voucherForm.quantity) * Number(voucherForm.wholesaleUnitCfa);
  const lotAiCostMax = lotTotalSimus * AI_COST_PER_SIMULATION_CFA;
  const lotNetProfit = lotTotalCash - lotAiCostMax;

  return (
    <div className="min-h-screen bg-[#05070E] text-slate-100 flex flex-col font-sans">
      <Navbar />

      {toast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <div
            className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs font-semibold flex items-center gap-2.5 ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/95 border-rose-500/40 text-rose-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-[#38BDF8]" />
            <p className="text-sm font-medium">Chargement du Portail Administrateur...</p>
          </div>
        ) : !authorized ? (
          /* Écran 403 strict et sobre — aucune information technique exposée aux non-admins */
          <div className="max-w-lg mx-auto py-16">
            <div className="p-7 sm:p-8 rounded-3xl bg-[#0D121F] border border-white/10 shadow-2xl text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                <Shield className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <span className="inline-block px-3 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[11px] font-bold">
                  Accès Restreint
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-white">
                  Espace réservé à l&apos;administration
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Votre compte ({userEmail || 'utilisateur'}) ne dispose pas des droits d&apos;administration nécessaires pour consulter cette page.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Retour au tableau de bord</span>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* PORTAIL ADMINISTRATEUR COMPLET */
          <>
            {/* Header Admin */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/10">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold mb-2">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Portail Administrateur — PrépaCampus</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Pilotage SaaS &amp; Réseau Partenaires
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Connectée en tant que <span className="text-slate-200 font-semibold">{userEmail}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('partners');
                    setShowCreatePartner(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nouvelle Agence</span>
                </button>
                <button
                  type="button"
                  onClick={loadData}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold text-xs transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Actualiser</span>
                </button>
              </div>
            </div>

            {/* Navigation par onglets */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'overview' as AdminTab, label: 'Vue d\'ensemble', icon: TrendingUp },
                { id: 'partners' as AdminTab, label: `Agences (${partners.length})`, icon: Handshake },
                { id: 'vouchers' as AdminTab, label: `Codes Prépayés (${vouchers.length})`, icon: Ticket },
                { id: 'commissions' as AdminTab, label: `Commissions (${commissions.length})`, icon: Wallet },
                { id: 'students' as AdminTab, label: `Étudiants (${students.length})`, icon: Users },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-[#0066FF] text-white shadow-md shadow-blue-500/25'
                        : 'bg-[#0D121F] text-slate-300 border border-white/10 hover:text-white hover:border-white/20'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* ============================================================== */}
            {/* ONGLET 1 : VUE D'ENSEMBLE & SIMULATEUR DE MARGE                */}
            {/* ============================================================== */}
            {activeTab === 'overview' && kpis && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  <div className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">Étudiants Inscrits</span>
                    <p className="text-2xl sm:text-3xl font-black text-white">{kpis.total_students}</p>
                    <span className="text-[11px] text-[#38BDF8]">{kpis.total_interviews} simulation(s) passée(s)</span>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">Agences Partenaires Actives</span>
                    <p className="text-2xl sm:text-3xl font-black text-white">{kpis.active_partners}</p>
                    <span className="text-[11px] text-slate-400">{partners.length} agence(s) au total</span>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">CA Partenaires (Packs + Lots)</span>
                    <p className="text-xl sm:text-2xl font-black text-white">{fmtCFA(kpis.total_revenue_cfa)}</p>
                    <span className="text-[11px] text-slate-400">
                      Affiliation : {fmtCFA(kpis.total_commission_sales_cfa)} • Lots : {fmtCFA(kpis.total_vouchers_wholesale_cfa)}
                    </span>
                  </div>

                  <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                    <span className="text-[11px] font-bold text-emerald-300">Ton Bénéfice Net Estimé</span>
                    <p className="text-xl sm:text-2xl font-black text-emerald-400">{fmtCFA(kpis.estimated_net_profit_cfa)}</p>
                    <span className="text-[11px] text-emerald-200/80">Après coûts IA, frais 3% &amp; commissions</span>
                  </div>

                  <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                    <span className="text-[11px] font-bold text-amber-300">Commissions à Verser</span>
                    <p className="text-xl sm:text-2xl font-black text-amber-400">{fmtCFA(kpis.pending_commissions_cfa)}</p>
                    <span className="text-[11px] text-amber-200/80">En attente de transfert Wave/OM</span>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">Commissions Déjà Versées</span>
                    <p className="text-xl sm:text-2xl font-black text-white">{fmtCFA(kpis.paid_commissions_cfa)}</p>
                    <span className="text-[11px] text-slate-400">Historique cumulé</span>
                  </div>
                </div>

                {/* Simulateur de négociation en direct pour Fatima */}
                <div className="p-5 sm:p-6 rounded-3xl bg-[#0D121F] border border-white/10 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 text-[#38BDF8] flex items-center justify-center">
                        <Calculator className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-white">Simulateur de Marge Négociation Agence</h2>
                        <p className="text-xs text-slate-400">
                          Vérifie instantanément ce que l&apos;agence gagne et ton bénéfice net avant de négocier un taux.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 bg-[#05070E] p-1 rounded-xl border border-white/10">
                      {COMMISSION_RATE_OPTIONS.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setSimRate(rate)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                            simRate === rate
                              ? 'bg-[#0066FF] text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {rate}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="py-2.5 pr-4">Pack</th>
                          <th className="py-2.5 px-3">Prix</th>
                          <th className="py-2.5 px-3">Frais IA + Paiement</th>
                          <th className="py-2.5 px-3 text-amber-300">Part Agence ({simRate}%)</th>
                          <th className="py-2.5 pl-3 text-emerald-400">Ton Bénéfice Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {PRICING_PACKS.filter((p) => p.priceCFA > 0).map((pack) => {
                          const bonus = pack.id === 'pack_reussite' || pack.id === 'pack_intensif' ? 1 : 0;
                          const eco = calculatePackEconomics(pack.priceCFA, pack.credits, simRate, bonus);
                          return (
                            <tr key={pack.id}>
                              <td className="py-3 pr-4 font-bold text-white">
                                {pack.name}{' '}
                                <span className="text-[11px] font-normal text-slate-400">
                                  ({pack.credits}{bonus > 0 ? '+1 bonus' : ''} simus)
                                </span>
                              </td>
                              <td className="py-3 px-3 text-slate-200">{fmtCFA(eco.grossCfa)}</td>
                              <td className="py-3 px-3 text-slate-400">-{fmtCFA(eco.aiCostCfa + eco.paymentFeeCfa)}</td>
                              <td className="py-3 px-3 font-bold text-amber-300">{fmtCFA(eco.agencyCommissionCfa)}</td>
                              <td className="py-3 pl-3 font-extrabold text-emerald-400">
                                {fmtCFA(eco.netProfitCfa)} ({eco.netMarginPercent}%)
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* ONGLET 2 : AGENCES PARTENAIRES                                 */}
            {/* ============================================================== */}
            {activeTab === 'partners' && (
              <div className="space-y-5">
                {showCreatePartner && (
                  <form
                    onSubmit={handleCreatePartner}
                    className="p-5 sm:p-6 rounded-3xl bg-[#0D121F] border border-blue-500/35 shadow-xl space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#38BDF8]" />
                        <span>Ajouter une nouvelle agence partenaire</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowCreatePartner(false)}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Nom de l&apos;agence *</label>
                        <input
                          required
                          value={newPartner.agencyName}
                          onChange={(e) => setNewPartner({ ...newPartner, agencyName: e.target.value })}
                          placeholder="Ex: Dakar Études Voyages"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Responsable *</label>
                        <input
                          required
                          value={newPartner.contactName}
                          onChange={(e) => setNewPartner({ ...newPartner, contactName: e.target.value })}
                          placeholder="Ex: Mamadou Ndiaye"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">E-mail de connexion partenaire *</label>
                        <input
                          type="email"
                          required
                          value={newPartner.contactEmail}
                          onChange={(e) => setNewPartner({ ...newPartner, contactEmail: e.target.value })}
                          placeholder="contact@agence.sn"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Téléphone Wave / OM / WhatsApp</label>
                        <input
                          value={newPartner.phone}
                          onChange={(e) => setNewPartner({ ...newPartner, phone: e.target.value })}
                          placeholder="+221 77 000 00 00"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Code Partenaire Unique *</label>
                        <input
                          required
                          value={newPartner.partnerCode}
                          onChange={(e) =>
                            setNewPartner({
                              ...newPartner,
                              partnerCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                            })
                          }
                          placeholder="Ex: DAKAR20"
                          maxLength={24}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs font-mono uppercase text-emerald-300 focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Taux de commission (%)</label>
                        <select
                          value={newPartner.commissionRate}
                          onChange={(e) => setNewPartner({ ...newPartner, commissionRate: Number(e.target.value) })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        >
                          {COMMISSION_RATE_OPTIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}% {r === 20 ? '(Standard recommandé)' : r === 25 ? '(VIP)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Pays</label>
                        <input
                          value={newPartner.country}
                          onChange={(e) => setNewPartner({ ...newPartner, country: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Ville</label>
                        <input
                          value={newPartner.city}
                          onChange={(e) => setNewPartner({ ...newPartner, city: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Bonus étudiant (Pack Réussite/Intensif)</label>
                        <select
                          value={newPartner.bonusCredits}
                          onChange={(e) => setNewPartner({ ...newPartner, bonusCredits: Number(e.target.value) })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                        >
                          <option value={1}>+1 simulation bonus (Recommandé — coût 100 F)</option>
                          <option value={0}>Aucun bonus</option>
                          <option value={2}>+2 simulations bonus</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={creatingPartner}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs shadow-lg shadow-blue-500/25 disabled:opacity-50 cursor-pointer"
                      >
                        {creatingPartner ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        <span>Créer l&apos;agence partenaire</span>
                      </button>
                    </div>
                  </form>
                )}

                {partners.length === 0 ? (
                  <div className="p-10 rounded-3xl bg-[#0D121F] border border-white/10 text-center space-y-3">
                    <Handshake className="w-10 h-10 text-slate-500 mx-auto" />
                    <h3 className="text-base font-bold text-white">Aucune agence partenaire enregistrée</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Crée ta première agence partenaire pour générer son lien unique d&apos;affiliation, suivre ses ventes et lui vendre des lots de codes prépayés.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowCreatePartner(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Créer ma première agence</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {partners.map((p) => {
                      const refLink = buildPartnerReferralLink(origin, p.partner_code);
                      const whatsappMsg = `Bonjour ${p.contact_name}, voici votre accès Partenaire Officiel PrépaCampus !\n\n🔗 Votre lien d'affiliation (${p.commission_rate}% de commission) :\n${refLink}\n\n🏷️ Votre code partenaire : ${p.partner_code}\n🎁 Vos étudiants reçoivent +${p.bonus_credits_on_pack} simulation bonus sur les packs Réussite & Intensif.\n\n📊 Votre tableau de bord privé pour suivre vos gains :\n${origin}/partenaire\n🔑 1ère visite ? Activez votre accès agence avec votre e-mail (${p.contact_email}) ici :\n${origin}/auth/inscription?type=partenaire&redirectTo=/partenaire`;

                      return (
                        <div
                          key={p.id}
                          className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-4"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-extrabold text-white">{p.agency_name}</h3>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-bold">
                                  {p.partner_code}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    p.status === 'ACTIVE'
                                      ? 'bg-blue-500/15 border-blue-500/30 text-[#38BDF8]'
                                      : 'bg-slate-800 border-slate-700 text-slate-400'
                                  }`}
                                >
                                  {p.status === 'ACTIVE' ? 'Actif' : 'En pause'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400">
                                {p.contact_name} • {p.contact_email} {p.phone ? `• ${p.phone}` : ''} • {p.city ? `${p.city}, ` : ''}
                                {p.country}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={p.commission_rate}
                                onChange={(e) => handleUpdatePartner(p.id, { commissionRate: Number(e.target.value) })}
                                className="px-3 py-1.5 rounded-xl bg-[#05070E] border border-white/15 text-xs font-bold text-amber-300 cursor-pointer"
                                title="Modifier le taux de commission"
                              >
                                {COMMISSION_RATE_OPTIONS.map((rate) => (
                                  <option key={rate} value={rate}>
                                    Taux : {rate}%
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => copyText(refLink, `link_${p.id}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white cursor-pointer"
                              >
                                {copiedKey === `link_${p.id}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedKey === `link_${p.id}` ? 'Lien copié' : 'Copier lien'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => copyText(whatsappMsg, `wa_${p.id}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{copiedKey === `wa_${p.id}` ? 'Message copié !' : 'Copier Kit WhatsApp'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdatePartner(p.id, {
                                    status: p.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 cursor-pointer"
                              >
                                {p.status === 'ACTIVE' ? (
                                  <>
                                    <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Pause</span>
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Réactiver</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setPartnerToDelete(p)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 cursor-pointer"
                                title="Supprimer définitivement cette agence"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Supprimer</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-white/5 text-xs">
                            <div className="p-3 rounded-xl bg-[#05070E] border border-white/5">
                              <span className="text-[10px] text-slate-400 block">Filleuls inscrits</span>
                              <strong className="text-sm text-white">{p.referrals_count}</strong>
                            </div>
                            <div className="p-3 rounded-xl bg-[#05070E] border border-white/5">
                              <span className="text-[10px] text-slate-400 block">Ventes / CA brut</span>
                              <strong className="text-sm text-white">
                                {p.sales_count} ({fmtCFA(p.gross_revenue_cfa)})
                              </strong>
                            </div>
                            <div className="p-3 rounded-xl bg-[#05070E] border border-white/5">
                              <span className="text-[10px] text-amber-300 block">Commission due</span>
                              <strong className="text-sm text-amber-400">{fmtCFA(p.pending_commission_cfa)}</strong>
                            </div>
                            <div className="p-3 rounded-xl bg-[#05070E] border border-white/5">
                              <span className="text-[10px] text-emerald-300 block">Ton net généré</span>
                              <strong className="text-sm text-emerald-400">{fmtCFA(p.net_profit_cfa)}</strong>
                            </div>
                            <div className="p-3 rounded-xl bg-[#05070E] border border-white/5">
                              <span className="text-[10px] text-slate-400 block">Codes prépayés</span>
                              <strong className="text-sm text-white">
                                {p.vouchers_redeemed} / {p.vouchers_total} utilisés
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* ONGLET 3 : LOTS & CODES PRÉPAYÉS (VOUCHERS EN GROS)            */}
            {/* ============================================================== */}
            {activeTab === 'vouchers' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleGenerateVouchers}
                  className="p-5 sm:p-6 rounded-3xl bg-[#0D121F] border border-amber-500/30 space-y-5"
                >
                  <div>
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Ticket className="w-5 h-5 text-amber-400" />
                      <span>Générer un lot de Codes Prépayés (Vente en gros aux agences)</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      L&apos;agence te règle le lot d&apos;avance par Wave/OM ou espèces, puis tu lui génères ses codes d&apos;activation en 1 clic.
                    </p>
                  </div>

                  {/* Presets rapides */}
                  <div className="flex flex-wrap gap-2">
                    {WHOLESALE_BUNDLES.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          setVoucherForm((prev) => ({
                            ...prev,
                            quantity: b.quantity,
                            creditsPerVoucher: b.creditsPerVoucher,
                            wholesaleUnitCfa: b.wholesaleUnitCfa,
                            batchLabel: b.label,
                          }))
                        }
                        className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[11px] font-bold text-amber-300 transition cursor-pointer"
                      >
                        ⚡ {b.label} ({fmtCFA(b.quantity * b.wholesaleUnitCfa)})
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Agence destinataire</label>
                      <select
                        value={voucherForm.partnerId}
                        onChange={(e) => setVoucherForm({ ...voucherForm, partnerId: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                      >
                        <option value="">— Vente directe / Sans agence —</option>
                        {partners.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.agency_name} ({p.partner_code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Nb de codes (1-100)</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        required
                        value={voucherForm.quantity}
                        onChange={(e) => setVoucherForm({ ...voucherForm, quantity: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Crédits / code</label>
                      <select
                        value={voucherForm.creditsPerVoucher}
                        onChange={(e) => setVoucherForm({ ...voucherForm, creditsPerVoucher: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                      >
                        <option value={1}>1 simulation</option>
                        <option value={3}>3 simulations (Pack Réussite)</option>
                        <option value={6}>6 simulations (Pack Intensif)</option>
                        <option value={10}>10 simulations</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Prix grossiste / code (FCFA)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={voucherForm.wholesaleUnitCfa}
                        onChange={(e) => setVoucherForm({ ...voucherForm, wholesaleUnitCfa: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Résumé financier temps réel du lot */}
                  <div className="p-4 rounded-2xl bg-[#05070E] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span>
                        Total encaissé : <strong className="text-white">{fmtCFA(lotTotalCash)}</strong>
                      </span>
                      <span className="text-slate-400">
                        Coût IA max ({lotTotalSimus} simus) : <strong className="text-slate-200">-{fmtCFA(lotAiCostMax)}</strong>
                      </span>
                      <span className="text-emerald-400 font-bold">
                        Ton bénéfice net garanti : {fmtCFA(lotNetProfit)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={generatingVouchers}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {generatingVouchers ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ticket className="w-4 h-4" />}
                      <span>Générer {voucherForm.quantity} code(s)</span>
                    </button>
                  </div>
                </form>

                {lastGeneratedCodes.length > 0 && (
                  <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-emerald-300">
                        ✅ {lastGeneratedCodes.length} nouveau(x) code(s) prêt(s) à envoyer à l&apos;agence :
                      </h3>
                      <button
                        type="button"
                        onClick={() => copyText(lastGeneratedCodes.join('\n'), 'last_batch')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
                      >
                        {copiedKey === 'last_batch' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'last_batch' ? 'Tous copiés !' : 'Copier tous les codes'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                      {lastGeneratedCodes.map((c) => (
                        <div
                          key={c}
                          className="px-3 py-2 rounded-xl bg-[#05070E] border border-emerald-500/30 font-mono text-xs text-white text-center select-all"
                        >
                          {c}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Liste des vouchers existants */}
                <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-white">Historique des Codes Prépayés</h3>
                    <div className="flex items-center gap-1.5">
                      {(['ALL', 'ACTIVE', 'REDEEMED'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setVoucherFilter(f)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            voucherFilter === f ? 'bg-[#0066FF] text-white' : 'bg-[#05070E] text-slate-400'
                          }`}
                        >
                          {f === 'ALL' ? 'Tous' : f === 'ACTIVE' ? 'Actifs' : 'Utilisés'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="py-2.5 pr-3">Code</th>
                          <th className="py-2.5 px-3">Agence</th>
                          <th className="py-2.5 px-3">Crédits</th>
                          <th className="py-2.5 px-3">Prix Gros</th>
                          <th className="py-2.5 px-3">Statut</th>
                          <th className="py-2.5 pl-3">Utilisé par</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredVouchers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400">
                              Aucun code dans cette catégorie.
                            </td>
                          </tr>
                        ) : (
                          filteredVouchers.map((v) => (
                            <tr key={v.id}>
                              <td className="py-2.5 pr-3 font-mono font-bold text-white">
                                <button
                                  type="button"
                                  onClick={() => copyText(v.code, v.id)}
                                  className="inline-flex items-center gap-1.5 hover:text-[#38BDF8] cursor-pointer"
                                  title="Copier le code"
                                >
                                  <span>{v.code}</span>
                                  {copiedKey === v.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-500" />}
                                </button>
                              </td>
                              <td className="py-2.5 px-3 text-slate-300">{v.agency_name || 'Direct'}</td>
                              <td className="py-2.5 px-3 font-bold text-[#38BDF8]">+{v.credits_amount}</td>
                              <td className="py-2.5 px-3 text-slate-300">{fmtCFA(v.wholesale_price_cfa)}</td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    v.status === 'ACTIVE'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {v.status === 'ACTIVE' ? 'Disponible' : 'Utilisé'}
                                </span>
                              </td>
                              <td className="py-2.5 pl-3 text-slate-400">
                                {v.redeemed_by_email ? `${v.redeemed_by_email} (${fmtDate(v.redeemed_at)})` : '—'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* ONGLET 4 : COMMISSIONS & REVERSEMENTS WAVE / ORANGE MONEY      */}
            {/* ============================================================== */}
            {activeTab === 'commissions' && (
              <div className="space-y-6">
                {/* Bloc Reversements par agence */}
                <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 space-y-4">
                  <h3 className="text-sm font-extrabold text-white">Soldes à reverser aux agences</h3>
                  {partners.filter((p) => p.pending_commission_cfa > 0).length === 0 ? (
                    <p className="text-xs text-slate-400">Aucune commission en attente de versement pour le moment.</p>
                  ) : (
                    <div className="space-y-3">
                      {partners
                        .filter((p) => p.pending_commission_cfa > 0)
                        .map((p) => {
                          const reachedMin = p.pending_commission_cfa >= p.min_payout_cfa;
                          return (
                            <div
                              key={p.id}
                              className="p-4 rounded-2xl bg-[#05070E] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <strong className="text-sm text-white">{p.agency_name}</strong>
                                  {reachedMin && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                                      Seuil {fmtCFA(p.min_payout_cfa)} atteint
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">
                                  Mobile Money / Tél : <strong className="text-slate-200">{p.phone || 'Non renseigné'}</strong> • Montant dû :{' '}
                                  <strong className="text-amber-400">{fmtCFA(p.pending_commission_cfa)}</strong>
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={payoutRefMap[p.id] || ''}
                                  onChange={(e) => setPayoutRefMap((prev) => ({ ...prev, [p.id]: e.target.value }))}
                                  placeholder="Réf. transfert Wave / OM"
                                  className="px-3 py-2 rounded-xl bg-[#0D121F] border border-white/15 text-xs text-white focus:border-emerald-400 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={payingPartnerId === p.id}
                                  onClick={() => handleMarkPaid(p.id)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer disabled:opacity-50"
                                >
                                  {payingPartnerId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                  <span>Marquer Payé</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>

                {/* Journal détaillé des commissions */}
                <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 space-y-4">
                  <h3 className="text-sm font-extrabold text-white">Journal des ventes affiliées</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="py-2.5 pr-3">Date</th>
                          <th className="py-2.5 px-3">Agence</th>
                          <th className="py-2.5 px-3">Étudiant</th>
                          <th className="py-2.5 px-3">Pack</th>
                          <th className="py-2.5 px-3">Montant</th>
                          <th className="py-2.5 px-3 text-amber-300">Commission</th>
                          <th className="py-2.5 px-3 text-emerald-400">Ton Net</th>
                          <th className="py-2.5 pl-3">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {commissions.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              Aucune vente affiliée enregistrée pour le moment.
                            </td>
                          </tr>
                        ) : (
                          commissions.map((c) => (
                            <tr key={c.id}>
                              <td className="py-2.5 pr-3 text-slate-400 whitespace-nowrap">{fmtDate(c.created_at)}</td>
                              <td className="py-2.5 px-3 font-bold text-white">{c.agency_name}</td>
                              <td className="py-2.5 px-3 text-slate-300">{c.student_email}</td>
                              <td className="py-2.5 px-3 text-slate-300">{c.pack_name}</td>
                              <td className="py-2.5 px-3 text-white">{fmtCFA(c.gross_amount_cfa)}</td>
                              <td className="py-2.5 px-3 font-bold text-amber-300">
                                {fmtCFA(c.commission_amount_cfa)} ({c.commission_rate}%)
                              </td>
                              <td className="py-2.5 px-3 font-bold text-emerald-400">{fmtCFA(c.estimated_net_profit_cfa)}</td>
                              <td className="py-2.5 pl-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    c.status === 'PAID'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-amber-500/15 text-amber-300'
                                  }`}
                                >
                                  {c.status === 'PAID' ? 'Payée' : 'À verser'}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* ONGLET 5 : ÉTUDIANTS INSCRITS & AJUSTEMENT CRÉDITS             */}
            {/* ============================================================== */}
            {activeTab === 'students' && (
              <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">Étudiants inscrits &amp; Relances ({filteredStudents.length})</h3>
                    <p className="text-xs text-slate-400">
                      Repère les comptes inactifs, relance par e-mail (Resend ou Gmail/Mail) et ajuste les crédits en 1 clic.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    {filteredStudents.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openRelanceModal(filteredStudents.slice(0, 50))}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-500/20 transition cursor-pointer whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Relancer ce segment ({Math.min(filteredStudents.length, 50)})</span>
                      </button>
                    )}
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Rechercher email, pays, agence..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Filtres segments de relance */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'ALL' as StudentFilter, label: `Tous (${students.length})` },
                    { id: 'ZERO_SIMU' as StudentFilter, label: `À relancer • 0 simu (${zeroSimuStudentsCount})` },
                    { id: 'INCOMPLETE_PROFILE' as StudentFilter, label: `Profil incomplet (${incompleteProfileCount})` },
                    { id: 'ZERO_CREDIT' as StudentFilter, label: `0 crédit (${zeroCreditCount})` },
                  ].map((f) => {
                    const active = studentFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStudentFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-[#0066FF] border-[#0066FF] text-white shadow-md shadow-blue-500/20'
                            : 'bg-[#05070E] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400">
                        <th className="py-2.5 pr-3">Étudiant</th>
                        <th className="py-2.5 px-3">Inscrit le</th>
                        <th className="py-2.5 px-3">Agence / Source</th>
                        <th className="py-2.5 px-3">Simulations</th>
                        <th className="py-2.5 px-3">Solde</th>
                        <th className="py-2.5 pl-3 text-right">Ajouter crédits</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredStudents.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-white">{s.email}</p>
                              {relancedMap[(s.email || '').toLowerCase()] && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-[#38BDF8] text-[10px] font-bold">
                                  Relancé le {fmtDate(relancedMap[(s.email || '').toLowerCase()])}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400">
                              {s.country_residence || 'Pays non renseigné'}
                              {s.field_of_study ? ` • ${s.field_of_study}` : ''}
                              {' • '}
                              <span className={s.profile_completed ? 'text-emerald-400' : 'text-amber-300'}>
                                {s.profile_completed ? 'Profil complet' : 'Profil incomplet'}
                              </span>
                            </p>
                          </td>
                          <td className="py-3 px-3 text-slate-400 whitespace-nowrap">{fmtDate(s.created_at)}</td>
                          <td className="py-3 px-3">
                            {s.partner_agency_name ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                                {s.partner_agency_name}
                              </span>
                            ) : (
                              <span className="text-slate-500">Direct</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-300">{s.interviews_count} passée(s)</td>
                          <td className="py-3 px-3 font-extrabold text-[#38BDF8]">{s.credits_balance} crédit(s)</td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {[1, 3, 6].map((qty) => (
                                <button
                                  key={qty}
                                  type="button"
                                  disabled={adjustingStudentId === s.id}
                                  onClick={() => handleAdjustCredits(s.id, qty)}
                                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#0066FF] border border-white/10 text-[11px] font-bold text-white transition cursor-pointer disabled:opacity-40"
                                >
                                  +{qty}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => openRelanceModal([s])}
                                title={`Préparer et envoyer une relance à ${s.email}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 transition cursor-pointer"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Relancer</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="pt-4 text-center">
              <Link href="/partenaire" className="text-xs text-slate-400 hover:text-[#38BDF8] transition">
                Voir la page publique du Programme Partenaire (/partenaire) →
              </Link>
            </div>
          </>
        )}
      </main>

      {/* Modal Centre de Relance Étudiants */}
      {relanceModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !sendingRelance && setRelanceModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl bg-[#0D121F] border border-emerald-500/35 p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Relancer {relanceTargets.length === 1 ? relanceTargets[0].email : `${relanceTargets.length} étudiants sélectionnés`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Choisissez un modèle, personnalisez le message et envoyez via Resend ou votre appli Mail / Gmail.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !sendingRelance && setRelanceModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {relanceTargets.length > 1 && (
              <div className="p-3 rounded-xl bg-[#05070E] border border-white/10 text-[11px] text-slate-300 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {relanceTargets.map((t) => (
                  <span key={t.id} className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                    {t.email}
                  </span>
                ))}
              </div>
            )}

            {resendConfigured === false && (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-slate-200 leading-relaxed">
                Envoi direct configuré pour votre compte Gmail{' '}
                <strong className="text-[#38BDF8]">{GMAIL_SENDER_ACCOUNT}</strong> : cliquez sur{' '}
                <strong>« Ouvrir dans Gmail »</strong> pour rédiger et envoyer en 1 clic dans votre navigateur.
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Modèle de relance</label>
              <div className="flex flex-wrap gap-2">
                {RELANCE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectRelanceTemplate(tpl.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      relanceTemplateId === tpl.id
                        ? 'bg-[#0066FF] border-[#0066FF] text-white'
                        : 'bg-[#05070E] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Objet de l&apos;e-mail</label>
              <input
                type="text"
                value={relanceSubject}
                onChange={(e) => setRelanceSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-white focus:border-[#0066FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Message</label>
              <textarea
                rows={8}
                value={relanceMessage}
                onChange={(e) => setRelanceMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-xs text-slate-100 leading-relaxed focus:border-[#0066FF] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await copyText(`${relanceSubject}\n\n${relanceMessage}`, 'relance-copy');
                  markRelanced(relanceTargets.map((t) => t.email));
                  showToast('success', 'Message copié et marqué comme relancé !');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedKey === 'relance-copy' ? 'Copié !' : 'Copier'}</span>
              </button>

              <a
                href={buildMailtoHref()}
                onClick={() => {
                  markRelanced(relanceTargets.map((t) => t.email));
                  showToast('success', 'Brouillon ouvert dans votre appli Mail.');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-bold transition"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Appli Mail</span>
              </a>

              <a
                href={buildGmailWebHref()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  markRelanced(relanceTargets.map((t) => t.email));
                  showToast('success', `Gmail (${GMAIL_SENDER_ACCOUNT}) ouvert dans un nouvel onglet !`);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-extrabold shadow-lg shadow-blue-500/25 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Ouvrir dans Gmail ({GMAIL_SENDER_ACCOUNT})</span>
              </a>

              {resendConfigured && (
                <button
                  type="button"
                  disabled={sendingRelance}
                  onClick={handleSendRelanceResend}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-45"
                >
                  {sendingRelance ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Envoyer Auto</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmation de suppression d'une agence partenaire */}
      {partnerToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deletingPartner && setPartnerToDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#0D121F] border border-rose-500/35 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Supprimer cette agence ?</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Vous êtes sur le point de supprimer définitivement{' '}
                  <strong className="text-white">{partnerToDelete.agency_name}</strong> (
                  <span className="font-mono text-rose-300">{partnerToDelete.partner_code}</span>).
                </p>
              </div>
            </div>

            {partnerToDelete.vouchers_total - partnerToDelete.vouchers_redeemed > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                <strong>{partnerToDelete.vouchers_total - partnerToDelete.vouchers_redeemed} code(s) prépayé(s)</strong> non encore utilisés seront automatiquement révoqués.
              </div>
            )}

            {partnerToDelete.sales_count > 0 && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 leading-relaxed">
                <strong>Alerte comptable :</strong> cette agence a déjà généré{' '}
                <strong>{partnerToDelete.sales_count} vente(s)</strong> ({fmtCFA(partnerToDelete.gross_revenue_cfa)}).
                Pour conserver cet historique dans vos chiffres d&apos;affaires, nous vous recommandons plutôt de cliquer sur{' '}
                <strong>« Pause »</strong>.
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingPartner}
                onClick={() => setPartnerToDelete(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deletingPartner}
                onClick={handleConfirmDeletePartner}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {deletingPartner ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>Supprimer définitivement</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
