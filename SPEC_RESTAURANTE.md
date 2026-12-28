# SPEC_RESTAURANTE.md — Arquitectura y Contrato de Datos

App web **mobile-first, editorial y minimalista** para restaurantes (**Brasa & Oliva**), diseñada con botones grandes, fotos protagonistas, cambio automático de paleta claro/oscuro según la hora del día y preparación modular para Fase 1 (Clientes), Fase 2 (Encargados) y Fase 3 (Administradores).

---

## 1. Principios de Diseño y UX
- **Mobile-first real:** controles táctiles de al menos `44px–52px`, navegación inferior contextual y hojas modales (`bottom-sheet` en móvil, centradas en escritorio).
- **Fotografía protagonista:** todas las URLs viven centralizadas en `src/data/media.ts` (`MEDIA`). Reemplazar una foto real del local implica cambiar una sola línea.
- **Baja densidad de texto:** descripciones breves (1–2 líneas), etiquetas claras (`Vegano`, `Sin TACC`, `Sin alcohol`, `Para compartir`) y precios destacados.
- **Dos paletas editoriales:**
  - **Claro (día):** lino cálido `#FAF7F2`, superficies `#FFFFFF`, tinta `#1C1917`, acento terracota `#B8532F`, secundario oliva `#3F5A45`.
  - **Oscuro (noche):** espresso obsidiana `#12100E`, superficies `#1C1917`, tinta `#F5EFE6`, acento ámbar brasa `#D98A4E`, secundario salvia `#7A9E7E`.
  - Cambio automático según la hora (`config.tema.horaInicioClaro` / `config.tema.horaInicioOscuro`) + selector manual discreto (`Auto` / `Claro` / `Oscuro`).

---

## 2. Estructura del Proyecto

```text
.
├── SPEC_RESTAURANTE.md           # Este documento (arquitectura y contrato de datos)
├── next.config.mjs               # Next.js 15 App Router (images unoptimized)
├── tailwind.config.ts            # Paletas por variables CSS + darkMode: 'class'
├── tsconfig.json                 # TypeScript estricto con alias @/*
└── src/
    ├── app/
    │   ├── globals.css           # Tokens de color claro/oscuro y utilidades
    │   ├── layout.tsx            # Root layout + RestaurantProvider + lang="es"
    │   ├── page.tsx              # Fase 1: App Clientes (/, /?mesa=12, /?zona=barra)
    │   ├── encargado/page.tsx    # Fase 2: Panel de Encargados
    │   └── admin/page.tsx        # Fase 3: Panel de Administradores
    ├── types/
    │   └── restaurant.ts         # Contrato de datos unificado
    ├── data/
    │   ├── media.ts              # Catálogo centralizado de imágenes placeholder
    │   ├── config.ts             # Config inicial (horarios, WhatsApp, transferencia, FAQ, QR)
    │   ├── menu.ts               # Carta inicial y combos por contexto
    │   ├── game.ts               # Trivia gastronómica (5 preguntas) + cartas de charla
    │   └── seed.ts               # Pedidos y clientes CRM de demostración
    ├── lib/
    │   ├── format.ts             # Formato moneda ARS, horas y portapapeles
    │   ├── status.ts             # Estado abierto/cerrado en vivo + tema automático
    │   ├── whatsapp.ts           # Generadores de mensajes y links de WhatsApp
    │   ├── recommendations.ts    # Cross-sell, Decidí por mí, Sorpréndeme y Chatbot local
    │   └── storage.ts            # Persistencia SSR-safe en localStorage
    ├── context/
    │   └── RestaurantContext.tsx # Estado unificado reactivo + sincronización localStorage
    └── components/
        ├── ui/                   # SafeImage, ModalShell
        ├── layout/               # Navbar, DevContextSwitcher
        ├── client/               # Hero, Combos, Menú vivo, Detalle, Asistentes, Juego,
        │                         # Barra de mesa, Llamar mozo, Cerrar cuenta, Reservas,
        │                         # Carrito/Transferencia, FAQ WhatsApp
        ├── encargado/            # Pedidos/Llamados, Control express, CRM clientes
        └── admin/                # Formulario de configuración centralizada
```

---

## 3. Modelo de Datos Unificado (`src/types/restaurant.ts`)

### 3.1 `menu`
- `MenuCategory`: `'entradas' | 'principales' | 'guarniciones' | 'picadas' | 'bebidas' | 'postres'`
- `DietaryTag`: `'Vegano' | 'Sin TACC' | 'Sin alcohol' | 'Para compartir'`
- `MenuItem`: `{ id, nombre, descripcion, precio, categoria, etiquetas, imagenKey, disponible, tiempoPrepMin?, destacado?, maridajeIds?, perfilSabor? }`
- `ComboOffer`: `{ id, titulo, subtitulo, precio, precioOriginal, contexto: 'general' | 'mesa' | 'barra', imagenKey, itemIds, etiquetas, badge, disponible }`

