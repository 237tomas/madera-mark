"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const itemSchema = z.object({
  productoId: z.string().trim().min(1),
  cantidad: z.coerce.number().int().positive(),
  precioUnit: z.coerce.number().int().positive(),
});

const ventaSchema = z.object({
  clienteId: z.string().trim().min(1),
  items: z.array(itemSchema).min(1),
});

// Error para abortar la transacción cuando una línea supera el stock disponible.
class StockInsuficienteError extends Error {
  constructor() {
    super("stock-insuficiente");
    this.name = "StockInsuficienteError";
  }
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function crearVenta(formData: FormData) {
  await requireAdmin();

  const parsed = ventaSchema.safeParse({
    clienteId: formData.get("clienteId"),
    items: parseJson(String(formData.get("itemsJson") ?? "null")),
  });

  if (!parsed.success) {
    redirect("/ventas?error=validacion");
  }

  const { clienteId, items } = parsed.data;

  // El cliente debe existir y estar activo.
  const cliente = await prisma.cliente.findFirst({
    where: { id: clienteId, activo: true },
    select: { id: true },
  });

  if (!cliente) {
    redirect("/ventas?error=cliente");
  }

  // Cantidad total por producto (un producto puede repetirse en varias líneas):
  // se agrega para validar/descontar el stock sin sobrevender.
  const cantidadPorProducto = new Map<string, number>();
  for (const item of items) {
    cantidadPorProducto.set(
      item.productoId,
      (cantidadPorProducto.get(item.productoId) ?? 0) + item.cantidad,
    );
  }

  const montoTotal = items.reduce(
    (total, item) => total + item.cantidad * item.precioUnit,
    0,
  );

  try {
    await prisma.$transaction(async (tx) => {
      // Descuento condicional por producto: si el stock no alcanza, count === 0
      // y abortamos toda la venta (rollback).
      for (const [productoId, cantidad] of cantidadPorProducto) {
        const resultado = await tx.productoMadera.updateMany({
          where: { id: productoId, cantidad: { gte: cantidad } },
          data: { cantidad: { decrement: cantidad } },
        });

        if (resultado.count === 0) {
          throw new StockInsuficienteError();
        }
      }

      await tx.venta.create({
        data: {
          clienteId,
          montoTotal,
          items: {
            create: items.map((item) => ({
              productoId: item.productoId,
              cantidad: item.cantidad,
              precioUnit: item.precioUnit,
              subtotal: item.cantidad * item.precioUnit,
            })),
          },
        },
      });
    });
  } catch (error) {
    if (error instanceof StockInsuficienteError) {
      redirect("/ventas?error=stock");
    }
    redirect("/ventas?error=guardar");
  }

  revalidatePath("/ventas");
  revalidatePath("/stock");
  revalidatePath("/resumen");
  redirect("/ventas?ok=1");
}
