'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  GraduationCap,
  Mail,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useLanguage } from '@/lib/i18n/LanguageContext';

function ForgotPasswordForm() {
  const { language } = useLanguage();
  const isFr = language === 'fr';
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') || '';
  const linkExpired = searchParams.get('error') === 'link_expired';

  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    linkExpired
      ? isFr
        ? 'Ce lien de réinitialisation a expiré ou a déjà été utilisé. Veuillez en demander un nouveau ci-dessous.'
        : 'This password reset link has expired or has already been used. Please request a new one below.'
      : null
  );

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendResetEmail = async (targetEmail: string) => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reinitialiser-mot-de-passe`;

      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail.trim(), {
        redirectTo,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('rate_limit') || msg.includes('security purposes')) {
          setErrorMessage(
            isFr
              ? 'Trop de demandes rapprochées. Veuillez patienter 60 secondes avant de réessayer.'
              : 'Too many requests. Please wait 60 seconds before trying again.'
          );
        } else {
          setErrorMessage(error.message);
        }
        return;
      }

      setSent(true);
      setCooldown(60);
    } catch {
      setErrorMessage(
        isFr
          ? "Une erreur réseau est survenue lors de l'envoi de l'e-mail."
          : 'A network error occurred while sending the reset email.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await sendResetEmail(email);
  };

  return (
    <div className="min-h-screen bg-[#05070E] flex flex-col justify-center py-10 sm:py-16 px-4 sm:px-6 lg:px-8 text-slate-100 font-sans relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-gradient-to-b from-blue-600/15 to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <Link href="/" className="flex items-center justify-center gap-2.5 mb-6 group">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0066FF] to-[#38BDF8] flex items-center justify-center text-white shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="font-extrabold text-white text-2xl tracking-tight">
            Prépa<span className="text-[#38BDF8]">Campus</span>
          </span>
        </Link>

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-[#38BDF8] text-xs font-bold mb-3">
            <KeyRound className="w-3.5 h-3.5" />
            <span>{isFr ? 'Récupération de compte' : 'Account Recovery'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {isFr ? 'Mot de passe oublié ?' : 'Forgot your password?'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
            {isFr
              ? 'Entrez votre adresse e-mail et nous vous enverrons un lien sécurisé pour créer un nouveau mot de passe.'
              : 'Enter your email address and we will send you a secure link to create a new password.'}
          </p>
        </div>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-[#0D121F] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {sent ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-white">
                  {isFr ? 'E-mail envoyé !' : 'Email sent!'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {isFr ? (
                    <>
                      Si un compte existe pour <strong className="text-white">{email}</strong>, un lien de réinitialisation vient de vous être envoyé.
                      Pensez également à vérifier vos <strong>courriers indésirables (Spams)</strong>.
                    </>
                  ) : (
                    <>
                      If an account exists for <strong className="text-white">{email}</strong>, a reset link has just been sent.
                      Please also check your <strong>Spam / Junk folder</strong>.
                    </>
                  )}
                </p>
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  disabled={loading || cooldown > 0}
                  onClick={() => sendResetEmail(email)}
                  className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 transition disabled:opacity-50 cursor-pointer"
                >
                  {loading
                    ? isFr
                      ? 'Envoi en cours...'
                      : 'Sending...'
                    : cooldown > 0
                    ? isFr
                      ? `Renvoyer le lien dans ${cooldown}s`
                      : `Resend link in ${cooldown}s`
                    : isFr
                    ? "Renvoyer l'e-mail de réinitialisation"
                    : 'Resend reset email'}
                </button>

                <Link
                  href="/auth/connexion"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs sm:text-sm transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{isFr ? 'Retour à la connexion' : 'Back to sign in'}</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isFr ? 'Votre adresse e-mail' : 'Your email address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="etudiant@exemple.com"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-[#121827] border border-white/15 text-white text-xs sm:text-sm focus:outline-none focus:bg-[#151C2D] focus:border-[#0066FF] focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-500 font-medium"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-sm shadow-lg shadow-blue-500/30 transition disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isFr ? 'Envoi du lien...' : 'Sending link...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isFr ? 'Envoyer le lien de réinitialisation' : 'Send reset link'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-4 border-t border-white/10 text-center">
                <Link
                  href="/auth/connexion"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Retour à la connexion' : 'Back to sign in'}</span>
                </Link>
              </div>
            </form>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{isFr ? 'Lien sécurisé à usage unique' : 'Secure single-use recovery link'}</span>
        </div>
      </div>
    </div>
  );
}

export default function MotDePasseOubliePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#05070E] flex items-center justify-center text-[#38BDF8]">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <ForgotPasswordForm />
    </Suspense>
  );
}
