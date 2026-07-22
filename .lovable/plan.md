# Plan: dejar TRES BRASEROS 100% operativo

Objetivo: que cualquier persona pueda abrir la app, registrarse, hacer un pedido, recibirlo con código de 4 dígitos al estilo Rappi, y que tú y tu personal lo gestionen sin bugs.

## 1. Arreglar errores actuales de arranque
- `Failed to fetch dynamically imported module: /@id/virtual:tanstack-start-client-entry` y `Failed to fetch` repetidos → revisar `src/start.ts`, `src/router.tsx` y `src/routes/__root.tsx` tras los últimos cambios (middleware `attachSupabaseAuth`, listeners de auth) y dejar el bootstrap limpio.
- `Invalid Refresh Token` → endurecer `onAuthStateChange` en `__root.tsx` (filtrar eventos, no invalidar queries en `SIGNED_OUT`) y limpiar storage cuando el refresh token caduca.
- Warning de TanStack sobre `AuthPage` exportado desde `src/routes/auth.tsx` → quitar el export nombrado para no romper code-splitting.
- Revisar que `src/routes/_authenticated/route.tsx` exista y sea el gate único (sin gates duplicados que provoquen loops).

## 2. App del repartidor (`/repartidor`)
- Ruta protegida bajo `_authenticated` solo para rol `repartidor` (y `super_admin`/`admin` para pruebas).
- Lista de pedidos asignados con estado `camino`, datos del cliente, dirección, teléfono y total a cobrar.
- Botón "Recoger pedido" → marca `recogido_at` y pasa a `camino`.
- Pantalla de entrega: input de 4 dígitos.
  - Validación server-side vía `createServerFn` (`validateDeliveryCode`): compara con `orders.delivery_code`, incrementa contador de intentos (`delivery_code_attempts`), bloquea tras 5 intentos fallidos y notifica al admin.
  - Si correcto → habilita botón "Marcar entregado" que setea `status='entregado'` y `delivered_at=now()`.
- Geolocation: `navigator.geolocation.watchPosition` cada 15s → server fn `updateRiderLocation` que escribe `staff_members.last_lat/last_lng/last_location_at`. Se detiene al cerrar sesión o terminar turno.

## 3. Tracking del cliente
- En `/cart` tras confirmar pedido y en una nueva vista `/pedido/$orderId`:
  - Mostrar código de 4 dígitos grande, estado en vivo (realtime de `orders`), nombre y foto del repartidor asignado.
  - Mapa con última ubicación del repartidor (realtime de `staff_members`). Usar Leaflet + OpenStreetMap (sin API key).
  - Botón "Regenerar código" deshabilitado salvo solicitud al admin (según decisión previa).

## 4. Visibilidad multi-tienda en admin
- Migración: añadir política RLS en `orders` para que admins de tienda solo vean `orders.store_id IN (SELECT store_id FROM staff_members WHERE user_id = auth.uid())`. Super admin ve todo.
- Aplicar mismo filtro en exports (Excel/PDF/Word/CSV) ya implementados.
- En la pestaña "Pedidos completados" del admin, agrupar por tienda y permitir filtrar.

## 5. Flujo completo de pedido end-to-end (verificación)
1. Cliente entra → `/menu` → agrega productos → `/cart` → confirma (genera pedido `pendiente_aprobacion` + código 4 dígitos).
2. Admin aprueba → `aprobado` → `cocina` → `listo` → asigna repartidor → `camino`.
3. Repartidor ve pedido, recoge, viaja (envía GPS), llega.
4. Cliente le dicta código → repartidor lo ingresa → validado → marca entregado.
5. Pedido pasa a histórico, visible solo para admin de la tienda + super admin, descargable.

## 6. Pulido para que el app sea lanzable
- Configurar provider Google en Auth (vía `configure_social_auth`) para que el botón de Google funcione sin "Unsupported provider".
- Validar que email/contraseña funcionen sin necesidad de confirmación previa adicional (mantener confirmación por email estándar).
- Quitar cualquier mock restante y reemplazar por queries reales.
- Smoke test con Playwright: registro → login → pedido → aprobación → entrega con código.
- Revisar linter de Supabase y arreglar warnings críticos.

## Detalles técnicos
- Nuevos archivos: `src/routes/_authenticated/repartidor.tsx`, `src/routes/pedido.$orderId.tsx`, `src/lib/rider.functions.ts`, `src/lib/orders.functions.ts` (validateDeliveryCode, updateRiderLocation, regenerateCode).
- Migración SQL: columnas `delivery_code_attempts int default 0`, `delivery_code_blocked boolean default false`, `recogido_at timestamptz`, índice por `store_id`, RLS multi-tienda en `orders` y `staff_members`.
- Realtime: `ALTER PUBLICATION supabase_realtime ADD TABLE staff_members;` si no estaba.
- Mapa: instalar `leaflet` y `react-leaflet`.
- Limpiar listener global de auth en `__root.tsx` para evitar loops de refresh.

## Fuera de alcance (avisar al usuario)
- Rediseño visual "futurista hamburguesería" completo (lo haremos en un turno aparte enfocado en UI).
- Notificaciones push reales (WhatsApp / SMS) — requieren proveedor externo y secretos.

¿Apruebas para implementar todo esto en este turno?