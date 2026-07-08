import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { hasDatabaseUrl, prisma } from "@/lib/prisma";
import { formatCLP } from "@/lib/format";
import { formatFechaChile } from "@/lib/timezone";
import { PageHeader } from "@/components/page-header";
import {
  btnPrimary,
  card,
  fieldLabel,
  input as inputClass,
  pageShell,
  sectionTitle,
} from "@/lib/ui";
import { crearGasto, type CategoriaGastoOption } from "./actions";
import { CategoriaField } from "./categoria-field";

export const metadata: Metadata = {
  title: "Gastos",
  description: "Registro de gastos del negocio",
};

export const dynamic = "force-dynamic";

type GastosPageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

// Etiquetas para gastos antiguos que guardaron la categoría como slug
// ("insumos"/"personal"); las categorías nuevas ya guardan su nombre.
const ETIQUETA_CATEGORIA: Record<string, string> = {
  insumos: "Insumos de máquinas",
  personal: "Personal temporal",
};

// Categorías por defecto para cuando no hay base de datos configurada (dev):
// mantienen el formulario usable aunque no se puedan persistir cambios.
const CATEGORIAS_FALLBACK: CategoriaGastoOption[] = [
  { id: "insumos", nombre: "Insumos de máquinas" },
  { id: "personal", nombre: "Personal temporal" },
];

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

export default async function GastosPage({ searchParams }: GastosPageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const message = getMessage(ok, error);
  const isDatabaseConfigured = hasDatabaseUrl();
  const gastos = isDatabaseConfigured
    ? await prisma.gasto.findMany({ orderBy: { createdAt: "desc" }, take: 100 })
    : [];
  const categoriasDb: CategoriaGastoOption[] = isDatabaseConfigured
    ? await prisma.categoriaGasto.findMany({
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true },
      })
    : [];
  const categorias = categoriasDb.length > 0 ? categoriasDb : CATEGORIAS_FALLBACK;

  return (
    <div className={pageShell}>
      <main className={`mx-auto w-full max-w-5xl ${card} p-6 sm:p-8`}>
        <PageHeader
          title="Gastos"
          subtitle="Registra los gastos del negocio: insumos de máquinas y personal temporal."
        />

        {message ? (
          <p
            className={`mb-5 rounded-xl px-4 py-3 text-sm font-medium ${
              message.kind === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        <section className="rounded-3xl border border-stone-200 bg-stone-50/60 p-5 sm:p-7 dark:border-zinc-800 dark:bg-zinc-800/30">
          <h2 className={sectionTitle}>Nuevo gasto</h2>
          <form action={crearGasto} className="mt-5 grid gap-5 sm:grid-cols-2">
            <CategoriaField categorias={categorias} />
            <div className="grid gap-2">
              <label htmlFor="monto" className={fieldLabel}>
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
              <label htmlFor="descripcion" className={fieldLabel}>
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
              <button type="submit" className={btnPrimary}>
                Registrar gasto
              </button>
            </div>
          </form>
        </section>

        <section className="mt-6 rounded-3xl border border-stone-200 bg-white p-5 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className={`mb-4 ${sectionTitle}`}>Gastos registrados</h2>

          {gastos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800/40 dark:text-zinc-400">
              Aún no hay gastos registrados.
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
                      Categoría
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Descripción
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Monto
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                  {gastos.map((gasto) => (
                    <tr
                      key={gasto.id}
                      className="transition hover:bg-stone-50/60 dark:hover:bg-zinc-800/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                        {formatFechaChile(gasto.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                          {ETIQUETA_CATEGORIA[gasto.categoria] ?? gasto.categoria}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-800 dark:text-zinc-200">
                        {gasto.descripcion}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-zinc-900 dark:text-zinc-50">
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
