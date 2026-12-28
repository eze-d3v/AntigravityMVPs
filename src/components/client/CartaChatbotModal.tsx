'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { replyCartaAssistant } from '@/lib/recommendations';
import { ModalShell } from '@/components/ui/ModalShell';
import { SafeImage } from '@/components/ui/SafeImage';
import type { MenuItem } from '@/types/restaurant';

interface ChatMessage {
  id: string;
  role: 'bot' | 'user';
  text: string;
  items?: MenuItem[];
  quickReplies?: string[];
}

interface CartaChatbotModalProps {
  open: boolean;
  onClose: () => void;
  onSelectItem: (item: MenuItem) => void;
}

export function CartaChatbotModal({
  open,
  onClose,
  onSelectItem,
}: CartaChatbotModalProps) {
  const { menu, config } = useRestaurant();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'bot',
      text: `¡Hola! Soy el asistente de carta de ${config.nombre}. Contame qué te gustaría comer o elegí un atajo.`,
      quickReplies: [
        'Opciones Sin TACC',
        'Algo vegano',
        'Tragos y picadas',
        '¿Qué me recomendás?',
      ],
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = (raw: string) => {
    const text = raw.trim();
    if (!text) return;

    const reply = replyCartaAssistant(text, menu, config);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text },
      {
        id: `b-${Date.now() + 1}`,
        role: 'bot',
        text: reply.text,
        items: reply.suggestedItems,
        quickReplies: reply.quickReplies,
      },
    ]);
    setInput('');
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Asistente de carta"
      subtitle="Recomendaciones al instante (listo para conectar IA)"
      maxWidthClass="max-w-lg"
    >
      <div className="flex h-[68vh] max-h-[560px] flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'rounded-br-sm bg-accent text-white'
                    : 'rounded-bl-sm border border-border bg-elevated text-ink'
                }`}
              >
                {msg.role === 'bot' && (
                  <span className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-accent">
                    <Sparkles className="h-3 w-3" />
                    Sommelier virtual
                  </span>
                )}
                {msg.text}
              </div>

              {msg.items && msg.items.length > 0 && (
                <div className="mt-2 grid w-full max-w-[92%] grid-cols-1 gap-2 sm:grid-cols-2">
                  {msg.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectItem(item);
                      }}
                      className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface p-2 text-left transition hover:border-accent"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                        <SafeImage
                          mediaKey={item.imagenKey}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">
                          {item.nombre}
                        </p>
                        <p className="text-xs font-bold text-accent">
                          {formatPrice(item.precio)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.quickReplies.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      onClick={() => sendMessage(qr)}
                      className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent hover:bg-accent-soft hover:text-accent"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 border-t border-border bg-surface p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribí ej: algo vegano, sin TACC, tragos..."
            className="h-12 flex-1 rounded-2xl border border-border bg-bg px-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Enviar consulta"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-white transition hover:bg-accent-hover"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>
    </ModalShell>
  );
}