### 3.2 `mesas/zonas`
- `ZonaTipo`: `'general' | 'mesa' | 'barra'`
- `ReservaZona`: `'Patio/Vereda' | 'Salón' | 'Barra'`
- `Mesa`: `{ id, etiqueta, capacidad, zona: ReservaZona }`
- `QrContext`: `{ tipo: ZonaTipo, mesaId?: string, label: string }`
- `LlamadoMozo`: `{ id, mesaId, motivo, createdAt, resuelto }`

### 3.3 `pedidos`
- `TipoEntrega`: `'mesa' | 'barra' | 'delivery' | 'retiro' | 'comer_en_local'`
- `MetodoPago`: `'efectivo' | 'tarjeta' | 'transferencia'`
- `EstadoPedido`: `'nuevo' | 'en_preparacion' | 'listo' | 'entregado' | 'cerrado'`
- `PedidoItem`: `{ itemId, nombre, cantidad, precioUnitario, notas? }`
- `Pedido`: `{ id, codigo, tipoEntrega, mesaId?, horaExacta?, clienteNombre?, clienteTelefono?, direccionEnvio?, notas?, items, subtotal, costoEnvio, total, metodoPago, requiereFactura?, transferenciaConfirmada?, estado, createdAt }`

### 3.4 `clientes`
- `ClienteCRM`: `{ id, nombre, contacto, visitas, ultimaVisita, notaPreferencia?, frecuente }`

### 3.5 `config`
- `HorarioConfig`: franjas de mediodía/noche y días abiertos.
- `TemaConfig`: `{ horaInicioClaro, horaInicioOscuro }`.
- `DatosTransferencia`: `{ alias, cbu, titular, banco }`.
- `DeliveryConfig`: `{ costoEnvio, envioGratisDesde, tiempoEstimadoMin }`.
- `ZonaQrConfig`: copy y tono adaptable para `mesa` y `barra`.
- `FaqItem`: `{ id, pregunta, respuesta, palabraClave }`.
- `RestaurantConfig`: `{ nombre, tagline, descripcionCorta, historia, direccion, whatsappNumero, googleReviewUrl, demoraEstimadaMin, forzarEstado, horarios, tema, delivery, transferencia, zonasQr, faqs }`.

### 3.6 `imagenes`
- `MediaKey`: unión estricta de claves válidas del objeto `MEDIA` en `src/data/media.ts`.
- Cada entrada tiene `{ url: string; alt: string }`. Al usar `MediaKey` en `MenuItem` y `ComboOffer`, TypeScript impide referencias rotas.

---

## 4. Rutas y Contextos QR

| Ruta | Fase | Propósito |
| --- | --- | --- |
| `/` | Fase 1 | Vista general: hero, estado en vivo, menú, asistentes, reservas, delivery/retiro, FAQ. |
| `/?mesa=12` | Fase 1 | Contexto QR de mesa: combos de principales prioritarios, barra inferior con *Llamar al mozo* (cooldown 60s) y *Cerrar cuenta*. |
| `/?zona=barra` | Fase 1 | Contexto QR de barra: tono ágil, combos y pestañas priorizando bebidas, tragos y picadas. |
| `/encargado` | Fase 2 | Panel operativo: pedidos en vivo, llamados de mozo, control express del menú y CRM liviano. |
| `/admin` | Fase 3 | Configuración centralizada: datos, horarios, tema automático, transferencia, WhatsApp, bot FAQ y zonas QR. |

---

## 5. Persistencia MVP y Evolución a Producción

Claves en `localStorage` (`src/lib/storage.ts`):
- `bo_config_v1` — Configuración del restaurante
- `bo_menu_v1` — Carta viva y disponibilidad
- `bo_combos_v1` — Combos y ofertas por contexto
- `bo_pedidos_v1` — Pedidos locales de mesa, barra, retiro y delivery
- `bo_clientes_v1` — Registro CRM liviano
- `bo_llamados_v1` — Llamados al mozo
- `bo_cart_v1` — Carrito actual del cliente
- `bo_filters_v1` — Últimos filtros de menú aplicados
- `bo_theme_pref_v1` — Preferencia de tema (`auto` | `light` | `dark`)
- `bo_waiter_cooldown_v1` — Marca de tiempo anti-spam de *Llamar al mozo*

**Fronteras preparadas para conectar backend / IA:**
- `src/lib/recommendations.ts` → `replyCartaAssistant()` tiene firma asíncrona-adaptable para reemplazar reglas locales por una llamada a API LLM (OpenAI / Gemini).
- `src/lib/whatsapp.ts` → plantillas puras listas para reutilizar en webhooks de WhatsApp Business API.
- `src/context/RestaurantContext.tsx` → única capa de mutaciones lista para conectarse a Supabase / API REST sin reescribir componentes UI.
