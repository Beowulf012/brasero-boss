# Braseros Hub

# 🔥 PROMPT MAESTRO — APP + WEB TRES BRASEROS

## Versión 2.0 — Completa y sin huecos

---

## 🧠 CONTEXTO GENERAL

Desarrollar una aplicación App + Web (PWA) para una dark kitchen llamada **TRES BRASEROS**.

El sistema debe cubrir:

- Clientes

- Administradores

- Repartidores

- Cocina (tickets)

- Marketing automático

- Delivery propio con futura expansión

Debe ser:

- Escalable

- Segura

- Editable por el administrador

- Optimizada para conversión (ventas)

---

## 🎨 IDENTIDAD VISUAL

- **Estilo:** Premium, moderno, agresivo

- **Colores:**

  - Negro profundo (base)

  - Dorado elegante (acciones principales)

  - Rojo oscuro (acciones críticas)

---

## 🚪 ONBOARDING Y PRIMER ACCESO

### Modelo: Browse First (ver antes de registrarse)

El cliente puede:

- Navegar el menú completo sin cuenta

- Ver precios, toppings y descripciones

- Agregar productos al carrito sin cuenta

El registro se **fuerza únicamente** al intentar confirmar un pedido.

### Pantalla de bienvenida (primer uso)

- Animación corta con logo y tagline

- Botón: **VER MENÚ** (acceso directo sin cuenta)

- Botón secundario: **INICIAR SESIÓN / REGISTRARSE**

- No se muestra en usos posteriores

### Registro / Login

- Teléfono + OTP (SMS)

- Google Sign-In

- Al registrarse se solicita:

  - Nombre

  - Fecha de nacimiento (para cumpleaños)

  - Teléfono (si no se usó para login)

  - Opción de guardar dirección frecuente (opcional, puede hacerlo después)

---

## 👤 TIPOS DE USUARIO

### 1. Cliente

- Registro/login (teléfono + Google)

- Ver menú (sin cuenta)

- Personalizar pedidos

- Guardar favoritos y configuraciones personalizadas

- Hacer pedidos

- Ver estado del pedido en tiempo real

- Ver repartidor en mapa (fase avanzada)

- Recibir promociones automáticas

- Historial de pedidos

- Editar perfil (nombre, teléfono, contraseña, fecha de nacimiento)

- Gestionar direcciones guardadas

### 2. Repartidor

- Registro con documentos (aprobación por admin)

- Ver pedidos disponibles asignados

- Tomar/aceptar pedido

- Ver dirección del cliente con navegación integrada

- **Contactar al cliente directamente** (ver sección CONTACTO REPARTIDOR-CLIENTE)

- Ver historial de entregas

- Panel de bonos y rendimiento

- Activar/desactivar disponibilidad

- Seguimiento GPS activo durante entregas (fase avanzada)

### 3. Administrador

- Crear otros administradores con roles específicos

- Ver métricas y reportes

- Gestionar pedidos en tiempo real

- Gestionar menú (productos, categorías, precios, disponibilidad)

- Gestionar promociones

- Ver y gestionar clientes

- Ver y gestionar repartidores

- Control total del sistema

- Acceso a panel de saturación y control operativo

---

## 🍔 MENÚ

### Características

- Totalmente editable por el admin

- Activar/desactivar productos (visibilidad dinámica inmediata)

- Fotos obligatorias por producto (el admin las sube)

- Descripción corta editable

- Alérgenos configurables por producto (ej: gluten, lácteos, nueces)

- Indicador opcional: 🌶 Picante / 🥩 Proteína extra / etc.

### Categorías

- Hamburguesas

- Combos (activable/desactivable globalmente)

- Burger de la semana (lógica especial — ver sección dedicada)

### Hamburguesas base

- Triple Fuego

- Extrema

- Tercera editable (naming configurable por admin)

### Búsqueda y filtros (cliente)

- Búsqueda por nombre dentro del menú

- Filtro por categoría

- Filtro: sin alérgeno X

---

## 🎮 PERSONALIZACIÓN DE PEDIDOS

El cliente puede:

- Quitar ingredientes (sin costo)

- Añadir toppings (precio dinámico configurable por admin)

- Ver previsualización del pedido en tiempo real con precio actualizado

- Añadir notas especiales (texto libre, máx. 200 caracteres)

### Favoritos y pedidos frecuentes

- Guardar configuraciones personalizadas con nombre propio (ej: "Mi Extrema sin cebolla")

- Acceso rápido desde sección "Mis Favoritos"

