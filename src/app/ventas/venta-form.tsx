"use client";

import { useEffect, useMemo, useState } from "react";
import { formatCLP, formatMedida } from "@/lib/format";
import {
  btnGhost,
  btnPrimary,
  fieldLabel,
  input as inputClass,
  sectionTitle,
} from "@/lib/ui";
import { crearProductoRapido, crearVenta } from "./actions";

type ClienteOption = { id: string; nombre: string; rut: string };
type ProductoOption = {
  id: string;
  tipo: string;
  espesorPulg: number;
  anchoPulg: number;
  largoMetros: number;
  precioUnit: number;
  cantidad: number;
};

type Linea = {
  key: number;
  productoId: string;
  cantidad: string;
  precioUnit: string;
};

type VentaFormProps = {
  clientes: ClienteOption[];
  productos: ProductoOption[];
};

type ModalCampos = {
  tipo: string;
  espesorPulg: string;
  anchoPulg: string;
  largoMetros: string;
  cantidad: string;
  precioUnit: string;
};

const CAMPOS_VACIOS: ModalCampos = {
  tipo: "",
  espesorPulg: "",
  anchoPulg: "",
  largoMetros: "",
  cantidad: "",
  precioUnit: "",
};

let contador = 0;
function nuevaLinea(): Linea {
  contador += 1;
  return { key: contador, productoId: "", cantidad: "1", precioUnit: "" };
}

function etiquetaProducto(p: ProductoOption): string {
  return `${p.tipo} ${formatMedida(p.espesorPulg, p.anchoPulg, p.largoMetros)}`;
}

