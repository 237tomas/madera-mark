import Link from "next/link";

// Flecha de "volver al inicio", consistente en todas las páginas.
// Se coloca como primer elemento dentro del <main> para quedar arriba a la izquierda.
export function BackLink() {
  return (
    <Link
      href="/"
      aria-label="Volver al inicio"
      title="Volver al inicio"
      className="group mb-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-600 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-100"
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
