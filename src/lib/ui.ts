// Tokens de estilo compartidos (clases de Tailwind) para un aspecto consistente
// en toda la app. Paleta: naranja (orange) como color primario/acento, zinc/stone
// neutros, emerald para éxito e ingresos, rose para error y gastos. Cada token
// incluye variantes `dark:` para el modo oscuro (dirigido por data-theme).

export const pageShell =
  "min-h-screen bg-gradient-to-b from-stone-50 via-white to-orange-50/60 px-4 py-8 sm:py-10 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900";

export const card =
  "rounded-3xl border border-stone-200 bg-white shadow-sm shadow-stone-200/50 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/30";

export const panel =
  "rounded-2xl border border-stone-200 bg-stone-50/70 dark:border-zinc-800 dark:bg-zinc-800/40";

export const eyebrow =
  "text-xs font-semibold uppercase tracking-[0.18em] text-orange-700 dark:text-orange-400";

export const pageTitle =
  "text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50";

export const pageSubtitle = "mt-1.5 text-sm text-zinc-500 dark:text-zinc-400";

export const sectionTitle =
  "text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100";

export const fieldLabel = "text-sm font-medium text-zinc-700 dark:text-zinc-300";

export const input =
  "h-11 w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-orange-500 dark:focus:ring-orange-900/40";

// Botones. Todos con hover y focus-visible claros.
export const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed";

export const btnPrimary = `${btnBase} h-11 bg-orange-700 px-5 text-white shadow-sm hover:bg-orange-800 focus-visible:ring-orange-200 disabled:bg-zinc-300 disabled:shadow-none dark:bg-orange-600 dark:hover:bg-orange-500 dark:focus-visible:ring-orange-900/50 dark:disabled:bg-zinc-700`;

export const btnSecondary = `${btnBase} h-11 border border-orange-300 bg-white px-5 text-orange-800 shadow-sm hover:bg-orange-50 focus-visible:ring-orange-100 dark:border-orange-900/60 dark:bg-zinc-900 dark:text-orange-300 dark:hover:bg-zinc-800 dark:focus-visible:ring-orange-900/40`;

export const btnGhost = `${btnBase} h-11 border border-zinc-300 bg-white px-5 font-medium text-zinc-700 shadow-sm hover:bg-zinc-50 focus-visible:ring-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:focus-visible:ring-zinc-800`;

export const btnSmall = "h-9 px-4 text-xs";
