"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const nuevoGastoSchema = z.object({
  // La categoría ahora es un dato guardado (CategoriaGasto), no una lista fija:
  // se guarda el nombre de la categoría elegida en el formulario.
  categoria: z.string().trim().min(1, "La categoría es obligatoria."),
  descripcion: z.string().trim().min(1, "La descripción es obligatoria."),
  monto: z.coerce
    .number()
    .int("El monto debe ser un número entero.")
    .positive("El monto debe ser mayor a 0."),
});

export async function crearGasto(formData: FormData) {
  await requireAdmin();

  const parsed = nuevoGastoSchema.safeParse({
    categoria: formData.get("categoria"),
    descripcion: formData.get("descripcion"),
    monto: formData.get("monto"),
  });

  if (!parsed.success) {
    redirect("/gastos?error=validacion");
  }

  try {
    await prisma.gasto.create({ data: parsed.data });
  } catch {
    redirect("/gastos?error=guardar");
  }

  revalidatePath("/gastos");
  redirect("/gastos?ok=1");
}

// Crear una categoría de gasto sin salir del formulario. Persiste en
// CategoriaGasto (queda disponible siempre) y devuelve la categoría para
// dejarla seleccionada en el gasto actual. Mismo patrón que "crear producto
// desde la venta".
const nuevaCategoriaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(60, "El nombre es demasiado largo."),
});

export type CategoriaGastoOption = { id: string; nombre: string };

export type CrearCategoriaGastoResult =
  | { ok: true; categoria: CategoriaGastoOption }
  | { ok: false; error: string };

export async function crearCategoriaGasto(input: {
  nombre: string;
}): Promise<CrearCategoriaGastoResult> {
  await requireAdmin();

  const parsed = nuevaCategoriaSchema.safeParse({ nombre: input.nombre });

  if (!parsed.success) {
    return { ok: false, error: "Escribe un nombre para la categoría." };
  }

  const { nombre } = parsed.data;

  try {
    const categoria = await prisma.categoriaGasto.create({
      data: { nombre },
      select: { id: true, nombre: true },
    });

    revalidatePath("/gastos");
    return { ok: true, categoria };
  } catch (error) {
    // Nombre duplicado: reutilizamos la categoría existente para dejarla
    // seleccionada, en vez de mostrar un error.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existente = await prisma.categoriaGasto.findUnique({
        where: { nombre },
        select: { id: true, nombre: true },
      });

      if (existente) {
        return { ok: true, categoria: existente };
      }
    }

    return {
      ok: false,
      error: "No se pudo crear la categoría. Inténtalo otra vez.",
    };
  }
}
