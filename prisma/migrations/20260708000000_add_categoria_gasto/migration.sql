-- CreateTable
CREATE TABLE "CategoriaGasto" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CategoriaGasto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CategoriaGasto_nombre_key" ON "CategoriaGasto"("nombre");

-- Seed de las categorías por defecto (antes fijas en el código).
INSERT INTO "CategoriaGasto" ("id", "nombre") VALUES
    ('cat_seed_insumos', 'Insumos de máquinas'),
    ('cat_seed_personal', 'Personal temporal')
ON CONFLICT ("nombre") DO NOTHING;

-- La tabla se accede solo desde el servidor vía Prisma (mismo modelo de
-- seguridad que las demás tablas del dominio): RLS activada y sin privilegios
-- para los roles de navegador de la Data API.
ALTER TABLE public."CategoriaGasto" ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public."CategoriaGasto" FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public."CategoriaGasto" FROM authenticated;