- Botón: **PEDIR DE NUEVO** en historial

- Máximo 10 configuraciones guardadas por usuario

---

## 🔥 BURGER DE LA SEMANA (SISTEMA CLAVE)

### Disponibilidad

- Viernes: 200 unidades

- Sábado: 200 unidades

- El admin puede cambiar las cantidades y días desde el panel

### Visual (anclado arriba del menú)

**Estado disponible:**

> "AÚN DISPONIBLE — [Nombre de la burger]"

**Estado agotado:**

> "NO TE PIERDAS LA PRÓXIMA BURGER DE LA SEMANA"

> Subtexto: "Edición limitada"

### Reglas de stock

- No mostrar número de unidades restantes al cliente

- Solo mostrar: disponible / agotado

- El stock se descuenta **únicamente** al confirmarse el pedido (cuando termina la ventana de cancelación de 15 segundos)

- Puede repetirse en el futuro según rendimiento

---

## ⚡ GESTIÓN DE STOCK EN TIEMPO REAL (CARRITO VS PEDIDO)

### Problema clave a resolver

El stock **no se reserva** al agregar al carrito. Solo se confirma al completar el pedido. Esto genera el escenario:

> Cliente A agrega la Burger de la Semana al carrito.

> Cliente B pide la última unidad y la confirma.

> Cliente A intenta confirmar su pedido → el stock ya no existe.

### Solución implementada

#### Durante el proceso de pago (antes de confirmar)

- Al pulsar **REALIZAR PEDIDO**, el sistema verifica stock en tiempo real **antes** de mostrar el popup de confirmación.

- Si el producto ya no está disponible en ese momento:

  > **Alerta de stock agotado:**

  > "😔 Lo sentimos — [Nombre del producto] se agotó justo ahora.

  > Por favor retíralo de tu carrito para continuar."

  > Botón: **IR AL CARRITO**

- El producto se marca visualmente en el carrito como "❌ Agotado" con precio tachado.

- El cliente puede eliminar ese producto y continuar con el resto del pedido.

#### Durante la ventana de 15 segundos

- Si el stock se agota durante el conteo (caso extremadamente raro pero posible con alta concurrencia):

  - Al llegar a 0 segundos, se verifica stock nuevamente antes de confirmar.

  - Si ya no hay stock: el pedido no se procesa, se muestra la alerta y se regresa al carrito.

#### En el menú activo (cliente navegando)

- Si un producto se agota mientras el cliente lo está viendo, la tarjeta del producto se actualiza en tiempo real:

  - Se muestra como "AGOTADO" con overlay oscuro

  - No se puede agregar al carrito

  - Si ya estaba en el carrito: aparece badge "⚠️ Agotado — revisar carrito"

#### Prioridad en concurrencia

- Sistema FIFO (First In, First Out): quien confirma primero, se lleva el stock.

- No hay reserva de carrito. Nunca.

---

## 📍 DIRECCIONES DEL CLIENTE

### Flujo de ingreso de dirección

Al confirmar pedido (primer pedido o sin dirección guardada):

1. Mapa interactivo con pin arrastrable (Google Maps SDK)

2. Autocompletado de dirección por texto

3. Campo opcional: **Referencias** (ej: "Casa azul, portón negro, timbre roto")

4. Campo opcional: **Nombre del lugar** (ej: "Casa", "Trabajo", "Casa de mi mamá")

5. Opción: **Guardar esta dirección** (para futuros pedidos)

### Gestión de direcciones guardadas

- Máximo 5 direcciones guardadas

- El cliente puede:

  - Nombrarlas

  - Editarlas

  - Eliminarlas

  - Establecer una como predeterminada

### Validación de zona de reparto

- Al ingresar la dirección, el sistema valida si está dentro de la zona activa

- Si está fuera de zona:

  > "📍 Lo sentimos, tu dirección está fuera de nuestra zona de reparto por ahora."

  > Botón: **NOTIFICARME CUANDO LLEGUEMOS** (captura el email/teléfono)

- Si está en zona límite: puede mostrarse un costo de delivery diferenciado (fase escalable)

---

## 🛒 PROCESO DE PEDIDO (FLUJO COMPLETO)

### Paso 1 — Construir pedido

- El cliente navega el menú y arma su pedido

- Personaliza ingredientes y toppings

- Agrega notas especiales si lo desea

### Paso 2 — Carrito

El cliente ve:

- Lista de productos con personalizaciones

- Precio por producto

- Toppings adicionales con precio

