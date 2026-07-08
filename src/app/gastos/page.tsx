import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseUrl, prisma } from "@/lib/prisma";
import { formatCLP } from "@/lib/format";
import { formatFechaChile } from "@/lib/timezone";
import { crearGasto } from "./actions";

export const metadata: Metadata = {
  title: "Gastos",
  description: "Registro de gastos del negocio",
};

export const dynamic = "force-dynamic";

type GastosPageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

const ETIQUETA_CATEGORIA: Record<string, string> = {
  insumos: "Insumos de máquinas",
  personal: "Personal temporal",
};

function getMessage(
  ok: string | undefined,
  error: string | undefined,
): { kind: "ok" | "error"; text: string } | null {
  if (ok === "1") return { kind: "ok", text: "Gasto registrado correctamente." };
  if (error === "validacion")
    return { kind: "error", text: "Revisa la categoría, la descripción y el monto." };
  if (error === "guardar")
    return { kind: "error", text: "No se pudo guardar el gasto. Inténtalo otra vez." };
  return null;
}

const inputClass =
  "h-11 rounded-2xl border border-zinc-300 bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100";

export default async function GastosPage({ searchParams }: GastosPageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const message = getMessage(ok, error);
  const isDatabaseConfigured = hasDatabaseUrl();
  const gastos = isDatabaseConfigured
    ? await prisma.gasto.findMany({ orderBy: { createdAt: "desc" }, take: 100 })
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-amber-50 px-4 py-10">
      <main className="mx-auto w-full max-w-5xl rounded-3xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-200/70 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber-700">
              Madera-Mark
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              Gastos
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Registra los gastos del negocio: insumos de máquinas y personal temporal.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Inicio
          </Link>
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
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">Nuevo gasto</h2>
          <form action={crearGasto} className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <label htmlFor="categoria" className="text-sm font-semibold text-zinc-800">
                Categoría
              </label>
              <select id="categoria" name="categoria" className={inputClass} required>
                <option value="insumos">Insumos de máquinas</option>
                <option value="personal">Personal temporal</option>
              </select>
            </div>
            <div className="grid gap-2">
              <label htmlFor="monto" className="text-sm font-semibold text-zinc-800">
                Monto (CLP)
              </label>
              <input
                id="monto"
                name="monto"
                type="number"
                min="1"
                step="1"
                placeholder="25000"
                className={inputClass}
                required
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <label htmlFor="descripcion" className="text-sm font-semibold text-zinc-800">
                Descripción
              </label>
              <input
                id="descripcion"
                name="descripcion"
                type="text"
                placeholder="Ej: Aceite para la sierra, jornal de corte"
                className={inputClass}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-full bg-amber-700 px-7 text-sm font-semibold text-white transition hover:bg-amber-800"
              >
                Registrar gasto
              </button>
            </div>
          </form>
        </section>

        <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-5 sm:p-7">
          <h2 className="mb-4 text-xl font-bold tracking-tight text-zinc-900">
            Gastos registrados
          </h2>

          {gastos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-6 text-center text-sm text-zinc-600">
              Aún no hay gastos registrados.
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
                      Categoría
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Descripción
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Monto
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {gastos.map((gasto) => (
                    <tr key={gasto.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-700">
                        {formatFechaChile(gasto.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-700">
                        {ETIQUETA_CATEGORIA[gasto.categoria] ?? gasto.categoria}
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-800">
                        {gasto.descripcion}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-zinc-900">
                        {formatCLP(gasto.monto)}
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
