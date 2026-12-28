import React, { Suspense } from 'react';
import { ClientExperience } from '@/components/client/ClientExperience';

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-muted">
          Cargando carta...
        </div>
      }
    >
      <ClientExperience />
    </Suspense>
  );
}
