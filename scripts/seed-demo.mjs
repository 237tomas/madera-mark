// Datos de ejemplo para la base LOCAL de desarrollo.
// Inserta 2 productos (pino y roble), 1 cliente, 1 venta de 2 líneas (que
// descuenta stock) y 2 gastos, para que el resumen del mes muestre números.
// Idempotente: si ya hay productos, no vuelve a insertar.
import { randomUUID } from "node:crypto";
import pg from "pg";

const client = new pg.Client({
  host: "localhost",
  port: 5433,
  user: "postgres",
  password: "postgres",
  database: "madera",
});

await client.connect();

try {
  const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM "ProductoMadera"');
  if (rows[0].n > 0) {
    console.log("Ya hay datos cargados (ProductoMadera no está vacío). No se inserta nada.");
    process.exit(0);
  }

  await client.query("BEGIN");

  // --- Productos ---
  const pinoId = randomUUID();
  const robleId = randomUUID();
  await client.query(
    `INSERT INTO "ProductoMadera"
       (id, tipo, "espesorPulg", "anchoPulg", "largoMetros", "precioUnit", cantidad, activo, "updatedAt")
     VALUES
       ($1,'Pino',2,5,3.20,8000,100,true, NOW()),
       ($2,'Roble',2,4,2.50,12000,60,true, NOW())`,
    [pinoId, robleId],
  );

  // --- Cliente ---
  const clienteId = randomUUID();
  await client.query(
    `INSERT INTO "Cliente"
       (id, rut, nombre, "telefonoWhatsapp", activo, notas, "updatedAt")
     VALUES ($1,'76.543.210-K','Constructora El Roble Ltda','+56 9 1234 5678', true, 'Cliente de ejemplo', NOW())`,
    [clienteId],
  );

  // --- Venta de 2 líneas ---
  // Línea 1: Pino x20 @ 8000 = 160000 ; Línea 2: Roble x10 @ 12000 = 120000
  const ventaId = randomUUID();
  const montoTotal = 20 * 8000 + 10 * 12000; // 280000
  await client.query(
    `INSERT INTO "Venta" (id, "clienteId", "montoTotal") VALUES ($1,$2,$3)`,
    [ventaId, clienteId, montoTotal],
  );
  await client.query(
    `INSERT INTO "VentaItem" (id, "ventaId", "productoId", cantidad, "precioUnit", subtotal)
     VALUES ($1,$2,$3,20,8000,160000), ($4,$2,$5,10,12000,120000)`,
    [randomUUID(), ventaId, pinoId, randomUUID(), robleId],
  );
  // Descuenta el stock vendido.
  await client.query('UPDATE "ProductoMadera" SET cantidad = cantidad - 20 WHERE id = $1', [pinoId]);
  await client.query('UPDATE "ProductoMadera" SET cantidad = cantidad - 10 WHERE id = $1', [robleId]);

  // --- Gastos ---
  // La categoría guarda el nombre de la CategoriaGasto (sembradas por la
  // migración 20260708000000_add_categoria_gasto).
  await client.query(
    `INSERT INTO "Gasto" (id, categoria, descripcion, monto)
     VALUES ($1,'Insumos de máquinas','Aceite y afilado de sierra',45000),
            ($2,'Personal temporal','Jornal de corte (2 días)',90000)`,
    [randomUUID(), randomUUID()],
  );

  await client.query("COMMIT");
  console.log("Datos de ejemplo cargados:");
  console.log("  - Productos: Pino 2x5\" x 3,20 m (stock 80), Roble 2x4\" x 2,50 m (stock 50)");
  console.log("  - Cliente: Constructora El Roble Ltda");
  console.log("  - Venta: 2 líneas, total $280.000");
  console.log("  - Gastos: $45.000 (insumos) + $90.000 (personal) = $135.000");
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Error al cargar datos:", error.message);
  process.exit(1);
} finally {
  await client.end();
}
