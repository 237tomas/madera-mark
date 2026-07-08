import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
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
import { crearProducto } from "../actions";

export const metadata: Metadata = {
  title: "Nuevo producto",
  description: "Alta de un producto de madera",
};

type NuevoProductoPageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

function getErrorMessage(error: string | undefined): string | null {
  if (error === "validacion") {
    return "Revisa los datos: el tipo, las medidas, el precio y la cantidad son obligatorios y deben ser válidos.";
  }
  if (error === "guardar") {
    return "No se pudo guardar el producto. Inténtalo otra vez.";
  }
  return null;
}

export default async function NuevoProductoPage({
  searchParams,
}: NuevoProductoPageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const errorMessage = getErrorMessage(error);
  const successMessage = ok === "1" ? "Producto guardado correctamente." : null;

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-3xl ${card} p-6 sm:p-8`}>
        <PageHeader
          title="Nuevo producto"
          subtitle="Registra un tipo de madera con sus medidas, precio y stock inicial."
          actions={
            <Link href="/stock" className={btnSecondary}>
              Ver stock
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

        <form action={crearProducto} className="grid gap-6">
          <div className="grid gap-2">
            <label htmlFor="tipo" className={fieldLabel}>
              Tipo de madera
            </label>
            <input
              id="tipo"
              name="tipo"
              type="text"
              placeholder="Ej: Pino, Roble"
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
                placeholder="2"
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
                placeholder="5"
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
                placeholder="3,20"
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
                placeholder="8000"
                className={inputClass}
                required
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="cantidad" className={fieldLabel}>
                Cantidad inicial en stock
              </label>
              <input
                id="cantidad"
                name="cantidad"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                defaultValue={0}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
            <input
              id="activo"
              name="activo"
              type="checkbox"
              defaultChecked
              className="h-4 w-4 rounded border-zinc-300 text-orange-700 focus:ring-orange-200 dark:border-zinc-600 dark:bg-zinc-800"
            />
            <label htmlFor="activo" className={fieldLabel}>
              Producto activo (disponible para vender)
            </label>
          </div>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button type="reset" className={btnGhost}>
              Limpiar
            </button>
            <button type="submit" className={btnPrimary}>
              Guardar producto
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
