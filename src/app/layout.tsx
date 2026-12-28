import type { Metadata, Viewport } from 'next';
import { RestaurantProvider } from '@/context/RestaurantContext';
import { DevContextSwitcher } from '@/components/layout/DevContextSwitcher';
import './globals.css';

export const metadata: Metadata = {
  title: 'Brasa & Oliva — Carta Interactiva y Reservas',
  description:
    'Experiencia gastronómica mobile-first: menú vivo, asistentes de elección, QR inteligente por mesa/barra, reservas y encargos por WhatsApp.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf7f2' },
    { media: '(prefers-color-scheme: dark)', color: '#12100e' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-screen bg-bg text-ink antialiased">
        <RestaurantProvider>
          {children}
          <DevContextSwitcher />
        </RestaurantProvider>
      </body>
    </html>
  );
}
