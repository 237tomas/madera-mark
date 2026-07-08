import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { cerrarSesion } from "./logout/actions";

const secciones = [
  {
    href: "/resumen",
    titulo: "Resumen del mes",
    descripcion: "Stock, ingresos, gastos y ganancia de un vistazo.",
    destacado: true,
  },
  {
    href: "/ventas",
    titulo: "Ventas",
    descripcion: "Registra una venta y descuenta stock.",
    destacado: true,
  },
  {
    href: "/stock",
    titulo: "Stock de madera",
    descripcion: "Inventario por tipo y medida.",
    destacado: false,
  },
  {
    href: "/gastos",
    titulo: "Gastos",
    descripcion: "Insumos de máquinas y personal temporal.",
    destacado: false,
  },
  {
    href: "/clientes",
    titulo: "Clientes",
    descripcion: "Compradores y sus datos de contacto.",
    destacado: false,
  },
];

export default async function Home() {
  await requireAdmin();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-stone-50 via-white to-amber-50 px-4 py-10">
      <main className="w-full max-w-3xl rounded-3xl border border-stone-200 bg-white p-8 shadow-lg shadow-stone-200/70">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber-700">
              Madera-Mark
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
              Panel del aserradero
            </h1>
            <p className="mt-3 text-sm text-zinc-600">
              Gestiona stock, ventas y gastos, y revisa el resumen del mes.
            </p>
          </div>
          <form action={cerrarSesion}>
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-full border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              Cerrar sesión
            </button>
          </form>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {secciones.map((seccion) => (
            <Link
              key={seccion.href}
              href={seccion.href}
              className={`group rounded-3xl border p-5 transition ${
                seccion.destacado
                  ? "border-amber-300 bg-amber-50 hover:bg-amber-100"
                  : "border-zinc-200 bg-white hover:bg-zinc-50"
              }`}
            >
              <p className="text-lg font-bold tracking-tight text-zinc-900">
                {seccion.titulo}
              </p>
              <p className="mt-1 text-sm text-zinc-600">{seccion.descripcion}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
