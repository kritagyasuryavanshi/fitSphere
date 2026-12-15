import Image from 'next/image';
import { MuscleThumb } from './muscle-map';
import { humanise, type LibraryItem } from '../lib/content';

// A library tile's picture, best first: the lesson's own YouTube frame, then the muscles it works,
// then a sport photo. Decorative: the tile names the lesson in text beside it.
// Each framing keeps a person in view: the glove photos are too dark and empty to read as a small tile.
const photos: Record<string, { src: string; framing: string }[]> = {
  boxing: [
    { src: '/images/heavybag.jpg', framing: '' },
    { src: '/images/coach-pads.webp', framing: '' },
    { src: '/images/coach-ring.jpg', framing: 'origin-[82%_80%] scale-[1.5]' },
    { src: '/images/heavybag.jpg', framing: 'origin-[60%_15%] scale-[1.5]' },
    { src: '/images/coach-pads.webp', framing: 'origin-[62%_35%] scale-[1.7]' },
    { src: '/images/coach-ring.jpg', framing: 'origin-[84%_75%] scale-[2.4]' },
  ],
};

// A lesson's own photo: only one that shows this exact movement, since a wrong one teaches the wrong shape.
// Openly licensed, so each carries its credit; the lesson page prints it. Add a coach's own photos here too.
// Pexels photos need no credit under their licence; the line still names the source. position: the crop's focus.
export const lessonPhotos: Record<string, { src: string; alt: string; credit: string; href: string; position?: string; tall?: boolean }> = {
  'stance': {
    src: '/images/lessons/stance.webp',
    alt: 'A boxer stands side-on in his stance, knees bent, gloves up',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/man-practising-martial-arts-at-the-gym-8612499/',
    position: 'object-[50%_45%]',
    // The feet are the lesson, so the lesson page shows the whole body.
    tall: true,
  },
  'guard': {
    src: '/images/lessons/guard.webp',
    alt: 'A boxer holds a high guard, both gloves at his face',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/serious-young-male-boxer-training-on-ring-4401653/',
  },
  'rear-uppercut': {
    src: '/images/lessons/rear-uppercut.webp',
    alt: 'A boxer drives the rear hand up in an uppercut, lead hand at his head',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/man-in-uppercut-boxing-position-4804052/',
    position: 'object-[50%_35%]',
  },
  'footwork-basics': {
    src: '/images/lessons/footwork-basics.webp',
    alt: 'A boxer steps across an open yard in his stance',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/a-man-doing-a-boxers-stance-in-the-concrete-yard-near-the-building-5320025/',
  },
  'shadow-boxing': {
    src: '/images/lessons/shadow-boxing.webp',
    alt: 'A boxer shadow boxes in a smoky gym, lead hand out',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/a-man-doing-shadow-boxing-6295832/',
  },
  'heavy-bag-rhythm': {
    src: '/images/lessons/heavy-bag-rhythm.webp',
    alt: 'A boxer works a heavy bag in a bright gym',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/sportsman-performing-attack-during-boxing-training-7991688/',
    position: 'object-[50%_55%]',
  },
  'boxing-warm-up': {
    src: '/images/lessons/boxing-warm-up.webp',
    alt: 'A boxer stretches one arm across his chest in the ring',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/photo-of-a-stretching-man-in-the-ring-14762176/',
    position: 'object-[50%_30%]',
  },
  'boxing-cool-down': {
    src: '/images/lessons/boxing-cool-down.webp',
    alt: 'A boxer sits on the gym floor and stretches forward over his legs',
    credit: 'Photo via Pexels',
    href: 'https://www.pexels.com/photo/athlete-stretching-on-floor-4804327/',
  },
  jab: {
    src: '/images/lessons/jab.webp',
    alt: 'A boxer in a gym throws a jab, rear hand up at the chin',
    credit: 'Photo: expertinfantry, CC BY 2.0',
    href: 'https://www.flickr.com/photos/58297778@N04/5432377189',
  },
  skipping: {
    src: '/images/lessons/skipping.webp',
    alt: 'A boxer in red skips rope on a London street',
    credit: 'Photo: somewhereto_, CC BY-SA 2.0',
    href: 'https://www.flickr.com/photos/61446856@N02/6211796087',
  },
};

/** Picks the same photo for a slug every time, so tiles do not reshuffle between visits. */
export function photoFor(category: string, slug: string) {
  const list = photos[category];
  return list?.[hash(slug) % list.length];
}

function hash(slug: string) {
  return [...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0);
}

export function LessonPicture({ category, item, sizes }: { category: string; item: Pick<LibraryItem, 'slug' | 'videoId' | 'worked' | 'discipline'>; sizes: string }) {
  const frame = 'relative block aspect-[4/3] w-full overflow-hidden rounded-card';
  const zoom = 'transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none';
  if (item.videoId)
    return (
      <span className={`${frame} bg-ink`}>
        <Image src={`https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`} alt="" fill sizes={sizes} className={`object-cover ${zoom}`} />
      </span>
    );
  const own = lessonPhotos[item.slug];
  if (own)
    return (
      <span className={`${frame} bg-ink`}>
        <span className={`absolute inset-0 ${zoom}`}>
          <Image src={own.src} alt="" fill sizes={sizes} className={`object-cover ${own.position ?? ''}`} />
        </span>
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
  const photo = photoFor(category, item.slug);
  if (!photo)
    return (
      <span className={`${frame} flex items-end bg-ink p-4`}>
        <span className="font-display text-[clamp(28px,4vw,44px)] uppercase leading-[0.9] text-paper">{humanise(item.discipline)}</span>
      </span>
    );
  return (
    <span className={`${frame} bg-ink`}>
      <span className={`absolute inset-0 ${zoom}`}>
        <Image src={photo.src} alt="" fill sizes={sizes} className={`object-cover ${photo.framing}`} />
      </span>
    </span>
  );
}
