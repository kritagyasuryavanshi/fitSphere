/** JSON for a script tag. Lesson titles come from coaches, so "<" is escaped and cannot close the tag. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Structured data for search engines. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