- Costo de delivery

- Subtotal y total

- Campo de cupón de descuento (si aplica)

- Selección o confirmación de dirección de entrega

- Método de pago seleccionado

### Paso 3 — Confirmación

Botón: **REALIZAR PEDIDO**

Antes de mostrar el popup:

- Verificación de stock en tiempo real

- Si hay conflicto → alerta (ver sección de stock)

**Popup de confirmación:**

> "¿Confirmas tu pedido? Una vez iniciado, no podrá cancelarse."

> Botón: **SÍ, CONFIRMAR** | Botón: **VOLVER**

### Paso 4 — Ventana de cancelación (15 segundos)

- Pantalla con contador regresivo: 15 → 0

- Texto: "Puedes cancelar antes de que se procese tu pedido"

- Botón: **CANCELAR PEDIDO** (rojo, visible)

- Estado del pedido: `pendiente_temporal`

- Durante este estado: NO se imprime, NO va a cocina, NO se descuenta stock, NO se asigna repartidor

**Si el cliente cancela:**

- Estado → `cancelado_previo`

- Regresa al carrito con productos intactos

- Nota interna: se registra la cancelación (máx. 3 cancelaciones por día por usuario antes de restricción)

**Si termina el tiempo sin cancelar:**

- Estado → `confirmado`

- Se descuenta stock

- Se imprime ticket en cocina

- Se envía a cocina

- Se notifica al admin

- Mensaje al cliente: *"🔥 Braseros en marcha. Tu pedido ha sido recibido."*

### Paso 5 — Seguimiento del pedido

El cliente ve en pantalla el estado actual:

- 🟡 **Recibido** — Preparando tu pedido

- 🔴 **En cocina** — Tus braseros están encendidos

- 🛵 **En camino** — [Nombre del repartidor] está en ruta

- ✅ **Entregado** — ¡Buen provecho!

---

## 💳 PAGOS

### Métodos aceptados (configurables por admin)

- Pago en efectivo al repartidor

- Tarjeta de crédito/débito en línea (Stripe o MercadoPago — elegir por región)

- Pago con billetera digital (fase futura)

### Flujo de cobro

- El cobro en línea se **autoriza** al confirmar el pedido (al terminar los 15 segundos)

- El cobro en efectivo se registra manualmente por el repartidor al entregar

- Si el pago en línea falla:

  > "⚠️ No pudimos procesar tu pago. Revisa los datos de tu tarjeta o elige otro método."

  > El pedido NO se crea hasta que el pago sea exitoso.

### Reembolsos

- Solo el admin puede emitir reembolsos desde el panel

- Casos elegibles: pedido no entregado, producto incorrecto, pedido cancelado después de confirmado por falla del sistema

- El reembolso se devuelve al mismo método de pago (1-5 días hábiles para tarjeta)

- Para efectivo: se gestiona manualmente (anotación en el sistema)

### Seguridad de pagos

- Datos de tarjeta nunca almacenados en el sistema (tokenización vía Stripe/MercadoPago)

- PCI-DSS compliance delegado al procesador de pagos

---

## 🛵 SISTEMA DE REPARTIDORES

### Registro y aprobación

El repartidor ingresa:

- Nombre completo

- Foto de perfil

- Número de teléfono

- INE / Identificación oficial (foto)

- Licencia de conducir (si aplica)

- Foto del vehículo + placa

- CLABE o cuenta para pagos (fase de nómina)

El admin revisa y aprueba o rechaza con motivo.

### Disponibilidad

- El repartidor puede activar/desactivar su disponibilidad con un toggle

- Si está inactivo, no le llegan pedidos

- Si está activo sin recibir pedidos por más de 60 minutos, el sistema le pregunta: "¿Sigues disponible?"

### Flujo de asignación de pedido

1. Pedido confirmado → sistema busca repartidores disponibles

2. Se notifica al repartidor más cercano (o disponible si no hay GPS activo aún)

3. El repartidor tiene **90 segundos** para aceptar

4. Si no acepta en 90 segundos → se pasa al siguiente repartidor disponible

5. Si ningún repartidor acepta en 5 minutos → el admin recibe alerta crítica

### Rechazo de pedidos

- Un repartidor puede rechazar un pedido

- Si rechaza más de 3 pedidos consecutivos → alerta al admin y se le pregunta si sigue disponible

- El rechazo queda registrado en su historial

### Flujo durante la entrega

1. Repartidor acepta → pedido se bloquea para otros repartidores

2. Repartidor va a la cocina a recoger

