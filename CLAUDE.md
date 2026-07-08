# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

> The line above imports `AGENTS.md`, which warns that this is **Next.js 16** with breaking changes from older versions. Read the relevant guide in `node_modules/next/dist/docs/` before writing framework code.

## What this is

**Madera-Mark** — Spanish-language web app to run the administration of a small sawmill (aserradero) that produces redimensioned lumber and **sells** it to customers. It replaces paper notebooks: register/query lumber **stock**, register **ventas** (sales), register **gastos** (expenses), and see a monthly **resumen** (stock, income, expenses, profit). Two users (owner + admin) share a single password; ~10 customers/month. UI text and route names are in Spanish.

This project was bootstrapped from the `frambuesas-app-nube` template and reuses its plumbing (auth, Prisma + Supabase, Chile timezone, money-as-integer CLP, Server Actions). The **domain is different and inverted**: here the business sells, `Cliente` is a **buyer** (not a supplier), and there is an inventory concept the template lacked. The P0 change that built this domain lives in `openspec/changes/archive/` (once archived) / `openspec/changes/p0-gestion-aserradero/`.

**Domain decisions that shape the schema:**
- Lumber measures use **two units**: `espesorPulg` and `anchoPulg` in **inches**, `largoMetros` in **meters** (decimals, e.g. 3,20). Displayed as "2x5 pulgadas x 3,20 m" via `formatMedida` (`src/lib/format.ts`).
- A **venta is multi-line** (`Venta` + `VentaItem`): one sale carries several products (different type/measure), each line = product + quantity + unit price (snapshot).
- **Profit (`ganancia`) = accumulated sales of the period** (sum of `Venta.montoTotal`); expenses are shown separately and NOT subtracted (business decision for P0).

## Commands

```bash
npm run dev            # local dev server (http://localhost:3000)
npm run lint           # ESLint (eslint-config-next flat config)
npm run build          # check-chatbot-readonly + baseline-prisma + prisma generate + next build
npm run start          # run production build
npm run check:chatbot  # legacy read-only guard (currently a no-op: no chatbot dirs)
```

