import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { actualizarProducto } from "../../actions";

export const metadata: Metadata = {
  title: "Editar producto",
  description: "Actualización de un producto de madera",
};

export const dynamic = "force-dynamic";

type EditarProductoPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

function getErrorMessage(error: string | undefined): string | null {
  if (error === "validacion") {
    return "Revisa los datos ingresados e inténtalo nuevamente.";
  }
  if (error === "guardar") {
    return "No se pudieron guardar los cambios.";
  }
  return null;
}

const inputClass =
  "h-11 rounded-xl border border-zinc-300 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-amber-400 focus:ring-4 focus:ring-amber-100";

// El largo se muestra con coma decimal (formato chileno) en el campo.
function toComma(value: number): string {
  return String(value).replace(".", ",");
}

export default async function EditarProductoPage({
  params,
  searchParams,
}: EditarProductoPageProps) {
  await requireAdmin();

  const [{ id }, { ok, error }] = await Promise.all([params, searchParams]);
  const producto = await prisma.productoMadera.findUnique({ where: { id } });

  if (!producto) {
    notFound();
  }

  const successMessage = ok === "1" ? "Cambios guardados correctamente." : null;
  const errorMessage = getErrorMessage(error);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-amber-50 via-white to-stone-50 px-4 py-10">
      <main className="w-full max-w-3xl rounded-3xl border border-amber-100 bg-white p-6 shadow-xl shadow-amber-100/60 sm:p-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber-600">
              Madera-Mark
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              Editar producto
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Ajusta el tipo, las medidas y el precio. El stock se cambia desde la lista.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/stock"
              className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Volver al stock
            </Link>
          </div>
        </div>

        {successMessage ? (
          <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {successMessage}
          </p>
        ) : null}

        {errorMessage ? (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {errorMessage}
          </p>
        ) : null}

        <form action={actualizarProducto} className="grid gap-6">
          <input type="hidden" name="id" value={producto.id} />

          <div className="grid gap-2">
            <label htmlFor="tipo" className="text-sm font-medium text-zinc-800">
              Tipo de madera
            </label>
            <input
              id="tipo"
              name="tipo"
              type="text"
              defaultValue={producto.tipo}
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <label htmlFor="espesorPulg" className="text-sm font-medium text-zinc-800">
                Espesor (pulgadas)
              </label>
              <input
                id="espesorPulg"
                name="espesorPulg"
                type="text"
                inputMode="decimal"
                defaultValue={toComma(producto.espesorPulg)}
                className={inputClass}
                required
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="anchoPulg" className="text-sm font-medium text-zinc-800">
                Ancho (pulgadas)
              </label>
              <input
                id="anchoPulg"
                name="anchoPulg"
                type="text"
                inputMode="decimal"
                defaultValue={toComma(producto.anchoPulg)}
                className={inputClass}
                required
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="largoMetros" className="text-sm font-medium text-zinc-800">
                Largo (metros)
              </label>
              <input
                id="largoMetros"
                name="largoMetros"
                type="text"
                inputMode="decimal"
                defaultValue={toComma(producto.largoMetros)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <label htmlFor="precioUnit" className="text-sm font-medium text-zinc-800">
                Precio unitario (CLP)
              </label>
              <input
                id="precioUnit"
                name="precioUnit"
                type="number"
                min="1"
                step="1"
                defaultValue={producto.precioUnit}
                className={inputClass}
                required
              />
            </div>
            <div className="grid gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
              <span className="text-sm font-medium text-zinc-800">Stock disponible</span>
              <span className="text-2xl font-bold text-zinc-900">{producto.cantidad}</span>
              <span className="text-xs text-zinc-500">
                Se ajusta desde la lista de stock.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
            <input
              id="activo"
              name="activo"
              type="checkbox"
              defaultChecked={producto.activo}
              className="h-4 w-4 rounded border-zinc-300 text-amber-700 focus:ring-amber-200"
            />
            <label htmlFor="activo" className="text-sm font-medium text-zinc-800">
              Producto activo (disponible para vender)
            </label>
          </div>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link
              href="/stock"
              className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 px-6 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-full bg-amber-700 px-6 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
