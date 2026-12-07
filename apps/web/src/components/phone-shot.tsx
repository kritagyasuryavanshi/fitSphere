import Image from 'next/image';

/** A real app screenshot (from e2e/app-shots.spec.ts) in a phone frame. */
export function PhoneShot({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[34px] border-[9px] border-ink bg-ink shadow-[0_24px_48px_-16px_rgba(0,0,0,0.45)] ${className}`}>
      <Image src={src} alt={alt} width={780} height={1688} sizes="(min-width: 768px) 320px, 70vw" className="block h-auto w-full rounded-[25px]" />
    </div>
  );
}
