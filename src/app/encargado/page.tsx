'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardList,
  Settings,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { PedidosTab } from '@/components/encargado/PedidosTab';
import { MenuExpressTab } from '@/components/encargado/MenuExpressTab';
import { ClientesCrmTab } from '@/components/encargado/ClientesCrmTab';

type TabId = 'pedidos' | 'menu' | 'clientes';

export default function EncargadoPage() {
  const [tab, setTab] = useState<TabId>('pedidos');

  const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'pedidos', label: 'Pedidos y llamados', icon: ClipboardList },
    { id: 'menu', label: 'Control express', icon: UtensilsCrossed },
    { id: 'clientes', label: 'Clientes (CRM)', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-bg pb-16">
      <Navbar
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

      <main className="mx-auto max-w-5xl px-4 pt-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a la carta cliente
            </Link>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Panel de Encargados
            </h1>
            <p className="text-sm text-muted">
              Fase 2 · Operativa diaria, disponibilidad y clientes frecuentes (datos locales MVP).
            </p>
          </div>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
            Fase 2
          </span>
        </div>

        {/* Selector de tabs */}
        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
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

        {tab === 'pedidos' && <PedidosTab />}
        {tab === 'menu' && <MenuExpressTab />}
        {tab === 'clientes' && <ClientesCrmTab />}
      </main>
    </div>
  );
}
