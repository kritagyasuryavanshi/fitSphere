import Image from 'next/image';
import { MuscleThumb } from './muscle-map';
import { humanise, type LibraryItem } from '../lib/content';

// A library tile's picture, best first: the lesson's own YouTube frame, then the muscles it works,
// then a sport photo. Decorative: the tile names the lesson in text beside it.
const photos: Record<string, string[]> = {
  // gloves-black is left out: it is too dark to read as a small tile.
  boxing: ['/images/heavybag.jpg', '/images/gloves-red.jpg', '/images/coach-ring.jpg'],
};
const fallback = ['/images/squat-bw.jpg'];

/** Picks the same photo for a slug every time, so tiles do not reshuffle between visits. */
export function photoFor(category: string, slug: string) {
  const list = photos[category] ?? fallback;
  return list[hash(slug) % list.length]!;
}

function hash(slug: string) {
  return [...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0);
}

// Each tile frames its photo differently, so repeats of one photo do not look like copies.
const crops = ['object-[20%_30%]', 'object-[80%_40%]', 'object-[50%_80%]', 'object-[35%_60%]', 'object-[65%_20%]'];

export function LessonPicture({ category, item, sizes }: { category: string; item: Pick<LibraryItem, 'slug' | 'videoId' | 'worked' | 'discipline'>; sizes: string }) {
  const frame = 'relative block aspect-[4/3] w-full overflow-hidden rounded-card';
  const zoom = 'transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none';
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
  // A sport with no photos of its own names the lesson's focus, so one stock photo does not repeat down the grid.
  if (!photos[category])
    return (
      <span className={`${frame} flex items-end bg-ink p-4`}>
        <span className="font-display text-[clamp(28px,4vw,44px)] uppercase leading-[0.9] text-paper">{humanise(item.discipline)}</span>
      </span>
    );
  return (
    <span className={`${frame} bg-ink`}>
      <span className={`absolute inset-0 ${zoom}`}>
        <Image src={photoFor(category, item.slug)} alt="" fill sizes={sizes} className={`scale-[1.6] object-cover grayscale ${crops[hash(item.slug) % crops.length]}`} />
      </span>
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
    </span>
  );
}
