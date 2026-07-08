## Context

Madera-Mark parte del repositorio del template `frambuesas-app-nube`. La plomería es reutilizable casi entera (auth por contraseña única, Prisma 7 + adapter-pg sobre Supabase, `timezone.ts` para hora de Chile, plata como entero CLP, patrón Server Action + Zod + `redirect(?ok/?error)`, pipeline Vercel + `baseline-prisma.mjs`). El dominio, en cambio, es distinto e invertido: el negocio **produce y vende**, `Cliente` pasa a ser un **comprador**, y aparece un concepto ausente en el template: **stock/inventario**.

Decisiones de negocio ya cerradas por el usuario, que fijan el esquema:
- **Medidas en dos unidades:** espesor y ancho en **pulgadas**, largo en **metros** (con decimales, p. ej. "2x5 pulgadas x 3,20 m").
- **Ganancia = suma de las ventas acumuladas del período** (los gastos se muestran aparte, no se restan en P0).
- **Venta multi-línea:** una venta normalmente lleva varios productos (distinto tipo y/o medida) a la vez; se modela con una tabla `VentaItem`.

Es un proyecto nuevo con una base de datos Supabase nueva (sin datos legados que preservar), lo que da libertad para rehacer el esquema desde cero.

## Goals / Non-Goals

**Goals:**
- Definir el modelo de datos P0 (`ProductoMadera`, `Cliente` adaptado, `Venta`, `Gasto`) y cómo se persiste el stock.
- Fijar cómo una venta descuenta stock de forma segura.
- Fijar cómo se calcula el resumen mensual reutilizando el patrón de hora de Chile del template.
- Delimitar qué se poda del template y qué se conserva.

**Non-Goals:**
- Facturas, estado de pago e historial de compras por cliente (P1).
- Reportes PDF, aviso de stock bajo y gráficos (P2).
- Cuentas de usuario o roles: los 2 usuarios comparten la contraseña única existente.
- Libro de movimientos de inventario con auditoría por transacción (posible mejora futura).
- Repurpose del chatbot al nuevo dominio.

## Decisions

### 1. Esquema de datos (Prisma)

Esquema propuesto (nombres de campos definitivos a afinar en implementación):

```prisma
model Cliente {
  id               String   @id @default(cuid())
  rut              String   @unique
  nombre           String
  telefonoWhatsapp String
  activo           Boolean  @default(true)
  notas            String?
  ventas           Venta[]
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
}

model ProductoMadera {
  id            String   @id @default(cuid())
  tipo          String            // p. ej. "Pino", "Roble"
  espesorPulg   Float             // pulgadas
  anchoPulg     Float             // pulgadas
  largoMetros   Float             // metros, admite decimales (3.20)
  precioUnit    Int               // CLP entero, precio de referencia
  cantidad      Int      @default(0)   // stock disponible actual
  activo        Boolean  @default(true)
  ventaItems    VentaItem[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model Venta {
  id          String   @id @default(cuid())
  clienteId   String
  montoTotal  Int               // suma de los subtotales de sus líneas
  createdAt   DateTime @default(now())
  cliente     Cliente     @relation(fields: [clienteId], references: [id])
  items       VentaItem[]
  @@index([createdAt])
  @@index([clienteId, createdAt])
}

model VentaItem {
  id          String   @id @default(cuid())
  ventaId     String
  productoId  String
  cantidad    Int
  precioUnit  Int               // CLP entero, snapshot al momento de la venta
  subtotal    Int               // cantidad * precioUnit
  venta       Venta          @relation(fields: [ventaId], references: [id], onDelete: Cascade)
  producto    ProductoMadera @relation(fields: [productoId], references: [id])
  @@index([ventaId])
}

model Gasto {
  id          String   @id @default(cuid())
  categoria   String            // "insumos" | "personal"
  descripcion String
  monto       Int               // CLP entero
  createdAt   DateTime @default(now())
  @@index([createdAt])
}
```

Se conserva el modelo `MensajeChat` del template (plomería del chatbot). Se eliminan `Comprobante` y `precioKiloActual`.

