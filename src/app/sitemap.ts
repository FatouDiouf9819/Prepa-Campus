import type { MetadataRoute } from 'next';

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || 'https://prepas-campus.vercel.app'
).replace(/\/+$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/tarifs', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/questions', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/partenaire', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/auth/inscription', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/auth/connexion', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/cgu', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/mentions-legales', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/confidentialite', changeFrequency: 'yearly', priority: 0.3 },
  ];

  return routes.map(({ path, changeFrequency, priority }) => ({
    url: `${BASE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