3. Confirma recogida en app: **"RECOGÍ EL PEDIDO"**

4. Estado del pedido → `en camino`

5. Repartidor llega al cliente

6. Confirma entrega en app: **"PEDIDO ENTREGADO"**

7. Estado del pedido → `entregado`

8. El cliente recibe notificación de entrega

### Abandono de pedido activo

Si un repartidor abandona un pedido una vez aceptado:

- Puede reportarlo desde la app: "No puedo entregar este pedido" + motivo

- El pedido regresa a estado `en espera de repartidor`

- El admin recibe alerta inmediata

- Se intenta reasignar automáticamente

- Si no hay repartidor disponible → el admin gestiona manualmente (contacto con cliente, reembolso si aplica)

- El abandono queda registrado. Más de 2 abandonos al mes → revisión por admin

### Bonos y rendimiento

- Panel del repartidor muestra:

  - Entregas del día / semana / mes

  - Calificación promedio

  - Bono por meta (configurable por admin, ej: +$X al completar 20 entregas/semana)

  - Historial de pagos

---

## 📞 CONTACTO REPARTIDOR ↔ CLIENTE

### Durante la entrega activa, el repartidor puede contactar al cliente:

**Opción 1 — WhatsApp directo**

- Botón en la app del repartidor: **"CONTACTAR POR WHATSAPP"**

- Abre WhatsApp con el número del cliente precargado

- Mensaje predeterminado opcional: *"Hola, soy tu repartidor de TRES BRASEROS. Estoy en camino."*

**Opción 2 — Llamada directa**

- Botón: **"LLAMAR AL CLIENTE"**

- Llama al número registrado del cliente directamente desde la app

### Privacidad

- El número del cliente solo es visible para el repartidor **mientras el pedido esté activo (en camino)**

- Una vez marcado como `entregado`, el número desaparece del panel del repartidor

- El cliente también puede ver el nombre del repartidor asignado y tiene un botón: **"CONTACTAR A MI REPARTIDOR"** (WhatsApp o llamada, misma lógica)

### Desde el lado del cliente

- Durante el estado `en camino`, aparece en la pantalla de seguimiento:

  - Nombre y foto del repartidor

  - Botón: **"CONTACTAR REPARTIDOR"** (WhatsApp / Llamada)

  - Esta opción desaparece al marcar entregado

---

## 🖨️ SISTEMA DE COCINA

- Pedido confirmado → impresión automática de ticket

- Compatible con impresora térmica (ej: Epson TM-T20, Star Micronics)

- Ticket incluye:

  - Número de pedido

  - Productos y personalizaciones

  - Notas especiales del cliente

  - Hora del pedido

  - Tipo: Delivery / Para llevar (fase futura)

### Fallo de impresora

- Si la impresora no responde al intentar imprimir:

  - El pedido sigue creándose en el sistema (no se bloquea)

  - El admin y la pantalla de cocina reciben alerta: **"⚠️ Error de impresora — pedido #XXX"**

  - El pedido aparece en pantalla de cocina digital como respaldo

  - El admin puede reimprimir manualmente desde el panel

### Pantalla de cocina (display digital)

- Vista de todos los pedidos activos en tiempo real

- Columnas: Recibido → En preparación → Listo para repartidor

- El cocinero puede mover el pedido entre estados desde la pantalla (touch o click)

- Alerta sonora al llegar un nuevo pedido

---

## 📦 CONTROL OPERATIVO (ADMIN)

### Modo saturación

- El admin puede pausar la recepción de pedidos temporalmente

- Mientras está activo, el cliente ve:

  > "⏸️ Estamos al máximo de capacidad ahora mismo. Vuelve en unos minutos."

- Puede programarse para desactivarse automáticamente después de X minutos

### Límite de pedidos simultáneos

- El admin configura el máximo de pedidos activos al mismo tiempo (ej: 15)

- Al alcanzar el límite, se activa automáticamente el modo saturación

- El admin recibe notificación antes de llegar al límite (al 80%)

### Tiempo estimado de entrega

- Configurable por admin (ej: "40-55 minutos")

- Se muestra al cliente en el menú y al confirmar pedido

- Puede cambiar en tiempo real (el admin lo actualiza según la situación)

---

## 🚨 CASOS LÍMITE Y GESTIÓN DE ERRORES

| Escenario | Respuesta del sistema |

|---|---|

| Stock se agota mientras el cliente tiene el producto en carrito | Alerta al intentar confirmar; producto marcado como agotado en carrito |

