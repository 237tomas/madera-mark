import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatCLP, formatMedida } from "@/lib/format";
import { formatFechaChile } from "@/lib/timezone";
import { VentaForm } from "./venta-form";

export const metadata: Metadata = {
  title: "Ventas",
  description: "Registro de ventas de madera",
};

export const dynamic = "force-dynamic";

type VentasPageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

function getMessage(
  ok: string | undefined,
  error: string | undefined,
): { kind: "ok" | "error"; text: string } | null {
  if (ok === "1") return { kind: "ok", text: "Venta registrada y stock descontado." };
  if (error === "validacion")
    return { kind: "error", text: "Revisa el cliente y las líneas de la venta." };
  if (error === "cliente")
    return { kind: "error", text: "El cliente seleccionado no está activo." };
  if (error === "stock")
    return {
      kind: "error",
      text: "Stock insuficiente para uno de los productos. No se registró la venta.",
    };
  if (error === "guardar")
    return { kind: "error", text: "No se pudo registrar la venta. Inténtalo otra vez." };
  return null;
}

export default async function VentasPage({ searchParams }: VentasPageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const message = getMessage(ok, error);

  const [clientes, productos, ultimasVentas] = await Promise.all([
    prisma.cliente.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, rut: true },
    }),
    prisma.productoMadera.findMany({
      where: { activo: true },
      orderBy: { tipo: "asc" },
      select: {
        id: true,
        tipo: true,
        espesorPulg: true,
        anchoPulg: true,
        largoMetros: true,
        precioUnit: true,
        cantidad: true,
      },
    }),
    prisma.venta.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        cliente: { select: { nombre: true, rut: true } },
        items: { include: { producto: { select: { tipo: true } } } },
      },
    }),
  ]);

  const productosOpciones = productos.map((producto) => ({
    id: producto.id,
    etiqueta: `${producto.tipo} ${formatMedida(
      producto.espesorPulg,
      producto.anchoPulg,
      producto.largoMetros,
    )}`,
    precioUnit: producto.precioUnit,
    cantidad: producto.cantidad,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-amber-50 px-4 py-8">
      <main className="mx-auto w-full max-w-6xl rounded-3xl border border-stone-200 bg-white p-5 shadow-xl shadow-stone-200/70 sm:p-7">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-700">
              Madera-Mark
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">Ventas</h1>
            <p className="mt-2 text-sm text-zinc-600">
              Registra una venta con uno o varios productos. El stock se descuenta al guardar.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Inicio
            </Link>
            <Link
              href="/stock"
              className="inline-flex h-10 items-center rounded-full border border-amber-300 px-4 text-sm font-semibold text-amber-800 transition hover:bg-amber-50"
            >
              Ver stock
            </Link>
          </div>
        </div>

        {message ? (
          <p
            className={`mb-5 rounded-xl px-4 py-3 text-sm font-medium ${
              message.kind === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        <section className="rounded-3xl border border-zinc-200 bg-zinc-50 p-5 sm:p-7">
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">Nueva venta</h2>
          <VentaForm clientes={clientes} productos={productosOpciones} />
        </section>

        <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-5 sm:p-7">
          <h2 className="mb-4 text-xl font-bold tracking-tight text-zinc-900">
            Últimas ventas
          </h2>

          {ultimasVentas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-6 text-center text-sm text-zinc-600">
              Aún no hay ventas registradas.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-zinc-200">
              <table className="min-w-full divide-y divide-zinc-200">
                <thead className="bg-zinc-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Fecha
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Cliente
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Productos
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {ultimasVentas.map((venta) => (
                    <tr key={venta.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-700">
                        {formatFechaChile(venta.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-700">
                        {venta.cliente.nombre} ({venta.cliente.rut})
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-700">
                        {venta.items
                          .map((item) => `${item.producto.tipo} ×${item.cantidad}`)
                          .join(", ")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-zinc-900">
                        {formatCLP(venta.montoTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
