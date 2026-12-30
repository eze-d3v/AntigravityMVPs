'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { HubLanding } from './HubLanding';
import { InVenueExperience } from './InVenueExperience';
import { ItemDetailModal } from './ItemDetailModal';
import { HelpChooseModal } from './HelpChooseModal';
import { DecideForMeModal } from './DecideForMeModal';
import { SurpriseMeModal } from './SurpriseMeModal';
import { CartaChatbotModal } from './CartaChatbotModal';
import { WaitingGameModal } from './WaitingGameModal';
import { ReservationModal } from './ReservationModal';
import { CartOrderDrawer } from './CartOrderDrawer';
import { WaiterCallModal } from './WaiterCallModal';
import { CloseAccountModal } from './CloseAccountModal';
import type { MenuItem, QrContext } from '@/types/restaurant';

export function ClientExperience() {
  const searchParams = useSearchParams();
  const { mesas } = useRestaurant();

  // La URL decide automáticamente qué módulo mostrar
  const qrContext: QrContext = useMemo(() => {
    const mesa = searchParams.get('mesa');
    const zona = searchParams.get('zona')?.toLowerCase();
    if (zona === 'barra') {
      return { tipo: 'barra', mesaId: 'BARRA', label: 'Barra' };
    }
    if (mesa) {
      const matched = mesas.find(
        (m) => m.numero.toLowerCase() === mesa.toLowerCase()
      );
      return {
        tipo: 'mesa',
        mesaId: matched ? matched.numero : mesa,
        label: matched ? matched.etiqueta : `Mesa ${mesa}`,
      };
    }
    return { tipo: 'general', label: 'Inicio' };
  }, [searchParams, mesas]);

  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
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

  return (
    <>
      {qrContext.tipo === 'general' ? (
        <HubLanding
          onReservar={() => setReserveOpen(true)}
          onHelpChoose={() => setHelpOpen(true)}
        />
      ) : (
        <InVenueExperience
          qrContext={qrContext}
          onSelectItem={setSelectedItem}
          onOpenCart={() => setCartOpen(true)}
          onOpenHelpChoose={() => setHelpOpen(true)}
          onOpenGame={() => setGameOpen(true)}
          onCallWaiter={() => setWaiterOpen(true)}
          onCloseAccount={() => setCloseAccountOpen(true)}
          onAddedFeedback={showToast}
        />
      )}

      {/* Toast discreto */}
      {toast && (
        <div
          className={`animate-fade-up fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-bg shadow-elevated ${
            qrContext.tipo !== 'general' ? 'bottom-24' : 'bottom-6'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span className="max-w-[240px] truncate">{toast}</span>
        </div>
      )}

      {/* Modales compartidos */}
      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onSelectItem={setSelectedItem}
        onAddedFeedback={showToast}
      />
      <HelpChooseModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        onSelectDecide={() => setDecideOpen(true)}
        onSelectSurprise={() => setSurpriseOpen(true)}
        onSelectChat={() => setChatOpen(true)}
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
    </>
  );
}
