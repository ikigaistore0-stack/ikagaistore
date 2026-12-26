import { useState } from 'react';
import { Package } from 'lucide-react';
import { ASSETS } from '../data/seed';

export function PinkSparkle({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`text-[#E80F7D] inline-block shrink-0 ${className}`} aria-hidden="true">
      <path d="M12 1.5C12.6 7.5 16.5 11.4 22.5 12C16.5 12.6 12.6 16.5 12 22.5C11.4 16.5 7.5 12.6 1.5 12C7.5 11.4 11.4 7.5 12 1.5Z" />
    </svg>
  );
}

export function GoldSparkle({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M14 2C14.8 9.2 18.8 13.2 26 14C18.8 14.8 14.8 18.8 14 26C13.2 18.8 9.2 14.8 2 14C9.2 13.2 13.2 9.2 14 2Z"
        fill="#FCE170"
        stroke="#EAB308"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IkigaiLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const sizeClass =
    size === 'lg' ? 'w-20 h-20' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';

  if (failed) {
    return (
      <div
        className={`${sizeClass} rounded-2xl bg-sky-200 flex items-center justify-center shadow-sm shrink-0`}
        aria-label="Ikigai logo"
      >
        <span className="font-display font-bold text-[#E80F7D] text-sm">Ikigai</span>
      </div>
    );
  }

  return (
    <img
      src={ASSETS.logo}
      alt="IKIGAI"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} object-contain mix-blend-multiply select-none shrink-0`}
    />
  );
}

export function ItemThumb({
  src,
  alt,
  className = 'w-28 h-32',
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} rounded-2xl bg-[#EFEFEF] flex flex-col items-center justify-center text-center px-2.5 text-[#7A828C] shrink-0`}
      >
        <span className="text-[11px] font-medium leading-tight">Foto belum tersedia</span>
      </div>
    );
  }

  return (
    <div className={`${className} rounded-2xl overflow-hidden bg-[#F7F3F5] border border-[#EFE2E7] shrink-0 relative`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      <span className="sr-only">
        <Package className="w-3 h-3" />
      </span>
    </div>
  );
}
