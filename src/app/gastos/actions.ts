"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const CATEGORIAS = ["insumos", "personal"] as const;

const nuevoGastoSchema = z.object({
  categoria: z.enum(CATEGORIAS),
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
