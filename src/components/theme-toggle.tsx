"use client";

// Botón para alternar tema claro/oscuro. Escribe la elección en localStorage
// ('tema' = 'claro' | 'oscuro'), con prioridad sobre el tema del sistema, y
// actualiza el atributo data-theme del <html> que dispara las clases `dark:`.
// El ícono se decide por CSS (block/dark:hidden) para no depender de estado y
// evitar desajustes de hidratación.
export function ThemeToggle() {
  function alternar() {
    const root = document.documentElement;
    const esOscuro = root.getAttribute("data-theme") === "dark";
    const siguiente = esOscuro ? "light" : "dark";
    root.setAttribute("data-theme", siguiente);
    try {
      localStorage.setItem("tema", siguiente === "dark" ? "oscuro" : "claro");
    } catch {
      // Si localStorage no está disponible, el cambio dura solo esta sesión.
    }
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label="Cambiar entre tema claro y oscuro"
      title="Cambiar tema"
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-600 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-orange-800 dark:hover:bg-zinc-800 dark:hover:text-orange-300 dark:focus-visible:ring-orange-900/40"
    >
      {/* Luna: visible en claro (ofrece pasar a oscuro). */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 block dark:hidden"
        aria-hidden="true"
      >
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
      {/* Sol: visible en oscuro (ofrece pasar a claro). */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 hidden dark:block"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
