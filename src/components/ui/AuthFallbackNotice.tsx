'use client';

import React from 'react';
import { ExternalLink, LogIn } from 'lucide-react';
import type { SignInResult } from '@/lib/firebase';

interface AuthFallbackNoticeProps {
  fallback: SignInResult | null;
  onRetry?: () => void;
}

export function AuthFallbackNotice({
  fallback,
  onRetry,
}: AuthFallbackNoticeProps) {
  if (!fallback || fallback.user) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-ink"
    >
      <p className="font-semibold">
        {fallback.errorMessage ??
          'Iniciá sesión con Google para enviar en tiempo real.'}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-white"
          >
            <LogIn className="h-3.5 w-3.5" />
            Intentar con Google
          </button>
        )}
        {fallback.needsExternalBrowser && fallback.standaloneUrl && (
          <a
            href={fallback.standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-elevated"
          >
            Open in Browser to Sign In
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