Las medidas van en dos unidades por decisión de negocio: `espesorPulg` y `anchoPulg` en pulgadas, `largoMetros` en metros (Float, admite decimales como 3,20). La UI las muestra en el formato "espesor x ancho pulgadas x largo m" (p. ej. "2x5 pulgadas x 3,20 m"). En los formularios, la coma decimal chilena se normaliza a punto antes de validar con Zod.

**Alternativa considerada:** medidas como una sola etiqueta de texto (`"2x5x3.2"`). Se descarta: campos numéricos separados permiten filtrar/ordenar y sumar más adelante sin re-parsear texto.

### 2. El stock vive como un campo `cantidad` en `ProductoMadera`, no como libro de movimientos

Para P0 el stock es un contador mutable en el producto. Registrar una venta lo descuenta; ajustar producción/conteo lo modifica directamente.

**Alternativa considerada:** una tabla `MovimientoStock` (entradas/salidas) que derive la cantidad por suma. Da historial y auditoría, pero es más código y más consultas para un negocio de ~10 clientes/mes. Se pospone a P1/P2. El campo `cantidad` es suficiente para cumplir los requisitos P0.

### 3. La venta multi-línea valida y descuenta stock dentro de una transacción Prisma

Una `Venta` se compone de una o más `VentaItem` (cliente + N líneas, cada una producto + cantidad + precio). El registro corre en `prisma.$transaction`: (a) crea la `Venta`, (b) por cada línea crea el `VentaItem` y descuenta el stock de su producto con un `update` condicional. Si cualquier línea no tiene stock suficiente, la transacción aborta y no se modifica ningún inventario.

Para evitar carreras entre ventas simultáneas, el descuento de cada línea usa una condición sobre el stock disponible (por ejemplo `updateMany` con `where: { id, cantidad: { gte: cantidadLínea } }`) y se verifica que haya afectado una fila; si afecta cero, se aborta la transacción por stock insuficiente. Si un mismo producto aparece en dos líneas, se agregan sus cantidades antes de validar/descontar para no sobrevender. Con 2 usuarios el riesgo real es bajo, pero la condición lo cubre sin costo.

### 4. Precio unitario se guarda como snapshot en cada `VentaItem`

`VentaItem.precioUnit` copia el precio del producto al momento de vender (editable en el formulario) y `subtotal = cantidad * precioUnit`; `Venta.montoTotal` es la suma de los subtotales. Así, cambiar luego el precio de referencia del producto no altera las ventas históricas ni el resumen de meses pasados.

### 5. Resumen mensual reutiliza el patrón de hora de Chile del template

La ganancia del mes = suma de `Venta.montoTotal` del período; los gastos = suma de `Gasto.monto`; el stock actual = suma/lista de `ProductoMadera.cantidad`. Como Postgres guarda `createdAt` en UTC, se replica el patrón de `flujo-caja`: consultar una ventana UTC con holgura (±18h) alrededor del mes y luego filtrar/agrupar por las partes de fecha en hora de Chile (`getChileDateParts`), nunca agrupando `createdAt` UTC directo.

### 6. Auth y despliegue se reutilizan sin cambios de fondo

Se mantienen `proxy.ts`, la sesión JWT (`admin-session.ts`), `requireAdmin()` y el rate-limit. Solo se actualiza el `matcher` del proxy a las nuevas rutas (`/`, `/stock/*`, `/ventas/*`, `/gastos/*`, `/clientes/*`, `/resumen/*`). La contraseña única compartida satisface "2 usuarios con acceso completo" del PRD; no se agregan cuentas ni roles.

### 7. Poda del template

Se eliminan: `Comprobante` (modelo y migración de origen), `src/app/compras`, `src/app/comprobantes`, `src/app/flujo-caja`, `src/app/c/[code]`, `src/app/clientes/[id]/comprobantes`, `comprobante-service.ts`, `comprobante-pdf.ts`, `signed-urls.ts`. El helper `formatCLP` se rescata a un nuevo `src/lib/format.ts` (junto a `formatMedida`) y se elimina `comprobante-ui.ts`. Se conservan: `prisma.ts`, `admin-*`, `timezone.ts`, `login-rate-limit.ts`, `supabase-admin.ts` (vuelve a usarse en P2 para PDF).

