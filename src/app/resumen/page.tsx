import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatCLP } from "@/lib/format";
import { CHILE_TIME_ZONE, getChileDateParts } from "@/lib/timezone";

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
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-amber-50 px-4 py-8">
      <main className="mx-auto w-full max-w-5xl rounded-3xl border border-stone-200 bg-white p-5 shadow-xl shadow-stone-200/70 sm:p-7">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-700">
              Madera-Mark
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">
              Resumen del mes
            </h1>
            <p className="mt-2 text-sm capitalize text-zinc-600">{nombreMes(year, month)}</p>
          </div>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Inicio
          </Link>
        </div>

        <form className="mb-6 flex flex-wrap items-end gap-3 rounded-3xl border border-zinc-200 bg-zinc-50 p-5">
          <div className="grid gap-2">
            <label htmlFor="month" className="text-sm font-semibold text-zinc-800">
              Mes
            </label>
            <input
              id="month"
              name="month"
              type="month"
              defaultValue={monthValue}
              className="h-11 rounded-2xl border border-zinc-300 bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center rounded-full bg-zinc-900 px-6 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Ver mes
          </button>
        </form>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-sm font-semibold text-emerald-800">
              Ganancia (ventas del mes)
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-950">
              {formatCLP(ganancia)}
            </p>
            <p className="mt-2 text-xs text-emerald-700">
              Suma de las {ingresos.cantidad} venta(s) del mes. Los gastos se muestran
              aparte y no se restan.
            </p>
          </div>
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5">
            <p className="text-sm font-semibold text-rose-800">Gastos del mes</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-rose-950">
              {formatCLP(egresos.total)}
            </p>
            <p className="mt-2 text-xs text-rose-700">
              {egresos.cantidad} gasto(s) registrado(s) en el mes.
            </p>
          </div>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-zinc-200 bg-zinc-50 p-5">
            <p className="text-sm font-semibold text-zinc-700">Unidades en stock</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              {unidadesEnStock}
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              Total disponible en productos activos (stock actual, no del mes).
            </p>
          </div>
          <div className="rounded-3xl border border-zinc-200 bg-zinc-50 p-5">
            <p className="text-sm font-semibold text-zinc-700">Valor del inventario</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              {formatCLP(valorInventario)}
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              Unidades disponibles por su precio unitario de referencia.
            </p>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/ventas"
            className="inline-flex h-10 items-center rounded-full bg-amber-700 px-4 text-sm font-semibold text-white transition hover:bg-amber-800"
          >
            Registrar venta
          </Link>
          <Link
            href="/gastos"
            className="inline-flex h-10 items-center rounded-full border border-amber-300 px-4 text-sm font-semibold text-amber-800 transition hover:bg-amber-50"
          >
            Registrar gasto
          </Link>
          <Link
            href="/stock"
            className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Ver stock
          </Link>
        </div>
      </main>
    </div>
  );
}
