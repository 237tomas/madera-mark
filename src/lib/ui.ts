// Tokens de estilo compartidos (clases de Tailwind) para un aspecto consistente
// en toda la app. Mantiene la paleta existente: ámbar como color primario,
// zinc/stone neutros, emerald para éxito e ingresos, rose para error y gastos.

export const pageShell =
  "min-h-screen bg-gradient-to-b from-stone-50 via-white to-amber-50/60 px-4 py-8 sm:py-10";

export const card =
  "rounded-3xl border border-stone-200 bg-white shadow-sm shadow-stone-200/50";

export const panel = "rounded-2xl border border-stone-200 bg-stone-50/70";

export const eyebrow =
  "text-xs font-semibold uppercase tracking-[0.18em] text-amber-700";

export const pageTitle =
  "text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl";

export const pageSubtitle = "mt-1.5 text-sm text-zinc-500";

export const sectionTitle =
  "text-lg font-semibold tracking-tight text-zinc-900";

export const fieldLabel = "text-sm font-medium text-zinc-700";

export const input =
  "h-11 w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-sm outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100";

// Botones. Todos con hover y focus-visible claros.
export const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed";

export const btnPrimary = `${btnBase} h-11 bg-amber-700 px-5 text-white shadow-sm hover:bg-amber-800 focus-visible:ring-amber-200 disabled:bg-zinc-300 disabled:shadow-none`;

export const btnSecondary = `${btnBase} h-11 border border-amber-300 bg-white px-5 text-amber-800 shadow-sm hover:bg-amber-50 focus-visible:ring-amber-100`;

export const btnGhost = `${btnBase} h-11 border border-zinc-300 bg-white px-5 font-medium text-zinc-700 shadow-sm hover:bg-zinc-50 focus-visible:ring-zinc-100`;

export const btnSmall = "h-9 px-4 text-xs";
