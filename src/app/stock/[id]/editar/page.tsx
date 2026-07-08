import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import {
  btnGhost,
  btnPrimary,
  btnSecondary,
  card,
  fieldLabel,
  input as inputClass,
  pageShell,
} from "@/lib/ui";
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
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-3xl ${card} p-6 sm:p-8`}>
        <PageHeader
          title="Editar producto"
          subtitle="Ajusta el tipo, las medidas y el precio. El stock se cambia desde la lista."
          actions={
            <Link href="/stock" className={btnSecondary}>
              Volver al stock
            </Link>
          }
        />

        {successMessage ? (
          <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            {successMessage}
          </p>
        ) : null}

        {errorMessage ? (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {errorMessage}
          </p>
        ) : null}

        <form action={actualizarProducto} className="grid gap-6">
          <input type="hidden" name="id" value={producto.id} />

          <div className="grid gap-2">
            <label htmlFor="tipo" className={fieldLabel}>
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
              <label htmlFor="espesorPulg" className={fieldLabel}>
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
              <label htmlFor="anchoPulg" className={fieldLabel}>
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
              <label htmlFor="largoMetros" className={fieldLabel}>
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
              <label htmlFor="precioUnit" className={fieldLabel}>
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
            <div className="grid gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
              <span className={fieldLabel}>Stock disponible</span>
              <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{producto.cantidad}</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Se ajusta desde la lista de stock.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
            <input
              id="activo"
              name="activo"
              type="checkbox"
              defaultChecked={producto.activo}
              className="h-4 w-4 rounded border-zinc-300 text-orange-700 focus:ring-orange-200 dark:border-zinc-600 dark:bg-zinc-800"
            />
            <label htmlFor="activo" className={fieldLabel}>
              Producto activo (disponible para vender)
            </label>
          </div>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link href="/stock" className={btnGhost}>
              Cancelar
            </Link>
            <button type="submit" className={btnPrimary}>
              Guardar cambios
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
