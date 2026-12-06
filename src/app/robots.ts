import type { MetadataRoute } from 'next';

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || 'https://prepas-campus.vercel.app'
).replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/tarifs',
          '/questions',
          '/partenaire',
          '/cgu',
          '/mentions-legales',
          '/confidentialite',
          '/auth/connexion',
          '/auth/inscription',
        ],
        disallow: [
          '/admin',
          '/api/',
          '/dashboard',
          '/entretien/',
          '/rapport/',
          '/historique',
          '/profil',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
