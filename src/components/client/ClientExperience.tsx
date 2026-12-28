'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ClipboardList, Settings } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { Navbar } from '@/components/layout/Navbar';
import { HeroSection } from './HeroSection';
import { ContextCombosStrip } from './ContextCombosStrip';
import { AssistantsHub } from './AssistantsHub';
import { LiveMenuSection } from './LiveMenuSection';
import { ItemDetailModal } from './ItemDetailModal';
import { DecideForMeModal } from './DecideForMeModal';
import { SurpriseMeModal } from './SurpriseMeModal';
import { CartaChatbotModal } from './CartaChatbotModal';
import { WaitingGameModal } from './WaitingGameModal';
import { TableFloatingBar } from './TableFloatingBar';
import { WaiterCallModal } from './WaiterCallModal';
import { CloseAccountModal } from './CloseAccountModal';
import { ReservationModal } from './ReservationModal';
import { CartOrderDrawer } from './CartOrderDrawer';
import { WhatsappFaqSection } from './WhatsappFaqSection';
import type { MenuItem, QrContext } from '@/types/restaurant';

export function ClientExperience() {
  const searchParams = useSearchParams();
  const { config, addToCart } = useRestaurant();

  const qrContext: QrContext = useMemo(() => {
    const mesa = searchParams.get('mesa');
    const zona = searchParams.get('zona')?.toLowerCase();
    if (zona === 'barra') {
      return { tipo: 'barra', mesaId: 'BARRA', label: 'Barra' };
    }
    if (mesa) {
      return { tipo: 'mesa', mesaId: mesa, label: `Mesa ${mesa}` };
    }
    return { tipo: 'general', label: 'Carta' };
  }, [searchParams]);

  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [decideOpen, setDecideOpen] = useState(false);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [waiterOpen, setWaiterOpen] = useState(false);
  const [closeAccountOpen, setCloseAccountOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (label: string) => {
    setToast(`Sumado: ${label}`);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleVerMenu = () => {
    document
      .getElementById('menu-vivo')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickAdd = (item: MenuItem) => {
    addToCart({
      itemId: item.id,
      nombre: item.nombre,
      precioUnitario: item.precio,
      cantidad: 1,
      imagenKey: item.imagenKey,
    });
    showToast(item.nombre);
  };

  return (
    <div className={qrContext.tipo !== 'general' ? 'pb-20' : ''}>
      <Navbar qrContext={qrContext} onOpenCart={() => setCartOpen(true)} />

      <main>
        <HeroSection
          qrContext={qrContext}
          onVerMenu={handleVerMenu}
          onDecideForMe={() => setDecideOpen(true)}
          onReservar={() => setReserveOpen(true)}
        />

        <ContextCombosStrip
          qrContext={qrContext}
          onAddedFeedback={showToast}
        />

        <AssistantsHub
          onOpenDecide={() => setDecideOpen(true)}
          onOpenSurprise={() => setSurpriseOpen(true)}
          onOpenChat={() => setChatOpen(true)}
          onOpenGame={() => setGameOpen(true)}
        />

        <LiveMenuSection
          qrContext={qrContext}
          onSelectItem={setSelectedItem}
          onQuickAdd={handleQuickAdd}
        />

        <WhatsappFaqSection />
      </main>

      <footer className="border-t border-border bg-surface/60 px-4 py-8 text-center text-xs text-muted">
        <p className="font-serif text-base font-semibold text-ink">
          {config.nombre}
        </p>
        <p className="mt-1">{config.horarios.textoResumen}</p>
        <p className="mt-0.5">{config.direccion}</p>
        <div className="mt-4 flex items-center justify-center gap-4">
          <Link
            href="/encargado"
            className="inline-flex items-center gap-1 hover:text-accent"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Espacio Encargados
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 hover:text-accent"
          >
            <Settings className="h-3.5 w-3.5" />
            Administración
          </Link>
        </div>
      </footer>

      {/* Barra flotante inteligente para QR de mesa / barra */}
      <TableFloatingBar
        qrContext={qrContext}
        onCallWaiter={() => setWaiterOpen(true)}
        onCloseAccount={() => setCloseAccountOpen(true)}
      />

      {/* Toast discreto */}
      {toast && (
        <div
          className={`animate-fade-up fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-bg shadow-elevated ${
            qrContext.tipo !== 'general' ? 'bottom-20' : 'bottom-6'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span className="max-w-[240px] truncate">{toast}</span>
        </div>
      )}

      {/* Modales */}
      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onSelectItem={setSelectedItem}
        onAddedFeedback={showToast}
      />
      <DecideForMeModal
        open={decideOpen}
        onClose={() => setDecideOpen(false)}
        onAddedFeedback={showToast}
      />
      <SurpriseMeModal
        open={surpriseOpen}
        onClose={() => setSurpriseOpen(false)}
        onAddedFeedback={showToast}
      />
      <CartaChatbotModal
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onSelectItem={setSelectedItem}
      />
      <WaitingGameModal open={gameOpen} onClose={() => setGameOpen(false)} />
      <ReservationModal
        open={reserveOpen}
        onClose={() => setReserveOpen(false)}
      />
      <CartOrderDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        qrContext={qrContext}
      />
      <WaiterCallModal
        open={waiterOpen}
        onClose={() => setWaiterOpen(false)}
        qrContext={qrContext}
      />
      <CloseAccountModal
        open={closeAccountOpen}
        onClose={() => setCloseAccountOpen(false)}
        qrContext={qrContext}
      />
    </div>
  );
}