| Stock se agota durante la ventana de 15 segundos | Verificación al finalizar conteo; pedido no procesado si no hay stock; alerta y regreso al carrito |

| Dos clientes confirman el mismo producto al mismo tiempo (race condition) | Sistema FIFO; el segundo recibe alerta de stock agotado; su pedido no se procesa |

| Pago en línea fallido | El pedido no se crea; se muestra error y se pide reintentar o cambiar método |

| Impresora sin respuesta | Pedido sigue; alerta al admin; respaldo en pantalla de cocina digital |

| Repartidor abandona pedido activo | Alerta al admin; reasignación automática o manual; cliente notificado |

| Ningún repartidor disponible por más de 5 minutos | Alerta crítica al admin; cliente informado del retraso |

| Cliente cancela más de 3 veces en un día | Bloqueo temporal de 24 horas para cancelar; mensaje explicativo |

| Dirección del cliente fuera de zona | No permite completar el pedido; muestra mensaje y opción de ser notificado |

| App sin conexión (cliente) | Los datos del carrito se guardan localmente; al recuperar conexión, se sincroniza |

| Admin desactiva un producto que está en carritos activos | El producto se marca como agotado en todos los carritos activos con badge de advertencia |

| El pedido lleva más de X minutos sin repartidor asignado | Alerta al admin con el tiempo transcurrido |

| Cliente intenta pedir con cuenta restringida | Mensaje claro del motivo de la restricción y canal de soporte |

---

## 💰 PROMOCIONES AUTOMÁTICAS

### Fidelidad

- 6ª compra confirmada → recompensa configurable (descuento, producto gratis, etc.)

- El cliente ve un indicador de progreso: "Te faltan X pedidos para tu recompensa 🔥"

### Cumpleaños

- En la fecha de nacimiento registrada → cupón de burger gratis (o descuento configurable)

- Notificación enviada el día de cumpleaños

### Inactividad

- Sin pedidos en 60 días → notificación + 10% de descuento

- El cupón tiene una vigencia configurable (ej: 7 días)

### Cupones manuales

- El admin puede generar cupones de descuento:

  - Por monto fijo o porcentaje

  - Con fecha de vencimiento

  - Con límite de usos total o por usuario

  - Para todos los clientes o individuales

### Canal de notificaciones

- Sistema integrado con **OneSignal**

- Notificaciones push (app)

- SMS opcionales (para OTP y alertas críticas)

- Historial de notificaciones enviadas visible en panel admin

---

## ⭐ CALIFICACIONES Y RESEÑAS

### Flujo post-entrega

- 10 minutos después de marcado como `entregado`, el cliente recibe notificación:

  > "¿Cómo estuvo tu pedido? 🔥"

- Calificación: 1-5 estrellas

- Comentario opcional (texto libre)

- Calificación específica opcional: comida / tiempo de entrega / repartidor

### Uso de calificaciones

- El admin ve el promedio general y por repartidor

- Calificaciones bajas generan alerta al admin

- Los repartidores pueden ver su promedio en su panel

- No se publican reseñas públicamente (uso interno operativo)

---

## 📊 PANEL ADMINISTRADOR

### Dashboard principal

- Ventas del día / semana / mes (gráficas)

- Pedidos activos en tiempo real

- Pedidos entregados hoy

- Repartidores activos ahora

- Productos más vendidos

- Clientes nuevos vs recurrentes

### Gestión de pedidos

- Ver todos los pedidos (filtros por estado, fecha, repartidor)

- Ver detalle de cada pedido

- Cambiar estado manualmente

- Reimprimir ticket

- Emitir reembolso

### Gestión de menú

- Crear / editar / eliminar productos

- Subir/cambiar fotos

- Activar / desactivar productos y categorías

- Editar precios

- Gestionar toppings y precios de personalizaciones

- Gestionar Burger de la Semana (stock, días, nombre)

### Gestión de clientes

- Ver lista de clientes

- Ver historial de pedidos por cliente

- Identificar clientes top (por frecuencia o monto)

- Aplicar o revocar restricciones

- Emitir cupones individuales

### Gestión de repartidores

- Ver todos los repartidores

- Aprobar / rechazar registros

- Ver documentos subidos

- Ver historial y calificaciones

- Configurar metas de bonos

- Desactivar repartidores

### Gestión de promociones

- Crear / editar / eliminar cupones y reglas de promociones

- Ver uso de cada promoción

### Configuración general

- Horario de atención (la app puede mostrar "cerrado" automáticamente fuera de horario)

