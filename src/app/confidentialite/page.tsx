import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/navigation/Navbar';
import { CONTACT_CONFIG } from '@/config/contact';
import {
  ShieldCheck,
  Database,
  VideoOff,
  Mic,
  Clock,
  UserCheck,
  MessageCircle,
  Mail,
  ArrowLeft,
  GraduationCap,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Politique de Confidentialité & Protection des Données | PrépaCampus',
  description:
    'Politique de confidentialité de PrépaCampus : données collectées, caméra 100 % locale sans enregistrement vidéo, traitement audio sécurisé, conservation et droit de suppression.',
};

export default function ConfidentialitePage() {
  const whatsappDisplay = '+221 76 484 40 51';
  const whatsappHref = `https://wa.me/${CONTACT_CONFIG.whatsappNumber}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#05070E] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {/* Retour & En-tête */}
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#38BDF8] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour à l&apos;accueil</span>
          </Link>

          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Protection des Données Personnelles</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Politique de Confidentialité
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })} • PrépaCampus s&apos;engage à protéger votre vie privée
            </p>
          </div>
        </div>

        {/* Garantie essentielle : Caméra 100 % locale */}
        <section className="p-5 sm:p-6 rounded-2xl bg-[#0B0F19] border border-emerald-500/30 shadow-lg space-y-2.5">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <VideoOff className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              Caméra 100 % Locale : Aucune Donnée Vidéo Enregistrée ni Transmise
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Lorsque vous activez votre webcam pendant une simulation sur PrépaCampus, l&apos;image vidéo sert exclusivement à vous placer en conditions réelles d&apos;entretien face à un examinateur. <strong className="text-white">Le flux vidéo reste strictement local dans votre navigateur.</strong>
          </p>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            PrépaCampus <strong className="text-emerald-400">n&apos;enregistre, ne capture, ne stocke et ne transmet aucune image ni aucun flux vidéo</strong> vers ses serveurs ou vers des services tiers. Dès que vous fermez ou terminez la session, l&apos;accès local à la caméra est immédiatement libéré.
          </p>
        </section>

        {/* 1. Données collectées */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">1. Données Personnelles Collectées</h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-3">
            <p>
              Nous collectons uniquement les données strictement nécessaires au fonctionnement pédagogique et administratif de la plateforme :
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#121827] border border-white/10 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-bold text-white">Compte &amp; Identification</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Adresse e-mail, nom ou pseudonyme, type de compte (candidat ou agence partenaire), préférence de langue et solde de crédits.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#121827] border border-white/10 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-bold text-white">Profil Académique</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Niveau d&apos;études, filière actuelle, projet de formation en France, établissements visés et parcours déclarés volontairement pour personnaliser l&apos;entretien.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#121827] border border-white/10 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-bold text-white">Bilans de Simulation</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Questions posées, transcriptions textuelles de vos réponses, scores de progression et recommandations pédagogiques générées par l&apos;IA.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#121827] border border-white/10 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-bold text-white">Transactions &amp; Paiements</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Référence de commande, montant et statut de paiement. Vos coordonnées bancaires ou codes PIN Mobile Money sont traités exclusivement par <strong className="text-slate-200">PayDunya</strong> et <strong className="text-slate-200">Stripe</strong>.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Traitement audio sécurisé */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              2. Traitement Audio Sécurisé &amp; Intelligence Artificielle
            </h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
            <p>
              Durant une simulation vocale, votre voix captée par le microphone est transmise via une connexion chiffrée (HTTPS / TLS) afin d&apos;être transcrite en texte, analysée sur le plan pédagogique et convertie en réponses audio de l&apos;examinateur IA.
            </p>
            <p>
              Ces traitements audio sont strictement limités à l&apos;exécution de votre session d&apos;entraînement. Vos enregistrements vocaux ne sont ni revendus, ni publiés, ni utilisés pour de la prospection commerciale ou du profilage publicitaire.
            </p>
          </div>
        </section>

        {/* 3. Finalités et non-cession */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-white">
            3. Finalités d&apos;Utilisation &amp; Engagement de Non-Revente
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <li>Fournir les simulations vocales adaptées à votre profil académique et afficher votre historique de progression.</li>
            <li>Gérer les crédits de simulation, valider les paiements (Wave, Orange Money, PayDunya, Stripe) et activer les codes prépayés.</li>
            <li>Assurer le support client, prévenir la fraude (abus de comptes multiples) et garantir la sécurité technique de la plateforme.</li>
            <li><strong className="text-white">Zéro revente :</strong> PrépaCampus ne vend, ne loue et ne cède jamais vos données personnelles à des tiers commerciaux.</li>
          </ul>
        </section>

        {/* 4. Durée de conservation */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">4. Durée de Conservation des Données</h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
            <p>
              Votre profil académique, vos bilans de simulation et votre solde de crédits sont conservés tant que votre compte reste actif, afin de vous permettre de consulter votre progression et d&apos;utiliser vos crédits sans limite de durée.
            </p>
            <p>
              En cas de demande de suppression de compte, l&apos;ensemble de vos données personnelles et de votre historique pédagogique est effacé ou anonymisé de manière définitive sous <strong className="text-white">72 heures ouvrées maximum</strong> (à l&apos;exception des pièces justificatives de paiement dont la conservation est requise par la réglementation comptable et fiscale en vigueur).
            </p>
          </div>
        </section>

        {/* 5. Droits des utilisateurs & Suppression */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              5. Vos Droits d&apos;Accès, Rectification et Suppression
            </h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2.5">
            <p>
              Vous disposez à tout moment d&apos;un droit d&apos;accès, de rectification, de portabilité et de suppression complète de vos données personnelles. Vous pouvez modifier votre profil académique directement depuis votre espace personnel (<Link href="/profil" className="text-[#38BDF8] underline">Mon Profil</Link>) ou demander la suppression définitive de votre compte via notre support officiel :
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Support : {whatsappDisplay}</span>
              </a>
              <a
                href="mailto:contact@prepacampus.com"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#121827] hover:bg-white/10 border border-white/10 text-[#38BDF8] text-xs font-bold transition"
              >
                <Mail className="w-4 h-4" />
                <span>contact@prepacampus.com</span>
              </a>
            </div>
          </div>
        </section>

        {/* 6. Cookies */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-2.5">
          <h2 className="text-base sm:text-lg font-bold text-white">6. Cookies &amp; Stockage Technique</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            PrépaCampus utilise uniquement des cookies et stockages locaux techniques strictement nécessaires au maintien de votre session authentifiée, à la mémorisation de votre langue d&apos;interface et à l&apos;attribution d&apos;un éventuel lien de parrainage partenaire. Aucun cookie publicitaire tiers n&apos;est déposé sur votre appareil.
          </p>
        </section>
      </main>

      {/* Footer compact */}
      <footer className="border-t border-white/10 py-6 bg-[#05070E] text-center text-xs text-slate-400">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-white font-bold">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#0066FF] to-[#38BDF8] flex items-center justify-center text-white">
              <GraduationCap className="w-3.5 h-3.5" />
            </div>
            <span>Prépa<span className="text-[#38BDF8]">Campus</span></span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <Link href="/mentions-legales" className="hover:text-white transition">Mentions légales</Link>
            <span>•</span>
            <Link href="/cgu" className="hover:text-white transition">CGU / CGV</Link>
            <span>•</span>
            <Link href="/confidentialite" className="text-[#38BDF8] font-semibold">Confidentialité</Link>
            <span>•</span>
            <Link href="/tarifs" className="hover:text-white transition">Tarifs</Link>
          </div>
          <p className="text-[11px] text-slate-500">
            © {new Date().getFullYear()} PrépaCampus
          </p>
        </div>
      </footer>
    </div>
  );
}
