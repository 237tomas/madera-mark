## 1. Cimientos y poda del template

- [ ] 1.1 Crear proyecto y base de datos Supabase nuevos; configurar `.env.local` y variables en Vercel (reusar `.env.example` como guía) — **requiere credenciales del usuario**
- [x] 1.2 Rebrand mínimo: nombre en `package.json`, título/metadata de la app y textos de marca de frambuesas → Madera-Mark
- [x] 1.3 Podar el dominio frambuesas: eliminar `src/app/compras`, `src/app/comprobantes`, `src/app/flujo-caja`, `src/app/c/[code]`, `src/app/clientes/[id]/comprobantes`, libs de comprobante/signed-urls, y retirar el chatbot (acoplado al modelo Comprobante)
- [x] 1.4 Actualizar el `matcher` de `src/proxy.ts` a las nuevas rutas (`/`, `/stock`, `/ventas`, `/gastos`, `/clientes`, `/resumen`)
- [x] 1.5 Confirmar que la app compila con el dominio podado antes de agregar modelos (`npx tsc --noEmit`) — verificado tras adaptar clientes en G5

## 2. Esquema de datos y migraciones

- [x] 2.1 Reescribir `prisma/schema.prisma`: `Cliente` adaptado (sin `precioKiloActual`), `ProductoMadera` (espesor/ancho en pulgadas, `largoMetros`), `Venta` + `VentaItem`, `Gasto`; eliminar `Comprobante` y `MensajeChat` (chatbot retirado)
- [x] 2.2 Rehacer migraciones: init limpio (`20260707000000_init`) generado offline con `prisma migrate diff --from-empty --to-schema`; se aplicará con `migrate deploy` sobre la base nueva
- [x] 2.3 Re-crear las migraciones de seguridad (RLS + REVOKE a `anon`/`authenticated` sobre `Cliente`/`ProductoMadera`/`Venta`/`VentaItem`/`Gasto`, y protección de `_prisma_migrations`); `baseline-prisma.mjs` actualizado al nuevo init
- [x] 2.4 Regenerar el cliente Prisma (postinstall) y verificar imports desde `@/generated/prisma/client`

## 3. Stock de madera

- [x] 3.1 Server Actions de `stock` (crear producto, editar, ajustar cantidad, activar/desactivar) con validación Zod y `requireAdmin()`
- [x] 3.2 Página `/stock`: listado con tipo, medidas en pulgadas, precio y cantidad disponible
- [x] 3.3 Formulario de alta/edición de producto (espesor y ancho en pulgadas, largo en metros con decimales, precio unitario, cantidad inicial); normalizar coma decimal a punto y mostrar medida como "2x5 pulgadas x 3,20 m"
- [x] 3.4 Acción y UI de ajuste de cantidad, sin permitir stock negativo
- [x] 3.5 Verificar escenarios de la spec `stock-madera` (alta, consulta, ajuste al alza y a la baja)

## 4. Gastos

- [x] 4.1 Server Action de `gastos` (crear) con categoría (`insumos`/`personal`), descripción y monto; validación Zod y `requireAdmin()`
- [x] 4.2 Página `/gastos`: formulario de registro + listado ordenado por fecha descendente
- [x] 4.3 Verificar escenarios de la spec `gastos` (alta válida, monto/categoría inválidos, listado)

## 5. Clientes

- [x] 5.1 Adaptar Server Actions de `clientes` a comprador (crear/editar/activar-desactivar), quitando campos frambuesas
- [x] 5.2 Página `/clientes`: listado + búsqueda por nombre/RUT ignorando tildes y mayúsculas (reusar normalización del template)
- [x] 5.3 Formulario de alta/edición con RUT único (manejar `P2002`)
- [x] 5.4 Verificar escenarios de la spec `clientes` (alta, RUT duplicado, búsqueda con tildes, desactivar)

## 6. Ventas

- [x] 6.1 Server Action de `ventas` que crea la `Venta` con sus `VentaItem` y descuenta stock por línea dentro de `prisma.$transaction` con descuento condicional (agrega cantidades si un producto se repite; aborta toda la venta si alguna línea no tiene stock)
- [x] 6.2 Página `/ventas`: formulario con selección de cliente activo y líneas dinámicas (agregar/quitar); cada línea elige producto (tipo + medida), cantidad y precio unitario editable con default del producto; más listado de ventas
- [x] 6.3 Cálculo y guardado de `subtotal` + snapshot de `precioUnit` por línea y `montoTotal` como suma de subtotales
- [x] 6.4 Verificar escenarios de la spec `ventas` (venta multi-línea con descuento por producto, una sola línea, cliente ausente o venta sin líneas, una línea supera el stock → rechazo completo)

## 7. Resumen del mes

- [x] 7.1 Lógica de agregación del mes en curso reutilizando `timezone.ts` (ventana UTC con holgura + filtrado por partes de fecha de Chile)
- [x] 7.2 Página `/resumen`: tarjetas con stock actual, ingresos del mes, gastos del mes y ganancia (= suma de ventas del período)
- [x] 7.3 Etiquetar la ganancia claramente como ventas acumuladas y mostrar los gastos por separado (sin restarlos)
- [x] 7.4 Verificar escenarios de la spec `resumen-mensual` (mes con y sin movimientos, ganancia = ventas, agrupación en hora de Chile)

## 8. Cierre y verificación

- [x] 8.1 Revisar navegación/home hacia las nuevas secciones y responsividad móvil (acceso desde teléfono)
- [x] 8.2 `npx tsc --noEmit` + `npx eslint` + `npx next build` sin errores (el `npm run build` completo incluye `baseline-prisma`, que requiere `DATABASE_URL` en vivo)
- [ ] 8.3 Desplegar en Vercel y validar acceso en la nube por los 2 usuarios con la contraseña única — **requiere credenciales del usuario**
- [x] 8.4 Actualizar `CLAUDE.md`/`README.md` al nuevo dominio Madera-Mark
