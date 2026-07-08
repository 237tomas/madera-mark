import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseUrl, prisma } from "@/lib/prisma";
import { formatCLP, formatMedida } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { btnPrimary, card, pageShell } from "@/lib/ui";
import { ajustarCantidad, toggleProductoActivo } from "./actions";

export const metadata: Metadata = {
  title: "Stock",
  description: "Inventario de productos de madera",
};

export const dynamic = "force-dynamic";

type StockPageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

function getMessage(
  ok: string | undefined,
  error: string | undefined,
): { kind: "ok" | "error"; text: string } | null {
  if (ok === "ajuste")
    return { kind: "ok", text: "Stock actualizado correctamente." };
  if (ok === "estado") return { kind: "ok", text: "Estado del producto actualizado." };
  if (error === "ajuste") return { kind: "error", text: "No se pudo ajustar el stock." };
  if (error === "estado")
    return { kind: "error", text: "No se pudo actualizar el estado del producto." };
  return null;
}

export default async function StockPage({ searchParams }: StockPageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const message = getMessage(ok, error);
  const isDatabaseConfigured = hasDatabaseUrl();
  const productos = isDatabaseConfigured
    ? await prisma.productoMadera.findMany({
        orderBy: [{ activo: "desc" }, { tipo: "asc" }],
      })
    : [];

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-6xl ${card} p-6 sm:p-8`}>
        <PageHeader
          title="Stock de madera"
          subtitle="Inventario por tipo y medida (espesor y ancho en pulgadas, largo en metros)."
          actions={
            <Link href="/stock/nuevo" className={btnPrimary}>
              Nuevo producto
            </Link>
          }
        />

        {message ? (
          <p
            className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium ${
              message.kind === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        {!isDatabaseConfigured ? (
          <div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4 text-sm text-orange-900 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200">
            Configura la variable de entorno <code>DATABASE_URL</code> para cargar el stock.
          </div>
        ) : null}

        {productos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-800/40">
            <p className="text-base font-medium text-zinc-700 dark:text-zinc-200">
              {isDatabaseConfigured
                ? "Aún no hay productos en el inventario."
                : "La base de datos aún no está configurada."}
            </p>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {isDatabaseConfigured
                ? "Crea el primero para empezar a registrar stock."
                : "Cuando definas DATABASE_URL, aquí aparecerá el inventario."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Tipo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Medida
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Precio unitario
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Disponible
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Stock actual (fijar)
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                {productos.map((producto) => (
                  <tr
                    key={producto.id}
                    className={`transition hover:bg-stone-50/60 dark:hover:bg-zinc-800/40 ${
                      producto.activo ? "" : "bg-zinc-50/60 dark:bg-zinc-800/30"
                    }`}
                  >
                    <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {producto.tipo}
                      {producto.activo ? null : (
                        <span className="ml-2 inline-flex rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300">
                          Inactivo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                      {formatMedida(
                        producto.espesorPulg,
                        producto.anchoPulg,
                        producto.largoMetros,
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-zinc-700 dark:text-zinc-300">
                      {formatCLP(producto.precioUnit)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {producto.cantidad}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <form action={ajustarCantidad} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={producto.id} />
                        <input
                          type="number"
                          name="cantidad"
                          min="0"
                          step="1"
                          defaultValue={producto.cantidad}
                          aria-label="Cantidad final en stock"
                          required
                          className="h-9 w-24 rounded-lg border border-zinc-300 px-2 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:ring-orange-900/40"
                        />
                        <button
                          type="submit"
                          className="inline-flex h-9 items-center rounded-full border border-orange-300 bg-white px-3 text-xs font-semibold text-orange-800 shadow-sm transition hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100 dark:border-orange-900/60 dark:bg-zinc-900 dark:text-orange-300 dark:hover:bg-zinc-800"
                        >
                          Fijar
                        </button>
                      </form>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/stock/${producto.id}/editar`}
                          className="inline-flex h-9 items-center rounded-full border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                          Editar
                        </Link>
                        <form action={toggleProductoActivo}>
                          <input type="hidden" name="id" value={producto.id} />
                          <input
                            type="hidden"
                            name="nextActivo"
                            value={String(!producto.activo)}
                          />
                          <button
                            type="submit"
                            className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-4 ${
                              producto.activo
                                ? "bg-zinc-700 hover:bg-zinc-800 focus-visible:ring-zinc-200"
                                : "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-200"
                            }`}
                          >
                            {producto.activo ? "Desactivar" : "Activar"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