**Desviación respecto al plan inicial (decidida en implementación):** el chatbot **se retira en P0** en lugar de "quedar intacto". Sus herramientas (`src/lib/chatbot/tools.ts`) consultan directamente `prisma.comprobante`, `kilos` y `precioKiloActual`; al eliminar el modelo `Comprobante` no compilan, y repurposearlas al dominio madera está fuera de alcance. Por eso se eliminan `src/app/chatbot`, `src/lib/chatbot`, `src/lib/chat-historial.ts`, el modelo `MensajeChat` y el `<ChatbotGate />` del layout. `scripts/check-chatbot-readonly.mjs` se conserva y sigue pasando (sin carpetas de chatbot no encuentra escrituras). La re-incorporación del chatbot, ya adaptado a madera, será un cambio posterior.

### 8. Migraciones: init nuevo sobre DB nueva

Al ser un proyecto y una base nuevos, se rehace el esquema y se genera una migración inicial limpia (se descartan las migraciones frambuesas de origen). El script `baseline-prisma.mjs` se conserva para el flujo de deploy, pero como la DB nueva arranca vacía, `prisma migrate deploy` aplica el init sin necesidad de baseline. Las migraciones `enable_rls_and_restrict_public_access` y `protect_prisma_migrations` se re-crean apuntando a las nuevas tablas para mantener el modelo de seguridad (RLS + REVOKE a `anon`/`authenticated`).

## Risks / Trade-offs

- **Stock sin historial de movimientos** → Aceptable en P0; el campo `cantidad` cumple los requisitos. Mitigación: dejar la puerta abierta a `MovimientoStock` en P1 sin romper datos (la cantidad actual pasaría a ser el saldo inicial).
- **Ganancia = ventas (ignora costos y gastos)** → Puede leerse como "utilidad" y confundir. Mitigación: etiquetar la cifra claramente como "Ventas del mes / Ganancia (ventas acumuladas)" y mostrar los gastos al lado; revisar la fórmula en una fase posterior (pregunta abierta del PRD).
- **Carrera de stock entre ventas simultáneas** → Con 2 usuarios el riesgo es bajo. Mitigación: descuento condicional dentro de la transacción (Decisión 3).
- **Cambio de precio del producto** → Mitigado guardando el precio como snapshot en la venta (Decisión 4).
- **Poda incompleta del template** deja rutas muertas o referencias colgando → Mitigación: actualizar el `matcher` del proxy y `next build` + `tsc --noEmit` como red de seguridad antes de dar por cerrada la fase.

## Migration Plan

1. Crear proyecto y base Supabase nuevos; configurar `.env.local` y variables en Vercel.
2. Reescribir `prisma/schema.prisma` con los modelos P0; regenerar cliente.
3. Rehacer migraciones: init limpio + RLS/REVOKE + protección de `_prisma_migrations`.
4. Podar el dominio frambuesas y actualizar el `matcher` del proxy.
5. Implementar por orden de dependencias (ver tasks.md): esquema → stock → gastos → clientes → ventas → resumen.
6. Verificar con `npm run build` y `npx tsc --noEmit`; desplegar en Vercel.

**Rollback:** al ser greenfield, revertir = redeploy del commit anterior; la base nueva no tiene datos que preservar durante la fase.

## Open Questions

- **Unidades de medida (resuelto):** espesor y ancho en pulgadas, largo en metros con decimales.
- **Venta multi-línea (resuelto):** una venta lleva varias líneas vía `VentaItem`; cada línea elige producto (tipo + medida) + cantidad + precio.
- **¿Los ajustes de stock necesitan registrar motivo/quién?** P0 no lo pide; se relaciona con el futuro libro de movimientos.
- **¿El precio de venta se maneja por unidad o podría depender del largo/volumen?** P0 usa precio por unidad (snapshot editable por línea); revisar si en el futuro conviene precio por metro o por volumen.
