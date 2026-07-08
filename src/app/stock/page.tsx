import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseUrl, prisma } from "@/lib/prisma";
import { formatCLP, formatMedida } from "@/lib/format";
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
  if (ok === "ajuste") return { kind: "ok", text: "Stock ajustado correctamente." };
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
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-amber-50 px-4 py-10">
      <main className="mx-auto w-full max-w-6xl rounded-3xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-200/70 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber-700">
              Madera-Mark
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              Stock de madera
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Inventario disponible por tipo y medida (espesor y ancho en pulgadas, largo
              en metros).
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
              href="/stock/nuevo"
              className="inline-flex h-10 items-center rounded-full bg-amber-700 px-4 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Nuevo producto
            </Link>
          </div>
        </div>

        {message ? (
          <p
            className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium ${
              message.kind === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        {!isDatabaseConfigured ? (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            Configura la variable de entorno <code>DATABASE_URL</code> para cargar el stock.
          </div>
        ) : null}

        {productos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center">
            <p className="text-base font-medium text-zinc-700">
              {isDatabaseConfigured
                ? "Aún no hay productos en el inventario."
                : "La base de datos aún no está configurada."}
            </p>
            <p className="mt-2 text-sm text-zinc-500">
              {isDatabaseConfigured
                ? "Crea el primero para empezar a registrar stock."
                : "Cuando definas DATABASE_URL, aquí aparecerá el inventario."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200">
            <table className="min-w-full divide-y divide-zinc-200">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Tipo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Medida
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Precio unitario
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Disponible
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Ajustar stock
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white">
                {productos.map((producto) => (
                  <tr key={producto.id} className={producto.activo ? "" : "bg-zinc-50/60"}>
                    <td className="px-4 py-3 text-sm font-medium text-zinc-900">
                      {producto.tipo}
                      {producto.activo ? null : (
                        <span className="ml-2 inline-flex rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
                          Inactivo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-700">
                      {formatMedida(
                        producto.espesorPulg,
                        producto.anchoPulg,
                        producto.largoMetros,
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-zinc-700">
                      {formatCLP(producto.precioUnit)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-zinc-900">
                      {producto.cantidad}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <form action={ajustarCantidad} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={producto.id} />
                        <input
                          type="number"
                          name="delta"
                          step="1"
                          placeholder="+10 / -5"
                          required
                          className="h-9 w-24 rounded-lg border border-zinc-300 px-2 text-sm text-zinc-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                        />
                        <button
                          type="submit"
                          className="inline-flex h-9 items-center rounded-full border border-amber-300 px-3 text-xs font-semibold text-amber-800 transition hover:bg-amber-50"
                        >
                          Aplicar
                        </button>
                      </form>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/stock/${producto.id}/editar`}
                          className="inline-flex h-9 items-center rounded-full border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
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
                            className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-white transition ${
                              producto.activo
                                ? "bg-zinc-700 hover:bg-zinc-800"
                                : "bg-emerald-600 hover:bg-emerald-700"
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
