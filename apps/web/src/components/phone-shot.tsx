import Image from 'next/image';

/** A real app screenshot (from e2e/app-shots.spec.ts) in a phone frame. */
export function PhoneShot({ src, alt, className = '', eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[38px] border-[9px] border-ink bg-ink shadow-[0_24px_48px_-16px_rgba(0,0,0,0.45)] ${className}`}>
      <Image src={src} alt={alt} width={780} height={1688} sizes="(min-width: 768px) 320px, 70vw" loading={eager ? 'eager' : undefined} className="block h-auto w-full rounded-[29px]" />
    </div>
  );
}