- Costo de delivery (editable)

- Tiempo estimado de entrega (editable)

- Zonas de reparto

- Datos del negocio (nombre, teléfono, WhatsApp de soporte)

- Activar / desactivar métodos de pago

### Exportación de datos

- Exportar reportes de ventas en CSV / Excel

- Exportar lista de clientes

- Exportar historial de pedidos (filtros por fecha)

---

## 💬 SOPORTE AL CLIENTE

- Botón flotante visible en toda la app: **"Soporte"** → abre WhatsApp directo con número del negocio

- Mensaje predeterminado: *"Hola, necesito ayuda con mi pedido #[número automático si hay pedido activo]"*

- Sección de Preguntas Frecuentes (FAQ) editable por admin

- Desde el historial de pedidos: botón **"Problema con este pedido"** → abre WhatsApp con el número del pedido precargado

---

## 🔐 SEGURIDAD

- Roles y permisos diferenciados (cliente, repartidor, admin, superadmin)

- Autenticación con OTP por SMS (no solo contraseña)

- Tokens de sesión con expiración

- Datos de pago nunca almacenados (tokenización)

- Número de teléfono del cliente solo visible para repartidor asignado y solo durante la entrega activa

- Protección contra abuso de cancelaciones (máx. 3/día)

- Protección contra spam de pedidos (límite de pedidos simultáneos por cuenta)

- Logs de actividad de administradores

- Backups automáticos de base de datos (Supabase)

- HTTPS obligatorio en toda la plataforma

---

## 🌐 ASPECTOS LEGALES Y REGULATORIOS

- Pantalla de Términos y Condiciones al registrarse (aceptación obligatoria)

- Política de Privacidad accesible desde la app

- Consentimiento para recibir notificaciones de marketing (opt-in)

- Los menores de edad no deberían poder registrarse (verificación por fecha de nacimiento)

- Cumplimiento con regulación local de datos personales (ej: LFPDPPP en México)

---

## 📍 DELIVERY Y ZONAS (ESCALABLE)

- **Inicio:** una sede, zona fija

- **Fase 2:** múltiples zonas con tarifas diferenciadas

- **Fase 3:** múltiples sedes con menús y repartidores independientes por sede

- **Futuro:** integración con plataformas externas (Rappi, Uber Eats) como canal adicional (no reemplaza el canal propio)

---

## ⚙️ TECNOLOGÍA

| Componente | Tecnología |

|---|---|

| Backend / Base de datos | Supabase (PostgreSQL + Auth + Realtime + Storage) |

| App / Web (PWA) | FlutterFlow |

| Notificaciones push | OneSignal |

| Pagos | Stripe o MercadoPago (según región) |

| Mapas y geocodificación | Google Maps SDK |

| Impresión térmica | Epson SDK / Star Micronics (compatible con ESC/POS) |

| SMS / OTP | Twilio o similar |

### Consideraciones técnicas clave

- La pantalla de cocina debe funcionar en tablet o monitor con conexión estable

- La app del repartidor debe funcionar offline temporalmente (buffer de GPS, sincronización al recuperar señal)

- Las actualizaciones de stock y estado de pedidos deben usar **Realtime** de Supabase para ser instantáneas

- La PWA debe ser instalable en iOS y Android como app nativa

---

## 🎯 OBJETIVO FINAL

Crear una plataforma que:

- **Venda sin fricción** — el cliente llega, ve, pide en menos de 2 minutos

- **Automatice marketing** — recompensas, cumpleaños, reactivación sin intervención humana

- **Controle operaciones** — cocina, repartidores, stock, en un solo lugar

- **Proteja el negocio** — pagos seguros, datos protegidos, abuso prevenido

- **Escale sin rehacerse** — arquitectura preparada para múltiples sedes y zonas

---

## 💣 RESUMEN EJECUTIVO

Esto no es una app de delivery.

👉 Es un **sistema operativo completo** para una dark kitchen premium:

- Motor de ventas con experiencia de compra sin fricción

- Sistema de cocina con tickets físicos y pantalla digital de respaldo

- Red de repartidores con gestión, bonos y comunicación integrada

- CRM automático que retiene y reactiva clientes

- Panel de control total para el negocio en tiempo real

**Stack:** Supabase + FlutterFlow + OneSignal + Stripe/MercadoPago + Google Maps

---

*TRES BRASEROS — Prompt Maestro v2.0*

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/89b9f867-9be6-4836-9a71-8928e80c6634).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
