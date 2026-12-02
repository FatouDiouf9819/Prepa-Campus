'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Ticket, CheckCircle2, AlertCircle, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import { normalizeVoucherCode } from '@/lib/partners/config';

interface VoucherRedeemCardProps {
  compact?: boolean;
  onSuccess?: (newBalance: number, creditsAdded: number) => void;
}

export function VoucherRedeemCard({ compact = false, onSuccess }: VoucherRedeemCardProps) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [result, setResult] = useState<{
    creditsAdded: number;
    newBalance: number;
    partnerName: string | null;
    code: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsAuth(false);

    const cleaned = normalizeVoucherCode(code);
    if (cleaned.length < 4) {
      setError('Veuillez saisir un code d\'activation valide (ex: PC-DAK-8X4M2K).');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/vouchers/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status === 401 || data.code === 'AUTH_REQUIRED') {
          setNeedsAuth(true);
        }
        setError(data.error || 'Code invalide ou déjà utilisé.');
        return;
      }

      setResult({
        creditsAdded: data.creditsAdded,
        newBalance: data.newBalance,
        partnerName: data.partnerName || null,
        code: data.code || cleaned,
      });
      setCode('');

      if (typeof window !== 'undefined' && typeof data.newBalance === 'number') {
        try {
          localStorage.setItem('campus_france_credits_balance', String(data.newBalance));
        } catch {}
      }

      onSuccess?.(data.newBalance, data.creditsAdded);
    } catch {
      setError('Erreur réseau lors de la vérification du code.');
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1 flex-1">
            <h3 className="text-sm sm:text-base font-extrabold text-white">
              Code activé avec succès !
            </h3>
            <p className="text-xs text-emerald-200 leading-relaxed">
              <strong className="text-white">+{result.creditsAdded} simulation(s)</strong> ajoutée(s) à votre compte
              {result.partnerName ? ` via notre agence partenaire ${result.partnerName}` : ''}. Nouveau solde :{' '}
              <strong className="text-white">{result.newBalance} simulation(s)</strong>.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href="/entretien/preparation"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
          >
            <span>Lancer une simulation</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold transition cursor-pointer"
          >
            Activer un autre code
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${
        compact ? 'p-4' : 'p-5 sm:p-6'
      } rounded-2xl bg-[#0D121F] border border-white/10 shadow-xl space-y-4`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
          <Ticket className="w-5 h-5" />
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-0.5">
            <Sparkles className="w-3 h-3" />
            <span>Code Prépayé Agence Partenaire</span>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-white">
            Vous avez acheté un code d&apos;accès en agence ?
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
            Saisissez le code remis par votre agence de voyage ou cabinet Campus France pour débloquer instantanément vos simulations.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <div className="space-y-1.5">
            <p>{error}</p>
            {needsAuth && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                <Link
                  href="/auth/connexion?redirectTo=/tarifs"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-[11px]"
                >
                  Se connecter
                </Link>
                <Link
                  href="/auth/inscription?redirectTo=/tarifs"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-[11px]"
                >
                  Créer un compte gratuit
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Ex : PC-DAK-8X4M2K"
          maxLength={32}
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#05070E] border border-white/15 text-white text-xs sm:text-sm font-mono uppercase tracking-wider focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-500/20 placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-amber-500/20 disabled:opacity-50 transition cursor-pointer shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Activation...</span>
            </>
          ) : (
            <>
              <span>Activer mon code</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
