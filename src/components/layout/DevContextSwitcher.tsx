'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ClipboardList,
  Globe,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Utensils,
  Wine,
  X,
} from 'lucide-react';

/**
 * Selector discreto SOLO EN MODO DESARROLLO para probar rápido:
 * vista general (/), mesa (/?mesa=12), barra (/?zona=barra), /encargado y /admin.
 */
export function DevContextSwitcher() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  const links = [
    { href: '/', label: 'Hub /', icon: Globe },
    { href: '/?mesa=12', label: 'Mesa 12', icon: Utensils },
    { href: '/?zona=barra', label: 'Barra', icon: Wine },
    { href: '/pedir', label: 'Pedir / Delivery', icon: ShoppingBag },
    { href: '/encargado', label: 'Encargado', icon: ClipboardList },
    { href: '/admin', label: 'Admin', icon: Settings },
  ];

  return (
    <div className="fixed left-3 top-20 z-40 print:hidden">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Selector de modo (solo desarrollo)"
          className="flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-2.5 py-1.5 text-[11px] font-semibold text-muted shadow-soft backdrop-blur transition hover:border-accent hover:text-ink"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-accent" />
          DEV
        </button>
      ) : (
        <div className="animate-fade-up w-44 rounded-2xl border border-border bg-surface/95 p-2 shadow-elevated backdrop-blur">
          <div className="mb-1.5 flex items-center justify-between px-2 pt-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Probar modo
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-0.5 text-muted hover:bg-elevated hover:text-ink"
              aria-label="Cerrar selector dev"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {links.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href.split('?')[0] && !item.href.includes('?');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink hover:bg-elevated'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