There is **no test suite** and no typecheck script; run `npx tsc --noEmit` for a type check. Lint a single directory with `npx eslint src/app/ventas`. `npm run build` runs `baseline-prisma.mjs`, which needs a live `DATABASE_URL`; without a DB, verify with `npx tsc --noEmit` + `npx eslint` + `npx next build` (dynamic pages aren't executed at build time).

Prisma:
```bash
npx prisma generate --schema prisma/schema.prisma   # regenerate client after schema edits
npx prisma migrate dev --name <name>                # create + apply a migration locally (needs DB)
npx prisma migrate deploy                            # apply migrations (also run by build)
# Offline SQL for a migration (no DB): prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script
```

## Architecture

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Prisma 7 · Supabase (Postgres) · deployed on Vercel. Import alias: `@/*` → `src/*`.

**Data flow — server-only, no client-side DB access.** All mutations are Server Actions (`"use server"` files named `actions.ts`); there is no REST/API layer for the browser. The browser never talks to Supabase or Postgres directly (see security below).

**Domain models** (`prisma/schema.prisma`):
- **`Cliente`** — a buyer: `rut` (unique), `nombre`, `telefonoWhatsapp`, `activo`, `notas`. Has many `Venta`.
- **`ProductoMadera`** — a catalog+inventory row: `tipo`, `espesorPulg`/`anchoPulg` (inches), `largoMetros` (meters), `precioUnit` (int CLP), `cantidad` (current stock as a simple balance), `activo`.
- **`Venta`** — a sale: `clienteId`, `montoTotal` (int CLP), and `items`.
- **`VentaItem`** — a sale line: `productoId`, `cantidad`, `precioUnit` (snapshot), `subtotal`. Cascade-deleted with its `Venta`.
- **`Gasto`** — an expense: `categoria` ("insumos" | "personal"), `descripcion`, `monto` (int CLP).

**Key server modules:**
- **`src/lib/prisma.ts`** — lazy singleton `PrismaClient` behind a `Proxy`, using the `@prisma/adapter-pg` driver adapter over a `pg` connection. Generated client lives in **`src/generated/prisma/`** (checked in) — import from `@/generated/prisma/client`, not `@prisma/client`. TLS: `DATABASE_CA_CERT` (root CA at `prisma/certs/`) enables real validation; otherwise Supabase prod relaxes SSL.
- **`src/lib/format.ts`** — `formatCLP` (money) and `formatMedida` (lumber measure label). Money is stored as integer CLP; `espesor`/`ancho`/`largo` are floats.
- **`src/lib/timezone.ts`** — `getChileDateParts`, `chileDateToUtc`, `CHILE_TIME_ZONE = America/Santiago`. Single source of truth for local dates.

**Routes** (`src/app/`, all protected + `export const dynamic = "force-dynamic"`): `/` (panel), `/stock` (+ `/stock/nuevo`, `/stock/[id]/editar`), `/ventas`, `/gastos`, `/clientes` (+ `/nuevo`, `/[id]/editar`), `/resumen`, plus `/login` + `/logout`.

**Ventas — stock decrement is transactional.** `src/app/ventas/actions.ts` `crearVenta` runs in `prisma.$transaction`: it aggregates quantities per product (a product may repeat across lines), decrements each with a **conditional** `updateMany({ where: { id, cantidad: { gte } }, data: { cantidad: { decrement } } })`, and aborts the whole sale (rollback) if any `count === 0` (insufficient stock). The client form (`venta-form.tsx`) manages dynamic lines and serializes them into a hidden `itemsJson` field.

**Resumen — Chile-time monthly aggregation.** `src/app/resumen/page.tsx` reuses the template's pattern: query a ±18h-padded UTC window around the month, then filter/sum by Chile date parts (`getChileDateParts`) — never bucket `createdAt` UTC directly. `ganancia = sum(Venta.montoTotal)`; gastos shown separately.

**Next.js redirect footgun:** `redirect()` throws internally, so never call it inside a `try` whose `catch` would swallow it. Put `redirect()` after the `try` (success) or only inside `catch` (error) — see the existing actions.

## Auth

Password-based single-admin auth (both users share it); no user accounts or roles.

- **`src/proxy.ts`** — Next.js 16 middleware (this version names the file `proxy.ts`, not `middleware.ts`). Its `matcher` gates `/`, `/clientes/*`, `/stock/*`, `/ventas/*`, `/gastos/*`, `/resumen/*`, redirecting unauthenticated requests to `/login`.
- **`src/lib/admin-session.ts`** — signs/verifies a JWT (jose, HS256) in the `frambuesas_admin_session` httpOnly cookie, 12h expiry. Requires `ADMIN_SESSION_SECRET` (≥32 chars).
- **`src/lib/admin-auth.ts`** — `matchesAdminPassword` (constant-time compare against `ADMIN_PASSWORD`, ≥11 chars) and **`requireAdmin()`**, which redirects to `/login` if unauthenticated. Call `requireAdmin()` at the top of every Server Action and protected page — the proxy is defense-in-depth, not the only check.
- **`src/lib/login-rate-limit.ts`** — in-memory, best-effort brute-force limiter (8 fails / 15 min, keyed by `x-forwarded-for`). Per-process only; a speed bump, not a guarantee.

## Security model

The app is the only trusted path to the data. Migrations `..._enable_rls_and_restrict_public_access` and `..._protect_prisma_migrations` **enable Postgres RLS and REVOKE all privileges from the `anon`/`authenticated` roles** on all domain tables (`Cliente`, `ProductoMadera`, `Venta`, `VentaItem`, `Gasto`). So Supabase's Data API / any browser-side Supabase client cannot read these tables — access is exclusively via Prisma using the privileged `DATABASE_URL`. Keep it that way: never expose the service-role key or add client-side data access. If you add a new table, add it to the RLS/REVOKE migration.

## Migrations & deploy quirk

`npm run build` first runs **`scripts/baseline-prisma.mjs`**, which connects with `pg` and, if the tables already exist but the baseline migration `20260707000000_init` isn't recorded, runs `prisma migrate resolve --applied` to baseline before `prisma migrate deploy`. On a fresh Supabase DB the tables don't exist yet, so it just runs `migrate deploy`. If you rename/re-init the baseline migration, update `baselineMigration` in that script.

## Conventions

- Server Actions validate input with **Zod**, then on success `redirect(...)` with `?ok=...` / `?error=...` query params; pages read those params to render success/error banners (Spanish messages). Follow this pattern rather than returning error objects to the client.
- Chilean decimal comma (3,20) is normalized to a dot before Zod parsing in stock actions; measures are rendered back with a comma in edit forms.
- Unique-constraint violations are caught via `Prisma.PrismaClientKnownRequestError` with `error.code === "P2002"`.
- Protected pages set `export const dynamic = "force-dynamic"`.
- **OpenSpec** drives changes (`openspec/`, `.claude/skills/openspec-*` / `/opsx:*`): active proposals in `openspec/changes/`, agreed specs in `openspec/specs/`.

## Environment

Copy `.env.example` → `.env.local`. Required: `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `ADMIN_PASSWORD` (≥11 chars), `ADMIN_SESSION_SECRET` (≥32 chars). Optional: `DATABASE_CA_CERT` (PEM, real TLS validation). `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_COMPROBANTES_BUCKET` were used by the template's PDF/Storage flow — not used by P0, kept for a future PDF-report phase.

## Not in P0 (future phases)

Facturas & payment status, per-client purchase history, PDF reports, low-stock alerts, trend charts. **The chatbot was removed** in P0: its tools were coupled to the old `Comprobante` model. `scripts/check-chatbot-readonly.mjs`, `src/lib/supabase-admin.ts`, and the `pdfkit` dependency are kept for when those features return.
