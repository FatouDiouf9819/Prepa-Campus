'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  normalizePartnerCode,
  PARTNER_COOKIE_MAX_AGE_SECONDS,
  PARTNER_COOKIE_NAME,
  PARTNER_STORAGE_KEY,
} from '@/lib/partners/config';

/**
 * Capteur global d'affiliation partenaire (?ref=CODE ou ?partner=CODE).
 * 1. Capture le code dans l'URL et le mémorise 30 jours (localStorage + cookie).
 * 2. Affiche un bandeau discret confirmant le bonus partenaire au visiteur.
 * 3. Rattache automatiquement l'étudiant à l'agence dès qu'il est connecté.
 */
export function ReferralTracker() {
  const [bannerInfo, setBannerInfo] = useState<{ agencyName: string; code: string; bonus: number } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const urlRef = normalizePartnerCode(params.get('ref') || params.get('partner'));
    const storedRef = normalizePartnerCode(localStorage.getItem(PARTNER_STORAGE_KEY));
    const activeCode = urlRef || storedRef;

    if (urlRef && urlRef.length >= 3) {
      try {
        localStorage.setItem(PARTNER_STORAGE_KEY, urlRef);
        document.cookie = `${PARTNER_COOKIE_NAME}=${encodeURIComponent(urlRef)}; path=/; max-age=${PARTNER_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
      } catch {
        // Ignorer en navigation privée restrictive
      }

      // Valider le code partenaire pour afficher un accueil personnalisé
      fetch(`/api/partners/validate?code=${encodeURIComponent(urlRef)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.valid) {
            setBannerInfo({
              agencyName: data.agencyName,
              code: data.partnerCode,
              bonus: data.bonusCreditsOnPack ?? 1,
            });
          }
        })
        .catch(() => {});
    }

    if (!activeCode || activeCode.length < 3) return;

    // Si l'utilisateur est déjà connecté (ou se connecte), enregistrer son rattachement partenaire
    const syncAttribution = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const alreadySyncedKey = `pc_partner_synced_${user.id}`;
        if (sessionStorage.getItem(alreadySyncedKey) === activeCode) return;

        const res = await fetch('/api/partners/attribute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ partnerCode: activeCode, source: 'link' }),
        });

        if (res.ok) {
          sessionStorage.setItem(alreadySyncedKey, activeCode);
        }
      } catch {
        // Ignorer silencieusement
      }
    };

    syncAttribution();
  }, []);

  if (!bannerInfo || dismissed) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-20 sm:max-w-md z-50 animate-in fade-in slide-in-from-bottom-3 duration-300">
      <div className="p-3.5 rounded-2xl bg-[#0D121F]/95 backdrop-blur-xl border border-emerald-500/40 shadow-2xl shadow-emerald-500/15 flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white">
            Partenaire officiel : <span className="text-emerald-400">{bannerInfo.agencyName}</span>
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
            Code <strong className="font-mono text-white">{bannerInfo.code}</strong> appliqué : recevez{' '}
            <strong className="text-emerald-400">+{bannerInfo.bonus} simulation bonus offerte</strong> sur les packs Réussite et Intensif.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
          aria-label="Fermer la notification partenaire"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
