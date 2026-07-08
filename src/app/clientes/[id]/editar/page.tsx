import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { notFound } from "next/navigation";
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
import { RutInput } from "../../rut-input";
import { actualizarCliente } from "./actions";

export const metadata: Metadata = {
  title: "Editar Cliente",
  description: "Actualizacion de datos del cliente",
};

export const dynamic = "force-dynamic";

type EditarClientePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

function getErrorMessage(error: string | undefined): string | null {
  if (error === "validacion") {
    return "Revisa los datos ingresados e inténtalo nuevamente.";
  }

  if (error === "rut-duplicado") {
    return "Ya existe un cliente con ese RUT.";
  }

  if (error === "guardar") {
    return "No se pudieron guardar los cambios.";
  }

  return null;
}

export default async function EditarClientePage({
  params,
  searchParams,
}: EditarClientePageProps) {
  await requireAdmin();

  const [{ id }, { ok, error }] = await Promise.all([params, searchParams]);

  const cliente = await prisma.cliente.findUnique({
    where: { id },
  });

  if (!cliente) {
    notFound();
  }

  const successMessage = ok === "1" ? "Cambios guardados correctamente." : null;
  const errorMessage = getErrorMessage(error);

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-3xl ${card} p-6 sm:p-8`}>
        <PageHeader
          title="Editar Cliente"
          subtitle="Ajusta la información del cliente y guarda los cambios."
          actions={
            <Link href="/clientes" className={btnSecondary}>
              Volver a clientes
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

        <form action={actualizarCliente} className="grid gap-6">
          <input type="hidden" name="id" value={cliente.id} />

          <div className="grid gap-2">
            <label htmlFor="rut" className={fieldLabel}>
              RUT
            </label>
            <RutInput
              id="rut"
              name="rut"
              defaultValue={cliente.rut}
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="nombre" className={fieldLabel}>
              Nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              type="text"
              defaultValue={cliente.nombre}
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="telefonoWhatsapp" className={fieldLabel}>
              Teléfono WhatsApp
            </label>
            <input
              id="telefonoWhatsapp"
              name="telefonoWhatsapp"
              type="tel"
              defaultValue={cliente.telefonoWhatsapp}
              className={inputClass}
              required
            />
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
            <input
              id="activo"
              name="activo"
              type="checkbox"
              defaultChecked={cliente.activo}
              className="h-4 w-4 rounded border-zinc-300 text-orange-700 focus:ring-orange-200 dark:border-zinc-600 dark:bg-zinc-800"
            />
            <label htmlFor="activo" className={fieldLabel}>
              Cliente activo
            </label>
          </div>

          <div className="grid gap-2">
            <label htmlFor="notas" className={fieldLabel}>
              Notas
            </label>
            <textarea
              id="notas"
              name="notas"
              rows={4}
              defaultValue={cliente.notas ?? ""}
              className="rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:ring-orange-900/40"
            />
          </div>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link href="/clientes" className={btnGhost}>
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
