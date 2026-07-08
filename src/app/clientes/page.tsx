import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseUrl, prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { btnGhost, btnPrimary, btnSecondary, card, fieldLabel, pageShell } from "@/lib/ui";
import { toggleClienteActivo } from "./actions";

export const metadata: Metadata = {
  title: "Clientes",
  description: "Listado de clientes compradores",
};

export const dynamic = "force-dynamic";

type ClientesPageProps = {
  searchParams: Promise<{ ok?: string; error?: string; q?: string }>;
};

function getMessage(
  ok: string | undefined,
  error: string | undefined,
): { kind: "ok" | "error"; text: string } | null {
  if (ok === "estado") {
    return { kind: "ok", text: "Estado del cliente actualizado." };
  }

  if (error === "estado") {
    return { kind: "error", text: "No se pudo actualizar el estado del cliente." };
  }

  return null;
}

function normalizar(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export default async function ClientesPage({ searchParams }: ClientesPageProps) {
  await requireAdmin();

  const { ok, error, q } = await searchParams;
  const message = getMessage(ok, error);
  const isDatabaseConfigured = hasDatabaseUrl();
  const clientes = isDatabaseConfigured
    ? await prisma.cliente.findMany({
        orderBy: { nombre: "asc" },
      })
    : [];

  const consulta = normalizar(q ?? "");
  const clientesFiltrados = consulta
    ? clientes.filter((cliente) =>
        normalizar(`${cliente.nombre} ${cliente.rut}`).includes(consulta),
      )
    : clientes;

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-6xl ${card} p-6 sm:p-8`}>
        <PageHeader
          title="Clientes"
          subtitle="Revisa y gestiona los clientes a los que les vendes madera."
          actions={
            <>
              <Link href="/ventas" className={btnSecondary}>
                Nueva venta
              </Link>
              <Link href="/clientes/nuevo" className={btnPrimary}>
                Nuevo cliente
              </Link>
            </>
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
            Configura la variable de entorno <code>DATABASE_URL</code> para cargar los
            clientes. Mientras no exista, esta vista se mostrará sin datos.
          </div>
        ) : null}

        <form className="mb-6 flex flex-wrap items-end gap-3">
          <div className="grid gap-2">
            <label htmlFor="q" className={fieldLabel}>
              Buscar por nombre o RUT
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder="Ej: José o 12.345.678-9"
              className="h-11 w-72 max-w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:ring-orange-900/40"
            />
          </div>
          <button type="submit" className={btnGhost}>
            Buscar
          </button>
          {q ? (
            <Link href="/clientes" className={`${btnGhost} font-medium`}>
              Limpiar
            </Link>
          ) : null}
        </form>

        {clientesFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-800/40">
            <p className="text-base font-medium text-zinc-700 dark:text-zinc-200">
              {!isDatabaseConfigured
                ? "La base de datos aún no está configurada."
                : consulta
                  ? "No hay clientes que coincidan con tu búsqueda."
                  : "Aún no hay clientes registrados."}
            </p>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {!isDatabaseConfigured
                ? "Cuando definas DATABASE_URL, aquí aparecerá el listado."
                : consulta
                  ? "Prueba con otro nombre o RUT."
                  : "Crea el primero para comenzar a operar."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    RUT
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Nombre
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    WhatsApp
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                {clientesFiltrados.map((cliente) => (
                  <tr
                    key={cliente.id}
                    className="transition hover:bg-stone-50/60 dark:hover:bg-zinc-800/40"
                  >
                    <td className="px-4 py-3 text-sm text-zinc-800 dark:text-zinc-200">{cliente.rut}</td>
                    <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {cliente.nombre}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                      {cliente.telefonoWhatsapp}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          cliente.activo
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {cliente.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/clientes/${cliente.id}/editar`}
                          className="inline-flex h-9 items-center rounded-full border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                          Editar
                        </Link>
                        <form action={toggleClienteActivo}>
                          <input type="hidden" name="id" value={cliente.id} />
                          <input
                            type="hidden"
                            name="nextActivo"
                            value={String(!cliente.activo)}
                          />
                          <button
                            type="submit"
                            className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-4 ${
                              cliente.activo
                                ? "bg-zinc-700 hover:bg-zinc-800 focus-visible:ring-zinc-200"
                                : "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-200"
                            }`}
                          >
                            {cliente.activo ? "Desactivar" : "Activar"}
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
