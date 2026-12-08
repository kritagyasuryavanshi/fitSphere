import Image from 'next/image';
import { MuscleThumb } from './muscle-map';
import type { LibraryItem } from '@/lib/content';

// A library tile's picture, best first: the lesson's own YouTube frame, then the muscles it works,
// then a sport photo. Decorative: the tile names the lesson in text beside it.
const photos: Record<string, string[]> = {
  boxing: ['/images/heavybag.jpg', '/images/gloves-black.jpg', '/images/gloves-red.jpg', '/images/coach-ring.jpg'],
};
const fallback = ['/images/squat-bw.jpg'];

/** Picks the same photo for a slug every time, so tiles do not reshuffle between visits. */
export function photoFor(category: string, slug: string) {
  const list = photos[category] ?? fallback;
  const n = [...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  return list[n % list.length]!;
}

export function LessonPicture({ category, item, sizes }: { category: string; item: Pick<LibraryItem, 'slug' | 'videoId' | 'worked'>; sizes: string }) {
  const frame = 'relative block aspect-[4/3] w-full overflow-hidden';
  const zoom = 'transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none';
  if (item.videoId)
    return (
      <span className={`${frame} bg-ink`}>
        <Image src={`https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`} alt="" fill sizes={sizes} className={`object-cover ${zoom}`} />
      </span>
    );
  if (item.worked.length)
    return (
      <span className={`${frame} bg-mist`}>
        <span className={`block h-full ${zoom}`}>
          <MuscleThumb muscles={item.worked} />
        </span>
      </span>
    );
  return (
    <span className={`${frame} bg-ink`}>
      <Image src={photoFor(category, item.slug)} alt="" fill sizes={sizes} className={`object-cover grayscale contrast-125 ${zoom}`} />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
    </span>
  );
}
