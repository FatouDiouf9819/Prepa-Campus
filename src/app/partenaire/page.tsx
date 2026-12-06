'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navigation/Navbar';
import {
  Handshake,
  Copy,
  Check,
  MessageCircle,
  Users,
  Wallet,
  Ticket,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  LogIn,
  Loader2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { buildPartnerReferralLink } from '@/lib/partners/config';

type PartnerTab = 'vouchers' | 'commissions' | 'referrals';

interface PartnerProfile {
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
}

interface PartnerStats {
  referrals_count: number;
  sales_count: number;
  gross_sales_cfa: number;
  pending_commission_cfa: number;
  paid_commission_cfa: number;
  total_earned_cfa: number;
}

interface PartnerCommission {
  id: string;
  transaction_reference: string;
  pack_name: string;
  gross_amount_cfa: number;
  commission_rate: number;
  commission_amount_cfa: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  paid_at: string | null;
  payout_reference: string | null;
  created_at: string;
  student_masked: string;
}

interface PartnerVoucher {
  id: string;
  code: string;
  batch_label: string;
  credits_amount: number;
  status: 'ACTIVE' | 'REDEEMED' | 'REVOKED';
  redeemed_at: string | null;
  redeemed_by_masked: string | null;
  created_at: string;
}

interface PartnerReferral {
  id: string;
  source: string;
  created_at: string;
  student_masked: string;
  has_purchased: boolean;
}

const fmtCFA = (n: number) => `${Math.round(n || 0).toLocaleString('fr-FR')} FCFA`;
const fmtDate = (iso: string | null) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
};

