import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/navigation/Navbar';
import { CONTACT_CONFIG } from '@/config/contact';
import {
  Scale,
  Building2,
  Server,
  ShieldAlert,
  Copyright,
  MessageCircle,
  Mail,
  ArrowLeft,
  GraduationCap,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Mentions Légales | PrépaCampus',
  description:
    'Mentions légales de PrépaCampus : éditeur indépendant, hébergement Vercel, support officiel WhatsApp, clause de non-affiliation Campus France et propriété intellectuelle.',
};

export default function MentionsLegalesPage() {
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
              <Scale className="w-3.5 h-3.5" />
              <span>Informations Légales Officielles</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Mentions Légales
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })} • Plateforme PrépaCampus
            </p>
          </div>
        </div>

        {/* Clause essentielle de non-affiliation */}
        <section className="p-5 sm:p-6 rounded-2xl bg-[#0B0F19] border border-amber-500/30 shadow-lg space-y-2.5">
          <div className="flex items-center gap-2.5 text-amber-400">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              Clause d&apos;Indépendance &amp; Non-Affiliation Officielle
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            <strong className="text-white">PrépaCampus</strong> est une plateforme numérique privée et totalement indépendante dédiée à l&apos;entraînement pédagogique et à la préparation aux entretiens de mobilité étudiante.
          </p>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            PrépaCampus n&apos;est <strong className="text-white">ni affiliée, ni mandatée, ni sponsorisée, ni approuvée</strong> par Campus France, l&apos;Ambassade de France, le Ministère de l&apos;Europe et des Affaires étrangères, le Ministère de l&apos;Enseignement supérieur et de la Recherche, ni par aucun établissement public ou organisme consulaire. L&apos;appellation « Campus France » et les marques associées demeurent la propriété exclusive de leurs ayants droit respectifs et ne sont citées qu&apos;à titre purement descriptif de l&apos;examen préparé.
          </p>
        </section>

        {/* Blocs détaillés */}
        <div className="space-y-5">
          {/* 1. Éditeur */}
          <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">1. Éditeur du Service</h2>
            </div>
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
              <p>
                Le site web et les services applicatifs <strong className="text-white">PrépaCampus</strong> (accessibles notamment à l&apos;adresse{' '}
                <span className="text-[#38BDF8]">https://prepas-campus.vercel.app</span>) sont édités à titre indépendant par l&apos;équipe éditrice de <strong className="text-white">PrépaCampus</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[#121827] border border-white/10 space-y-1">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block">
                    Support Officiel WhatsApp
                  </span>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-400 hover:text-emerald-300 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{whatsappDisplay}</span>
                  </a>
                </div>
                <div className="p-3.5 rounded-xl bg-[#121827] border border-white/10 space-y-1">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block">
                    E-mail de Contact &amp; Réclamations
                  </span>
                  <a
                    href="mailto:contact@prepacampus.com"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#38BDF8] hover:text-white transition"
                  >
                    <Mail className="w-4 h-4" />
                    <span>contact@prepacampus.com</span>
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Hébergement */}
          <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
                <Server className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">2. Hébergement &amp; Infrastructure</h2>
            </div>
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
              <p>
                L&apos;application web PrépaCampus est hébergée sur l&apos;infrastructure cloud sécurisée de :
              </p>
              <div className="p-4 rounded-xl bg-[#121827] border border-white/10 text-xs sm:text-sm space-y-1">
                <p className="font-bold text-white">Vercel Inc.</p>
                <p className="text-slate-400">440 N Barranca Ave #4133, Covina, CA 91723, États-Unis</p>
                <p className="text-slate-400">Site web : https://vercel.com</p>
              </div>
              <p className="text-slate-400 text-xs">
                L&apos;authentification et le stockage chiffré des profils et bilans pédagogiques reposent sur des services cloud conformes aux standards de sécurité SSL/TLS 256 bits.
              </p>
            </div>
          </section>

          {/* 3. Propriété intellectuelle */}
          <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
                <Copyright className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">3. Propriété Intellectuelle</h2>
            </div>
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2">
              <p>
                Tous les éléments présents sur la plateforme PrépaCampus — incluant de manière non limitative l&apos;identité visuelle, le nom et logo PrépaCampus, les textes, guides méthodologiques, la bibliothèque des questions types et réponses modèles, les grilles d&apos;évaluation IA, les scripts et le code source — sont la propriété exclusive de l&apos;éditeur de PrépaCampus ou font l&apos;objet d&apos;une licence d&apos;utilisation régulière.
              </p>
              <p>
                Toute reproduction, représentation, modification, extraction automatisée (scraping) ou exploitation commerciale totale ou partielle de ces contenus sans autorisation écrite préalable est strictement interdite et susceptible de poursuites.
              </p>
            </div>
          </section>

          {/* 4. Liens et responsabilités */}
          <section className="p-5 sm:p-7 rounded-2xl bg-[#0B0F19] border border-white/10 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-white">4. Responsabilité &amp; Liens Utiles</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              PrépaCampus s&apos;efforce de maintenir l&apos;exactitude et l&apos;actualité des conseils pédagogiques proposés. Toutefois, l&apos;utilisateur demeure seul responsable de la véracité des informations déclarées dans son dossier officiel et du respect des procédures consulaires en vigueur dans son pays de résidence.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs">
              <Link
                href="/cgu"
                className="px-3.5 py-2 rounded-xl bg-[#121827] hover:bg-white/10 border border-white/10 text-[#38BDF8] font-semibold transition"
              >
                Consulter les CGU / CGV →
              </Link>
              <Link
                href="/confidentialite"
                className="px-3.5 py-2 rounded-xl bg-[#121827] hover:bg-white/10 border border-white/10 text-[#38BDF8] font-semibold transition"
              >
                Politique de Confidentialité →
              </Link>
            </div>
          </section>
        </div>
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
            <Link href="/mentions-legales" className="text-[#38BDF8] font-semibold">Mentions légales</Link>
            <span>•</span>
            <Link href="/cgu" className="hover:text-white transition">CGU / CGV</Link>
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
