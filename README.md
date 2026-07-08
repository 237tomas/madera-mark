# Madera-Mark

Aplicación web para la gestión administrativa de un aserradero (banco aserradero) que produce madera redimensionada y la vende a clientes. Reemplaza los cuadernos de papel: stock, ventas, gastos y resumen del mes, todo en la nube y accesible desde teléfono o computador.

La app permite:

- Registrar y consultar el **stock de madera** (tipo, medidas y cantidad disponible).
- Registrar **ventas** de varios productos a un cliente, descontando stock automáticamente.
- Registrar **gastos** del negocio (insumos de máquinas, personal temporal).
- Ver un **resumen del mes**: stock actual, ingresos, gastos y ganancia.
- Gestionar la lista de **clientes** compradores.

**Convención de medidas:** el espesor y el ancho de la madera van en **pulgadas** y el largo en **metros** (ej.: "2x5 pulgadas x 3,20 m"). **Ganancia** (P0) = suma de las ventas del período; los gastos se muestran aparte.

## Stack

- Next.js 16 · React 19 · TypeScript · Tailwind CSS 4
- Prisma 7 · PostgreSQL en Supabase
- Desplegado en Vercel

## Requisitos

- Node.js compatible con Next.js 16.
- Proyecto en Supabase (PostgreSQL).
- Proyecto en Vercel conectado al repositorio.
- Variables de entorno configuradas.

## Variables de entorno

Copia el archivo de ejemplo y complétalo:

```bash
cp .env.example .env.local
```

Requeridas: `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `ADMIN_PASSWORD` (≥11 caracteres), `ADMIN_SESSION_SECRET` (≥32 caracteres). Opcional: `DATABASE_CA_CERT` (PEM de la CA de Supabase para validar TLS de verdad). Detalle en [`docs/vercel-supabase-setup.md`](docs/vercel-supabase-setup.md).

## Desarrollo local

```bash
npm install                                          # instala dependencias y genera el cliente Prisma
npx prisma migrate deploy                            # aplica las migraciones a tu base
npm run dev                                          # http://localhost:3000
```

## Base de datos

El esquema está en `prisma/schema.prisma`. Modelos: `Cliente`, `ProductoMadera`, `Venta`, `VentaItem`, `Gasto`.

```bash
npx prisma migrate dev --name <nombre>   # crear + aplicar una migración local
npx prisma migrate deploy                # aplicar migraciones (también en el build)
```

Las migraciones habilitan RLS y revocan privilegios a los roles `anon`/`authenticated`: las tablas solo se acceden desde el servidor vía Prisma con `DATABASE_URL`. Nunca expongas la base al cliente.

## Scripts

```bash
npm run dev      # servidor local
npm run lint     # ESLint
npm run build    # baseline-prisma + prisma generate + build de Next.js
npm run start    # iniciar build de producción
```

No hay suite de tests ni script de typecheck; usa `npx tsc --noEmit`. El `npm run build` completo corre `baseline-prisma`, que necesita `DATABASE_URL` en vivo; sin base, verifica con `npx tsc --noEmit` + `npx eslint` + `npx next build`.

## Autenticación

Acceso administrativo por **contraseña única** (los 2 usuarios la comparten), sin cuentas ni roles. La sesión se guarda en una cookie firmada (JWT, 12h). Configura `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` en `.env.local` y en Vercel.

## Despliegue en Vercel

1. Conecta el repositorio en Vercel.
2. Configura las variables de entorno.
3. Asegúrate de que Supabase tenga la base creada (las migraciones se aplican en el build).
4. Define `NEXT_PUBLIC_APP_URL` con la URL final de producción.

Guía paso a paso: [`docs/vercel-supabase-setup.md`](docs/vercel-supabase-setup.md).
