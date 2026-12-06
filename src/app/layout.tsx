import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05070E",
};

const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://prepas-campus.vercel.app"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "PrépaCampus | Simulateur IA Entretien Campus France",
    template: "%s | PrépaCampus",
  },
  description:
    "Outil d'entraînement pédagogique indépendant pour réussir votre entretien Campus France grâce à une simulation vocale avec IA adaptative et bilan personnalisé.",
  keywords: [
    "Campus France",
    "entretien Campus France",
    "simulation entretien Campus France",
    "simulateur IA Campus France",
    "préparation entretien Campus France",
    "questions entretien Campus France",
    "visa étudiant France",
    "PrépaCampus",
    "Études en France",
  ],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: APP_URL,
    siteName: "PrépaCampus",
    title: "PrépaCampus | Simulateur IA Entretien Campus France",
    description:
      "Entraînez-vous à l'entretien Campus France en conditions réelles avec un jury IA vocal adaptatif et recevez un bilan détaillé.",
    images: [
      {
        url: "/hero-authentic-paris-master.jpg",
        width: 1200,
        height: 630,
        alt: "PrépaCampus - Simulateur IA pour réussir votre entretien Campus France",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PrépaCampus | Simulateur IA Entretien Campus France",
    description:
      "Entraînez-vous à l'entretien Campus France en conditions réelles avec un jury IA vocal adaptatif et recevez un bilan détaillé.",
    images: ["/hero-authentic-paris-master.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

import { WhatsAppHelpButton } from "@/components/navigation/WhatsAppHelpButton";
import { ReferralTracker } from "@/components/partners/ReferralTracker";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-[#05070E] text-slate-100 selection:bg-[#0066FF]/30 selection:text-white`}
      >
        <LanguageProvider>
          {children}
          <ReferralTracker />
          <WhatsAppHelpButton />
        </LanguageProvider>
      </body>
    </html>
  );
}
