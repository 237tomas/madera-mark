import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatCLP } from "@/lib/format";
import { CHILE_TIME_ZONE, getChileDateParts } from "@/lib/timezone";
import { PageHeader } from "@/components/page-header";
import { btnGhost, btnPrimary, btnSecondary, card, fieldLabel, pageShell } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Resumen del mes",
  description: "Stock, ingresos, gastos y ganancia del mes",
};

export const dynamic = "force-dynamic";

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

type ResumenPageProps = {
  searchParams: Promise<{ month?: string }>;
};

type Month = { year: number; month: number; value: string };

function getCurrentMonth(): Month {
  const { year, month } = getChileDateParts(new Date());
  return { year, month, value: `${year}-${String(month).padStart(2, "0")}` };
}

function parseMonth(value: string | undefined): Month {
  const match = value?.match(MONTH_PATTERN);
  if (!match) return getCurrentMonth();
  return { year: Number(match[1]), month: Number(match[2]), value: value as string };
}

function nombreMes(year: number, month: number): string {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: CHILE_TIME_ZONE,
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, 15, 12)));
}

// Suma montos de registros con `createdAt`, contando solo los que caen en el
// mes indicado según la hora de Chile (no la hora UTC de almacenamiento).
function sumarEnMesChile<T extends { createdAt: Date }>(
  registros: T[],
  year: number,
  month: number,
  monto: (registro: T) => number,
): { total: number; cantidad: number } {
  let total = 0;
  let cantidad = 0;
  for (const registro of registros) {
    const fecha = getChileDateParts(registro.createdAt);
    if (fecha.year !== year || fecha.month !== month) continue;
    total += monto(registro);
    cantidad += 1;
  }
  return { total, cantidad };
}

export default async function ResumenPage({ searchParams }: ResumenPageProps) {
  await requireAdmin();

  const { month: requestedMonth } = await searchParams;
  const { year, month, value: monthValue } = parseMonth(requestedMonth);

  // Ventana UTC con holgura (±18h) para cubrir el mes completo aunque las fechas
  // se guarden en UTC; el filtrado final siempre usa la hora de Chile.
  const queryStart = new Date(Date.UTC(year, month - 1, 1) - 18 * 60 * 60 * 1000);
  const queryEnd = new Date(Date.UTC(year, month, 1) + 18 * 60 * 60 * 1000);

  const [ventas, gastos, productos] = await Promise.all([
    prisma.venta.findMany({
      where: { createdAt: { gte: queryStart, lt: queryEnd } },
      select: { createdAt: true, montoTotal: true },
    }),
    prisma.gasto.findMany({
      where: { createdAt: { gte: queryStart, lt: queryEnd } },
      select: { createdAt: true, monto: true },
    }),
    prisma.productoMadera.findMany({
      where: { activo: true },
      select: { cantidad: true, precioUnit: true },
    }),
  ]);

  const ingresos = sumarEnMesChile(ventas, year, month, (v) => v.montoTotal);
  const egresos = sumarEnMesChile(gastos, year, month, (g) => g.monto);

  // Decisión de negocio (P0): la ganancia es la suma de las ventas del período
  // (ventas acumuladas), sin restar los gastos.
  const ganancia = ingresos.total;

  const unidadesEnStock = productos.reduce((acc, p) => acc + p.cantidad, 0);
  const valorInventario = productos.reduce(
    (acc, p) => acc + p.cantidad * p.precioUnit,
    0,
  );

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-5xl ${card} p-6 sm:p-8`}>
        <PageHeader title="Resumen del mes" subtitle={nombreMes(year, month)} />

        <form className="mb-6 flex flex-wrap items-end gap-3 rounded-3xl border border-stone-200 bg-stone-50/60 p-5 dark:border-zinc-800 dark:bg-zinc-800/30">
          <div className="grid gap-2">
            <label htmlFor="month" className={fieldLabel}>
              Mes
            </label>
            <input
              id="month"
              name="month"
              type="month"
              defaultValue={monthValue}
              className="h-11 rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:ring-orange-900/40"
            />
          </div>
          <button type="submit" className={btnGhost}>
            Ver mes
          </button>
        </form>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              Ganancia (ventas del mes)
            </p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-emerald-950 dark:text-emerald-100">
              {formatCLP(ganancia)}
            </p>
            <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
              Suma de las {ingresos.cantidad} venta(s) del mes. Los gastos se muestran
              aparte y no se restan.
            </p>
          </div>
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900 dark:bg-rose-950/30">
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">Gastos del mes</p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-rose-950 dark:text-rose-100">
              {formatCLP(egresos.total)}
            </p>
            <p className="mt-2 text-xs text-rose-700 dark:text-rose-400">
              {egresos.cantidad} gasto(s) registrado(s) en el mes.
            </p>
          </div>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-stone-200 bg-stone-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-800/30">
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Unidades en stock</p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {unidadesEnStock}
            </p>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Total disponible en productos activos (stock actual, no del mes).
            </p>
          </div>
          <div className="rounded-3xl border border-stone-200 bg-stone-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-800/30">
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Valor del inventario</p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatCLP(valorInventario)}
            </p>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Unidades disponibles por su precio unitario de referencia.
            </p>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/ventas" className={btnPrimary}>
            Registrar venta
          </Link>
          <Link href="/gastos" className={btnSecondary}>
            Registrar gasto
          </Link>
          <Link href="/stock" className={btnGhost}>
            Ver stock
          </Link>
        </div>
      </main>
    </div>
  );
}
