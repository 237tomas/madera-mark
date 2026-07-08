"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

// Normaliza la coma decimal chilena (3,20) a punto antes de validar.
function decimal(value: FormDataEntryValue | null): string {
  return String(value ?? "").replace(",", ".").trim();
}

const productoBaseSchema = z.object({
  tipo: z.string().trim().min(1, "El tipo es obligatorio."),
  espesorPulg: z.coerce.number().positive("El espesor debe ser mayor a 0."),
  anchoPulg: z.coerce.number().positive("El ancho debe ser mayor a 0."),
  largoMetros: z.coerce.number().positive("El largo debe ser mayor a 0."),
  precioUnit: z.coerce
    .number()
    .int("El precio debe ser un número entero.")
    .positive("El precio debe ser mayor a 0."),
  activo: z.boolean(),
});

const crearProductoSchema = productoBaseSchema.extend({
  cantidad: z.coerce
    .number()
    .int("La cantidad debe ser un número entero.")
    .nonnegative("La cantidad no puede ser negativa."),
});

const editarProductoSchema = productoBaseSchema.extend({
  id: z.string().trim().min(1),
});

const ajusteSchema = z.object({
  id: z.string().trim().min(1),
  delta: z.coerce.number().int("El ajuste debe ser un número entero."),
});

const estadoSchema = z.object({
  id: z.string().trim().min(1),
  nextActivo: z.boolean(),
});

function baseRaw(formData: FormData) {
  return {
    tipo: formData.get("tipo"),
    espesorPulg: decimal(formData.get("espesorPulg")),
    anchoPulg: decimal(formData.get("anchoPulg")),
    largoMetros: decimal(formData.get("largoMetros")),
    precioUnit: formData.get("precioUnit"),
    activo: formData.get("activo") === "on",
  };
}

export async function crearProducto(formData: FormData) {
  await requireAdmin();

  const parsed = crearProductoSchema.safeParse({
    ...baseRaw(formData),
    cantidad: formData.get("cantidad"),
  });

  if (!parsed.success) {
    redirect("/stock/nuevo?error=validacion");
  }

  try {
    await prisma.productoMadera.create({ data: parsed.data });
  } catch {
    redirect("/stock/nuevo?error=guardar");
  }

  revalidatePath("/stock");
  redirect("/stock/nuevo?ok=1");
}

export async function actualizarProducto(formData: FormData) {
  await requireAdmin();

  const parsed = editarProductoSchema.safeParse({
    ...baseRaw(formData),
    id: formData.get("id"),
  });

  if (!parsed.success) {
    const id = String(formData.get("id") ?? "");
    redirect(`/stock/${id}/editar?error=validacion`);
  }

  const { id, ...data } = parsed.data;

  try {
    await prisma.productoMadera.update({ where: { id }, data });
  } catch {
    redirect(`/stock/${id}/editar?error=guardar`);
  }

  revalidatePath("/stock");
  redirect(`/stock/${id}/editar?ok=1`);
}

export async function ajustarCantidad(formData: FormData) {
  await requireAdmin();

  const parsed = ajusteSchema.safeParse({
    id: formData.get("id"),
    delta: formData.get("delta"),
  });

  if (!parsed.success) {
    redirect("/stock?error=ajuste");
  }

  try {
    const producto = await prisma.productoMadera.findUnique({
      where: { id: parsed.data.id },
      select: { cantidad: true },
    });

    // El stock nunca queda negativo (corrección a la baja acotada en 0).
    // Si el producto no existe, el update lanza y cae al catch.
    const siguiente = Math.max(0, (producto?.cantidad ?? 0) + parsed.data.delta);
    await prisma.productoMadera.update({
      where: { id: parsed.data.id },
      data: { cantidad: siguiente },
    });
  } catch {
    redirect("/stock?error=ajuste");
  }

  revalidatePath("/stock");
  redirect("/stock?ok=ajuste");
}

export async function toggleProductoActivo(formData: FormData) {
  await requireAdmin();

  const parsed = estadoSchema.safeParse({
    id: formData.get("id"),
    nextActivo: formData.get("nextActivo") === "true",
  });

  if (!parsed.success) {
    redirect("/stock?error=estado");
  }

  try {
    await prisma.productoMadera.update({
      where: { id: parsed.data.id },
      data: { activo: parsed.data.nextActivo },
    });
  } catch {
    redirect("/stock?error=estado");
  }

  revalidatePath("/stock");
  redirect("/stock?ok=estado");
}
