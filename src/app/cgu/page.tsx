import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/navigation/Navbar';
import { CONTACT_CONFIG } from '@/config/contact';
import { PRICING_PACKS } from '@/config/pricing';
import {
  FileText,
  Sparkles,
  AlertTriangle,
  Coins,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  MessageCircle,
  ArrowLeft,
  GraduationCap,
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation et de Vente (CGU / CGV) | PrépaCampus",
  description:
    "CGU et CGV de PrépaCampus : fonctionnement des simulations vocales IA, tarifs des packs sans abonnement ni expiration, paiements Wave / Orange Money / PayDunya / Stripe et politique de remboursement.",
};

export default function CguPage() {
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-[#38BDF8] text-xs font-semibold">
              <FileText className="w-3.5 h-3.5" />
              <span>Conditions Contractuelles</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Conditions Générales d&apos;Utilisation et de Vente (CGU / CGV)
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              En vigueur à compter du {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })} • Applicables à tout utilisateur et acheteur sur PrépaCampus
            </p>
          </div>
        </div>

        {/* 1. Objet du service */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">1. Objet du Service</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            <strong className="text-white">PrépaCampus</strong> est une plateforme privée et indépendante proposant des services numériques d&apos;entraînement pédagogique à l&apos;entretien de mobilité étudiante vers la France : simulations vocales interactives par intelligence artificielle, évaluation de la cohérence du projet d&apos;études, bilans personnalisés et accès à une banque de questions types.
          </p>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            L&apos;inscription, la navigation et l&apos;achat de crédits sur la plateforme impliquent l&apos;acceptation pleine et entière des présentes CGU / CGV.
          </p>
        </section>

        {/* 2. Aucune garantie d'admission ou de visa */}
        <section className="p-5 sm:p-6 rounded-2xl bg-[#0B0F19] border border-amber-500/30 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              2. Nature Pédagogique &amp; Absence de Garantie d&apos;Admission ou de Visa
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            PrépaCampus fournit exclusivement un outil de préparation et de simulation. Bien que nos scénarios et grilles d&apos;analyse visent à améliorer la clarté et la pertinence de votre présentation orale, <strong className="text-white">PrépaCampus ne garantit en aucun cas l&apos;obtention d&apos;un avis favorable, d&apos;une admission universitaire ou de la délivrance d&apos;un visa étudiant</strong>.
          </p>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Les décisions d&apos;admission et de visa relèvent exclusivement des établissements d&apos;enseignement supérieur français, des espaces Campus France et des autorités consulaires compétentes.
          </p>
        </section>

        {/* 3. Fonctionnement des crédits & Tarifs */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <Coins className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              3. Fonctionnement des Crédits &amp; Formules Tarifaires
            </h2>
          </div>

          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
            <p>
              L&apos;accès aux simulations vocales fonctionne à l&apos;aide de <strong className="text-white">crédits de simulation</strong> (1 crédit = 1 simulation vocale complète avec bilan personnalisé) :
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Essai gratuit candidat :</strong> chaque nouveau compte candidat bénéficie d&apos;une <strong className="text-emerald-400">1ère simulation offerte (1 crédit)</strong> dès son inscription, sans engagement et sans saisie de moyen de paiement.
              </li>
              <li>
                <strong className="text-white">Sans abonnement :</strong> tous les packs payants sont des achats ponctuels. Aucun prélèvement automatique ni renouvellement tacite n&apos;est effectué.
              </li>
              <li>
                <strong className="text-white">Validité illimitée :</strong> les crédits achetés n&apos;ont <strong className="text-white">aucune date d&apos;expiration</strong> et restent disponibles sur votre compte jusqu&apos;à leur consommation complète.
              </li>
            </ul>
          </div>

          {/* Tableau récapitulatif des packs officiels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {PRICING_PACKS.map((pack) => (
              <div
                key={pack.id}
                className="p-4 rounded-xl bg-[#121827] border border-white/10 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{pack.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0066FF]/20 text-[#38BDF8] border border-[#0066FF]/30">
                    {pack.credits} {pack.credits > 1 ? 'crédits' : 'crédit'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{pack.description}</p>
                <div className="text-sm font-extrabold text-white pt-1">
                  {pack.priceCFA === 0
                    ? '0 FCFA (Offert à l\'inscription)'
                    : `${pack.priceCFA.toLocaleString('fr-FR')} FCFA (≈ ${pack.priceEUR} €)`}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Moyens de paiement & Activation */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              4. Paiements Sécurisés &amp; Codes Prépayés Partenaires
            </h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2.5">
            <p>
              Les règlements peuvent être effectués en francs CFA (XOF / XAF) ou en euros (EUR) via les canaux suivants :
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-white">Mobile Money &amp; Portefeuilles Électroniques :</strong> Wave, Orange Money, MTN MoMo, Free Money, Moov Money — via notre partenaire agréé <strong className="text-white">PayDunya</strong> ou via transfert direct vérifié vers le compte officiel PrépaCampus (<span className="text-emerald-400 font-semibold">{whatsappDisplay}</span>) avec validation via WhatsApp.
              </li>
              <li>
                <strong className="text-white">Cartes Bancaires Internationales :</strong> Visa, Mastercard et cartes compatibles via les passerelles sécurisées <strong className="text-white">Stripe</strong> et <strong className="text-white">PayDunya</strong> (chiffrement SSL/TLS 256 bits, protocole 3D Secure).
              </li>
              <li>
                <strong className="text-white">Codes Prépayés Partenaires :</strong> les étudiants accompagnés par une agence ou un cabinet partenaire agréé peuvent activer des crédits à l&apos;aide d&apos;un code prépayé unique depuis la page <Link href="/tarifs" className="text-[#38BDF8] underline">Tarifs</Link>.
              </li>
            </ul>
            <p className="text-slate-400 text-xs">
              PrépaCampus ne stocke jamais vos numéros de carte bancaire ni vos codes secrets Mobile Money. Les crédits sont ajoutés au compte dès confirmation du paiement.
            </p>
          </div>
        </section>

        {/* 5. Politique de remboursement & Incidents techniques */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              5. Livraison Numérique &amp; Politique de Remboursement
            </h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2.5">
            <p>
              Les crédits achetés sont des contenus numériques immédiatement disponibles sur le compte utilisateur après validation du paiement. En conséquence, tout pack dont les crédits ont déjà été utilisés pour lancer des simulations est réputé consommé et ne peut donner lieu à un remboursement de convenance.
            </p>
            <div className="p-4 rounded-xl bg-[#121827] border border-emerald-500/20 space-y-2">
              <h3 className="text-xs sm:text-sm font-bold text-emerald-400">
                Garantie en cas d&apos;incident technique avéré ou d&apos;erreur de facturation
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                En cas d&apos;incident technique imputable à PrépaCampus (interruption serveur en pleine session empêchant la génération du bilan, débit de crédit sans lancement effectif de la simulation, ou double facturation constatée), l&apos;utilisateur bénéficie au choix :
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-300">
                <li>du <strong className="text-white">recrédit immédiat</strong> du nombre de simulations impactées sur son compte ;</li>
                <li>ou du <strong className="text-white">remboursement intégral</strong> des crédits non utilisés concernés, effectué sous 5 à 10 jours ouvrés sur le moyen de paiement d&apos;origine (Wave, Orange Money, PayDunya ou carte bancaire Stripe).</li>
              </ul>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Pour signaler un incident technique dans les <strong className="text-white">7 jours</strong> suivant la session ou la transaction, contactez notre support avec votre adresse e-mail d&apos;inscription et la preuve ou référence de paiement :
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Support WhatsApp : {whatsappDisplay}</span>
              </a>
              <a
                href="mailto:contact@prepacampus.com"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#121827] hover:bg-white/10 border border-white/10 text-[#38BDF8] text-xs font-bold transition"
              >
                <span>contact@prepacampus.com</span>
              </a>
            </div>
          </div>
        </section>

        {/* 6. Règles d'utilisation loyale */}
        <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              6. Usage Loyal, Comptes Partenaires &amp; Loi Applicable
            </h2>
          </div>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
            <p>
              L&apos;utilisateur s&apos;engage à utiliser la plateforme de manière personnelle et loyale. Il est strictement interdit de créer de multiples comptes dans le but de contourner la limite d&apos;une seule simulation gratuite offerte par candidat, d&apos;automatiser des appels aux API ou de perturber le fonctionnement technique de PrépaCampus. Tout abus avéré peut entraîner la suspension du compte.
            </p>
            <p>
              Les agences et cabinets partenaires inscrits via le programme B2B sont tenus de communiquer loyalement la nature indépendante de PrépaCampus à leurs étudiants.
            </p>
            <p className="text-slate-400 text-xs">
              En cas de litige relatif à l&apos;interprétation ou à l&apos;exécution des présentes CGU / CGV, les parties s&apos;engagent à rechercher prioritairement une solution amiable auprès du service client avant toute action judiciaire.
            </p>
          </div>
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
            <Link href="/cgu" className="text-[#38BDF8] font-semibold">CGU / CGV</Link>
            <span>•</span>
            <Link href="/confidentialite" className="hover:text-white transition">Confidentialité</Link>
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
