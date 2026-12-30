'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bike,
  QrCode,
  Settings,
  Users,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { PedidosTab } from '@/components/encargado/PedidosTab';
import { MenuExpressTab } from '@/components/encargado/MenuExpressTab';
import { MesasQrTab } from '@/components/encargado/MesasQrTab';
import { ClientesCrmTab } from '@/components/encargado/ClientesCrmTab';

type TabId = 'salon' | 'delivery' | 'mesas' | 'stock' | 'clientes';

export default function EncargadoPage() {
  const [tab, setTab] = useState<TabId>('salon');

  const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'salon', label: 'Salón / Mesas', icon: Utensils },
    { id: 'delivery', label: 'Delivery / Retiros', icon: Bike },
    { id: 'mesas', label: 'Mesas y QRs', icon: QrCode },
    { id: 'stock', label: 'Stock rápido', icon: UtensilsCrossed },
    { id: 'clientes', label: 'Clientes', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-bg pb-16 print:bg-white print:pb-0">
      <Navbar
        backHref="/"
        pageLabel="Encargados"
        rightSlot={
          <Link
            href="/admin"
            className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-elevated"
          >
            <Settings className="h-4 w-4 text-accent" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        }
      />

      <main className="mx-auto max-w-5xl px-4 pt-6 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Tablero del día
            </h1>
            <p className="text-sm text-muted">
              Salón, delivery, mesas y QRs, stock/precios y clientes frecuentes.
            </p>
          </div>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
            Interno
          </span>
        </div>

        {/* Pestañas simples */}
        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1 print:hidden">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition ${
                  active
                    ? 'border-ink bg-ink text-bg shadow-sm'
                    : 'border-border bg-surface text-ink hover:bg-elevated'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'salon' && <PedidosTab scope="salon" />}
        {tab === 'delivery' && <PedidosTab scope="externos" />}
        {tab === 'mesas' && <MesasQrTab />}
        {tab === 'stock' && <MenuExpressTab />}
        {tab === 'clientes' && <ClientesCrmTab />}
      </main>
    </div>
  );
}
