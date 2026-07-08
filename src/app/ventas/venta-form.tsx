"use client";

import { useMemo, useState } from "react";
import { formatCLP } from "@/lib/format";
import { crearVenta } from "./actions";

type ClienteOption = { id: string; nombre: string; rut: string };
type ProductoOption = {
  id: string;
  etiqueta: string;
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

let contador = 0;
function nuevaLinea(): Linea {
  contador += 1;
  return { key: contador, productoId: "", cantidad: "1", precioUnit: "" };
}

const inputClass =
  "h-11 rounded-2xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100";

export function VentaForm({ clientes, productos }: VentaFormProps) {
  const [clienteId, setClienteId] = useState("");
  const [lineas, setLineas] = useState<Linea[]>([nuevaLinea()]);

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
      // Autocompleta el precio del producto como valor por defecto editable.
      precioUnit: producto ? String(producto.precioUnit) : "",
    });
  }

  function agregarLinea() {
    setLineas((prev) => [...prev, nuevaLinea()]);
  }

  function quitarLinea(key: number) {
    setLineas((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));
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
  const puedeEnviar =
    clienteId !== "" && lineasParaEnviar.length > 0 && !hayExceso;

  return (
    <form action={crearVenta} className="mt-6 grid gap-5">
      <input type="hidden" name="clienteId" value={clienteId} />
      <input type="hidden" name="itemsJson" value={JSON.stringify(lineasParaEnviar)} />

      <div className="grid gap-2">
        <label htmlFor="clienteId" className="text-sm font-semibold text-zinc-800">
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
          <span className="text-sm font-semibold text-zinc-800">Productos de la venta</span>
          <button
            type="button"
            onClick={agregarLinea}
            className="inline-flex h-9 items-center rounded-full border border-amber-300 px-4 text-xs font-semibold text-amber-800 transition hover:bg-amber-50"
          >
            + Agregar línea
          </button>
        </div>

        {productos.length === 0 ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            No hay productos con stock activo. Registra stock antes de vender.
          </p>
        ) : null}

        {lineasCalculadas.map(({ linea, producto, subtotal, excedeStock }) => (
          <div
            key={linea.key}
            className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <div className="grid gap-1">
              <label className="text-xs font-semibold text-zinc-600">Producto</label>
              <select
                value={linea.productoId}
                onChange={(event) => seleccionarProducto(linea.key, event.target.value)}
                className={inputClass}
              >
                <option value="">Selecciona…</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.etiqueta} — stock: {p.cantidad}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1">
              <label className="text-xs font-semibold text-zinc-600">Cantidad</label>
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
              {excedeStock && producto ? (
                <span className="text-xs font-medium text-rose-600">
                  Solo hay {producto.cantidad} disponibles.
                </span>
              ) : null}
            </div>

            <div className="grid gap-1">
              <label className="text-xs font-semibold text-zinc-600">Precio unit. (CLP)</label>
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

            <div className="flex items-end justify-between gap-3 sm:flex-col sm:items-end">
              <span className="text-sm font-semibold text-zinc-900">
                {formatCLP(subtotal)}
              </span>
              <button
                type="button"
                onClick={() => quitarLinea(linea.key)}
                disabled={lineas.length === 1}
                className="inline-flex h-9 items-center rounded-full border border-zinc-300 px-3 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Quitar
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm font-semibold text-zinc-700">Total de la venta</span>
        <span className="text-2xl font-bold tracking-tight text-zinc-900">
          {formatCLP(total)}
        </span>
      </div>

      <div>
        <button
          type="submit"
          disabled={!puedeEnviar}
          className="inline-flex h-12 items-center justify-center rounded-full bg-amber-700 px-7 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          Registrar venta
        </button>
      </div>
    </form>
  );
}
