"use client";

import { useEffect, useState } from "react";
import { fieldLabel, input as inputClass, btnGhost, btnPrimary } from "@/lib/ui";
import { crearCategoriaGasto, type CategoriaGastoOption } from "./actions";

type CategoriaFieldProps = {
  categorias: CategoriaGastoOption[];
};

export function CategoriaField({ categorias: categoriasIniciales }: CategoriaFieldProps) {
  const [categorias, setCategorias] = useState<CategoriaGastoOption[]>(categoriasIniciales);
  const [seleccionada, setSeleccionada] = useState<string>(
    categoriasIniciales[0]?.nombre ?? "",
  );

  // Estado del modal "nueva categoría".
  const [modalAbierto, setModalAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function abrirModal() {
    setNombre("");
    setModalError(null);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
    setModalError(null);
  }

  useEffect(() => {
    if (!modalAbierto) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") cerrarModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalAbierto]);

  async function guardarCategoriaNueva() {
    setGuardando(true);
    setModalError(null);
    try {
      const resultado = await crearCategoriaGasto({ nombre });

      if (!resultado.ok) {
        setModalError(resultado.error);
        return;
      }

      const nueva = resultado.categoria;
      // Agrega la categoría a la lista (evita duplicados si ya existía) y la deja
      // seleccionada en el gasto que se está registrando.
      setCategorias((prev) =>
        prev.some((c) => c.id === nueva.id) ? prev : [...prev, nueva],
      );
      setSeleccionada(nueva.nombre);
      cerrarModal();
    } catch {
      setModalError("No se pudo crear la categoría. Inténtalo otra vez.");
    } finally {
      setGuardando(false);
    }
  }

  const nombreValido = nombre.trim() !== "";

  return (
    <div className="grid gap-2">
      <label htmlFor="categoria" className={fieldLabel}>
        Categoría
      </label>
      <div className="flex gap-2">
        <select
          id="categoria"
          name="categoria"
          value={seleccionada}
          onChange={(event) => setSeleccionada(event.target.value)}
          className={`${inputClass} flex-1`}
          required
        >
          {categorias.length === 0 ? (
            <option value="">Sin categorías…</option>
          ) : null}
          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.nombre}>
              {categoria.nombre}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={abrirModal}
          title="Crear categoría nueva"
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-3 text-xs font-semibold text-orange-800 shadow-sm transition hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-950/70"
        >
          <PlusIcon /> Nueva categoría
        </button>
      </div>

      {modalAbierto ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/50 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Crear categoría nueva"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cerrarModal();
          }}
        >
          <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl shadow-zinc-900/20 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/50">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-700 dark:text-orange-400">
                  Gastos
                </p>
                <h3 className="mt-1 text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Nueva categoría
                </h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  Se guarda para usarla siempre y queda seleccionada en este gasto.
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarModal}
                aria-label="Cerrar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <CloseIcon />
              </button>
            </div>

            {modalError ? (
              <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                {modalError}
              </p>
            ) : null}

            <div className="grid gap-1.5">
              <label htmlFor="nueva-categoria" className={fieldLabel}>
                Nombre de la categoría
              </label>
              <input
                id="nueva-categoria"
                type="text"
                autoFocus
                placeholder="Ej: Huinchas"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && nombreValido && !guardando) {
                    event.preventDefault();
                    void guardarCategoriaNueva();
                  }
                }}
                className={inputClass}
              />
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={cerrarModal} className={btnGhost}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarCategoriaNueva}
                disabled={!nombreValido || guardando}
                className={btnPrimary}
              >
                {guardando ? "Guardando…" : "Guardar y seleccionar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}
