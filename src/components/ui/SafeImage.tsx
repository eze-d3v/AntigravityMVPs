'use client';

import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { MEDIA } from '@/data/media';
import type { MediaKey } from '@/types/restaurant';

interface SafeImageProps {
  mediaKey: MediaKey;
  altOverride?: string;
  className?: string;
  priority?: boolean;
}

export function SafeImage({
  mediaKey,
  altOverride,
  className = '',
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const entry = MEDIA[mediaKey] ?? MEDIA.hero;

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-elevated via-accent-soft to-elevated text-muted ${className}`}
        role="img"
        aria-label={altOverride ?? entry.alt}
      >
        <UtensilsCrossed className="h-8 w-8 opacity-50" />
      </div>
    );
  }

  return (
    <img
      src={entry.url}
      alt={altOverride ?? entry.alt}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
