import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// Private areas only. '/coach/' keeps its slash: '/coach' alone would also block the public /coaches.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/auth/', '/account', '/admin/', '/coach/', '/welcome/'] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
