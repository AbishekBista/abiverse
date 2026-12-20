import { useState } from 'react';
import { BookOpen, Gamepad2 } from 'lucide-react';
import { AccentHue, MediaType } from '../types/library';

interface CoverArtworkProps {
  title: string;
  creator: string;
  mediaType: MediaType;
  coverUrl: string;
  accentHue: AccentHue;
  className?: string;
}

const HUE_STYLES: Record<AccentHue, { bg: string; border: string; ink: string }> = {
  cobalt: {
    bg: 'from-[#1E3A8A] via-[#1D4ED8] to-[#0F172A]',
    border: 'border-blue-400/20',
    ink: 'text-blue-100',
  },
  emerald: {
    bg: 'from-[#064E3B] via-[#047857] to-[#0F172A]',
    border: 'border-emerald-400/20',
    ink: 'text-emerald-100',
  },
  amber: {
    bg: 'from-[#78350F] via-[#B45309] to-[#1C1917]',
    border: 'border-amber-400/20',
    ink: 'text-amber-100',
  },
  crimson: {
    bg: 'from-[#7F1D1D] via-[#B91C1C] to-[#18181B]',
    border: 'border-rose-400/20',
    ink: 'text-rose-100',
  },
  slate: {
    bg: 'from-[#334155] via-[#1E293B] to-[#0F172A]',
    border: 'border-slate-400/20',
    ink: 'text-slate-100',
  },
  indigo: {
    bg: 'from-[#312E81] via-[#4338CA] to-[#0F172A]',
    border: 'border-indigo-400/20',
    ink: 'text-indigo-100',
  },
};

export function CoverArtwork({
  title,
  creator,
  mediaType,
  coverUrl,
  accentHue,
  className = '',
}: CoverArtworkProps) {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(coverUrl) && !imageError;
  const palette = HUE_STYLES[accentHue] ?? HUE_STYLES.cobalt;

  if (showImage) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-100 dark:bg-slate-900 ${className}`}
      >
        <img
          src={coverUrl}
          alt={`${title} cover artwork`}
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} p-4 flex flex-col justify-between select-none ${className}`}
    >
      <div className={`border ${palette.border} h-full w-full p-3 flex flex-col justify-between rounded-sm`}>
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-medium tracking-wide ${palette.ink} opacity-80`}>
            {mediaType === 'game' ? 'Game' : 'Book'}
          </span>
          {mediaType === 'game' ? (
            <Gamepad2 className={`w-3.5 h-3.5 ${palette.ink} opacity-75`} aria-hidden="true" />
          ) : (
            <BookOpen className={`w-3.5 h-3.5 ${palette.ink} opacity-75`} aria-hidden="true" />
          )}
        </div>
        <div>
          <p className="font-display text-white text-base font-semibold leading-snug line-clamp-3">
            {title || 'Untitled'}
          </p>
          {creator && (
            <p className={`mt-1.5 text-xs ${palette.ink} opacity-80 truncate`}>{creator}</p>
          )}
        </div>
      </div>
    </div>
  );
}
