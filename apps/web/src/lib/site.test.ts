import { describe, expect, it } from 'vitest';
import { jsonLd } from '../components/json-ld';
import { breadcrumbs, siteUrl, snippet } from './site';

describe('snippet', () => {
  it('keeps short text and cuts long text at a word', () => {
    expect(snippet('Short text.')).toBe('Short text.');
    const cut = snippet('word '.repeat(60));
    expect(cut.length).toBeLessThanOrEqual(155);
    expect(cut).toMatch(/word…$/);
  });
});

describe('structured data', () => {
  it('numbers breadcrumbs and gives full addresses', () => {
    expect(breadcrumbs([['Learn', '/learn'], ['Boxing', '/learn/boxing']]).itemListElement[1]).toEqual({ '@type': 'ListItem', position: 2, name: 'Boxing', item: `${siteUrl}/learn/boxing` });
  });
  it('cannot be closed early by a title that holds a script tag', () => {
    expect(jsonLd({ name: '</script><script>alert(1)' })).not.toContain('<');
  });
});