export default function PartnerPortalPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isPartner, setIsPartner] = useState(false);
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [commissions, setCommissions] = useState<PartnerCommission[]>([]);
  const [vouchers, setVouchers] = useState<PartnerVoucher[]>([]);
  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);

  const [activeTab, setActiveTab] = useState<PartnerTab>('vouchers');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [simStudents, setSimStudents] = useState<number>(30);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/partner/dashboard', { cache: 'no-store' });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setUserEmail(data.email || null);
      if (data.isPartner && data.partner) {
        setIsPartner(true);
        setPartner(data.partner);
        setStats(data.stats);
        setCommissions(data.commissions || []);
        setVouchers(data.vouchers || []);
        setReferrals(data.referrals || []);
      } else {
        setIsPartner(false);
      }
    } catch {
      setIsPartner(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {}
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://prepas-campus.vercel.app';
  const whatsappApplyUrl = `https://wa.me/?text=${encodeURIComponent(
    "Bonjour PrépaCampus, je représente une agence / cabinet Campus France et je souhaite rejoindre votre Programme Partenaire (Commission & Lots en gros)."
  )}`;

  return (
    <div className="min-h-screen bg-[#05070E] text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-[#38BDF8]" />
            <p className="text-sm font-medium">Chargement de l&apos;Espace Partenaire...</p>
          </div>
        ) : isPartner && partner && stats ? (
          /* ================================================================ */
          /* TABLEAU DE BORD PRIVÉ DE L'AGENCE PARTENAIRE                     */
          /* ================================================================ */
          <div className="space-y-6">
            {/* En-tête Agence */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold mb-2">
                  <Handshake className="w-3.5 h-3.5" />
                  <span>Partenaire Officiel PrépaCampus • {partner.commission_rate}% de commission</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {partner.agency_name}
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Responsable : <span className="text-slate-200 font-semibold">{partner.contact_name}</span> • Code :{' '}
                  <span className="font-mono font-bold text-emerald-300">{partner.partner_code}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={loadDashboard}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition cursor-pointer self-start"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Actualiser</span>
              </button>
            </div>

            {/* 4 KPIs Agence */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Étudiants Référés</span>
                <p className="text-2xl sm:text-3xl font-black text-white">{stats.referrals_count}</p>
                <span className="text-[11px] text-[#38BDF8]">{stats.sales_count} achat(s) validé(s)</span>
              </div>

              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                <span className="text-[11px] font-bold text-amber-300">Commissions à Percevoir</span>
                <p className="text-xl sm:text-2xl font-black text-amber-400">{fmtCFA(stats.pending_commission_cfa)}</p>
                <div className="pt-1">
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((stats.pending_commission_cfa / Math.max(1, partner.min_payout_cfa)) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-amber-200/80 block mt-1">
                    Seuil de reversement : {fmtCFA(partner.min_payout_cfa)}
                  </span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                <span className="text-[11px] font-bold text-emerald-300">Total Déjà Versé</span>
                <p className="text-xl sm:text-2xl font-black text-emerald-400">{fmtCFA(stats.paid_commission_cfa)}</p>
                <span className="text-[11px] text-emerald-200/80">Cumul total : {fmtCFA(stats.total_earned_cfa)}</span>
              </div>

              <div className="p-5 rounded-2xl bg-[#0D121F] border border-white/10 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Codes Prépayés Actifs</span>
                <p className="text-2xl sm:text-3xl font-black text-white">
                  {vouchers.filter((v) => v.status === 'ACTIVE').length}
                </p>
                <span className="text-[11px] text-slate-400">
                  sur {vouchers.length} code(s) au total
                </span>
              </div>
            </div>

            {/* Boîte Outils de Partage */}
            {(() => {
              const referralLink = buildPartnerReferralLink(origin, partner.partner_code);
              const studentPitch = `🎓 Prépare ton entretien Campus France avec une vraie examinatrice IA vocale !\n\nPasse par le lien officiel de notre agence *${partner.agency_name}* pour recevoir *+${partner.bonus_credits_on_pack} simulation bonus offerte* sur ton pack :\n👉 ${referralLink}\n\n🏷️ Code agence : *${partner.partner_code}*`;

              return (
                <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0D121F] to-[#11192C] border border-blue-500/25 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-[#38BDF8]" />
                    <h2 className="text-base font-extrabold text-white">Vos Outils de Partage &amp; d&apos;Affiliation</h2>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    <div className="lg:col-span-2 p-3.5 rounded-2xl bg-[#05070E] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Votre lien unique d&apos;affiliation</span>
                        <span className="text-xs sm:text-sm font-mono text-[#38BDF8] break-all">{referralLink}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(referralLink, 'ref_link')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'ref_link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'ref_link' ? 'Copié !' : 'Copier le lien'}</span>
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#05070E] border border-white/10 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Code Partenaire</span>
                        <span className="text-base font-mono font-black text-emerald-400">{partner.partner_code}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(partner.partner_code, 'ref_code')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer"
                      >
                        {copiedKey === 'ref_code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copier</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(studentPitch)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Partager aux étudiants sur WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(studentPitch, 'wa_pitch')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold text-xs cursor-pointer"
                    >
                      {copiedKey === 'wa_pitch' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'wa_pitch' ? 'Message copié !' : 'Copier le message type'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Onglets Agence */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: 'vouchers' as PartnerTab, label: `Mes Codes Prépayés (${vouchers.length})`, icon: Ticket },
                { id: 'commissions' as PartnerTab, label: `Mes Commissions (${commissions.length})`, icon: Wallet },
                { id: 'referrals' as PartnerTab, label: `Mes Étudiants (${referrals.length})`, icon: Users },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                      active
                        ? 'bg-[#0066FF] text-white'
                        : 'bg-[#0D121F] border border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'vouchers' && (
              <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-white">Vos Codes Prépayés à remettre au guichet</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Remettez un code « Disponible » à votre étudiant. Il l&apos;active sur <span className="text-white">/tarifs</span> et reçoit immédiatement ses simulations.
                  </p>
                </div>
                {vouchers.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Vous n&apos;avez pas encore commandé de lot de codes prépayés. Contactez PrépaCampus pour obtenir votre premier lot à tarif grossiste.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {vouchers.map((v) => (
                      <div
                        key={v.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-2 ${
                          v.status === 'ACTIVE'
                            ? 'bg-[#05070E] border-emerald-500/30'
                            : 'bg-[#05070E]/50 border-white/5 opacity-65'
                        }`}
                      >
                        <div>
                          <div className="font-mono text-sm font-black text-white">{v.code}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            <strong className="text-[#38BDF8]">+{v.credits_amount} simu(s)</strong> •{' '}
                            {v.status === 'ACTIVE' ? 'Disponible' : `Utilisé (${v.redeemed_by_masked || 'Étudiant'})`}
                          </div>
                        </div>
                        {v.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => copyText(v.code, v.id)}
                            className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 cursor-pointer"
                            title="Copier le code"
                          >
                            {copiedKey === v.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'commissions' && (
              <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 px-3">Étudiant</th>
                      <th className="py-2.5 px-3">Pack acheté</th>
                      <th className="py-2.5 px-3">Montant</th>
                      <th className="py-2.5 px-3 text-emerald-400">Votre Commission</th>
                      <th className="py-2.5 pl-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {commissions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Partagez votre lien d&apos;affiliation pour commencer à encaisser vos premières commissions !
                        </td>
                      </tr>
                    ) : (
                      commissions.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-3 text-slate-400">{fmtDate(c.created_at)}</td>
                          <td className="py-2.5 px-3 text-slate-300">{c.student_masked}</td>
                          <td className="py-2.5 px-3 text-white font-semibold">{c.pack_name}</td>
                          <td className="py-2.5 px-3 text-slate-300">{fmtCFA(c.gross_amount_cfa)}</td>
                          <td className="py-2.5 px-3 font-extrabold text-emerald-400">
                            +{fmtCFA(c.commission_amount_cfa)} ({c.commission_rate}%)
                          </td>
                          <td className="py-2.5 pl-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.status === 'PAID'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {c.status === 'PAID' ? `Versée (${c.payout_reference || 'OK'})` : 'En attente'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'referrals' && (
              <div className="p-5 rounded-3xl bg-[#0D121F] border border-white/10 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2.5 pr-3">Date d&apos;inscription</th>
                      <th className="py-2.5 px-3">Étudiant</th>
                      <th className="py-2.5 px-3">Source</th>
                      <th className="py-2.5 pl-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {referrals.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          Aucun étudiant inscrit via votre lien pour le moment.
                        </td>
                      </tr>
                    ) : (
                      referrals.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 text-slate-400">{fmtDate(r.created_at)}</td>
                          <td className="py-2.5 px-3 text-white font-semibold">{r.student_masked}</td>
                          <td className="py-2.5 px-3 text-slate-300">
                            {r.source === 'voucher' ? 'Code prépayé' : r.source === 'checkout_code' ? 'Code saisi' : 'Lien d\'affiliation'}
                          </td>
                          <td className="py-2.5 pl-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                r.has_purchased
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-blue-500/15 text-[#38BDF8]'
                              }`}
                            >
                              {r.has_purchased ? 'Client payant' : 'Inscrit (essai)'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* ================================================================ */
          /* PAGE DE PRÉSENTATION DU PROGRAMME PARTENAIRE (NON-PARTENAIRE)    */
          /* ================================================================ */
          <div className="space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                <Handshake className="w-4 h-4" />
                <span>Programme Partenaires B2B — Agences de Voyage &amp; Cabinets Campus France</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                Augmentez le taux de réussite de vos étudiants et{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38BDF8] to-emerald-400">
                  générez de nouveaux revenus
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Offrez à vos candidats Campus France le simulateur vocal IA le plus réaliste du marché. Deux formules gagnant-gagnant, sans frais d&apos;entrée et avec suivi en temps réel.
              </p>

              {authenticated && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                  <span>
                    Compte connecté (<strong className="text-white">{userEmail}</strong>) non encore associé à une agence partenaire.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={whatsappApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-xl shadow-emerald-500/20 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Devenir Agence Partenaire</span>
                </a>
                {!authenticated && (
                  <>
                    <Link
                      href="/auth/inscription?type=partenaire&redirectTo=/partenaire"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-sm shadow-xl shadow-blue-500/25 transition"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Activer mon accès Agence</span>
                    </Link>
                    <Link
                      href="/auth/connexion?redirectTo=/partenaire"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm transition"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Connexion Espace Agence</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* 2 Formules */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-6 sm:p-7 rounded-3xl bg-[#0D121F] border border-blue-500/30 space-y-4">
                <span className="inline-block px-3 py-1 rounded-full bg-blue-500/15 text-[#38BDF8] text-xs font-bold">
                  Formule 1 — Zéro investissement
                </span>
                <h2 className="text-xl font-black text-white">Partenaire Affilié (20% à 25%)</h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Partagez simplement votre lien unique ou code agence dans vos groupes WhatsApp et au guichet.
                </p>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>20% de commission</strong> dès la 1re vente, puis <strong>25% VIP</strong> dès 20 ventes/mois.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Vos étudiants reçoivent <strong>+1 simulation bonus offerte</strong> sur les packs Réussite &amp; Intensif.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Reversement rapide par Wave / Orange Money dès 10 000 FCFA cumulés.</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 sm:p-7 rounded-3xl bg-[#0D121F] border border-amber-500/30 space-y-4">
                <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold">
                  Formule 2 — Marge Maximale au Guichet
                </span>
                <h2 className="text-xl font-black text-white">Lots de Codes Prépayés en Gros</h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Achetez vos lots à tarif grossiste et encaissez vos étudiants directement en espèces dans votre agence.
                </p>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span><strong>Tarif grossiste dès 1 000 FCFA / simulation</strong> (Pack Réussite à 3 000 FCFA au lieu de 5 000 FCFA).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>Revendez au prix public (+2 000 FCFA net/élève) ou incluez-le dans votre forfait Campus France.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>Gestion instantanée de vos codes depuis votre Espace Agence privé.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Simulateur de gains pour l'agence */}
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#0D121F] via-[#111A2E] to-[#0D121F] border border-white/10 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    <span>Estimez les revenus mensuels de votre agence</span>
                  </h3>
                  <p className="text-xs text-slate-400">Basé sur des étudiants qui choisissent le Pack Réussite (5 000 FCFA).</p>
                </div>
                <span className="text-sm font-black text-[#38BDF8]">{simStudents} étudiants / mois</span>
              </div>

              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={simStudents}
                onChange={(e) => setSimStudents(Number(e.target.value))}
                className="w-full accent-[#0066FF] cursor-pointer"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#05070E] border border-white/10">
                  <span className="text-xs text-slate-400 block">En Affiliation ({simStudents >= 20 ? '25% VIP' : '20% Standard'})</span>
                  <strong className="text-2xl font-black text-emerald-400">
                    {fmtCFA(simStudents * 5000 * (simStudents >= 20 ? 0.25 : 0.2))} / mois
                  </strong>
                </div>
                <div className="p-4 rounded-2xl bg-[#05070E] border border-amber-500/25">
                  <span className="text-xs text-amber-300 block">En Revente de Lots Prépayés (2 000 FCFA net/pack)</span>
                  <strong className="text-2xl font-black text-amber-400">
                    {fmtCFA(simStudents * 2000)} / mois
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Sans engagement • Tableau de bord transparent</span>
                </span>
                <a
                  href={whatsappApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-400 font-bold hover:underline"
                >
                  <span>Activer mon agence maintenant</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
