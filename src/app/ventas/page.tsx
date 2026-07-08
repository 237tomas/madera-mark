import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatCLP } from "@/lib/format";
import { formatFechaChile } from "@/lib/timezone";
import { PageHeader } from "@/components/page-header";
import { btnSecondary, card, pageShell, sectionTitle } from "@/lib/ui";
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

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-6xl ${card} p-5 sm:p-8`}>
        <PageHeader
          title="Nueva venta"
          subtitle="Registra una venta con uno o varios productos. El stock se descuenta al guardar."
          actions={
            <Link href="/stock" className={btnSecondary}>
              Ver stock
            </Link>
          }
        />

        {message ? (
          <p
            className={`mb-6 rounded-xl px-4 py-3 text-sm font-medium ${
              message.kind === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        <section className="rounded-3xl border border-stone-200 bg-stone-50/60 p-5 sm:p-7 dark:border-zinc-800 dark:bg-zinc-800/30">
          <VentaForm clientes={clientes} productos={productos} />
        </section>

        <section className="mt-6 rounded-3xl border border-stone-200 bg-white p-5 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className={`mb-4 ${sectionTitle}`}>Últimas ventas</h2>

          {ultimasVentas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800/40 dark:text-zinc-400">
              Aún no hay ventas registradas.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
              <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Fecha
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Cliente
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Productos
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                  {ultimasVentas.map((venta) => (
                    <tr
                      key={venta.id}
                      className="transition hover:bg-stone-50/60 dark:hover:bg-zinc-800/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                        {formatFechaChile(venta.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                        {venta.cliente.nombre} ({venta.cliente.rut})
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                        {venta.items
                          .map((item) => `${item.producto.tipo} ×${item.cantidad}`)
                          .join(", ")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-zinc-900 dark:text-zinc-50">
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
