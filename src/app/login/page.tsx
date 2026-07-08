import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { btnPrimary, eyebrow, fieldLabel, input, pageShell } from "@/lib/ui";
import { iniciarSesion } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    next?: string;
  }>;
};

function getSafeNextPath(value: string | undefined): string {
  return value?.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
    ? value
    : "/";
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  if (await isAdminAuthenticated()) {
    redirect("/");
  }

  const { error, next } = await searchParams;
  const nextPath = getSafeNextPath(next);
  const errorMessage =
    error === "configuracion"
      ? "La protección de administrador aún no está configurada."
      : error === "credenciales"
        ? "La contraseña no es correcta."
        : error === "bloqueo"
          ? "Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo."
          : null;

  return (
    <div className={`${pageShell} flex items-center justify-center`}>
      <div className="fixed right-4 top-4">
        <ThemeToggle />
      </div>
      <main className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm shadow-stone-200/50 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/30">
        <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-sm">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </span>
        <p className={eyebrow}>Madera-Mark</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
          Acceso administrador
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
          Ingresa la contraseña para gestionar el aserradero.
        </p>

        {errorMessage ? (
          <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {errorMessage}
          </p>
        ) : null}

        <form action={iniciarSesion} className="mt-6 grid gap-5">
          <input type="hidden" name="next" value={nextPath} />
          <div className="grid gap-2">
            <label htmlFor="password" className={fieldLabel}>
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={input}
              required
            />
          </div>
          <button type="submit" className={`${btnPrimary} h-12`}>
            Ingresar
          </button>
        </form>
      </main>
    </div>
  );
}
