## Why

Hoy toda la administración del aserradero se lleva en cuadernos de papel: stock, ventas, gastos y resumen del mes. Consultar un dato es lento, la información no siempre está a mano y un cuaderno perdido significa perder todo sin respaldo. Esta es la Fase 1 (P0) de Madera-Mark: llevar lo imprescindible del negocio a la nube para que el dueño y el administrador registren y consulten en segundos desde cualquier dispositivo.

Partimos del template `frambuesas-app-nube`, que ya aporta la plomería (auth por contraseña, Prisma + Supabase, timezone de Chile, plata como entero CLP, Server Actions + Zod). El dominio, en cambio, es distinto e invertido: aquí el negocio **produce y vende**, `Cliente` es un **comprador** (no un proveedor), y aparece un concepto que el template no tiene: **stock/inventario**.

## What Changes

- **Nuevo dominio de datos:** se agregan los modelos `ProductoMadera` (catálogo + cantidad en stock), `Venta` y `Gasto`; se adapta `Cliente` de proveedor a comprador (se elimina `precioKiloActual`).
- **Stock de madera:** registrar productos con tipo y medidas (espesor y ancho en **pulgadas**, largo en **metros**), y consultar la cantidad disponible de cada uno.
- **Ventas/pedidos:** registrar una venta de **varias líneas** (cliente + N líneas, cada una con producto/tipo + medida + cantidad + precio) que **descuenta stock** por línea automáticamente.
- **Gastos:** registrar gastos del negocio clasificados por categoría (insumos de máquinas / personal temporal).
- **Resumen del mes:** una pantalla que muestra de un vistazo stock actual, ingresos del mes, gastos del mes y **ganancia**. Decisión del negocio: en P0 la **ganancia = suma de las ventas acumuladas del período** (los gastos se muestran aparte, no se restan todavía).
- **Poda del template:** se retira el dominio frambuesas que no aplica (`Comprobante`/`compras`/`flujo-caja`), conservando la plomería reutilizable.
- **Acceso multiusuario en la nube:** los 2 usuarios entran con la contraseña única ya existente; no se agregan cuentas ni roles (fuera de alcance del PRD). Esto se satisface reutilizando la auth del template, no es una capacidad nueva.

Fuera de alcance de esta fase (P1/P2): facturas y estado de pago, historial de compras por cliente, reportes PDF, aviso de stock bajo y gráficos de tendencia.

## Capabilities

### New Capabilities
- `clientes`: registro mínimo de clientes-compradores (crear, editar, activar/desactivar, listar/buscar) necesario para asociar ventas. El historial completo de compras queda para P1.
- `stock-madera`: catálogo de productos de madera con tipo y medidas (espesor y ancho en pulgadas, largo en metros), y la cantidad disponible en inventario; registrar, editar, ajustar cantidad y consultar.
- `ventas`: registrar ventas/pedidos multi-línea de un cliente que descuentan stock de cada producto vendido, con validación de cantidad disponible por línea.
- `gastos`: registrar gastos del negocio clasificados por categoría (insumos / personal) y consultarlos.
- `resumen-mensual`: pantalla de resumen del mes que agrega stock actual, ingresos, gastos y ganancia, agrupando por mes calendario en hora de Chile.

### Modified Capabilities
<!-- No hay specs previas en openspec/specs/; todo el dominio anterior era frambuesas y no está formalizado como capacidad. Nada que modificar a nivel de requisitos. -->

## Impact

- **Esquema Prisma** (`prisma/schema.prisma`): nuevos modelos `ProductoMadera`, `Venta`, `VentaItem`, `Gasto`; `Cliente` adaptado; nueva migración. Se retiran `Comprobante` y sus índices.
- **Rutas / UI** (`src/app/`): nuevas secciones `stock`, `ventas`, `gastos` y `resumen`; adaptación de `clientes`; se eliminan `compras`, `comprobantes`, `flujo-caja` y la ruta pública `c/[code]`.
- **Server-only** (`src/lib/`): se retiran `comprobante-service`, `comprobante-pdf`, `signed-urls` (PDF vuelve en P2). Se conservan `prisma`, `admin-*`, `timezone`, `login-rate-limit`.
- **Auth y despliegue:** sin cambios; se reutiliza `proxy.ts`, la sesión JWT y el pipeline de Vercel/Supabase. El `matcher` del proxy se actualiza a las nuevas rutas.
- **Chatbot:** queda intacto como plomería reutilizable, pero su repurpose al nuevo dominio no es parte de esta fase.
- **Decisiones cerradas que fijan el esquema:** espesor y ancho en **pulgadas**, largo en **metros**; venta **multi-línea** (`VentaItem`); ganancia = **ventas acumuladas del período**.
