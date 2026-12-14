import Image from 'next/image';

/** A real app screenshot (from e2e/app-shots.spec.ts) in a phone frame. `cut` leaves the bottom edge open, for a phone that runs off its panel. */
export function PhoneShot({ src, alt, className = '', eager, cut }: { src: string; alt: string; className?: string; eager?: boolean; cut?: boolean }) {
  return (
    <div className={`@container ${className}`}>
      {/* The frame is sized in cqw, so a small phone keeps a phone's shape: fixed corners turned it into a pill. */}
      <div className={`overflow-hidden border-[3cqw] border-ink bg-ink shadow-[0_8cqw_16cqw_-5cqw_rgba(0,0,0,0.45)] ${cut ? 'rounded-t-[13cqw] border-b-0' : 'rounded-[13cqw]'}`}>
        <Image src={src} alt={alt} width={780} height={1688} sizes="(min-width: 768px) 320px, 70vw" loading={eager ? 'eager' : undefined} className={`block h-auto w-full ${cut ? 'rounded-t-[10cqw]' : 'rounded-[10cqw]'}`} />
      </div>
    </div>
  );
}