export function VentaForm({ clientes, productos: productosIniciales }: VentaFormProps) {
  const [clienteId, setClienteId] = useState("");
  const [productos, setProductos] = useState<ProductoOption[]>(productosIniciales);
  const [lineas, setLineas] = useState<Linea[]>([nuevaLinea()]);

  // Estado del modal "crear producto".
  const [modalLineaKey, setModalLineaKey] = useState<number | null>(null);
  const [campos, setCampos] = useState<ModalCampos>(CAMPOS_VACIOS);
  const [modalError, setModalError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const productosById = useMemo(
    () => new Map(productos.map((p) => [p.id, p])),
    [productos],
  );

  function actualizarLinea(key: number, cambios: Partial<Linea>) {
    setLineas((prev) =>
      prev.map((linea) => (linea.key === key ? { ...linea, ...cambios } : linea)),
    );
  }

  function seleccionarProducto(key: number, productoId: string) {
    const producto = productosById.get(productoId);
    actualizarLinea(key, {
      productoId,
      precioUnit: producto ? String(producto.precioUnit) : "",
    });
  }

  function agregarLinea() {
    setLineas((prev) => [...prev, nuevaLinea()]);
  }

  function quitarLinea(key: number) {
    setLineas((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));
  }

  function abrirModal(lineaKey: number) {
    setModalLineaKey(lineaKey);
    setCampos(CAMPOS_VACIOS);
    setModalError(null);
  }

  function cerrarModal() {
    setModalLineaKey(null);
    setModalError(null);
  }

  useEffect(() => {
    if (modalLineaKey === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") cerrarModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalLineaKey]);

  async function guardarProductoNuevo() {
    if (modalLineaKey === null) return;
    setGuardando(true);
    setModalError(null);
    try {
      const resultado = await crearProductoRapido({
        tipo: campos.tipo,
        espesorPulg: campos.espesorPulg,
        anchoPulg: campos.anchoPulg,
        largoMetros: campos.largoMetros,
        precioUnit: campos.precioUnit,
        cantidad: campos.cantidad,
      });

      if (!resultado.ok) {
        setModalError(resultado.error);
        return;
      }

      const nuevo = resultado.producto;
      setProductos((prev) => [...prev, nuevo]);
      // Queda seleccionado automáticamente en la línea que abrió el modal.
      actualizarLinea(modalLineaKey, {
        productoId: nuevo.id,
        precioUnit: String(nuevo.precioUnit),
      });
      cerrarModal();
    } catch {
      setModalError("No se pudo crear el producto. Inténtalo otra vez.");
    } finally {
      setGuardando(false);
    }
  }

  const lineasCalculadas = lineas.map((linea) => {
    const producto = productosById.get(linea.productoId) ?? null;
    const cantidad = Number(linea.cantidad);
    const precioUnit = Number(linea.precioUnit);
    const cantidadValida = Number.isInteger(cantidad) && cantidad > 0;
    const precioValido = Number.isInteger(precioUnit) && precioUnit > 0;
    const subtotal = cantidadValida && precioValido ? cantidad * precioUnit : 0;
    const excedeStock = producto ? cantidad > producto.cantidad : false;
    return {
      linea,
      producto,
      cantidad,
      precioUnit,
      cantidadValida,
      precioValido,
      subtotal,
      excedeStock,
    };
  });

  const total = lineasCalculadas.reduce((acc, l) => acc + l.subtotal, 0);

  const lineasParaEnviar = lineasCalculadas
    .filter((l) => l.producto && l.cantidadValida && l.precioValido)
    .map((l) => ({
      productoId: l.linea.productoId,
      cantidad: l.cantidad,
      precioUnit: l.precioUnit,
    }));

  const hayExceso = lineasCalculadas.some((l) => l.excedeStock);
  const puedeEnviar = clienteId !== "" && lineasParaEnviar.length > 0 && !hayExceso;

  const modalValido =
    campos.tipo.trim() !== "" &&
    campos.espesorPulg.trim() !== "" &&
    campos.anchoPulg.trim() !== "" &&
    campos.largoMetros.trim() !== "" &&
    campos.precioUnit.trim() !== "" &&
    campos.cantidad.trim() !== "";

  return (
    <>
      <form action={crearVenta} className="mt-6 grid gap-6">
        <input type="hidden" name="clienteId" value={clienteId} />
        <input type="hidden" name="itemsJson" value={JSON.stringify(lineasParaEnviar)} />

        <div className="grid gap-2">
          <label htmlFor="clienteId" className={fieldLabel}>
            Cliente
          </label>
          <select
            id="clienteId"
            value={clienteId}
            onChange={(event) => setClienteId(event.target.value)}
            className={inputClass}
            required
          >
            <option value="">Selecciona un cliente…</option>
            {clientes.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nombre} ({cliente.rut})
              </option>
            ))}
          </select>
          {clientes.length === 0 ? (
            <p className="text-sm text-rose-700">
              No hay clientes activos. Crea o activa un cliente antes de vender.
            </p>
          ) : null}
        </div>

        <div className="grid gap-3">
          <div className="flex items-center justify-between">
            <span className={sectionTitle}>Productos de la venta</span>
            <button
              type="button"
              onClick={agregarLinea}
              className={`${btnGhost} h-9 px-4 text-xs`}
            >
              <PlusIcon /> Agregar línea
            </button>
          </div>

          {lineasCalculadas.map(({ linea, producto, subtotal, excedeStock }, index) => (
            <div
              key={linea.key}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                  Línea {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => quitarLinea(linea.key)}
                  disabled={lineas.length === 1}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-500 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-zinc-500 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                >
                  <TrashIcon /> Quitar
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-12">
                <div className="grid gap-1.5 sm:col-span-6">
                  <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Producto</label>
                  <div className="flex gap-2">
                    <select
                      value={linea.productoId}
                      onChange={(event) =>
                        seleccionarProducto(linea.key, event.target.value)
                      }
                      className={`${inputClass} flex-1`}
                    >
                      <option value="">Selecciona…</option>
                      {productos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {etiquetaProducto(p)} — stock: {p.cantidad}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => abrirModal(linea.key)}
                      title="Crear producto nuevo"
                      className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-3 text-xs font-semibold text-orange-800 shadow-sm transition hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-950/70"
                    >
                      <PlusIcon /> Nuevo
                    </button>
                  </div>
                  {excedeStock && producto ? (
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      Solo hay {producto.cantidad} disponibles.
                    </span>
                  ) : producto ? (
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                      Stock disponible: {producto.cantidad}
                    </span>
                  ) : null}
                </div>

                <div className="grid gap-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Cantidad</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={linea.cantidad}
                    onChange={(event) =>
                      actualizarLinea(linea.key, { cantidad: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Precio unit.</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={linea.precioUnit}
                    onChange={(event) =>
                      actualizarLinea(linea.key, { precioUnit: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Subtotal</label>
                  <div className="flex h-11 items-center justify-end rounded-xl bg-stone-50 px-3 text-sm font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                    {formatCLP(subtotal)}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {productos.length === 0 ? (
            <p className="rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200">
              No hay productos con stock activo. Usa <strong>＋ Nuevo</strong> para crear uno
              sin salir de la venta.
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-orange-900/60 dark:bg-orange-950/30">
          <span className="text-sm font-semibold text-orange-900 dark:text-orange-200">Total de la venta</span>
          <span className="text-3xl font-bold tracking-tight text-orange-950 dark:text-orange-100">
            {formatCLP(total)}
          </span>
        </div>

        <div>
          <button type="submit" disabled={!puedeEnviar} className={`${btnPrimary} h-12 px-7`}>
            Registrar venta
          </button>
        </div>
      </form>

      {modalLineaKey !== null ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/50 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Crear producto nuevo"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cerrarModal();
          }}
        >
          <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl shadow-zinc-900/20 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/50">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-700 dark:text-orange-400">
                  Inventario
                </p>
                <h3 className="mt-1 text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Crear producto nuevo
                </h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  Se guarda en el stock y queda seleccionado en esta línea.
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

            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <label htmlFor="mp-tipo" className={fieldLabel}>
                  Tipo de madera
                </label>
                <input
                  id="mp-tipo"
                  type="text"
                  placeholder="Ej: Pino, Roble"
                  value={campos.tipo}
                  onChange={(e) => setCampos((c) => ({ ...c, tipo: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="grid gap-1.5">
                  <label htmlFor="mp-espesor" className={fieldLabel}>
                    Espesor (pulg)
                  </label>
                  <input
                    id="mp-espesor"
                    type="text"
                    inputMode="decimal"
                    placeholder="2"
                    value={campos.espesorPulg}
                    onChange={(e) =>
                      setCampos((c) => ({ ...c, espesorPulg: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label htmlFor="mp-ancho" className={fieldLabel}>
                    Ancho (pulg)
                  </label>
                  <input
                    id="mp-ancho"
                    type="text"
                    inputMode="decimal"
                    placeholder="5"
                    value={campos.anchoPulg}
                    onChange={(e) =>
                      setCampos((c) => ({ ...c, anchoPulg: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label htmlFor="mp-largo" className={fieldLabel}>
                    Largo (m)
                  </label>
                  <input
                    id="mp-largo"
                    type="text"
                    inputMode="decimal"
                    placeholder="3,20"
                    value={campos.largoMetros}
                    onChange={(e) =>
                      setCampos((c) => ({ ...c, largoMetros: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label htmlFor="mp-precio" className={fieldLabel}>
                    Precio unitario (CLP)
                  </label>
                  <input
                    id="mp-precio"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="8000"
                    value={campos.precioUnit}
                    onChange={(e) =>
                      setCampos((c) => ({ ...c, precioUnit: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label htmlFor="mp-cantidad" className={fieldLabel}>
                    Cantidad en stock
                  </label>
                  <input
                    id="mp-cantidad"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={campos.cantidad}
                    onChange={(e) =>
                      setCampos((c) => ({ ...c, cantidad: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={cerrarModal} className={btnGhost}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarProductoNuevo}
                disabled={!modalValido || guardando}
                className={btnPrimary}
              >
                {guardando ? "Creando…" : "Crear y seleccionar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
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

function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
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
