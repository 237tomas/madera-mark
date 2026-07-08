import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseUrl, prisma } from "@/lib/prisma";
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
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 via-white to-zinc-100 px-4 py-10">
      <main className="mx-auto w-full max-w-6xl rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/70 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Madera-Mark
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              Clientes
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Revisa y gestiona los clientes a los que les vendes madera.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/ventas"
              className="inline-flex h-10 items-center rounded-full bg-amber-700 px-4 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Nueva venta
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Inicio
            </Link>
            <Link
              href="/clientes/nuevo"
              className="inline-flex h-10 items-center rounded-full bg-amber-700 px-4 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Nuevo cliente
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
            Configura la variable de entorno <code>DATABASE_URL</code> para cargar los
            clientes. Mientras no exista, esta vista se mostrará sin datos.
          </div>
        ) : null}

        <form className="mb-5 flex flex-wrap items-end gap-3">
          <div className="grid gap-2">
            <label htmlFor="q" className="text-sm font-semibold text-zinc-800">
              Buscar por nombre o RUT
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder="Ej: José o 12.345.678-9"
              className="h-11 w-72 max-w-full rounded-2xl border border-zinc-300 bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center rounded-full bg-zinc-900 px-6 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Buscar
          </button>
          {q ? (
            <Link
              href="/clientes"
              className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 px-5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Limpiar
            </Link>
          ) : null}
        </form>

        {clientesFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center">
            <p className="text-base font-medium text-zinc-700">
              {!isDatabaseConfigured
                ? "La base de datos aún no está configurada."
                : consulta
                  ? "No hay clientes que coincidan con tu búsqueda."
                  : "Aún no hay clientes registrados."}
            </p>
            <p className="mt-2 text-sm text-zinc-500">
              {!isDatabaseConfigured
                ? "Cuando definas DATABASE_URL, aquí aparecerá el listado."
                : consulta
                  ? "Prueba con otro nombre o RUT."
                  : "Crea el primero para comenzar a operar."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200">
            <table className="min-w-full divide-y divide-zinc-200">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    RUT
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Nombre
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    WhatsApp
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white">
                {clientesFiltrados.map((cliente) => (
                  <tr key={cliente.id}>
                    <td className="px-4 py-3 text-sm text-zinc-800">{cliente.rut}</td>
                    <td className="px-4 py-3 text-sm font-medium text-zinc-900">
                      {cliente.nombre}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-700">
                      {cliente.telefonoWhatsapp}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          cliente.activo
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-zinc-200 text-zinc-600"
                        }`}
                      >
                        {cliente.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/clientes/${cliente.id}/editar`}
                          className="inline-flex h-9 items-center rounded-full border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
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
                            className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-white transition ${
                              cliente.activo
                                ? "bg-zinc-700 hover:bg-zinc-800"
                                : "bg-emerald-600 hover:bg-emerald-700"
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
