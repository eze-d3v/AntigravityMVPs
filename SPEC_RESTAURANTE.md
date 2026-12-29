# SPEC_RESTAURANTE.md — Arquitectura en 4 Módulos y Contrato de Datos

App web **mobile-first** para restaurantes (**Brasa & Oliva**), diseñada con el principio **"compleja por dentro, simple por fuera"**: cada persona ve únicamente lo que necesita en ese momento, dividida en 4 módulos/rutas independientes que comparten una única base de datos y configuración.

---

## 1. Arquitectura de 4 Módulos

| Módulo | Ruta | Qué ve el usuario | Acción principal |
| --- | --- | --- | --- |
| **1. Hub de entrada** | `/` | Hero limpio, estado en vivo (abierto/cerrado + demora) y **solo 3 botones grandes**: *Ver la carta / Pedir para llevar*, *Reservar mesa* y *Ayudame a elegir*. | Elegir intención sin saturar. |
| **2. Experiencia en el local** | `/?mesa=12` y `/?zona=barra` | La URL decide la vista. Menú filtrado por `zonas` (`salon` o `barra`), combos contextuales, juego de espera discreto y **una barra inferior translúcida** con **Mozo** y **Cuenta**. | Pedir / llamar al mozo. |
| **3. Encargos y Delivery** | `/pedir` | Selector *Retiro en local* / *Delivery*, menú filtrado por `delivery`, carrito persistente y **cierre guiado en 3 pasos** (1. horario/dirección → 2. cotización y transferencia copiable → 3. WhatsApp). Incluye *Reservas* y *FAQ*. | Cerrar el pedido. |
| **4. Operación y Admin** | `/encargado` y `/admin` | **Invisibles para clientes** (solo acceso por URL directa). Tablero de *Salón / Mesas*, *Delivery / Retiros*, *Stock rápido* (switch ON/OFF, precio, demora), *CRM liviano*, configuración central y **QRs imprimibles**. | Operar y mantener. |

### Reglas de simplicidad visual
- **Un solo menú, varias vistas:** todos los ítems viven en `INITIAL_MENU` (`src/data/menu.ts`) con el campo `zonas: ('salon' | 'barra' | 'delivery')[]`.
- **Tarjetas limpias:** cada tarjeta del menú muestra **solo foto, nombre y precio**. Descripción, etiquetas, aclaraciones, maridajes y botón *Agregar* se abren en el sheet modal al tocar la tarjeta.
- **Sin links internos visibles:** ni `/` ni `/?mesa=` ni `/?zona=barra` ni `/pedir` muestran enlaces a `/encargado` ni `/admin` (en desarrollo existe el selector flotante `DEV`).

---

## 2. Estructura del Proyecto

```text
src/
├── app/
│   ├── globals.css                    # Variables claro/oscuro y estilos base + print
│   ├── layout.tsx                     # RootLayout + RestaurantProvider + DevContextSwitcher
│   ├── page.tsx                       # Entrada dinámica: Hub (/) o Salón (?mesa= / ?zona=barra)
│   ├── pedir/page.tsx                 # Módulo 3: Take Away, Delivery, 3 pasos, Reservas y FAQ
│   ├── encargado/page.tsx             # Módulo 4a: Salón, Delivery, Stock rápido y CRM
│   └── admin/page.tsx                 # Módulo 4b: Config central + Generador de QRs imprimibles
├── types/restaurant.ts                # Contrato unificado (incluye MenuZona)
├── data/
│   ├── media.ts                       # Catálogo centralizado de imágenes placeholder
│   ├── config.ts                      # Config inicial (horarios, WhatsApp, transferencia, FAQ, QR)
│   ├── menu.ts                        # Carta unificada con etiquetas `zonas`
│   ├── game.ts                        # Trivia express + cartas de charla
│   └── seed.ts                        # Pedidos y clientes CRM de demostración
├── lib/                               # format, status, whatsapp, recommendations, storage
├── context/RestaurantContext.tsx      # Estado global reactivo + persistencia localStorage
└── components/
    ├── ui/                            # SafeImage, ModalShell
    ├── layout/                        # Navbar, DevContextSwitcher
    ├── client/
    │   ├── HubLanding.tsx             # Módulo 1: Hub limpio con 3 botones grandes
    │   ├── InVenueExperience.tsx      # Módulo 2: Experiencia Mesa / Barra
    │   ├── HelpChooseModal.tsx        # Hub "Ayudame a elegir" (Decidí / Sorpréndeme / Chat)
    │   ├── GuidedCheckoutModal.tsx    # Cierre guiado en 3 pasos para /pedir
    │   ├── LiveMenuSection.tsx        # Tarjetas limpias (foto, nombre, precio) + filtros por zona
    │   └── ...                        # ItemDetail, Combos, Asistentes, Juego, Mozo, Cuenta, etc.
    ├── encargado/                     # PedidosTab (por scope), MenuExpressTab, ClientesCrmTab
    └── admin/                         # QrGeneratorSection (QRs imprimibles con qrcode.react)
```

---

## 3. Contrato de Datos (`src/types/restaurant.ts`)

- **`MenuZona`:** `'salon' | 'barra' | 'delivery'`
- **`MenuItem`:** `{ id, nombre, descripcion, precio, categoria, zonas, etiquetas, imagenKey, disponible, tiempoPrepMin?, destacado?, maridajeIds?, perfilSabor? }`
- **`ComboOffer`:** `{ id, titulo, subtitulo, precio, precioOriginal, contexto, imagenKey, itemIds, etiquetas, badge, disponible }`
- **`Pedido`:** `{ id, codigo, tipoEntrega, mesaId?, horaExacta?, clienteNombre?, clienteTelefono?, direccionEnvio?, notas?, items, subtotal, costoEnvio, total, metodoPago, requiereFactura?, transferenciaConfirmada?, estado, createdAt }`
- **`ClienteCRM`:** `{ id, nombre, contacto, visitas, ultimaVisita, notaPreferencia?, frecuente }`
- **`RestaurantConfig`:** `{ nombre, tagline, descripcionCorta, historia, direccion, whatsappNumero, googleReviewUrl, demoraEstimadaMin, forzarEstado, horarios, tema, delivery, transferencia, zonasQr, faqs }`
- **`MEDIA` (`src/data/media.ts`):** catálogo tipado `Record<MediaKey, { url, alt }>`.
