import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { db } from '@/lib/db';
import { exercises } from '@/lib/exercises';
import { siteUrl } from '@/lib/site';

const pages = ['/', '/start', '/learn', '/exercises', '/exercises/body', '/form-check', '/nutrition', '/nutrition/protein', '/nutrition/water', '/programs', '/coaches', '/for-coaches', '/about', '/help', '/legal/privacy', '/legal/terms'];

// Sample lessons are placeholders until a coach replaces them, so they are left out here and marked noindex on their page.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Live data: read at request time, never at build time.
  await connection();
  const supabase = db();
  const [sports, lessons, plans] = await Promise.all([
    supabase.from('categories').select('id').eq('is_live', true),
    supabase.from('content_items').select('slug, updated_at, disciplines!inner(category_id)').eq('status', 'published').eq('is_sample', false),
    supabase.rpc('starter_plans'),
  ]);
  for (const r of [sports, lessons, plans]) if (r.error) throw r.error;
  return [
    ...pages.map((p) => ({ url: `${siteUrl}${p}` })),
    ...sports.data!.map((c) => ({ url: `${siteUrl}/learn/${c.id}` })),
    ...plans.data!.map((p) => ({ url: `${siteUrl}/start/${p.slug}` })),
    ...lessons.data!.map((l) => ({ url: `${siteUrl}/learn/${l.disciplines.category_id}/${l.slug}`, lastModified: l.updated_at })),
    ...exercises().map((e) => ({ url: `${siteUrl}/exercises/${e.slug}` })),
  ];
}
