import Link from "next/link";

// Flecha de "volver al inicio", consistente en todas las páginas.
// Se coloca como primer elemento dentro del <main> para quedar arriba a la izquierda.
export function BackLink() {
  return (
    <Link
      href="/"
      aria-label="Volver al inicio"
      title="Volver al inicio"
      className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-600 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-orange-800 dark:hover:bg-zinc-800 dark:hover:text-orange-300 dark:focus-visible:ring-orange-900/40"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 transition-transform group-hover:-translate-x-0.5"
        aria-hidden="true"
      >
        <path d="M19 12H5" />
        <path d="M12 19l-7-7 7-7" />
      </svg>
    </Link>
  );
}
