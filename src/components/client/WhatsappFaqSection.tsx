'use client';

import React, { useState } from 'react';
import { ChevronDown, MessageCircle, MessagesSquare } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { buildWhatsAppUrl, formatFaqWhatsApp } from '@/lib/whatsapp';

export function WhatsappFaqSection() {
  const { config } = useRestaurant();
  const [openId, setOpenId] = useState<string | null>(config.faqs[0]?.id ?? null);

  return (
    <section className="mx-auto max-w-5xl px-4 pb-14">
      <div className="rounded-[2rem] border border-border bg-surface p-5 shadow-soft sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-olive">
              <MessagesSquare className="h-4 w-4" />
              Respuestas rápidas · WhatsApp
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight">
              ¿Tenés alguna duda?
            </h2>
          </div>

          <a
            href={buildWhatsAppUrl(
              config.whatsappNumero,
              `Hola ${config.nombre}! Tengo una consulta.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#25D366] px-4 text-sm font-bold text-stone-950 transition hover:brightness-95"
          >
            <MessageCircle className="h-4 w-4" />
            Escribir por WhatsApp
          </a>
        </div>

        <div className="space-y-2.5">
          {config.faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className="overflow-hidden rounded-2xl border border-border bg-bg"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-ink"
                >
                  <span>{faq.pregunta}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted transition ${
                      isOpen ? 'rotate-180 text-accent' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-border/70 px-4 py-3 text-sm leading-relaxed text-muted">
                    <p>{faq.respuesta}</p>
                    <a
                      href={buildWhatsAppUrl(
                        config.whatsappNumero,
                        formatFaqWhatsApp(faq, config)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Preguntar esto por WhatsApp
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
