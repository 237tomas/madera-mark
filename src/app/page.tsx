import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { btnGhost, eyebrow, pageShell } from "@/lib/ui";
import { cerrarSesion } from "./logout/actions";

type Seccion = {
  href: string;
  titulo: string;
  descripcion: string;
  destacado: boolean;
  icon: ReactNode;
};

const secciones: Seccion[] = [
  {
    href: "/resumen",
    titulo: "Resumen del mes",
    descripcion: "Stock, ingresos, gastos y ganancia de un vistazo.",
    destacado: true,
    icon: <ChartIcon />,
  },
  {
    href: "/ventas",
    titulo: "Ventas",
    descripcion: "Registra una venta y descuenta stock.",
    destacado: true,
    icon: <TagIcon />,
  },
  {
    href: "/stock",
    titulo: "Stock de madera",
    descripcion: "Inventario por tipo y medida.",
    destacado: false,
    icon: <BoxIcon />,
  },
  {
    href: "/gastos",
    titulo: "Gastos",
    descripcion: "Insumos de máquinas y personal temporal.",
    destacado: false,
    icon: <ReceiptIcon />,
  },
  {
    href: "/clientes",
    titulo: "Clientes",
    descripcion: "Compradores y sus datos de contacto.",
    destacado: false,
    icon: <UsersIcon />,
  },
];

export default async function Home() {
  await requireAdmin();

  return (
    <div className={`${pageShell} flex items-center justify-center`}>
      <main className="w-full max-w-3xl rounded-3xl border border-stone-200 bg-white p-6 shadow-sm shadow-stone-200/50 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={eyebrow}>Madera-Mark</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              Panel del aserradero
            </h1>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              Gestiona stock, ventas y gastos, y revisa el resumen del mes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action={cerrarSesion}>
              <button type="submit" className={`${btnGhost} h-10 px-4`}>
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {secciones.map((seccion) => (
            <Link
              key={seccion.href}
              href={seccion.href}
              className={`group flex items-start gap-4 rounded-3xl border p-5 shadow-sm transition focus-visible:outline-none focus-visible:ring-4 ${
                seccion.destacado
                  ? "border-orange-200 bg-orange-50 hover:border-orange-300 hover:bg-orange-100 focus-visible:ring-orange-200 dark:border-orange-900/50 dark:bg-orange-950/30 dark:hover:border-orange-800 dark:hover:bg-orange-950/50"
                  : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50 focus-visible:ring-stone-200 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
              }`}
            >
              <span
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  seccion.destacado
                    ? "bg-orange-600 text-white"
                    : "bg-stone-100 text-orange-700 group-hover:bg-white dark:bg-zinc-800 dark:text-orange-400 dark:group-hover:bg-zinc-700"
                }`}
              >
                {seccion.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {seccion.titulo}
                </span>
                <span className="mt-0.5 block text-sm text-zinc-600 dark:text-zinc-400">
                  {seccion.descripcion}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

const iconProps = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: "h-6 w-6",
  "aria-hidden": true,
};

function ChartIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3 3v18h18" />
      <path d="M7 15l3-4 3 2 4-6" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg {...iconProps}>
      <path d="M20 12l-8 8-9-9V4h7z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </svg>
  );
}

function BoxIcon() {
  return (
    <svg {...iconProps}>
      <path d="M21 8l-9-5-9 5 9 5 9-5z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 3v18l2-1 2 1 2-1 2 1 2-1 2 1V3l-2 1-2-1-2 1-2-1-2 1z" />
      <path d="M9 8h6M9 12h6" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg {...iconProps}>
      <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13A4 4 0 0119 7a4 4 0 01-3 3.87" />
    </svg>
  );
}
