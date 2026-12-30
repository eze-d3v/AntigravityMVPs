'use client';

import React, { useState } from 'react';
import {
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { AuthFallbackNotice } from '@/components/ui/AuthFallbackNotice';
import { ADMIN_EMAIL, type SignInResult } from '@/lib/firebase';

export function EncargadosTeamSection() {
  const {
    authReady,
    currentUser,
    isOwnerAdmin,
    encargados,
    signInWithGoogle,
    signOutUser,
    addEncargado,
    removeEncargado,
  } = useRestaurant();

  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);

  const handleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthFallback(null);
    try {
      const res = await signInWithGoogle();
      if (!res.user) setAuthFallback(res);
    } finally {
      setSigningIn(false);
    }
  };

  const handleAdd = async () => {
    if (submitting || !email.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await addEncargado(email, nombre);
      if (!res.ok) {
        setError(res.error ?? 'No se pudo autorizar el correo.');
        return;
      }
      setEmail('');
      setNombre('');
    } catch {
      setError('No se pudo guardar el encargado. Verificá tu conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="equipo"
      className="mb-6 space-y-4 rounded-3xl border border-olive/35 bg-surface p-5 shadow-soft sm:p-6 print:hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
            <Users className="h-5 w-5 text-olive" />
            Equipo de Encargados autorizados
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Agregá los correos de Google (ej. el Gmail de tu celular o del
            encargado de turno) que pueden atender pedidos y llamados en{' '}
            <strong>/encargado</strong>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-olive-soft px-3 py-1 text-[11px] font-bold text-olive">
          <ShieldCheck className="h-3.5 w-3.5" />
          Tiempo real
        </span>
      </div>

      {authReady && !isOwnerAdmin ? (
        <div className="rounded-2xl border border-border bg-elevated p-4">
          {!currentUser ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">
                Iniciá sesión como{' '}
                <strong className="text-ink">{ADMIN_EMAIL}</strong> para agregar
                o quitar correos de encargados.
              </p>
              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignIn}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {signingIn ? 'Conectando...' : 'Conectar como Administrador'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">
                Estás con <strong className="text-ink">{currentUser.email}</strong>.
                Para administrar la lista de encargados entrá con{' '}
                <strong className="text-ink">{ADMIN_EMAIL}</strong>.
              </p>
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  await handleSignIn();
                }}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-bg"
              >
                <LogOut className="h-3.5 w-3.5" />
                Cambiar cuenta
              </button>
            </div>
          )}
          {authFallback && (
            <div className="mt-3">
              <AuthFallbackNotice
                fallback={authFallback}
                onRetry={handleSignIn}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Formulario para autorizar un nuevo correo */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_180px_auto]">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAdd();
                }
              }}
              placeholder="Correo Gmail del encargado (ej: celular@gmail.com)"
              className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAdd();
                }
              }}
              placeholder="Nombre / Dispositivo"
              className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              disabled={submitting || !email.trim()}
              onClick={handleAdd}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-olive px-4 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Agregando...' : 'Autorizar correo'}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}

          {/* Lista de cuentas autorizadas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-2xl border border-border bg-elevated px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-bold text-ink">{ADMIN_EMAIL}</span>
                <span className="ml-2 rounded-full bg-olive-soft px-2 py-0.5 text-[10px] font-bold uppercase text-olive">
                  Dueño / Principal
                </span>
              </div>
              <span className="text-[11px] text-muted">Siempre activo</span>
            </div>

            {encargados.map((staff) => (
              <div
                key={staff.email}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-bg px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-ink">{staff.email}</span>
                  {staff.nombre && (
                    <span className="ml-2 text-muted">· {staff.nombre}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void removeEncargado(staff.email);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-[11px] font-semibold text-muted hover:border-red-500/40 hover:text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
