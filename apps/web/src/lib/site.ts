/** The public address, for canonical links, the sitemap and share images. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://fit-sphere-xi.vercel.app').replace(/\/+$/, '');

/** Breadcrumbs as Google reads them. Paths start with a slash. */
export function breadcrumbs(trail: [name: string, path: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${siteUrl}${path}` })),
  };
}

/** Cuts text at a word for a search description, about what Google shows. */
export function snippet(text: string, max = 155) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
