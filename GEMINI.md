---
description: Préférences et règles apprises pour le projet PrépaCampus (vidéos TikTok économiques, voix Vivienne, sécurité crédits et accès partenaires B2B)
---

# Règles du Projet PrépaCampus

## 1. Création de Vidéos Marketing & TikTok
Lors de toute demande de création de vidéo marketing / TikTok / Reels :
- **Méthode ultra-économe obligatoire :** écrire un seul script Python court et direct en local (`cv2` H.264 `avc1` + `PIL` + `/usr/bin/afconvert` + binaire `mux`), sans lancer de sous-agents multiples.
- **Zéro appel `image-generator` et zéro transcription Whisper :** réutiliser les photos d'étudiants déjà présentes sur disque (`public/` et dossiers artifacts/scratch) et des captures réelles de l'application ; pas de sous-titres découpés en dizaines de blocs, privilégier un titre/message clair et percutant par scène.
- **Voix off par défaut :** utiliser obligatoirement **`edge-tts`** avec la voix française féminine naturelle **`fr-FR-VivienneMultilingualNeural`** (`0` crédit OpenAI consommé, prononciation française authentique et chaleureuse), sauf demande explicite d'une autre voix.
- **Direction visuelle :** format vertical `1080×1920` @ `30 fps` dans `marketing/`. Pour les vidéos TikTok, privilégier le style immersif sombre PrépaCampus (`#05070E`, `#38BDF8`, `#34D399`) mêlant photos réalistes, vraies captures d'écran de `prepas-campus.vercel.app` dans un iPhone et un **hook psychologique fort dès les 3 premières secondes** (ou alterner vers un style éditorial clair si demandé).
- **Contrôle qualité avant livraison :** toujours vérifier la résolution/durée/piste audio (`cv2` + `afinfo`) et inspecter visuellement les captures extraites du MP4 final.

## 2. Règles Métier & Sécurité SaaS (`src/`)
- **Crédits & essais gratuits :** chaque candidat externe n'a droit qu'à **1 simulation offerte**. `POST /api/credits` et les boutons de test `+10 / +20` doivent rester strictement réservés aux comptes administrateurs (`checkAdminStatus`) et à **`fatou442@gmail.com`** via `checkFreeTestAccess` dans `src/lib/auth/admin.ts`.
- **Paiements (avant validation Stripe / PayDunya) :** les paiements simulés restent bloqués en production pour les utilisateurs standards ; le flux actif passe par transfert **Wave / Orange Money** vers **`+221 76 484 40 51`** (`src/config/contact.ts`) avec validation WhatsApp et activation manuelle (`/admin` onglet `Étudiants` ou `Codes Prépayés`).
- **Agences Partenaires B2B :** les partenaires activent leur compte via `/auth/inscription?type=partenaire&redirectTo=/partenaire` sans créer de crédit d'essai étudiant.
